import React, { useState, useEffect } from 'react';
import { 
  collection, 
  collectionGroup, 
  onSnapshot 
} from 'firebase/firestore';
import { db } from '../firebase';
import { Job, Application, Candidate } from '../types';
import { generateCandidateDossierPDF, generatePsychometricReportPDF, generateMotivationLetterPDF } from '../utils/pdfGenerator';
import { isApplicationEligibleForRecruiterAndDirector } from '../utils/candidateProfileValidation';
import JSZip from 'jszip';
import { 
  FolderArchive, 
  Download, 
  FileText, 
  Users, 
  Briefcase, 
  Search, 
  CheckCircle, 
  Eye, 
  Building2, 
  ChevronDown, 
  ChevronUp, 
  Sparkles, 
  X,
  FileCheck,
  ShieldAlert,
  Loader2,
  Calendar,
  GraduationCap
} from 'lucide-react';

interface CandidateDossierManagerProps {
  companyIdFilter?: string; // If provided, limits to specific company
  userRole?: 'admin' | 'coordinator' | 'recruiter' | 'director';
}

export default function CandidateDossierManager({ companyIdFilter, userRole }: CandidateDossierManagerProps) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVacancyId, setSelectedVacancyId] = useState<string>('all');
  const [vacancySortBy, setVacancySortBy] = useState<'applicants_desc' | 'title_asc' | 'department' | 'newest'>('applicants_desc');
  const [vacancyFilterMode, setVacancyFilterMode] = useState<'all' | 'with_applicants_only' | 'empty_only'>('all');
  const [expandedVacancyIds, setExpandedVacancyIds] = useState<Record<string, boolean>>({});

  // Quick View Modal
  const [previewCandidate, setPreviewCandidate] = useState<{ candidate: Candidate; application?: Application; job?: Job } | null>(null);

  // Single PDF loading state
  const [downloadingPdfForId, setDownloadingPdfForId] = useState<string | null>(null);

  // Bulk ZIP loading state
  const [isBulkExporting, setIsBulkExporting] = useState(false);
  const [bulkProgressText, setBulkProgressText] = useState('');

  useEffect(() => {
    let isMounted = true;
    const jobsMap = new Map<string, Job>();
    const appsMap = new Map<string, Application>();

    const updateState = () => {
      if (!isMounted) return;
      let jList = Array.from(jobsMap.values());
      let aList = Array.from(appsMap.values());

      if (companyIdFilter) {
        jList = jList.filter(j => j.companyId === companyIdFilter);
        aList = aList.filter(a => a.companyId === companyIdFilter);
      }

      setJobs(jList);
      setApplications(aList);
      setLoading(false);
    };

    // 1. Primary collectionGroup listeners
    const unsubCGJobs = onSnapshot(collectionGroup(db, 'jobs'), (snapshot) => {
      snapshot.docs.forEach(doc => {
        jobsMap.set(doc.id, { id: doc.id, ...doc.data() } as Job);
      });
      updateState();
    }, (err) => console.warn("collectionGroup jobs warning:", err));

    const unsubCGApps = onSnapshot(collectionGroup(db, 'applications'), (snapshot) => {
      snapshot.docs.forEach(doc => {
        appsMap.set(doc.id, { id: doc.id, ...doc.data() } as Application);
      });
      updateState();
    }, (err) => console.warn("collectionGroup apps warning:", err));

    // 2. Direct root collection listeners
    const unsubRootJobs = onSnapshot(collection(db, 'jobs'), (snapshot) => {
      snapshot.docs.forEach(doc => {
        jobsMap.set(doc.id, { id: doc.id, ...doc.data() } as Job);
      });
      updateState();
    }, (err) => {});

    const unsubRootApps = onSnapshot(collection(db, 'applications'), (snapshot) => {
      snapshot.docs.forEach(doc => {
        appsMap.set(doc.id, { id: doc.id, ...doc.data() } as Application);
      });
      updateState();
    }, (err) => {});

    // 3. Direct company tree listeners (traverse company subcollections for max reliability)
    const companyUnsubs: { [key: string]: () => void } = {};
    const unsubCompanies = onSnapshot(collection(db, 'companies'), (compSnap) => {
      compSnap.docs.forEach(compDoc => {
        const cId = compDoc.id;
        if (!companyUnsubs[cId]) {
          const unsubCompJobs = onSnapshot(collection(db, 'companies', cId, 'jobs'), (jobSnap) => {
            const currentJobIds = new Set(jobSnap.docs.map(d => d.id));

            // Clean up deleted jobs for this company
            Array.from(jobsMap.keys()).forEach(jId => {
              if (jobsMap.get(jId)?.companyId === cId && !currentJobIds.has(jId)) {
                jobsMap.delete(jId);
              }
            });

            // Clean up sub-listeners and apps for deleted jobs
            Object.keys(companyUnsubs).forEach(subKey => {
              if (subKey.startsWith(`${cId}_`)) {
                const jId = subKey.substring(`${cId}_`.length);
                if (!currentJobIds.has(jId)) {
                  if (companyUnsubs[subKey]) companyUnsubs[subKey]();
                  delete companyUnsubs[subKey];
                  Array.from(appsMap.keys()).forEach(aId => {
                    if (appsMap.get(aId)?.jobId === jId) {
                      appsMap.delete(aId);
                    }
                  });
                }
              }
            });

            jobSnap.docs.forEach(jDoc => {
              const jData = { id: jDoc.id, companyId: cId, ...jDoc.data() } as Job;
              if (jData.status === 'deleted') {
                jobsMap.delete(jDoc.id);
              } else {
                jobsMap.set(jDoc.id, jData);
              }

              const appSubKey = `${cId}_${jDoc.id}`;
              if (!companyUnsubs[appSubKey]) {
                companyUnsubs[appSubKey] = onSnapshot(collection(db, 'companies', cId, 'jobs', jDoc.id, 'applications'), (appSnap) => {
                  const currentAppIds = new Set(appSnap.docs.map(a => a.id));
                  Array.from(appsMap.keys()).forEach(aId => {
                    if (appsMap.get(aId)?.jobId === jDoc.id && !currentAppIds.has(aId)) {
                      appsMap.delete(aId);
                    }
                  });

                  appSnap.docs.forEach(aDoc => {
                    appsMap.set(aDoc.id, { id: aDoc.id, jobId: jDoc.id, companyId: cId, ...aDoc.data() } as Application);
                  });
                  updateState();
                }, (err) => {});
              }
            });
            updateState();
          }, (err) => {});
          companyUnsubs[cId] = unsubCompJobs;
        }
      });
    }, (err) => {});

    // 4. Candidate Profiles Listener
    const unsubCandidates = onSnapshot(collection(db, 'candidates'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Candidate));
      setCandidates(list);
      setLoading(false);
    }, (err) => {
      console.warn("Candidates listener error:", err);
      setLoading(false);
    });

    return () => {
      isMounted = false;
      unsubCGJobs();
      unsubCGApps();
      unsubRootJobs();
      unsubRootApps();
      unsubCompanies();
      Object.values(companyUnsubs).forEach(u => u());
    };
  }, [companyIdFilter]);

  // Helper to build DossierData object for PDF generator
  const buildDossierData = (candidate: Candidate | any, application?: Application, job?: Job) => {
    const candName = candidate?.name || application?.candidateName || 'Candidate';
    const candPhone = candidate?.phone || application?.candidatePhone || '';
    const candIdNum = candidate?.idCardNumber || application?.candidateIdCardNumber || '';

    // Find all applications submitted by this candidate
    const candidateApps = (userRole === 'director' || userRole === 'recruiter' 
      ? applications.filter(a => isApplicationEligibleForRecruiterAndDirector(a, candidate))
      : applications
    ).filter(a => 
      (candidate?.id && a.candidateId === candidate.id) ||
      (candidate?.email && a.candidateEmail === candidate.email) ||
      (candPhone && a.candidatePhone === candPhone) ||
      (candName && a.candidateName === candName)
    );

    const allApps = candidateApps.length > 0 
      ? candidateApps 
      : (application ? [application] : []);

    return {
      candidate: {
        ...candidate,
        name: candName,
        phone: candPhone,
        idCardNumber: candIdNum,
        gender: candidate?.gender || application?.gender || 'Not specified',
        dob: candidate?.dob || application?.dob || '',
        maritalStatus: candidate?.maritalStatus || application?.maritalStatus || 'Single',
        hobbies: candidate?.hobbies || application?.hobbies || '',
        bio: candidate?.bio || application?.bio || '',
        parentsInfo: candidate?.parentsInfo || application?.parentsInfo || '',
        cvUrl: candidate?.cvUrl || application?.cvUrl,
        idCardUrl: candidate?.idCardUrl || application?.idCardUrl,
        passportPhotoUrl: candidate?.passportPhotoUrl || application?.passportPhotoUrl,
        languages: candidate?.languages || (application as any)?.languages || []
      },
      application: application || allApps[0],
      allApplications: allApps,
      job: job || {
        title: application?.jobTitle || allApps[0]?.jobTitle || "Executive Candidate Profile",
        department: "Talent Pool",
        companyId: application?.companyId || allApps[0]?.companyId || "HireLink"
      },
      educations: candidate?.educations || application?.educations || [],
      experiences: candidate?.experiences || application?.experiences || [],
      references: candidate?.references || application?.references || [],
      certificates: candidate?.certificates || application?.certificates || [],
      familyMembers: candidate?.familyMembers || application?.familyMembers || []
    };
  };

  // Download single candidate dossier PDF
  const handleDownloadSinglePDF = async (candidate: Candidate | any, application?: Application, job?: Job) => {
    const targetKey = application?.id || candidate.id;
    setDownloadingPdfForId(targetKey);
    try {
      const dossierData = buildDossierData(candidate, application, job);
      const cName = candidate?.name || application?.candidateName || 'Candidate';
      const jTitle = job?.title || application?.jobTitle || 'Executive_Profile';

      await generateCandidateDossierPDF(
        [],
        cName,
        jTitle,
        dossierData
      );
    } catch (err) {
      console.error("Error generating single dossier PDF:", err);
      alert("An error occurred generating the Dossier PDF.");
    } finally {
      setDownloadingPdfForId(null);
    }
  };

  // Download Bulk ZIP for a specific list of candidates/applications
  const handleDownloadBulkZIP = async (
    items: { candidate: Candidate | any; application?: Application; job?: Job }[], 
    zipName: string
  ) => {
    if (!items || items.length === 0) {
      alert("No candidate profiles available in this selection.");
      return;
    }

    setIsBulkExporting(true);
    try {
      const zip = new JSZip();
      let completed = 0;

      for (const item of items) {
        completed++;
        const cName = item.candidate?.name || item.application?.candidateName || 'Candidate';
        const jTitle = item.job?.title || item.application?.jobTitle || 'General_Pool';

        setBulkProgressText(`Generating Dossier PDF ${completed} of ${items.length}: ${cName}...`);

        const dossierData = buildDossierData(item.candidate, item.application, item.job);
        
        // Generate PDF bytes directly
        const pdfResult = await generateCandidateDossierPDF(
          [],
          cName,
          jTitle,
          dossierData,
          { returnBytes: true }
        );

        if (pdfResult && pdfResult.bytes) {
          const sanitizedCand = cName.replace(/[^a-zA-Z0-9]/g, '_');
          const sanitizedJob = jTitle.replace(/[^a-zA-Z0-9]/g, '_');
          const fileKey = `${sanitizedCand}_${sanitizedJob}_${item.candidate?.id || completed}.pdf`;
          zip.file(fileKey, pdfResult.bytes);
        }
      }

      setBulkProgressText(`Sealing ${completed} dossiers into ZIP archive...`);
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const downloadUrl = URL.createObjectURL(zipBlob);

      const sanitizedZipTitle = zipName.replace(/[^a-zA-Z0-9]/g, '_');
      const fileName = `HireLink_Bulk_Dossiers_${sanitizedZipTitle}.zip`;

      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);
      console.log(`✓ Bulk ZIP downloaded: ${fileName}`);
    } catch (err) {
      console.error("Error creating bulk ZIP archive:", err);
      alert("Could not generate ZIP package. Please try again.");
    } finally {
      setIsBulkExporting(false);
      setBulkProgressText('');
    }
  };

  // Export Candidates CSV Spreadsheet Summary Report
  const handleDownloadCSV = (
    items: { candidate: Candidate | any; application?: Application; job?: Job }[],
    reportTitle: string
  ) => {
    if (!items || items.length === 0) {
      alert("No candidate records available in this selection to export.");
      return;
    }

    const headers = [
      "Candidate Name",
      "Email Address",
      "Phone Number",
      "National ID Number",
      "Vacancy Position",
      "Department",
      "Application Status",
      "Exam Score (%)",
      "Applied Date"
    ];

    const csvRows = [headers.join(",")];

    items.forEach(item => {
      const name = `"${(item.candidate?.name || item.application?.candidateName || '').replace(/"/g, '""')}"`;
      const email = `"${(item.candidate?.email || item.application?.candidateEmail || '').replace(/"/g, '""')}"`;
      const phone = `"${(item.candidate?.phone || item.application?.candidatePhone || '').replace(/"/g, '""')}"`;
      const idNum = `"${(item.candidate?.idCardNumber || item.application?.candidateIdCardNumber || '').replace(/"/g, '""')}"`;
      const vacancy = `"${(item.job?.title || item.application?.jobTitle || 'General Pool').replace(/"/g, '""')}"`;
      const dept = `"${((item.job as any)?.department || '').replace(/"/g, '""')}"`;
      const status = `"${((item.application as any)?.status || item.application?.stage || 'Registered').replace(/"/g, '""')}"`;
      const appScore = (item.application as any)?.score ?? item.application?.examScore ?? item.application?.psychometricScore;
      const score = appScore !== undefined ? `${appScore}%` : 'N/A';
      const appliedAt = item.application?.appliedAt ? new Date(item.application.appliedAt).toLocaleDateString() : 'N/A';

      csvRows.push([name, email, phone, idNum, vacancy, dept, status, score, appliedAt].join(","));
    });

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const sanitizedTitle = reportTitle.replace(/[^a-zA-Z0-9]/g, "_");
    const link = document.createElement("a");
    link.href = url;
    link.download = `HireLink_Candidates_Summary_${sanitizedTitle}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  // Toggle vacancy section expansion
  const toggleVacancyExpand = (vacancyId: string) => {
    setExpandedVacancyIds(prev => ({
      ...prev,
      [vacancyId]: prev[vacancyId] === undefined ? false : !prev[vacancyId]
    }));
  };

  // Candidate lookup map
  const candidateMap = new Map<string, Candidate>();
  candidates.forEach(c => candidateMap.set(c.id, c));

  // Institutional Requirement: For directors and recruiters, applications submitted before completing
  // the profile or before completing the psychometric assessment must NEVER be received or shown.
  const visibleApplications = React.useMemo(() => {
    if (userRole === 'director' || userRole === 'recruiter') {
      return applications.filter(app => isApplicationEligibleForRecruiterAndDirector(app, candidateMap.get(app.candidateId)));
    }
    return applications;
  }, [applications, candidateMap, userRole]);

  // Find applications grouped by Job ID
  const jobApplicationsMap = new Map<string, Application[]>();
  const appliedCandidateIds = new Set<string>();

  visibleApplications.forEach(app => {
    if (app.candidateId) appliedCandidateIds.add(app.candidateId);
    const existing = jobApplicationsMap.get(app.jobId) || [];
    existing.push(app);
    jobApplicationsMap.set(app.jobId, existing);
  });

  // Role check: Only Admin and Coordinator can see candidates who haven't applied yet
  const canViewUnapplied = userRole === 'admin' || userRole === 'coordinator';

  // Identify unapplied candidates (registered candidates who have not applied to any job yet)
  const unappliedCandidates = canViewUnapplied ? candidates.filter(c => !appliedCandidateIds.has(c.id)) : [];

  // Count vacancies with/without applicants
  const vacanciesWithApplicantsCount = jobs.filter(j => (jobApplicationsMap.get(j.id)?.length || 0) > 0).length;
  const emptyVacanciesCount = jobs.length - vacanciesWithApplicantsCount;

  // Filter and sort jobs based on selected vacancy, search query, activity filter mode, and sort order
  const filteredJobs = jobs
    .filter(j => {
      // 1. Vacancy selector filter
      if (selectedVacancyId !== 'all' && selectedVacancyId !== 'unapplied_pool' && j.id !== selectedVacancyId) {
        return false;
      }

      const rawApps = jobApplicationsMap.get(j.id) || [];

      // 2. Activity filter mode
      if (vacancyFilterMode === 'with_applicants_only' && rawApps.length === 0) return false;
      if (vacancyFilterMode === 'empty_only' && rawApps.length > 0) return false;

      // 3. Search query filter
      if (!searchQuery.trim()) return true;

      const queryLower = searchQuery.toLowerCase();
      const jobMatches = j.title.toLowerCase().includes(queryLower) || (j.department && j.department.toLowerCase().includes(queryLower));
      
      const applicantMatches = rawApps.some(app => 
        app.candidateName?.toLowerCase().includes(queryLower) ||
        app.candidateEmail?.toLowerCase().includes(queryLower) ||
        app.candidatePhone?.toLowerCase().includes(queryLower) ||
        app.candidateIdCardNumber?.toLowerCase().includes(queryLower)
      );

      return jobMatches || applicantMatches;
    })
    .sort((a, b) => {
      const appsA = jobApplicationsMap.get(a.id)?.length || 0;
      const appsB = jobApplicationsMap.get(b.id)?.length || 0;

      if (vacancySortBy === 'applicants_desc') {
        return appsB - appsA; // Most applicants first
      } else if (vacancySortBy === 'title_asc') {
        return a.title.localeCompare(b.title); // Alphabetical A-Z
      } else if (vacancySortBy === 'department') {
        return (a.department || '').localeCompare(b.department || '');
      } else if (vacancySortBy === 'newest') {
        return (b.createdAt ? new Date(b.createdAt).getTime() : 0) - (a.createdAt ? new Date(a.createdAt).getTime() : 0);
      }
      return 0;
    });

  // Calculate total applicant count system-wide
  const totalApplicantsCount = visibleApplications.length;
  const totalUnappliedCount = unappliedCandidates.length;

  // Build master list of ALL candidate items for global ZIP export
  const allSystemCandidateItems: { candidate: Candidate | any; application?: Application; job?: Job }[] = [];

  // Add all applicants
  visibleApplications.forEach(app => {
    const cand: Candidate = candidateMap.get(app.candidateId) || ({
      id: app.candidateId,
      name: app.candidateName,
      email: app.candidateEmail,
      phone: app.candidatePhone || '',
      idCardNumber: app.candidateIdCardNumber || '',
      certificateUrl: '',
      certificateName: '',
      cvUrl: app.cvUrl || '',
      idCardUrl: app.idCardUrl || '',
      profileComplete: true,
      createdAt: app.appliedAt
    } as Candidate);
    const job = jobs.find(j => j.id === app.jobId);
    allSystemCandidateItems.push({ candidate: cand, application: app, job });
  });

  // Add unapplied candidates
  unappliedCandidates.forEach(cand => {
    allSystemCandidateItems.push({
      candidate: cand,
      application: undefined,
      job: { title: "Unapplied Talent Pool Candidate", department: "General Directory", companyId: "HireLink" } as unknown as Job
    });
  });

  // Build candidate items for currently filtered set of vacancies
  const filteredVacanciesCandidateItems: { candidate: Candidate | any; application?: Application; job?: Job }[] = [];
  filteredJobs.forEach(job => {
    const rawApps = jobApplicationsMap.get(job.id) || [];
    rawApps.forEach(app => {
      const cand: Candidate = candidateMap.get(app.candidateId) || ({
        id: app.candidateId,
        name: app.candidateName,
        email: app.candidateEmail,
        phone: app.candidatePhone || '',
        idCardNumber: app.candidateIdCardNumber || '',
        certificateUrl: '',
        certificateName: '',
        cvUrl: app.cvUrl || '',
        idCardUrl: app.idCardUrl || '',
        profileComplete: true,
        createdAt: app.appliedAt
      } as Candidate);
      filteredVacanciesCandidateItems.push({ candidate: cand, application: app, job });
    });
  });

  if (loading) {
    return (
      <div className="bg-white p-12 rounded-2xl border border-slate-100 shadow-sm text-center space-y-3">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin mx-auto" />
        <p className="text-sm font-bold text-slate-700">Loading Vacancy & Candidate Dossiers...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="dossier_manager_root">
      
      {/* Top Header & System Master Actions Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl space-y-6 border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FolderArchive className="h-6 w-6 text-indigo-400" />
              <h2 className="text-xl font-black tracking-tight text-white">
                Vacancy-Arranged Candidate Dossiers & Bulk ZIP Exports
              </h2>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Browse, sort, and group candidate application dossiers by vacancy position. Export sealed <strong>.ZIP archives</strong> for individual vacancies or download all vacancy dossiers simultaneously.
            </p>
          </div>

          {/* Master Bulk ZIP & CSV Export Buttons */}
          <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              onClick={() => handleDownloadBulkZIP(allSystemCandidateItems, "ALL_SYSTEM_CANDIDATES")}
              disabled={isBulkExporting || allSystemCandidateItems.length === 0}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-black px-4 py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              title="Download sealed .ZIP archive containing every candidate dossier across all vacancies"
            >
              {isBulkExporting ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-900" />
              ) : (
                <FolderArchive className="h-4 w-4 text-slate-950" />
              )}
              <span>
                {isBulkExporting 
                  ? 'Compiling ZIP Folder...' 
                  : `Export ALL System Dossiers (${allSystemCandidateItems.length}) [.ZIP]`}
              </span>
            </button>

            <button
              onClick={() => handleDownloadCSV(allSystemCandidateItems, "ALL_VACANCY_CANDIDATES")}
              disabled={allSystemCandidateItems.length === 0}
              className="bg-sky-600 hover:bg-sky-500 text-white text-xs font-black px-4 py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 border border-sky-400/30"
              title="Download tabular CSV spreadsheet containing all candidate records and application details"
            >
              <FileText className="h-4 w-4 text-sky-200" />
              <span>Export CSV Summary (.CSV)</span>
            </button>

            {filteredJobs.length > 0 && selectedVacancyId !== 'all' && (
              <button
                onClick={() => handleDownloadBulkZIP(filteredVacanciesCandidateItems, `FILTERED_VACANCIES_${selectedVacancyId}`)}
                disabled={isBulkExporting || filteredVacanciesCandidateItems.length === 0}
                className="bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-black px-4 py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 border border-indigo-400/30"
              >
                <FolderArchive className="h-4 w-4 text-indigo-200" />
                <span>Export Selected Vacancy ZIP ({filteredVacanciesCandidateItems.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Progress Banner during Bulk ZIP export */}
        {isBulkExporting && (
          <div className="bg-indigo-900/80 border border-indigo-400/40 p-3.5 rounded-xl text-xs flex items-center gap-3 animate-pulse">
            <Loader2 className="h-5 w-5 text-indigo-300 animate-spin shrink-0" />
            <div>
              <p className="font-bold text-white">Creating Sealed ZIP Archive Package...</p>
              <p className="text-[11px] text-indigo-200">{bulkProgressText}</p>
            </div>
          </div>
        )}

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800 text-xs">
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 block text-[10px] font-semibold uppercase">Total Vacancies</span>
            <span className="text-lg font-black text-indigo-300">{jobs.length}</span>
          </div>
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 block text-[10px] font-semibold uppercase">Active Vacancies</span>
            <span className="text-lg font-black text-emerald-300">{vacanciesWithApplicantsCount}</span>
          </div>
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 block text-[10px] font-semibold uppercase">Submitted Applications</span>
            <span className="text-lg font-black text-amber-300">{totalApplicantsCount}</span>
          </div>
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 block text-[10px] font-semibold uppercase">Total Candidate Dossiers</span>
            <span className="text-lg font-black text-sky-300">{allSystemCandidateItems.length}</span>
          </div>
        </div>
      </div>

      {/* Filter & Sorting Controls Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate name, ID, or vacancy position..."
              className="w-full text-xs pl-9 pr-8 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/50 font-medium"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Vacancy Selector Dropdown */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-600 shrink-0">Filter Vacancy:</label>
            <select
              value={selectedVacancyId}
              onChange={(e) => setSelectedVacancyId(e.target.value)}
              className="text-xs px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-white font-semibold text-slate-800"
            >
              <option value="all">All Vacancies Holding Applications ({jobs.length})</option>
              {jobs.map(j => (
                <option key={j.id} value={j.id}>
                  {j.title} ({jobApplicationsMap.get(j.id)?.length || 0} applicants)
                </option>
              ))}
              {canViewUnapplied && (
                <option value="unapplied_pool">⭐ Unapplied Candidate Directory ({unappliedCandidates.length})</option>
              )}
            </select>
          </div>

          {/* Sort Vacancies Dropdown */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-600 shrink-0">Sort Vacancies By:</label>
            <select
              value={vacancySortBy}
              onChange={(e: any) => setVacancySortBy(e.target.value)}
              className="text-xs px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-white font-bold text-indigo-900"
            >
              <option value="applicants_desc">📊 Most Applicants First</option>
              <option value="title_asc">🔤 Title (A - Z)</option>
              <option value="department">🏢 Department</option>
              <option value="newest">📅 Recently Created</option>
            </select>
          </div>
        </div>

        {/* Vacancy Activity Filter Pills */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Vacancy Status:</span>
            <button
              onClick={() => setVacancyFilterMode('all')}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                vacancyFilterMode === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Vacancies ({jobs.length})
            </button>
            <button
              onClick={() => setVacancyFilterMode('with_applicants_only')}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                vacancyFilterMode === 'with_applicants_only'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              Holding Applicants ({vacanciesWithApplicantsCount})
            </button>
            <button
              onClick={() => setVacancyFilterMode('empty_only')}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                vacancyFilterMode === 'empty_only'
                  ? 'bg-slate-700 text-white'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              No Applicants Yet ({emptyVacanciesCount})
            </button>
          </div>

          <div className="text-[11px] text-slate-500 font-medium">
            Showing <strong className="text-slate-800">{filteredJobs.length}</strong> of {jobs.length} vacancy groups
          </div>
        </div>
      </div>

      {/* VACANCY GROUPS LIST */}
      <div className="space-y-6">
        
        {/* SECTION A: POSTED VACANCIES GROUPS */}
        {selectedVacancyId !== 'unapplied_pool' && filteredJobs.map((job) => {
          const rawApps = jobApplicationsMap.get(job.id) || [];
          
          // Filter applications if searchQuery exists
          const jobApps = rawApps.filter(app => {
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase();
            return (
              app.candidateName?.toLowerCase().includes(q) ||
              app.candidateEmail?.toLowerCase().includes(q) ||
              app.candidatePhone?.toLowerCase().includes(q) ||
              app.candidateIdCardNumber?.toLowerCase().includes(q)
            );
          });

          // Build list of candidate items for this job for bulk export
          const jobCandidateItems = rawApps.map(app => {
            const cand = candidateMap.get(app.candidateId) || {
              id: app.candidateId,
              name: app.candidateName,
              email: app.candidateEmail,
              phone: app.candidatePhone,
              idCardNumber: app.candidateIdCardNumber,
              profileComplete: true,
              createdAt: app.appliedAt
            };
            return { candidate: cand, application: app, job };
          });

          const isCollapsed = expandedVacancyIds[job.id] === false;

          return (
            <div 
              key={job.id} 
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all hover:border-slate-300"
            >
              {/* Vacancy Card Header */}
              <div className="bg-slate-900 text-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-indigo-500/20 text-indigo-300 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-indigo-400/30">
                      Vacancy Position
                    </span>
                    {job.department && (
                      <span className="bg-slate-800 text-slate-300 text-[10px] font-bold px-2 py-0.5 rounded-md">
                        {job.department}
                      </span>
                    )}
                    <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-emerald-400/30">
                      {rawApps.length} Applicants
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-indigo-400" />
                    <span>{job.title}</span>
                  </h3>
                  <p className="text-xs text-slate-400 flex items-center gap-2">
                    <span>Deadline: {job.deadline || 'Open'}</span>
                    <span>•</span>
                    <span>Job ID: {job.id}</span>
                  </p>
                </div>

                {/* Vacancy Action Buttons */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {/* Download All Dossiers for this specific Vacancy in ZIP */}
                  <button
                    onClick={() => handleDownloadBulkZIP(jobCandidateItems, job.title)}
                    disabled={isBulkExporting || rawApps.length === 0}
                    className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                    title="Download all candidate dossiers for this vacancy sealed in a .ZIP file"
                  >
                    <FolderArchive className="h-3.5 w-3.5" />
                    <span>Download Vacancy Dossiers (.ZIP)</span>
                  </button>

                  {/* Download CSV Summary for this specific Vacancy */}
                  <button
                    onClick={() => handleDownloadCSV(jobCandidateItems, job.title)}
                    disabled={rawApps.length === 0}
                    className="bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-3 py-2 rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                    title="Download candidate summary spreadsheet for this vacancy position (.CSV)"
                  >
                    <FileText className="h-3.5 w-3.5 text-sky-200" />
                    <span>Export CSV</span>
                  </button>

                  {/* Collapse / Expand Toggle Button */}
                  <button
                    onClick={() => toggleVacancyExpand(job.id)}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3 py-2 rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                  >
                    {isCollapsed ? (
                      <>
                        <ChevronDown className="h-4 w-4" />
                        <span>Show Candidates ({jobApps.length})</span>
                      </>
                    ) : (
                      <>
                        <ChevronUp className="h-4 w-4" />
                        <span>Hide</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Vacancy Applicants List */}
              {!isCollapsed && (
                <div className="p-4 sm:p-5 space-y-3 bg-slate-50/50">
                  {jobApps.length === 0 ? (
                    <div className="bg-white p-6 rounded-xl border border-dashed border-slate-200 text-center text-slate-400 text-xs">
                      No applications match the search criteria for this vacancy position.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {jobApps.map((app) => {
                        const cand: Candidate = candidateMap.get(app.candidateId) || ({
                          id: app.candidateId,
                          name: app.candidateName,
                          email: app.candidateEmail,
                          phone: app.candidatePhone || '',
                          idCardNumber: app.candidateIdCardNumber || '',
                          certificateUrl: '',
                          certificateName: '',
                          cvUrl: app.cvUrl || '',
                          idCardUrl: app.idCardUrl || '',
                          profileComplete: true,
                          createdAt: app.appliedAt,
                          passportPhotoUrl: app.passportPhotoUrl,
                          gender: app.gender
                        } as Candidate);

                        const isDownloading = downloadingPdfForId === app.id;

                        return (
                          <div 
                            key={app.id} 
                            className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between space-y-3 hover:border-indigo-300 transition-all"
                          >
                            <div className="space-y-2">
                              {/* Applicant Header */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  {cand.passportPhotoUrl ? (
                                    <img 
                                      src={cand.passportPhotoUrl} 
                                      alt={app.candidateName} 
                                      className="h-10 w-10 object-cover rounded-full border border-indigo-100 shadow-xs shrink-0"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="h-10 w-10 rounded-full bg-indigo-50 text-indigo-700 font-black text-sm flex items-center justify-center border border-indigo-100 shrink-0">
                                      {app.candidateName?.charAt(0) || 'C'}
                                    </div>
                                  )}
                                  <div>
                                    <h4 className="font-bold text-slate-800 text-xs line-clamp-1" title={app.candidateName}>
                                      {app.candidateName}
                                    </h4>
                                    <p className="text-[10px] text-slate-500 truncate" title={app.candidateEmail}>
                                      {app.candidateEmail}
                                    </p>
                                  </div>
                                </div>

                                <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                                  app.examPassed ? 'bg-emerald-100 text-emerald-800' :
                                  app.isScreenedOut ? 'bg-rose-100 text-rose-800' :
                                  'bg-blue-100 text-blue-800'
                                }`}>
                                  {app.examPassed ? '✓ Exam Passed' : app.isScreenedOut ? 'Screened Out' : 'Applied'}
                                </span>
                              </div>

                              {/* Candidate Meta Info */}
                              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-[11px] space-y-1 text-slate-600">
                                <p><strong>National ID:</strong> <span className="font-mono font-bold text-slate-800">{app.candidateIdCardNumber || cand.idCardNumber || 'N/A'}</span></p>
                                <p><strong>Phone:</strong> {app.candidatePhone || cand.phone || 'N/A'}</p>
                                <p><strong>Gender:</strong> {cand.gender || app.gender || 'Not specified'}</p>
                                <p><strong>Applied:</strong> {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : 'N/A'}</p>
                              </div>
                            </div>

                            {/* Candidate Action Buttons */}
                            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                              <button
                                onClick={() => handleDownloadSinglePDF(cand, app, job)}
                                disabled={isDownloading}
                                className="flex-1 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                {isDownloading ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                                ) : (
                                  <Download className="h-3.5 w-3.5 text-emerald-400" />
                                )}
                                <span>{isDownloading ? 'Generating...' : 'Download Dossier (PDF)'}</span>
                              </button>

                              <button
                                onClick={() => setPreviewCandidate({ candidate: cand, application: app, job })}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-lg transition-all cursor-pointer"
                                title="Quick View Candidate Dossier Details"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* SECTION B: UNAPPLIED CANDIDATE DIRECTORY (Allow Admin/Coordinator to download profile before applying!) */}
        {canViewUnapplied && (selectedVacancyId === 'all' || selectedVacancyId === 'unapplied_pool') && unappliedCandidates.length > 0 && (
          <div className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden">
            {/* Unapplied Pool Card Header */}
            <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 text-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="bg-amber-500/20 text-amber-300 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-amber-400/30">
                    General Talent Pool
                  </span>
                  <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {unappliedCandidates.length} Candidates
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Users className="h-5 w-5 text-amber-400" />
                  <span>Unapplied Registered Candidates Directory</span>
                </h3>
                <p className="text-xs text-amber-100/80">
                  Registered candidates in the platform who have completed or started their profiles but have not submitted applications to specific vacancies yet. Coordinators and Admins can view and download their complete profile dossiers prior to application submission.
                </p>
              </div>

              {/* Bulk Zip Download for Unapplied Candidates */}
              <div className="shrink-0">
                <button
                  onClick={() => {
                    const unappliedItems = unappliedCandidates.map(c => ({
                      candidate: c,
                      application: undefined,
                      job: { title: "General Talent Pool Candidate", department: "Unapplied Directory", companyId: "HireLink" } as unknown as Job
                    }));
                    handleDownloadBulkZIP(unappliedItems, "UNAPPLIED_REGISTERED_CANDIDATES");
                  }}
                  disabled={isBulkExporting}
                  className="bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-black px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <FolderArchive className="h-4 w-4" />
                  <span>Bulk Download Unapplied Pool (.ZIP)</span>
                </button>
              </div>
            </div>

            {/* Unapplied Candidates Grid */}
            <div className="p-4 sm:p-5 bg-amber-50/20">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {unappliedCandidates.map((cand) => {
                  const isDownloading = downloadingPdfForId === cand.id;

                  return (
                    <div 
                      key={cand.id} 
                      className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between space-y-3 hover:border-amber-300 transition-all"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            {cand.passportPhotoUrl ? (
                              <img 
                                src={cand.passportPhotoUrl} 
                                alt={cand.name} 
                                className="h-10 w-10 object-cover rounded-full border border-amber-100 shadow-xs shrink-0"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-800 font-black text-sm flex items-center justify-center border border-amber-200 shrink-0">
                                {cand.name?.charAt(0) || 'U'}
                              </div>
                            )}
                            <div>
                              <h4 className="font-bold text-slate-800 text-xs line-clamp-1" title={cand.name}>
                                {cand.name || 'Registered Candidate'}
                              </h4>
                              <p className="text-[10px] text-slate-500 truncate" title={cand.email}>
                                {cand.email}
                              </p>
                            </div>
                          </div>

                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                            cand.profileComplete ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {cand.profileComplete ? 'Profile Complete' : 'Incomplete Profile'}
                          </span>
                        </div>

                        {/* Candidate Details */}
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-[11px] space-y-1 text-slate-600">
                          <p><strong>National ID:</strong> <span className="font-mono font-bold text-slate-800">{cand.idCardNumber || 'Not provided'}</span></p>
                          <p><strong>Phone:</strong> {cand.phone || 'Not provided'}</p>
                          <p><strong>Gender:</strong> {cand.gender || 'Not specified'}</p>
                          <p><strong>Registered:</strong> {cand.createdAt ? new Date(cand.createdAt).toLocaleDateString() : 'N/A'}</p>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => handleDownloadSinglePDF(cand)}
                          disabled={isDownloading}
                          className="flex-1 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isDownloading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                          ) : (
                            <Download className="h-3.5 w-3.5 text-amber-400" />
                          )}
                          <span>{isDownloading ? 'Generating...' : 'Download Dossier (PDF)'}</span>
                        </button>

                        <button
                          onClick={() => setPreviewCandidate({ candidate: cand })}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-lg transition-all cursor-pointer"
                          title="Quick View Candidate Dossier Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* QUICK VIEW DOSSIER MODAL */}
      {previewCandidate && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                {previewCandidate.candidate.passportPhotoUrl ? (
                  <img 
                    src={previewCandidate.candidate.passportPhotoUrl} 
                    alt={previewCandidate.candidate.name} 
                    className="h-12 w-12 object-cover rounded-full border-2 border-indigo-100 shadow-xs"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-indigo-100 text-indigo-800 font-black text-lg flex items-center justify-center border border-indigo-200">
                    {previewCandidate.candidate.name?.charAt(0) || 'C'}
                  </div>
                )}
                <div>
                  <h3 className="text-base font-bold text-slate-900">{previewCandidate.candidate.name}</h3>
                  <p className="text-xs text-slate-500">{previewCandidate.candidate.email} • {previewCandidate.candidate.phone}</p>
                </div>
              </div>

              <button 
                onClick={() => setPreviewCandidate(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="space-y-4 text-xs">
              {/* Submitted Application Documents & Evaluation Cards */}
              {previewCandidate.application && (
                <div className="bg-indigo-50/60 dark:bg-indigo-950/30 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/50 space-y-3">
                  <p className="text-xs font-black text-indigo-950 dark:text-indigo-200 uppercase tracking-wider flex items-center gap-1.5">
                    <FileCheck className="h-4 w-4 text-indigo-600" />
                    Submitted Candidate Documents & Evaluation Records
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {/* 1. Psychometric Test Results */}
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 dark:text-slate-200">🧠 Psychometric Assessment</span>
                        <span className="font-black text-emerald-600 text-xs">
                          {previewCandidate.application?.psychometricScore !== undefined ? `${previewCandidate.application.psychometricScore}/100 Marks` : 'N/A'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500">
                        Status: {previewCandidate.application?.psychometricPassed ? '✓ Passed Requirement' : 'Pending / Not Passed'}
                      </p>
                      {previewCandidate.application?.psychometricCategoryScores && previewCandidate.application.psychometricCategoryScores.length > 0 && (
                        <div className="space-y-1 pt-1 border-t border-slate-100 text-[10px]">
                          {previewCandidate.application.psychometricCategoryScores.map((cs, idx) => (
                            <div key={idx} className="flex justify-between text-slate-600">
                              <span className="truncate max-w-[140px]">{cs.category}:</span>
                              <span className="font-bold">{cs.earnedMarks}/{cs.maxMarks} ({cs.percentage}%)</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => generatePsychometricReportPDF(previewCandidate.application, previewCandidate.job, previewCandidate.candidate)}
                        className="w-full mt-2 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        <span>Download Psychometric Report (PDF)</span>
                      </button>
                    </div>

                    {/* 2. Application / Motivation Letter */}
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 dark:text-slate-200">✉️ Application / Motivation Letter</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {previewCandidate.application?.motivationLetterSubmittedAt ? 'Submitted' : 'Pending'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate" title={previewCandidate.application?.motivationLetterRecipient || previewCandidate.job?.motivationLetterRecipient}>
                        To: {previewCandidate.application?.motivationLetterRecipient || previewCandidate.job?.motivationLetterRecipient || 'Hiring Directorate'}
                      </p>
                      {previewCandidate.application?.motivationLetterText && (
                        <p className="text-[10px] text-slate-600 italic line-clamp-2 bg-slate-50 p-1.5 rounded border border-slate-100">
                          "{previewCandidate.application.motivationLetterText}"
                        </p>
                      )}
                      <div className="flex gap-1 pt-1">
                        {previewCandidate.application?.motivationLetterText && (
                          <button
                            type="button"
                            onClick={() => generateMotivationLetterPDF(previewCandidate.application, previewCandidate.job, previewCandidate.candidate)}
                            className="flex-1 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Download className="h-3 w-3" />
                            <span>Download Letter PDF</span>
                          </button>
                        )}
                        {previewCandidate.application?.motivationLetterUrl && (
                          <a
                            href={previewCandidate.application.motivationLetterUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1"
                          >
                            <Eye className="h-3 w-3" />
                            <span>View Attachment</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* 3. Curriculum Vitae (CV) */}
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 dark:text-slate-200">📄 Curriculum Vitae (CV)</span>
                      </div>
                      <p className="text-[10px] text-slate-500">Official candidate CV on file</p>
                      {(previewCandidate.candidate?.cvUrl || previewCandidate.application?.cvUrl) ? (
                        <a
                          href={previewCandidate.candidate?.cvUrl || previewCandidate.application?.cvUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full mt-2 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1"
                        >
                          <Download className="h-3 w-3" />
                          <span>View / Download CV File</span>
                        </a>
                      ) : (
                        <p className="text-[10px] text-slate-400 italic">No CV file attached</p>
                      )}
                    </div>

                    {/* 4. Certificate Record */}
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 dark:text-slate-200">🎓 Required Certificate</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${previewCandidate.application?.certificateMatch ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {previewCandidate.application?.certificateMatch ? 'Matched' : 'Pending Check'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate">{previewCandidate.job?.requiredCertificate || 'Standard Qualification'}</p>
                      {(previewCandidate.candidate?.certificateUrl || previewCandidate.application?.certificateUrl) ? (
                        <a
                          href={previewCandidate.candidate?.certificateUrl || previewCandidate.application?.certificateUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full mt-2 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1"
                        >
                          <Download className="h-3 w-3" />
                          <span>View Certificate File</span>
                        </a>
                      ) : (
                        <p className="text-[10px] text-slate-400 italic">No certificate attachment</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                <p className="text-indigo-600 font-bold uppercase tracking-wider text-[10px]">Candidate Profile Snapshot</p>
                <div className="grid grid-cols-2 gap-2 text-slate-700">
                  <p><strong>National ID Card:</strong> <span className="font-mono font-bold text-slate-900">{previewCandidate.candidate.idCardNumber || 'N/A'}</span></p>
                  <p><strong>Gender:</strong> {previewCandidate.candidate.gender || 'Not specified'}</p>
                  <p><strong>Date of Birth:</strong> {previewCandidate.candidate.dob || 'N/A'}</p>
                  <p><strong>Marital Status:</strong> {previewCandidate.candidate.maritalStatus || 'Single'}</p>
                  <p className="col-span-2"><strong>Hobbies:</strong> {previewCandidate.candidate.hobbies || 'N/A'}</p>
                  <p className="col-span-2"><strong>Parents / Family:</strong> {previewCandidate.candidate.parentsInfo || 'N/A'}</p>
                </div>
              </div>

              {previewCandidate.candidate.bio && (
                <div className="space-y-1">
                  <p className="font-bold text-slate-800">Professional Summary / Bio:</p>
                  <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 italic">
                    "{previewCandidate.candidate.bio}"
                  </p>
                </div>
              )}

              {/* Education list */}
              {previewCandidate.candidate.educations && previewCandidate.candidate.educations.length > 0 && (
                <div className="space-y-2">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-indigo-600" />
                    <span>Education History ({previewCandidate.candidate.educations.length}):</span>
                  </p>
                  <div className="space-y-1.5">
                    {previewCandidate.candidate.educations.map((edu, idx) => (
                      <div key={idx} className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <p className="font-bold text-slate-800">{edu.degree} in {edu.field}</p>
                        <p className="text-slate-500">{edu.institution} ({edu.startYear} - {edu.endYear || 'Present'})</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* References list */}
              {previewCandidate.candidate.references && previewCandidate.candidate.references.length > 0 && (
                <div className="space-y-2">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                    <span>Character References ({previewCandidate.candidate.references.length}):</span>
                  </p>
                  <div className="space-y-1.5">
                    {previewCandidate.candidate.references.map((ref, idx) => (
                      <div key={idx} className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <p className="font-bold text-slate-800">{ref.name} ({ref.title} at {ref.organization})</p>
                        <p className="text-slate-500">Email: {ref.email} • Phone: {ref.phone}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                onClick={() => setPreviewCandidate(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                Close Preview
              </button>
              <button
                onClick={() => {
                  handleDownloadSinglePDF(previewCandidate.candidate, previewCandidate.application, previewCandidate.job);
                  setPreviewCandidate(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Download className="h-4 w-4 text-emerald-400" />
                <span>Download Executive Dossier PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
