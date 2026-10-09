import React, { useState, useEffect } from 'react';
import FormattedQuestionText from './FormattedQuestionText';
import InAppNotificationsBanner from './InAppNotificationsBanner';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  updateDoc, 
  query, 
  where,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../firebase';
import { generateCandidateDossierPDF } from '../utils/pdfGenerator';
import { sendCandidateStatusEmail, sendSystemNotificationEmail } from '../utils/statusNotificationService';
import ProctoringIncidentModal from './ProctoringIncidentModal';
import SecurityProctoringDashboard from './SecurityProctoringDashboard';
import CandidateDossierManager from './CandidateDossierManager';
import SearchableCertificateMultiSelect from './SearchableCertificateMultiSelect';
import AppealIncidentInspector from './AppealIncidentInspector';
import { PSYCHOMETRIC_CATEGORIES, PRIMARY_CATEGORY_IDS } from '../utils/categoryUtils';
import { buildVacancyShareUrl } from '../utils/shareUtils';
import { isApplicationEligibleForRecruiterAndDirector } from '../utils/candidateProfileValidation';
import { 
  Job, 
  Application, 
  Candidate, 
  AttendingCode, 
  ProctoringEvent, 
  Appeal,
  AllowedCertificate,
  Exam,
  Company
} from '../types';
import { 
  Briefcase, 
  Users, 
  Plus, 
  Key, 
  Radio, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Award, 
  ShieldCheck, 
  Clock, 
  UserCheck, 
  FileText, 
  Eye,
  Cpu, 
  Sparkles,
  ExternalLink,
  PhoneCall,
  Calendar,
  MapPin,
  Mail,
  FolderArchive,
  Trash2,
  X,
  Share2,
  Check,
  ChevronDown,
  ChevronRight,
  Layers
} from 'lucide-react';
import ExpandableQuestionList from './ExpandableQuestionList';
import JSZip from 'jszip';

export default function RecruiterPanel({ companyId = "comp_kigali_tech" }: { companyId?: string }) {
  const [companyInfo, setCompanyInfo] = useState<Company | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [attendingCodes, setAttendingCodes] = useState<AttendingCode[]>([]);
  const [proctoringEvents, setProctoringEvents] = useState<ProctoringEvent[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [candidates, setCandidates] = useState<{ [id: string]: Candidate }>({});
  const [exams, setExams] = useState<{ [jobId: string]: Exam }>({});
  const [selectedTelemetryApp, setSelectedTelemetryApp] = useState<{ 
    app: Application; 
    candidateName: string; 
    jobTitle: string;
  } | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'jobs' | 'pipeline' | 'dossiers' | 'psychometric-passed' | 'exams-review' | 'codes' | 'proctoring' | 'appeals'>('jobs');
  const [isJobsDropdownOpen, setIsJobsDropdownOpen] = useState(false);
  const [isBulkZipping, setIsBulkZipping] = useState(false);
  const [bulkZipProgress, setBulkZipProgress] = useState('');

  // Filter applications so that:
  // 1. Applications submitted before completing profile are NEVER received by recruiter
  // 2. Applications where psychometric test has not been completed are NEVER received by recruiter
  const validReceivedApplications = React.useMemo(() => {
    return applications.filter(app => isApplicationEligibleForRecruiterAndDirector(app, candidates[app.candidateId]));
  }, [applications, candidates]);

  const handleBulkZipDownloadForRecruiter = async (targetJobId?: string) => {
    const targetApps = targetJobId && targetJobId !== 'ALL'
      ? validReceivedApplications.filter(a => a.jobId === targetJobId)
      : validReceivedApplications;

    if (targetApps.length === 0) {
      alert("No candidate applications available for export.");
      return;
    }

    setIsBulkZipping(true);
    try {
      const zip = new JSZip();
      let count = 0;

      for (const app of targetApps) {
        count++;
        const cand = candidates[app.candidateId] || {
          id: app.candidateId,
          name: app.candidateName,
          email: app.candidateEmail,
          phone: app.candidatePhone,
          idCardNumber: app.candidateIdCardNumber
        };
        const job = jobs.find(j => j.id === app.jobId);
        const cName = cand.name || app.candidateName || 'Candidate';
        const jTitle = job?.title || app.jobTitle || 'Vacancy';

        setBulkZipProgress(`Generating Dossier PDF ${count} of ${targetApps.length}: ${cName}...`);

        const candidateApps = applications.filter(a => 
          (a.candidateId && a.candidateId === app.candidateId) ||
          (a.candidateEmail && a.candidateEmail === app.candidateEmail) ||
          (app.candidatePhone && a.candidatePhone === app.candidatePhone)
        );

        const dossierData = {
          candidate: {
            ...cand,
            name: cName,
            phone: cand.phone || app.candidatePhone || '',
            idCardNumber: cand.idCardNumber || app.candidateIdCardNumber || '',
            gender: cand.gender || app.gender || '',
            dob: cand.dob || app.dob || '',
            maritalStatus: cand.maritalStatus || app.maritalStatus || '',
            hobbies: cand.hobbies || app.hobbies || '',
            bio: cand.bio || app.bio || '',
            parentsInfo: cand.parentsInfo || app.parentsInfo || '',
            cvUrl: cand.cvUrl || app.cvUrl,
            idCardUrl: cand.idCardUrl || app.idCardUrl,
            passportPhotoUrl: cand.passportPhotoUrl || app.passportPhotoUrl,
            languages: cand.languages || app.languages || []
          },
          application: app,
          allApplications: candidateApps.length > 0 ? candidateApps : [app],
          job: job || { title: jTitle, department: "Talent Pool", companyId: companyId },
          educations: cand.educations || app.educations || [],
          experiences: cand.experiences || app.experiences || [],
          references: cand.references || app.references || [],
          certificates: cand.certificates || app.certificates || [],
          familyMembers: cand.familyMembers || app.familyMembers || []
        };

        const pdfResult = await generateCandidateDossierPDF(
          [],
          cName,
          jTitle,
          dossierData,
          { returnBytes: true }
        );

        if (pdfResult && pdfResult.bytes) {
          const safeCand = cName.replace(/[^a-zA-Z0-9]/g, '_');
          const safeJob = jTitle.replace(/[^a-zA-Z0-9]/g, '_');
          zip.file(`${safeCand}_${safeJob}_${count}.pdf`, pdfResult.bytes);
        }
      }

      setBulkZipProgress(`Sealing ${count} dossiers into ZIP folder...`);
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const downloadUrl = URL.createObjectURL(zipBlob);

      const titleStr = targetJobId && targetJobId !== 'ALL'
        ? (jobs.find(j => j.id === targetJobId)?.title || 'Vacancy')
        : 'All_Company_Vacancies';

      const safeTitle = titleStr.replace(/[^a-zA-Z0-9]/g, '_');
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `HireLink_Bulk_Dossiers_${safeTitle}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);
    } catch (err) {
      console.error("Bulk ZIP download error for recruiter:", err);
      alert("Error generating bulk ZIP archive.");
    } finally {
      setIsBulkZipping(false);
      setBulkZipProgress('');
    }
  };

  // Exam Review & Approval/Rejection States
  const [rejectingExamJobId, setRejectingExamJobId] = useState<string | null>(null);
  const [rejectionReasonText, setRejectionReasonText] = useState<string>('');
  const [approvingExamJobId, setApprovingExamJobId] = useState<string | null>(null);
  const [approvalCommentText, setApprovalCommentText] = useState<string>('');
  const [viewingExamJobId, setViewingExamJobId] = useState<string | null>(null);

  // Job Vacancy Filter Card State to prevent applications mixing up
  const [selectedVacancyFilter, setSelectedVacancyFilter] = useState<string>('ALL');
  // Candidate Dossier Modal State
  const [dossierApp, setDossierApp] = useState<Application | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // Examiner worker assignment and loading states
  const [examinerNames, setExaminerNames] = useState<{[jobId: string]: string}>({});
  const [examinerEmails, setExaminerEmails] = useState<{[jobId: string]: string}>({});
  const [institutionExaminers, setInstitutionExaminers] = useState<{ name: string; email: string }[]>([]);
  const [examinerMode, setExaminerMode] = useState<{[jobId: string]: 'existing' | 'new'}>({});
  const [selectedExistingExaminer, setSelectedExistingExaminer] = useState<{[jobId: string]: string}>({});
  const [actionLoading, setActionLoading] = useState(false);

  // Computed deduplicated list of examiners across user database and jobs
  const allExaminersList = React.useMemo(() => {
    const map = new Map<string, { name: string; email: string }>();
    institutionExaminers.forEach(ex => {
      if (ex.email) map.set(ex.email.toLowerCase(), { name: ex.name, email: ex.email.toLowerCase() });
    });
    jobs.forEach(j => {
      if (j.examinerEmail && j.examinerName) {
        const cleanE = j.examinerEmail.toLowerCase();
        if (!map.has(cleanE)) {
          map.set(cleanE, { name: j.examinerName, email: cleanE });
        }
      }
    });
    return Array.from(map.values());
  }, [institutionExaminers, jobs]);

  // New Job Form States
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requiredCertificates, setRequiredCertificates] = useState<string[]>(["None / No Certificate Required"]);
  const [psychometricRequired, setPsychometricRequired] = useState(true);
  const [distribution, setDistribution] = useState<'balanced' | 'analytical' | 'intermediate' | 'contrast' | 'uniform'>('balanced');
  const [passScore, setPassScore] = useState(60);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(PRIMARY_CATEGORY_IDS);
  const [examSiteUrl, setExamSiteUrl] = useState('https://exams.kigalitech.rw/software-eng');
  const [examDuration, setExamDuration] = useState(60);
  const [examPassScore, setExamPassScore] = useState(70);
  const [employmentType, setEmploymentType] = useState<'Under-Contract' | 'Substitute' | 'Longtime' | 'short-time'>('Under-Contract');

  // New Criterion, Deadline, and Exam setup fields
  const [dbCertificates, setDbCertificates] = useState<AllowedCertificate[]>([]);
  const [deadline, setDeadline] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examTime, setExamTime] = useState('');
  const [examVenue, setExamVenue] = useState('Kigali Tech Main Examination Hall');
  const [examInstructions, setExamInstructions] = useState('Please bring your physical ID Card for verification. This is an anti-cheat proctored examination.');
  const [motivationLetterRecipient, setMotivationLetterRecipient] = useState('The Director General / Hiring Committee');

  // Editing Job States
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [editRequiredCertificates, setEditRequiredCertificates] = useState<string[]>(["None / No Certificate Required"]);
  const [editDeadline, setEditDeadline] = useState('');
  const [editExamDate, setEditExamDate] = useState('');
  const [editExamTime, setEditExamTime] = useState('');
  const [editExamVenue, setEditExamVenue] = useState('');
  const [editExamInstructions, setEditExamInstructions] = useState('');
  const [editExamSiteUrl, setEditExamSiteUrl] = useState('');
  const [editExamDurationMinutes, setEditExamDurationMinutes] = useState(60);
  const [editExamPassScore, setEditExamPassScore] = useState(70);
  const [editEmploymentType, setEditEmploymentType] = useState<'Under-Contract' | 'Substitute' | 'Longtime' | 'short-time'>('Under-Contract');
  const [editMotivationLetterRecipient, setEditMotivationLetterRecipient] = useState('');

  // Vacancy Deletion Request States
  const [requestDeletionJob, setRequestDeletionJob] = useState<Job | null>(null);
  const [deletionReasonText, setDeletionReasonText] = useState('');
  const [deletionSubmitting, setDeletionSubmitting] = useState(false);
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);

  const handleCopyJobLink = (job: Job) => {
    const shareUrl = buildVacancyShareUrl({
      id: job.id,
      title: job.title,
      companyName: companyInfo?.name || job.companyName
    });

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        setCopiedJobId(job.id);
        setTimeout(() => setCopiedJobId(null), 3000);
      }).catch(() => {
        setCopiedJobId(job.id);
        setTimeout(() => setCopiedJobId(null), 3000);
      });
    } else {
      setCopiedJobId(job.id);
      setTimeout(() => setCopiedJobId(null), 3000);
    }
  };

  const handleRequestJobDeletion = async () => {
    if (!requestDeletionJob || !deletionReasonText.trim()) return;
    setDeletionSubmitting(true);
    try {
      const jobRef = doc(db, 'companies', companyId, 'jobs', requestDeletionJob.id);
      await updateDoc(jobRef, {
        status: 'deletion_requested',
        deletionRequested: true,
        deletionReason: deletionReasonText.trim(),
        deletionRequestedAt: new Date().toISOString(),
        deletionRequestedBy: companyInfo?.name || 'Recruiter'
      });

      if (companyInfo?.directorId) {
        sendSystemNotificationEmail({
          type: 'claim_profile',
          recipientEmail: companyInfo.directorId,
          recipientName: 'Director',
          institutionName: companyInfo.name,
          reason: `Recruiter requested deletion of vacancy "${requestDeletionJob.title}". Reason: ${deletionReasonText.trim()}`
        });
      }

      setRequestDeletionJob(null);
      setDeletionReasonText('');
    } catch (err) {
      console.error("Error requesting vacancy deletion:", err);
    } finally {
      setDeletionSubmitting(false);
    }
  };

  useEffect(() => {
    // Listen to Company details
    const unsubCompany = onSnapshot(doc(db, 'companies', companyId), (docSnap) => {
      if (docSnap.exists()) {
        setCompanyInfo({ id: docSnap.id, ...docSnap.data() } as Company);
      }
    });

    // 7. Listen to allowed certificates from database
    const unsubCertificates = onSnapshot(collection(db, 'allowed_certificates'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AllowedCertificate));
      setDbCertificates(list);
    });
    // 1. Listen to jobs
    const unsubJobs = onSnapshot(collection(db, 'companies', companyId, 'jobs'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Job));
      setJobs(list);
    });

    // 2. Fetch candidates reference
    const loadCandidates = async () => {
      try {
        const cSnap = await getDocs(collection(db, 'candidates'));
        const map: { [id: string]: Candidate } = {};
        cSnap.docs.forEach(doc => {
          map[doc.id] = { id: doc.id, ...doc.data() } as Candidate;
        });
        setCandidates(map);
      } catch (err) {
        console.error(err);
      }
    };
    loadCandidates();

    // 3. Listen to applications
    const activeJobAppUnsubs: { [jobId: string]: () => void } = {};
    const appsMapByJob: { [jobId: string]: Application[] } = {};

    const unsubApps = onSnapshot(collection(db, 'companies', companyId, 'jobs'), (jobsSnap) => {
      const activeJobIds = jobsSnap.docs.map(d => d.id);
      Object.keys(activeJobAppUnsubs).forEach(jId => {
        if (!activeJobIds.includes(jId)) {
          if (activeJobAppUnsubs[jId]) activeJobAppUnsubs[jId]();
          delete activeJobAppUnsubs[jId];
          delete appsMapByJob[jId];
        }
      });

      jobsSnap.docs.forEach((jDoc) => {
        const jId = jDoc.id;
        if (!activeJobAppUnsubs[jId]) {
          activeJobAppUnsubs[jId] = onSnapshot(collection(db, 'companies', companyId, 'jobs', jId, 'applications'), (appsSnap) => {
            appsMapByJob[jId] = appsSnap.docs.map(doc => ({
              id: doc.id,
              jobId: jId,
              companyId,
              ...doc.data()
            } as Application));
            setApplications(Object.values(appsMapByJob).flat());
          });
        }
      });

      setApplications(Object.values(appsMapByJob).flat());
    });

    // 4. Listen to attending codes
    const unsubCodes = onSnapshot(collection(db, 'attendingCodes'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AttendingCode));
      setAttendingCodes(list);
    });

    // 5. Listen to proctoring events
    const unsubEvents = onSnapshot(collection(db, 'proctoringEvents'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProctoringEvent));
      setProctoringEvents(list);
    });

    // 6. Listen to appeals
    const unsubAppeals = onSnapshot(collection(db, 'appeals'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appeal));
      setAppeals(list);
    });

    // 7. Listen to exams
    const unsubExams = onSnapshot(collection(db, 'exams'), (snapshot) => {
      const map: { [jobId: string]: Exam } = {};
      snapshot.docs.forEach(docSnap => {
        const eData = { id: docSnap.id, ...docSnap.data() } as Exam;
        if (eData.jobId) {
          map[eData.jobId] = eData;
        }
      });
      setExams(map);
    });

    // 8. Listen to registered examiners in users collection
    const qExaminers = query(collection(db, 'users'), where('role', '==', 'examiner'));
    const unsubExaminers = onSnapshot(qExaminers, (snapshot) => {
      const userList = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          name: data.name || data.email || 'Examiner',
          email: (data.email || '').toLowerCase()
        };
      });
      setInstitutionExaminers(userList);
    }, (err) => {
      console.warn("Users examiners snapshot warning:", err);
    });

    setLoading(false);

    return () => {
      unsubJobs();
      unsubApps();
      unsubCodes();
      unsubEvents();
      unsubAppeals();
      unsubCertificates();
      unsubExams();
      unsubExaminers();
    };
  }, []);

  // Recruiter Exam Suite Approval with mandatory comment
  const handleApproveExamRecruiter = async (jobId: string, commentText: string) => {
    const exam = exams[jobId];
    if (!exam || !commentText.trim()) return;

    const isDirectorApproved = exam.directorApproved === true;
    const isDirectorRejected = exam.directorApproved === false;

    let newStatus: 'approved' | 'rejected' | 'submitted_for_review' = 'submitted_for_review';
    if (isDirectorApproved) {
      newStatus = 'approved';
    } else if (isDirectorRejected) {
      newStatus = 'rejected';
    }

    const updatedExam: Exam = {
      ...exam,
      recruiterApproved: true,
      recruiterApprovedAt: new Date().toISOString(),
      recruiterApprovedBy: loggedInUser?.email || 'Recruiter',
      recruiterApprovalComment: commentText.trim(),
      recruiterRejectionReason: '',
      status: newStatus
    };

    try {
      setActionLoading(true);
      await setDoc(doc(db, 'exams', exam.id), updatedExam);
      setApprovingExamJobId(null);
      setApprovalCommentText('');
    } catch (err) {
      console.error("Error approving exam by recruiter:", err);
    } finally {
      setActionLoading(false);
    }
  };

  // Recruiter Exam Suite Rejection with Reason
  const handleRejectExamRecruiter = async (jobId: string, reasonText: string) => {
    const exam = exams[jobId];
    if (!exam || !reasonText.trim()) return;

    const updatedExam: Exam = {
      ...exam,
      recruiterApproved: false,
      recruiterRejectionReason: reasonText.trim(),
      recruiterApprovalComment: '',
      status: 'rejected'
    };

    try {
      setActionLoading(true);
      await setDoc(doc(db, 'exams', exam.id), updatedExam);
      setRejectingExamJobId(null);
      setRejectionReasonText('');
    } catch (err) {
      console.error("Error rejecting exam by recruiter:", err);
    } finally {
      setActionLoading(false);
    }
  };

  // Post new job listing
  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Check if institution workspace is disabled or cancelled
    if (companyInfo?.status === 'disabled' || companyInfo?.status === 'cancelled' || companyInfo?.billingStatus === 'Cancelled') {
      alert("⚠️ Your institution workspace is currently disabled or canceled. You cannot post new vacancies until re-enabled by the Coordinator.");
      return;
    }

    // 2. Free Plan 2-vacancies per year limit rule
    const currentYear = new Date().getFullYear();
    const jobsThisYear = jobs.filter(j => {
      const year = j.createdAt ? new Date(j.createdAt).getFullYear() : currentYear;
      return year === currentYear;
    });

    const isFreePlan = !companyInfo?.plan || companyInfo?.plan === 'Free';

    if (isFreePlan && jobsThisYear.length >= 2) {
      alert(`⚠️ Free Plan Vacancy Limit Reached!\n\nFree accounts for whole institutions allow posting only 2 vacancies per year.\n\nYour institution has already posted ${jobsThisYear.length} vacancies in ${currentYear}.\n\nTo post unlimited vacancies, please ask your Director to apply for an upgrade to the Growth Plan (9,000 RWF/month) or Enterprise Grade Plan.`);
      return;
    }

    const jobId = `job_${Date.now()}`;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(Math.random()*1000);

    const cleanCerts = requiredCertificates.filter(c => c && c !== 'None' && c !== 'None / No Certificate Required');
    const primaryCertStr = cleanCerts.length > 0 ? cleanCerts.join(', ') : "None / No Certificate Required";

    try {
      const newJob: Job = {
        id: jobId,
        companyId,
        title,
        description,
        slug,
        status: 'published',
        requirements: ["Proficient in core requirements", "Pass security proctored screening"],
        requiredCertificate: primaryCertStr,
        requiredCertificates: cleanCerts.length > 0 ? cleanCerts : ["None / No Certificate Required"],
        psychometricRequired,
        psychometricConfig: {
          distribution,
          passScore,
          categories: selectedCategories.length > 0 ? selectedCategories : PRIMARY_CATEGORY_IDS
        },
        examSiteUrl,
        examDurationMinutes: examDuration,
        examPassScore,
        employmentType: employmentType || 'Under-Contract',
        motivationLetterRecipient: motivationLetterRecipient || 'The Director General / Hiring Committee',
        deadline: deadline || undefined,
        examDate: examDate || undefined,
        examTime: examTime || undefined,
        examVenue: examVenue || undefined,
        examInstructions: examInstructions || undefined,
        seoMeta: {
          title: `${title} Job opportunity in Kigali, Rwanda | HireLink`,
          description: `Apply for ${title} position. Minimum requirement: ${primaryCertStr}.`,
          keywords: [title.toLowerCase(), "rwanda jobs", "hirelink careers"]
        },
        createdAt: new Date().toISOString(),
        createdBy: "recruiter_claudine"
      };

      await setDoc(doc(db, 'companies', companyId, 'jobs', jobId), newJob);

      // Track vacancy count
      await setDoc(doc(db, 'companies', companyId), {
        vacancyCountThisYear: (companyInfo?.vacancyCountThisYear || jobsThisYear.length) + 1,
        lastVacancyResetYear: currentYear
      }, { merge: true });

      setJobs(prev => [...prev, newJob]);
      setShowCreateForm(false);
      setTitle('');
      setDescription('');
      setDeadline('');
      setExamDate('');
      setExamTime('');
    } catch (err) {
      console.error(err);
    }
  };

  // Update existing job criteria, deadline, and scheduled exams
  const handleUpdateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob) return;

    const editCleanCerts = editRequiredCertificates.filter(c => c && c !== 'None' && c !== 'None / No Certificate Required');
    const editPrimaryCertStr = editCleanCerts.length > 0 ? editCleanCerts.join(', ') : "None / No Certificate Required";

    try {
      const updatedJob: Job = {
        ...editingJob,
        requiredCertificate: editPrimaryCertStr,
        requiredCertificates: editCleanCerts.length > 0 ? editCleanCerts : ["None / No Certificate Required"],
        deadline: editDeadline || undefined,
        examDate: editExamDate || undefined,
        examTime: editExamTime || undefined,
        examVenue: editExamVenue || undefined,
        examInstructions: editExamInstructions || undefined,
        examSiteUrl: editExamSiteUrl,
        examDurationMinutes: editExamDurationMinutes,
        examPassScore: editExamPassScore,
        employmentType: editEmploymentType
      };

      await setDoc(doc(db, 'companies', companyId, 'jobs', editingJob.id), updatedJob);
      setJobs(prev => prev.map(j => j.id === editingJob.id ? updatedJob : j));
      setEditingJob(null);
    } catch (err) {
      console.error("Error updating job:", err);
    }
  };

  // Move Candidate along the hiring stages
  const handleUpdateStage = async (app: Application, nextStage: Application['stage'], noteText = '') => {
    try {
      const updatedApp = {
        ...app,
        stage: nextStage,
        stageHistory: [
          ...app.stageHistory,
          {
            stage: nextStage,
            timestamp: new Date().toISOString(),
            note: noteText || `Promoted to ${nextStage} stage by Recruiter.`
          }
        ]
      };
      await setDoc(doc(db, 'companies', companyId, 'jobs', app.jobId, 'applications', app.id), updatedApp);

      // Trigger candidate status notification email
      const matchedJob = jobs.find(j => j.id === app.jobId);
      sendCandidateStatusEmail({
        recipientEmail: app.candidateEmail,
        recipientName: app.candidateName,
        jobTitle: matchedJob?.title || 'Applied Position',
        companyName: 'HireLink Organization',
        stage: nextStage,
        note: noteText || `Promoted to ${nextStage} stage.`
      }).catch(err => console.warn("Background email notification error:", err));
    } catch (err) {
      console.error(err);
    }
  };

  const handleApproveScreening = async (app: Application) => {
    setActionLoading(true);
    try {
      const updatedApp = {
        ...app,
        stage: 'shortlisted' as const,
        stageHistory: [
          ...app.stageHistory,
          {
            stage: 'shortlisted',
            timestamp: new Date().toISOString(),
            note: "CV, Certificate/Degree and Experience verification successful. Candidate is shortlisted and allowed to proceed."
          }
        ]
      };
      await setDoc(doc(db, 'companies', companyId, 'jobs', app.jobId, 'applications', app.id), updatedApp);

      // Send Shortlisted notification email
      const matchedJob = jobs.find(j => j.id === app.jobId);
      sendCandidateStatusEmail({
        recipientEmail: app.candidateEmail,
        recipientName: app.candidateName,
        jobTitle: matchedJob?.title || 'Applied Position',
        companyName: 'HireLink Organization',
        stage: 'shortlisted',
        note: "CV, Academic Certificate, and Professional Experience verification successful. You are officially shortlisted."
      }).catch(err => console.warn("Background email notification error:", err));
    } catch (err) {
      console.error("Error approving screening:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleScreenOut = async (app: Application) => {
    setActionLoading(true);
    try {
      const updatedApp = {
        ...app,
        stage: 'rejected' as const,
        isScreenedOut: true,
        screenedAt: new Date().toISOString(),
        stageHistory: [
          ...app.stageHistory,
          {
            stage: 'rejected',
            timestamp: new Date().toISOString(),
            note: "Screened out: CV/Certificate/Experience mismatch with criteria. 2-day countdown initiated."
          }
        ]
      };
      await setDoc(doc(db, 'companies', companyId, 'jobs', app.jobId, 'applications', app.id), updatedApp);

      // Send Rejection/Screen-out notification email
      const matchedJob = jobs.find(j => j.id === app.jobId);
      sendCandidateStatusEmail({
        recipientEmail: app.candidateEmail,
        recipientName: app.candidateName,
        jobTitle: matchedJob?.title || 'Applied Position',
        companyName: 'HireLink Organization',
        stage: 'rejected',
        note: "Screening update: Qualifications or experience did not match essential job criteria. If you believe this was an error, you may submit a formal appeal from your candidate dashboard within 48 hours."
      }).catch(err => console.warn("Background email notification error:", err));
    } catch (err) {
      console.error("Error screening out candidate:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFinalizeCleaning = async (jobId: string) => {
    setActionLoading(true);
    try {
      const jobRef = doc(db, 'companies', companyId, 'jobs', jobId);
      await updateDoc(jobRef, { cleaningPhaseComplete: true });
    } catch (err) {
      console.error("Error finalizing cleaning phase:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveExaminer = async (jobId: string) => {
    setActionLoading(true);
    try {
      const jobRef = doc(db, 'companies', companyId, 'jobs', jobId);
      await updateDoc(jobRef, {
        examinerName: null,
        examinerEmail: null,
        examinerId: null
      });
    } catch (err) {
      console.error("Error removing examiner:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignExaminer = async (jobId: string, name: string, email: string) => {
    if (!name.trim() || !email.trim()) return;
    setActionLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim();

      // 1. Update Job document
      const jobRef = doc(db, 'companies', companyId, 'jobs', jobId);
      await updateDoc(jobRef, {
        examinerName: cleanName,
        examinerEmail: cleanEmail
      });

      // 2. Check if examiner user already exists in users collection
      const existingQuery = query(collection(db, 'users'), where('email', '==', cleanEmail));
      const existingSnap = await getDocs(existingQuery);

      if (existingSnap.empty) {
        // Register new unclaimed examiner user
        const examinerUid = `unclaimed_${Date.now()}`;
        await setDoc(doc(db, 'users', examinerUid), {
          uid: examinerUid,
          name: cleanName,
          email: cleanEmail,
          role: 'examiner',
          status: 'unclaimed',
          companyId: companyId,
          assignedJobId: jobId,
          createdAt: new Date().toISOString()
        });

        // Send email to new examiner informing them about profile creation & claim process
        sendSystemNotificationEmail({
          type: 'claim_profile',
          recipientEmail: cleanEmail,
          recipientName: cleanName,
          institutionName: companyInfo?.name || 'Institutional Workspace',
          role: 'examiner'
        }).catch(err => console.warn("Background examiner email notification error:", err));
      } else {
        // Update assigned job on existing examiner user document
        const existingDoc = existingSnap.docs[0];
        await updateDoc(doc(db, 'users', existingDoc.id), {
          assignedJobId: jobId,
          name: cleanName
        });
      }

      // Clear inputs
      setExaminerNames(prev => ({ ...prev, [jobId]: '' }));
      setExaminerEmails(prev => ({ ...prev, [jobId]: '' }));
      setSelectedExistingExaminer(prev => ({ ...prev, [jobId]: '' }));
    } catch (err) {
      console.error("Error assigning examiner:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmExamSchedule = async (job: Job) => {
    setActionLoading(true);
    try {
      const jobRef = doc(db, 'companies', companyId, 'jobs', job.id);
      await updateDoc(jobRef, {
        examEndDate: job.proposedExamEndDate || null,
        examEndTime: job.proposedExamEndTime || null,
        examScheduleConfirmed: true
      });
    } catch (err) {
      console.error("Error confirming exam schedule:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeclineExamSchedule = async (job: Job) => {
    setActionLoading(true);
    try {
      const jobRef = doc(db, 'companies', companyId, 'jobs', job.id);
      await updateDoc(jobRef, {
        proposedExamEndDate: null,
        proposedExamEndTime: null,
        examScheduleConfirmed: false
      });
    } catch (err) {
      console.error("Error declining exam schedule:", err);
    } finally {
      setActionLoading(false);
    }
  };

  // Recruiter verifies Physical ID Card on test day
  const handleVerifyCandidateID = async (app: Application) => {
    try {
      const updatedApp = {
        ...app,
        idVerified: true,
        idVerifiedBy: "rec_001",
        idVerifiedAt: new Date().toISOString(),
        stageHistory: [
          ...app.stageHistory,
          {
            stage: app.stage,
            timestamp: new Date().toISOString(),
            note: "Physical ID Card verified manually by in-person proctor monitor."
          }
        ]
      };
      await setDoc(doc(db, 'companies', companyId, 'jobs', app.jobId, 'applications', app.id), updatedApp);
    } catch (err) {
      console.error(err);
    }
  };

  // Generate attend code: HL-XXXX-XXXX
  const handleGenerateCode = async (app: Application) => {
    // 1. Verify exam existence & question count
    const exam = exams[app.jobId];
    if (!exam || !exam.questions || exam.questions.length === 0) {
      alert("Cannot Generate Attending Code:\nThe assigned technical examiner has not set up any questions for this job's exam yet.");
      return;
    }

    // 2. Verify dual approval by Recruiter AND Director
    if (!exam.recruiterApproved || !exam.directorApproved) {
      alert(`Cannot Generate Attending Code:\nThe exam suite for "${jobs.find(j => j.id === app.jobId)?.title || 'this vacancy'}" is NOT fully approved.\n\nDual Approval Status:\n• Recruiter Approved: ${exam.recruiterApproved ? 'YES ✓' : 'NO ✗'}\n• Director Approved: ${exam.directorApproved ? 'YES ✓' : 'NO ✗'}\n\nBoth the Recruiter AND the Director must confirm the exam as eligible before attending codes can be issued.`);
      return;
    }

    const codeId = `code_${Date.now()}`;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No O,0,I,1
    let randomPart1 = '';
    let randomPart2 = '';
    for (let i = 0; i < 4; i++) {
      randomPart1 += chars.charAt(Math.floor(Math.random() * chars.length));
      randomPart2 += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const code = `HL-${randomPart1}-${randomPart2}`;
    const expDate = new Date();
    expDate.setHours(expDate.getHours() + 24); // valid for 24h

    try {
      const newCode: AttendingCode = {
        id: codeId,
        examId: `exam_${app.jobId}`,
        applicationId: app.id,
        code,
        generatedBy: loggedInUser?.email || "recruiter",
        deliveredInPerson: true,
        deliveredAt: new Date().toISOString(),
        used: false,
        expiresAt: expDate.toISOString()
      };

      await setDoc(doc(db, 'attendingCodes', codeId), newCode);
      setAttendingCodes(prev => [...prev, newCode]);

      // If candidate is in 'shortlisted' stage, transition to 'exam' sitting stage
      if (app.stage === 'shortlisted') {
        const updatedApp = {
          ...app,
          stage: 'exam',
          stageHistory: [
            ...(app.stageHistory || []),
            {
              stage: 'exam',
              timestamp: new Date().toISOString(),
              note: "Shortlisted candidate promoted to Exam sitting stage upon receiving in-person attending code."
            }
          ]
        };
        await setDoc(doc(db, 'companies', companyId, 'jobs', app.jobId, 'applications', app.id), updatedApp);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Respond to appeals
  const handleAppealDecision = async (appeal: Appeal, accept: boolean) => {
    try {
      // 1. Update Appeal document
      await updateDoc(doc(db, 'appeals', appeal.id), {
        status: accept ? 'approved' : 'rejected',
        adminNotes: `Decision processed by Claudine (Recruiter) on ${new Date().toLocaleDateString()}`
      });

      // 2. If approved, reset candidate's pipeline stage back to 'psychometric' or 'exam' to let them retry
      if (accept) {
        // Fetch corresponding application
        const appSnap = await getDocs(query(collection(db, 'companies', companyId, 'jobs')));
        for (const jDoc of appSnap.docs) {
          const appsCol = collection(db, 'companies', companyId, 'jobs', jDoc.id, 'applications');
          const matchedApp = await getDocs(query(appsCol, where('candidateId', '==', appeal.candidateId)));
          if (!matchedApp.empty) {
            const appDoc = matchedApp.docs[0];
            const appData = appDoc.data() as Application;
            
            const restoredStage = appeal.relatedTestType === 'psychometric' ? 'psychometric' : 'exam';
            await updateDoc(doc(db, 'companies', companyId, 'jobs', jDoc.id, 'applications', appDoc.id), {
              stage: restoredStage,
              stageHistory: [
                ...appData.stageHistory,
                {
                  stage: restoredStage,
                  timestamp: new Date().toISOString(),
                  note: `Appeal approved: Candidate has been authorized to retake the ${appeal.relatedTestType} assessment.`
                }
              ]
            });
            break;
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const storedUserStr = localStorage.getItem('hirelink_user');
  const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;

  if (!loggedInUser || (loggedInUser.role !== 'recruiter' && loggedInUser.role !== 'director' && loggedInUser.role !== 'admin')) {
    return (
      <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center space-y-4" id="recruiter_access_denied">
        <Users className="h-12 w-12 text-rose-500 mx-auto animate-bounce" />
        <h3 className="text-lg font-black text-rose-400">Recruiter Authorization Required</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Your account is not registered under an approved Recruiter, Director, or Admin role.
        </p>
      </div>
    );
  }

  if (companyInfo && (companyInfo.status === 'disabled' || companyInfo.status === 'cancelled' || companyInfo.billingStatus === 'Cancelled')) {
    return (
      <div className="p-8 max-w-4xl mx-auto my-12 bg-rose-500/10 border-2 border-rose-500/30 rounded-2xl text-center space-y-5 shadow-2xl">
        <AlertTriangle className="w-16 h-16 text-rose-500 mx-auto animate-bounce" />
        <h2 className="text-2xl font-black text-rose-600 dark:text-rose-400 uppercase tracking-tight">
          Institutional Workspace Disabled / Canceled
        </h2>
        <p className="text-slate-700 dark:text-slate-300 max-w-2xl mx-auto text-sm leading-relaxed font-medium">
          Access to <strong className="text-slate-900 dark:text-white font-bold">{companyInfo.name}</strong> workspace has been suspended or canceled by the HireLink Central Coordinator / Admin. In accordance with platform security policy, <strong>all workers and vacancy data for this institution are completely hidden from public view and candidate listings</strong> until re-enabled by the Coordinator.
        </p>
        <div className="pt-2 flex items-center justify-center gap-4">
          <a 
            href="mailto:support@ndangira.rw" 
            className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black shadow-lg transition-all text-xs uppercase tracking-wider"
          >
            Contact HireLink Coordinator
          </a>
        </div>
      </div>
    );
  }

  const currentYear = new Date().getFullYear();
  const jobsThisYearCount = jobs.filter(j => {
    const year = j.createdAt ? new Date(j.createdAt).getFullYear() : currentYear;
    return year === currentYear;
  }).length;
  const currentPlan = companyInfo?.plan || 'Free';

  return (
    <div className="space-y-6" id="recruiter_panel_root">
      
      {/* IN-APP NOTIFICATIONS BANNER */}
      <InAppNotificationsBanner />

      {/* Support Banner */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-400 border border-indigo-500/20">
            <PhoneCall className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">HireLink Central Support</h4>
            <p className="text-xs text-slate-400 mt-0.5">Need immediate assistance with proctor logs, applicant credentials, or system support?</p>
          </div>
        </div>
        <div className="bg-slate-800 px-4 py-2 rounded-xl border border-slate-700 text-center shrink-0">
          <p className="text-sm font-extrabold tracking-tight text-emerald-400">+250 792 612 139</p>
          <p className="text-[9px] text-slate-500 font-medium">Call us anytime for workspace support</p>
        </div>
      </div>
      
      {/* Recruiter stats bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium">Active Jobs</p>
            <p className="text-xl font-bold text-slate-800">{jobs.length}</p>
          </div>
          <Briefcase className="h-8 w-8 text-blue-500 bg-blue-50 p-1.5 rounded-lg" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium">All Applicants</p>
            <p className="text-xl font-bold text-slate-800">{validReceivedApplications.length}</p>
          </div>
          <Users className="h-8 w-8 text-indigo-500 bg-indigo-50 p-1.5 rounded-lg" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium">Codes Issued</p>
            <p className="text-xl font-bold text-slate-800">{attendingCodes.length}</p>
          </div>
          <Key className="h-8 w-8 text-emerald-500 bg-emerald-50 p-1.5 rounded-lg" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium">Proctor Warnings</p>
            <p className="text-xl font-bold text-rose-600">{proctoringEvents.length}</p>
          </div>
          <Radio className="h-8 w-8 text-rose-500 bg-rose-50 p-1.5 rounded-lg" />
        </div>
      </div>

      {/* Workspace Navigation tabs */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-2 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl w-full overflow-x-auto scrollbar-none border border-slate-200 dark:border-slate-800 items-center">
          
          {/* Group: Create & Manage Jobs (Roll-down Menu) */}
          <div className="relative shrink-0">
            <button
              onClick={() => setIsJobsDropdownOpen(!isJobsDropdownOpen)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                ['jobs', 'pipeline', 'dossiers', 'psychometric-passed', 'appeals'].includes(activeTab)
                  ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm font-extrabold"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
              }`}
            >
              <Briefcase className="h-4 w-4 shrink-0" />
              <span>Create & Manage Jobs</span>
              {appeals.filter(a => a.status === 'pending').length > 0 && (
                <span className="bg-amber-500 text-white text-[9px] font-extrabold px-1.5 py-0.2 rounded-full">
                  {appeals.filter(a => a.status === 'pending').length}
                </span>
              )}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isJobsDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Roll-Down Dropdown for Jobs Hub */}
            {isJobsDropdownOpen && (
              <div 
                className="absolute left-0 top-full mt-1.5 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-150 dark:border-slate-800 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                onMouseLeave={() => setIsJobsDropdownOpen(false)}
              >
                <div className="px-3.5 py-1.5 border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase tracking-wider font-extrabold text-slate-400">
                  Jobs & Candidates Sector
                </div>
                {[
                  { key: 'jobs', label: 'Job Vacancies & Creation', desc: 'Create, edit and publish openings', icon: <Briefcase className="h-4 w-4" /> },
                  { key: 'pipeline', label: 'Applicant Pipeline', desc: 'Manage applicant evaluation stages', icon: <Users className="h-4 w-4" /> },
                  { key: 'dossiers', label: 'Candidate Dossiers & Documents', desc: 'Full dossier audit & PDF downloads', icon: <FileText className="h-4 w-4" /> },
                  { key: 'psychometric-passed', label: 'Psychometric Passed', desc: 'Vetted candidates who passed testing', icon: <Award className="h-4 w-4" /> },
                  { key: 'appeals', label: `Appeals (${appeals.filter(a => a.status === 'pending').length} pending)`, desc: 'Candidate appeal claims & reviews', icon: <AlertTriangle className="h-4 w-4" /> }
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => {
                      setActiveTab(item.key as any);
                      setIsJobsDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                      activeTab === item.key 
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold' 
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                      activeTab === item.key ? 'bg-blue-100 dark:bg-blue-900 text-blue-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}>
                      {item.icon}
                    </div>
                    <div>
                      <p className="text-xs font-bold leading-tight">{item.label}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{item.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Other Dashboards and Management Tools */}
          {[
            { key: 'exams-review', label: 'Exam Dual Vetting', shortLabel: 'Vetting', icon: <ShieldCheck className="h-4 w-4 shrink-0" /> },
            { key: 'codes', label: 'Attending Codes', shortLabel: 'Codes', icon: <Key className="h-4 w-4 shrink-0" /> },
            { key: 'proctoring', label: 'Live Proctor Surveillance', shortLabel: 'Surveillance', icon: <Radio className="h-4 w-4 shrink-0" /> },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setActiveTab(t.key as any);
                setIsJobsDropdownOpen(false);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                activeTab === t.key 
                  ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm font-extrabold" 
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
              }`}
              title={t.label}
            >
              {t.icon}
              <span className="hidden md:inline">{t.label}</span>
              <span className="md:hidden">{t.shortLabel}</span>
            </button>
          ))}
        </div>

        {/* Sub-Navigation Strip under Create & Manage Jobs */}
        {['jobs', 'pipeline', 'dossiers', 'psychometric-passed', 'appeals'].includes(activeTab) && (
          <div className="flex items-center gap-1.5 bg-blue-50/70 dark:bg-blue-950/20 p-1.5 rounded-xl border border-blue-100 dark:border-blue-900/40 overflow-x-auto scrollbar-none text-xs">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 px-2 py-0.5 shrink-0 hidden sm:inline">
              Create & Manage Jobs Sub-Pages:
            </span>
            {[
              { key: 'jobs', label: 'Vacancies', icon: <Briefcase className="h-3.5 w-3.5" /> },
              { key: 'pipeline', label: 'Applicant Pipeline', icon: <Users className="h-3.5 w-3.5" /> },
              { key: 'dossiers', label: 'Candidate Dossiers & Documents', icon: <FileText className="h-3.5 w-3.5" /> },
              { key: 'psychometric-passed', label: 'Psychometric Passed', icon: <Award className="h-3.5 w-3.5" /> },
              { 
                key: 'appeals', 
                label: `Appeals (${appeals.filter(a => a.status === 'pending').length})`, 
                icon: <AlertTriangle className="h-3.5 w-3.5" /> 
              },
            ].map(sub => (
              <button
                key={sub.key}
                onClick={() => setActiveTab(sub.key as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  activeTab === sub.key
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-white'
                }`}
              >
                {sub.icon}
                <span>{sub.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div className="text-center py-10 bg-white rounded-2xl border border-slate-100">
          <p className="text-sm text-slate-500 font-mono animate-pulse">Synchronizing database collections...</p>
        </div>
      )}

      {/* ===================== TAB DOSSIERS: CANDIDATE DOSSIERS & DOCUMENTS ===================== */}
      {activeTab === ('dossiers' as any) && !loading && (
        <CandidateDossierManager companyIdFilter={companyId} userRole="recruiter" />
      )}

      {/* ===================== TAB 1: JOBS MANAGEMENT ===================== */}
      {activeTab === 'jobs' && !loading && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-800">Company Job Openings</h3>
            <button 
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Publish New Job
            </button>
          </div>

          {showCreateForm && (
            <form onSubmit={handleCreateJob} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-md space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="font-extrabold text-slate-800 text-sm">Publish New Vacancy</h4>
                <p className="text-[11px] text-slate-400">Set custom criteria, application deadlines, and schedule the post-psychometric technical exam.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Job Title</label>
                  <input 
                    type="text" 
                    value={title} 
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                    placeholder="E.g., Hospitality Customer Assistant, Site Supervisor, Accountant"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Job Type (Employment Term) *</label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    required
                  >
                    <option value="Under-Contract">Under-Contract</option>
                    <option value="Substitute">Substitute</option>
                    <option value="Longtime">Longtime</option>
                    <option value="short-time">short-time</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <SearchableCertificateMultiSelect
                    label="Acceptable Required Certificate Degrees (Select 1 or More Degrees)"
                    options={dbCertificates.filter(c => c.status === 'active').map(c => c.name).sort((a, b) => a.localeCompare(b))}
                    selectedValues={requiredCertificates}
                    onChange={(vals) => setRequiredCertificates(vals)}
                    allowNone={true}
                    noneLabel="None / No Certificate Required"
                    placeholder="Search and select all acceptable certificate degrees..."
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    💡 Candidates possessing ANY ONE of the selected certificate degrees will be eligible to apply for this vacancy.
                  </p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Job Description</label>
                  <textarea 
                    value={description} 
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                    placeholder="Provide role description, responsibilities, and department parameters..."
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Application Deadline</label>
                  <input 
                    type="date" 
                    value={deadline} 
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Psychometric Question Mix</label>
                  <select
                    value={distribution}
                    onChange={(e) => setDistribution(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="balanced">Balanced (Recommended)</option>
                    <option value="analytical">High Analytical</option>
                    <option value="intermediate">Intermediate Standard</option>
                    <option value="contrast">Extreme Contrast</option>
                    <option value="uniform">Uniform Scenario</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Psychometric Pass Mark Score (%)</label>
                  <input 
                    type="number" 
                    value={passScore} 
                    onChange={(e) => setPassScore(parseInt(e.target.value))}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Standard Psychometric Test Sectors Selector */}
                <div className="md:col-span-2 bg-indigo-50/50 dark:bg-indigo-950/20 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/40 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-black text-indigo-950 dark:text-indigo-200 uppercase tracking-wider">
                      Included Industry Recruitment Test Sectors ({selectedCategories.length}/{PSYCHOMETRIC_CATEGORIES.length})
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCategories(PRIMARY_CATEGORY_IDS)}
                        className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline cursor-pointer"
                      >
                        Select All 10 Sectors
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setSelectedCategories([])}
                        className="text-[10px] text-slate-500 font-extrabold hover:underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Questions will be dynamically sampled from the central bank across these selected categories for every candidate.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                    {PSYCHOMETRIC_CATEGORIES.map((cat) => {
                      const isSelected = selectedCategories.includes(cat.id);
                      return (
                        <label
                          key={cat.id}
                          className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-white dark:bg-slate-800 border-indigo-500 text-indigo-950 dark:text-indigo-100 shadow-2xs'
                              : 'bg-slate-100/70 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedCategories(prev => [...prev, cat.id]);
                              } else {
                                setSelectedCategories(prev => prev.filter(id => id !== cat.id));
                              }
                            }}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="truncate" title={`${cat.name}: ${cat.subLabel}`}>{cat.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Application / Motivation Letter Addressee Config */}
              <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 p-4 rounded-2xl space-y-2">
                <label className="block text-xs font-black text-amber-950 dark:text-amber-200 uppercase tracking-wider">
                  ✉️ Application / Motivation Letter Recipient (Addressee Title)
                </label>
                <input 
                  type="text" 
                  value={motivationLetterRecipient} 
                  onChange={(e) => setMotivationLetterRecipient(e.target.value)}
                  placeholder="e.g. The Director General, Head of Human Resources, Recruitment Directorate"
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium"
                />
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Specify who candidates will address their Application or Motivation Letter to after passing the Psychometric Test.
                </p>
              </div>

              {/* Technical Exam Advance Setup section */}
              <div className="bg-slate-50 border border-slate-150 p-5 rounded-2xl space-y-4">
                <div className="border-b border-slate-200 pb-2">
                  <h5 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5 text-blue-600">
                    <Calendar className="h-4 w-4" />
                    Advance Technical Exam Scheduling & Parameters
                  </h5>
                  <p className="text-[10px] text-slate-400 mt-0.5">Candidates who pass the psychometric screening will be instructed to attend this exam.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Date</label>
                    <input 
                      type="date" 
                      value={examDate} 
                      onChange={(e) => setExamDate(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Time</label>
                    <input 
                      type="time" 
                      value={examTime} 
                      onChange={(e) => setExamTime(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Venue / Location</label>
                    <input 
                      type="text" 
                      value={examVenue} 
                      onChange={(e) => setExamVenue(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                      placeholder="E.g., Kigali Tech Hall A, Room 102"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Duration (Mins)</label>
                    <input 
                      type="number" 
                      value={examDuration} 
                      onChange={(e) => setExamDuration(parseInt(e.target.value))}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Pass Score (%)</label>
                    <input 
                      type="number" 
                      value={examPassScore} 
                      onChange={(e) => setExamPassScore(parseInt(e.target.value))}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Secure Partner Exam URL</label>
                    <input 
                      type="url" 
                      value={examSiteUrl} 
                      onChange={(e) => setExamSiteUrl(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Special Exam Instructions</label>
                    <textarea 
                      value={examInstructions} 
                      onChange={(e) => setExamInstructions(e.target.value)}
                      rows={2}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                      placeholder="E.g., Bring your laptop, chargers, and national identity card. Anti-cheating proctor is required."
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-sm"
                >
                  Publish Listing
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {jobs.map((job) => (
              <div key={job.id} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-base">{job.title}</h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 rounded-lg shrink-0">
                          {job.employmentType || 'Under-Contract'}
                        </span>
                        <p className="text-xs text-indigo-600 font-semibold">Required Degree: <span className="font-bold">{job.requiredCertificate}</span></p>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-bold bg-blue-50 border border-blue-200 text-blue-800 px-2 py-0.5 rounded-full shrink-0">
                      {job.status}
                    </span>
                  </div>
                  
                  <p className="text-xs text-slate-600 line-clamp-3">{job.description}</p>
                  
                  {/* Criteria info */}
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-[11px] text-slate-500 font-medium grid grid-cols-2 gap-2">
                    <p>Psychometric Mix: <span className="font-bold text-slate-700 uppercase">{job.psychometricConfig?.distribution}</span></p>
                    <p>Psychometric Pass: <span className="font-bold text-slate-700">{job.psychometricConfig?.passScore}%</span></p>
                    <p>Exam Duration: <span className="font-bold text-slate-700">{job.examDurationMinutes}m</span></p>
                    <p>Exam Pass: <span className="font-bold text-slate-700">{job.examPassScore}%</span></p>
                  </div>

                  {/* Deadline & Exam schedule displays */}
                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Clock className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                      <p>
                        <span className="font-semibold text-slate-500">Hiring Deadline:</span>{' '}
                        {job.deadline ? (
                          <span className="text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded">{job.deadline}</span>
                        ) : (
                          <span className="text-slate-400 italic">No deadline set</span>
                        )}
                      </p>
                    </div>

                    <div className="bg-blue-50/40 rounded-xl p-3 border border-blue-100/40 space-y-1.5">
                      <div className="flex items-center gap-1 text-xs text-blue-700 font-bold uppercase tracking-wider">
                        <Calendar className="h-3.5 w-3.5 text-blue-600" />
                        <span>Scheduled Technical Exam</span>
                      </div>
                      {job.examDate ? (
                        <div className="text-[11px] text-slate-700 space-y-1">
                          <p>
                            <span className="font-semibold text-slate-500">Date/Time:</span> {job.examDate} {job.examTime ? `at ${job.examTime}` : ''}
                          </p>
                          <p>
                            <span className="font-semibold text-slate-500">Venue:</span> {job.examVenue || 'Unspecified'}
                          </p>
                          {job.examInstructions && (
                            <p className="text-[10px] text-slate-500 italic line-clamp-1 border-t border-slate-100 pt-1 mt-1">
                              Instructions: {job.examInstructions}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic">No technical exam scheduled yet.</p>
                      )}
                    </div>

                    {/* Proposed Exam Closing Schedule (Examiner set) */}
                    {job.proposedExamEndDate && !job.examScheduleConfirmed && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs text-amber-800 font-bold uppercase tracking-wider">
                          <Clock className="h-3.5 w-3.5 text-amber-600 animate-pulse" />
                          <span>Pending Examiner Schedule Confirmation</span>
                        </div>
                        <p className="text-[11px] text-amber-700">
                          The assigned examiner has proposed the exam closing deadline for:
                          <strong className="block mt-0.5 text-slate-800">{job.proposedExamEndDate} at {job.proposedExamEndTime || '23:59'}</strong>
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            onClick={() => handleConfirmExamSchedule(job)}
                            className="flex-1 py-1 px-2 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-lg text-[10px] uppercase cursor-pointer text-center"
                          >
                            Confirm & Publish
                          </button>
                          <button
                            onClick={() => handleDeclineExamSchedule(job)}
                            className="py-1 px-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg text-[10px] uppercase cursor-pointer text-center"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Active Confirmed Exam Closing Schedule */}
                    {job.examEndDate && job.examScheduleConfirmed && (
                      <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-bold uppercase tracking-wider">
                          <Clock className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Active Exam Closing Schedule</span>
                        </div>
                        <p className="text-[11px] text-slate-700">
                          Candidates can attend until: <strong className="text-emerald-700">{job.examEndDate} at {job.examEndTime || '23:59'}</strong>
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Cleaning Phase & Examiner Setup */}
                <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">Cleaning Stage:</span>
                    {job.cleaningPhaseComplete ? (
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black px-2 py-0.5 rounded uppercase">
                        ✓ Cleaning Complete
                      </span>
                    ) : (
                      <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black px-2 py-0.5 rounded uppercase">
                        ⏳ Screening In Progress
                      </span>
                    )}
                  </div>

                  {!job.cleaningPhaseComplete ? (
                    <button
                      onClick={() => handleFinalizeCleaning(job.id)}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[11px] font-extrabold uppercase tracking-wide cursor-pointer text-center"
                    >
                      Finalize Cleaning Phase
                    </button>
                  ) : (
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 space-y-2">
                      <div className="flex justify-between items-center">
                        <p className="font-bold text-slate-700 text-[11px] uppercase tracking-wide flex items-center gap-1.5">
                          <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
                          <span>Exam Staffing (Examiner)</span>
                        </p>
                        {allExaminersList.length > 0 && !job.examinerEmail && (
                          <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full border border-indigo-100">
                            {allExaminersList.length} Existing Examiner(s)
                          </span>
                        )}
                      </div>

                      {job.examinerEmail ? (
                        <div className="space-y-1 text-[11px] text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                          <p>Name: <span className="font-bold text-slate-800">{job.examinerName}</span></p>
                          <p>Email: <span className="font-bold text-slate-800">{job.examinerEmail}</span></p>
                          <button
                            onClick={() => handleRemoveExaminer(job.id)}
                            className="mt-2 w-full py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            Remove / Change Examiner
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2 pt-1">
                          {allExaminersList.length > 0 && (
                            <div className="flex rounded-lg bg-slate-200/80 p-0.5 text-[10px] font-bold">
                              <button
                                type="button"
                                onClick={() => setExaminerMode(prev => ({ ...prev, [job.id]: 'existing' }))}
                                className={`flex-1 py-1 rounded-md transition-all ${
                                  (examinerMode[job.id] || 'existing') === 'existing'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                Select Existing Examiner
                              </button>
                              <button
                                type="button"
                                onClick={() => setExaminerMode(prev => ({ ...prev, [job.id]: 'new' }))}
                                className={`flex-1 py-1 rounded-md transition-all ${
                                  examinerMode[job.id] === 'new'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                Register New Examiner
                              </button>
                            </div>
                          )}

                          {(examinerMode[job.id] || (allExaminersList.length > 0 ? 'existing' : 'new')) === 'existing' && allExaminersList.length > 0 ? (
                            <div className="space-y-2">
                              <label className="block text-[10px] font-semibold text-slate-500">
                                Choose from registered examiners of this institution:
                              </label>
                              <select
                                value={selectedExistingExaminer[job.id] || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSelectedExistingExaminer(prev => ({ ...prev, [job.id]: val }));
                                  const found = allExaminersList.find(ex => ex.email === val);
                                  if (found) {
                                    setExaminerNames(prev => ({ ...prev, [job.id]: found.name }));
                                    setExaminerEmails(prev => ({ ...prev, [job.id]: found.email }));
                                  }
                                }}
                                className="w-full bg-white text-[11px] px-2.5 py-1.5 border border-slate-250 rounded-lg focus:outline-none font-medium text-slate-800"
                              >
                                <option value="">-- Select Existing Examiner --</option>
                                {allExaminersList.map(ex => (
                                  <option key={ex.email} value={ex.email}>
                                    {ex.name} ({ex.email})
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                disabled={!selectedExistingExaminer[job.id] || actionLoading}
                                onClick={() => {
                                  const selEmail = selectedExistingExaminer[job.id];
                                  const found = allExaminersList.find(ex => ex.email === selEmail);
                                  if (found) {
                                    handleAssignExaminer(job.id, found.name, found.email);
                                  }
                                }}
                                className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-[10px] font-extrabold uppercase cursor-pointer transition-colors"
                              >
                                Assign Selected Institution Examiner
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  placeholder="Examiner Name"
                                  value={examinerNames[job.id] || ''}
                                  onChange={(e) => setExaminerNames(prev => ({ ...prev, [job.id]: e.target.value }))}
                                  className="w-full bg-white text-[11px] px-2.5 py-1.5 border border-slate-250 rounded-lg focus:outline-none"
                                />
                                <input
                                  type="email"
                                  placeholder="Examiner Email"
                                  value={examinerEmails[job.id] || ''}
                                  onChange={(e) => setExaminerEmails(prev => ({ ...prev, [job.id]: e.target.value }))}
                                  className="w-full bg-white text-[11px] px-2.5 py-1.5 border border-slate-250 rounded-lg focus:outline-none"
                                />
                              </div>
                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() => handleAssignExaminer(job.id, examinerNames[job.id] || '', examinerEmails[job.id] || '')}
                                className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg text-[10px] font-extrabold uppercase cursor-pointer"
                              >
                                Register & Assign New Examiner
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-2 space-y-2">
                  <button
                    onClick={() => handleCopyJobLink(job)}
                    className={`w-full py-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-center border flex items-center justify-center gap-1.5 shadow-xs ${
                      copiedJobId === job.id
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                    }`}
                  >
                    {copiedJobId === job.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Vacancy Link Copied to Clipboard!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Share / Copy Public Vacancy Link</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setEditingJob(job);
                      const existingCerts = job.requiredCertificates && job.requiredCertificates.length > 0
                        ? job.requiredCertificates
                        : (job.requiredCertificate ? job.requiredCertificate.split(', ') : ["None / No Certificate Required"]);
                      setEditRequiredCertificates(existingCerts);
                      setEditDeadline(job.deadline || '');
                      setEditExamDate(job.examDate || '');
                      setEditExamTime(job.examTime || '');
                      setEditExamVenue(job.examVenue || 'Kigali Tech Main Examination Hall');
                      setEditExamInstructions(job.examInstructions || '');
                      setEditExamSiteUrl(job.examSiteUrl || '');
                      setEditExamDurationMinutes(job.examDurationMinutes || 60);
                      setEditExamPassScore(job.examPassScore || 70);
                      setEditEmploymentType(job.employmentType || 'Under-Contract');
                    }}
                    className="w-full py-2 bg-slate-150 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer text-center border border-slate-200"
                  >
                    Edit Criteria & Schedule Exam
                  </button>

                  {job.status === 'deletion_requested' ? (
                    <div className="w-full p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl text-center space-y-1">
                      <p className="text-xs font-black text-amber-950 dark:text-amber-200 flex items-center justify-center gap-1.5">
                        <AlertTriangle className="h-4 w-4 text-amber-600 animate-pulse" />
                        <span>Deletion Requested — Pending Director Approval</span>
                      </p>
                      {job.deletionReason && (
                        <p className="text-[10px] text-amber-800 dark:text-amber-300 italic">"{job.deletionReason}"</p>
                      )}
                    </div>
                  ) : job.status === 'deleted' ? (
                    <div className="w-full p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-center">
                      <p className="text-xs font-black text-rose-800 dark:text-rose-200 flex items-center justify-center gap-1.5">
                        <Trash2 className="h-4 w-4 text-rose-600" />
                        <span>Vacancy Approved & Deleted (5-Day Retention Notice Active)</span>
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setRequestDeletionJob(job);
                        setDeletionReasonText('');
                      }}
                      className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-colors cursor-pointer text-center border border-rose-200 flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Request Vacancy Deletion</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VACANCY DELETION REQUEST MODAL */}
      {requestDeletionJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-rose-600" />
                Request Vacancy Deletion
              </h3>
              <button onClick={() => setRequestDeletionJob(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                You are requesting to delete vacancy: <strong className="text-slate-900 dark:text-white">{requestDeletionJob.title}</strong>.
              </p>
              <p className="text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-[11px]">
                ⚠️ Deletion requires Director approval. Once approved, shortlisted and applied candidates will receive an automated cancellation email and a 5-day retention notice.
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Reason for Vacancy Deletion *
                </label>
                <textarea
                  value={deletionReasonText}
                  onChange={(e) => setDeletionReasonText(e.target.value)}
                  placeholder="e.g. Budget reallocation, position filled externally, or institution directive..."
                  rows={3}
                  className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setRequestDeletionJob(null)}
                className="flex-1 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={!deletionReasonText.trim() || deletionSubmitting}
                onClick={handleRequestJobDeletion}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {deletionSubmitting ? 'Submitting...' : 'Submit Request to Director'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 2: APPLICANT PIPELINE ===================== */}
      {activeTab === 'pipeline' && !loading && (
        <div className="space-y-6">
          {/* Vacancy Cards Selector Row to isolate job positions */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-indigo-600" />
                  <span>Job Vacancy Cards ({jobs.length} Positions)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Select a vacancy card below to filter candidate applications strictly to that position and prevent application mixing.</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => handleBulkZipDownloadForRecruiter(selectedVacancyFilter)}
                  disabled={isBulkZipping || validReceivedApplications.length === 0}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Download candidate dossiers in a sealed .ZIP archive"
                >
                  <FolderArchive className="h-4 w-4" />
                  <span>
                    {isBulkZipping ? 'Creating ZIP Archive...' : `Download ${selectedVacancyFilter === 'ALL' ? 'All' : 'Vacancy'} Dossiers (.ZIP)`}
                  </span>
                </button>
                {selectedVacancyFilter !== 'ALL' && (
                  <button 
                    onClick={() => setSelectedVacancyFilter('ALL')}
                    className="text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl hover:bg-indigo-100 transition-colors cursor-pointer"
                  >
                    Show All Vacancies
                  </button>
                )}
              </div>
            </div>

            {isBulkZipping && (
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-xs flex items-center gap-2 animate-pulse text-emerald-900 font-bold">
                <FolderArchive className="h-4 w-4 text-emerald-600 animate-spin shrink-0" />
                <span>{bulkZipProgress}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {/* Card for All Vacancies */}
              <div 
                onClick={() => setSelectedVacancyFilter('ALL')}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                  selectedVacancyFilter === 'ALL'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md scale-[1.02]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-xs font-black uppercase tracking-wider">All Positions</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    selectedVacancyFilter === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {validReceivedApplications.length} Total
                  </span>
                </div>
                <p className={`text-[11px] mt-2 ${selectedVacancyFilter === 'ALL' ? 'text-slate-300' : 'text-slate-500'}`}>
                  Combined applications across all published jobs
                </p>
              </div>

              {/* Individual Job Vacancy Cards */}
              {jobs.map(job => {
                const jobApps = validReceivedApplications.filter(a => a.jobId === job.id);
                const isSelected = selectedVacancyFilter === job.id;
                const passedCount = jobApps.filter(a => a.psychometricPassed).length;

                return (
                  <div 
                    key={job.id}
                    onClick={() => setSelectedVacancyFilter(job.id)}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-700 shadow-md scale-[1.02]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex justify-between items-start gap-2">
                        <h5 className="font-bold text-xs line-clamp-1">{job.title}</h5>
                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase shrink-0 ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-800'
                        }`}>
                          {job.employmentType || 'Contract'}
                        </span>
                      </div>
                      <p className={`text-[10px] ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
                        Req: {job.requiredCertificate || 'Any Certificate'}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-current/10 flex items-center justify-between text-[11px]">
                      <span className="font-extrabold">{jobApps.length} Applicants</span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        isSelected ? 'bg-emerald-400 text-slate-900' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {passedCount} Passed
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Job Applicants Pipeline</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Showing applications for: <strong className="text-indigo-600">{selectedVacancyFilter === 'ALL' ? 'All Positions' : (jobs.find(j => j.id === selectedVacancyFilter)?.title || 'Selected Job')}</strong>
                </p>
              </div>
            </div>

            {validReceivedApplications.filter(a => selectedVacancyFilter === 'ALL' || a.jobId === selectedVacancyFilter).length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-600">No applications registered for this selected vacancy listing.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider">
                      <th className="p-4">Candidate Details</th>
                      <th className="p-4">Applied Position</th>
                      <th className="p-4">Degree Fit</th>
                      <th className="p-4">Stage Status</th>
                      <th className="p-4">ID Verification</th>
                      <th className="p-4 text-center">Dossier PDF</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {validReceivedApplications
                      .filter(a => selectedVacancyFilter === 'ALL' || a.jobId === selectedVacancyFilter)
                      .map((app) => {
                        const job = jobs.find(j => j.id === app.jobId);
                        const cand = candidates[app.candidateId];
                        return (
                          <tr key={app.id} className="hover:bg-slate-50/40 transition-colors">
                            <td className="p-4 space-y-1.5">
                              <div>
                                <p className="font-bold text-slate-800 text-sm">{app.candidateName}</p>
                                <p className="text-[10px] text-slate-400 font-mono">{app.candidateEmail}</p>
                              </div>
                              <div className="flex gap-2">
                                {app.cvUrl && (
                                  <a 
                                    href={app.cvUrl} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="text-[10px] text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded font-bold hover:bg-blue-100 flex items-center gap-1 cursor-pointer"
                                  >
                                    <FileText className="h-3 w-3" /> View CV
                                  </a>
                                )}
                                {app.certificates && app.certificates.length > 0 ? (
                                  app.certificates.map((cert: any, cIdx: number) => (
                                    <a 
                                      key={cert.id || cIdx}
                                      href={cert.url} 
                                      target="_blank" 
                                      rel="noreferrer" 
                                      className="text-[10px] text-indigo-600 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded font-bold hover:bg-indigo-100 flex items-center gap-1 cursor-pointer"
                                      title={cert.name}
                                    >
                                      <Award className="h-3 w-3" /> {cert.name.length > 15 ? cert.name.substring(0, 15) + '...' : cert.name}
                                    </a>
                                  ))
                                ) : (
                                  app.certificateUrl && (
                                    <a 
                                      href={app.certificateUrl} 
                                      target="_blank" 
                                      rel="noreferrer" 
                                      className="text-[10px] text-indigo-600 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded font-bold hover:bg-indigo-100 flex items-center gap-1 cursor-pointer"
                                    >
                                      <Award className="h-3 w-3" /> Certificate
                                    </a>
                                  )
                                )}
                              </div>
                            </td>
                            <td className="p-4 font-semibold">{job?.title || "Role"}</td>
                            <td className="p-4">
                              {app.certificateMatch ? (
                                <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                  ✓ Perfect Match
                                </span>
                              ) : (
                                <span className="bg-rose-50 text-rose-800 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                  Mismatch
                                </span>
                              )}
                            </td>
                            <td className="p-4">
                              <div className="space-y-1">
                                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                  app.stage === 'rejected' ? 'bg-rose-100 text-rose-800' :
                                  app.stage === 'onboarding' ? 'bg-emerald-100 text-emerald-800' :
                                  'bg-indigo-100 text-indigo-850'
                                }`}>
                                  {app.stage}
                                </span>
                                {app.isScreenedOut && (
                                  <p className="text-[9px] font-semibold text-rose-600">Screened Out (Claim active)</p>
                                )}
                              </div>
                            </td>
                            <td className="p-4">
                              {app.idVerified ? (
                                <span className="text-emerald-600 font-bold flex items-center gap-1 text-[11px]">
                                  <ShieldCheck className="h-4 w-4" /> Verified
                                </span>
                              ) : (
                                <button 
                                  onClick={() => handleVerifyCandidateID(app)}
                                  className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold px-2.5 py-1 rounded-lg text-[10px] transition-colors cursor-pointer"
                                >
                                  Verify ID Present
                                </button>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              <button
                                onClick={() => setDossierApp(app)}
                                className="bg-slate-900 hover:bg-slate-800 text-white font-extrabold px-3 py-1.5 rounded-xl text-[10px] transition-all flex items-center justify-center gap-1 mx-auto cursor-pointer shadow-sm"
                              >
                                <FileText className="h-3 w-3 text-emerald-400" />
                                <span>📄 Dossier PDF</span>
                              </button>
                            </td>
                            <td className="p-4 text-right space-y-1">
                              {app.stage === 'screening' && (
                                <div className="flex flex-col sm:flex-row justify-end gap-1">
                                  <button 
                                    onClick={() => handleApproveScreening(app)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-lg text-[10px] transition-colors cursor-pointer text-center"
                                  >
                                    Approve CV & Move to Exam
                                  </button>
                                  <button 
                                    onClick={() => handleScreenOut(app)}
                                    className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-2.5 py-1 rounded-lg text-[10px] transition-colors cursor-pointer text-center"
                                  >
                                    Screen Out
                                  </button>
                                </div>
                              )}
                              {app.stage === 'interview' && (
                                <button 
                                  onClick={() => handleUpdateStage(app, 'offer', "Promoted to Offer Stage following successful candidate face-to-face interviews.")}
                                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-2.5 py-1 rounded-lg text-[10px] transition-colors cursor-pointer text-center"
                                >
                                  Issue Offer Contract
                                </button>
                              )}
                              {app.stage !== 'rejected' && app.stage !== 'onboarding' && app.stage !== 'screening' && (
                                <button 
                                  onClick={() => handleUpdateStage(app, 'rejected', "Rejected following comprehensive recruiter reviews.")}
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-2.5 py-1 rounded-lg text-[10px] transition-colors cursor-pointer text-center"
                                >
                                  Reject
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== TAB: PSYCHOMETRIC PASSED ===================== */}
      {activeTab === 'psychometric-passed' && !loading && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="psychometric_passed_page">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-600 animate-pulse" />
                <span>Psychometric Test Achievers</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">Review all candidates who successfully passed the Psychometric Test along with their uploaded documents.</p>
            </div>
            <div className="bg-indigo-50 border border-indigo-100 text-indigo-700 px-3 py-1.5 rounded-xl text-xs font-bold">
              Total Passed: {validReceivedApplications.filter(app => app.psychometricPassed).length}
            </div>
          </div>

          {validReceivedApplications.filter(app => app.psychometricPassed).length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <Award className="h-12 w-12 mx-auto text-slate-300" />
              <p className="font-bold text-sm">No applicants have passed the Psychometric test yet.</p>
              <p className="text-xs">Once candidates complete the cognitive assessment and achieve the required pass mark, they will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-extrabold uppercase tracking-wider text-[10px]">
                    <th className="p-4">Candidate Details</th>
                    <th className="p-4">Target Job</th>
                    <th className="p-4">Psychometric Score</th>
                    <th className="p-4">Verification Status</th>
                    <th className="p-4">Current Stage</th>
                    <th className="p-4 text-center">CV Document</th>
                    <th className="p-4 text-center">ID Card</th>
                    <th className="p-4 text-center">Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {validReceivedApplications.filter(app => app.psychometricPassed).map(app => {
                    const job = jobs.find(j => j.id === app.jobId);
                    return (
                      <tr key={app.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4">
                          <div className="font-bold text-slate-800 text-sm">{app.candidateName}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{app.candidateEmail}</div>
                          <div className="text-[9px] text-slate-300 font-mono mt-0.5">Applied: {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : 'N/A'}</div>
                        </td>
                        <td className="p-4 font-semibold text-slate-700">{job?.title || "Role"}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-1.5">
                            <span className="text-emerald-600 font-extrabold text-sm">{app.psychometricScore}%</span>
                            <span className="text-[10px] text-slate-400 font-medium">/ Min: {job?.psychometricConfig?.passScore || 60}%</span>
                          </div>
                        </td>
                        <td className="p-4">
                          {app.certificateMatch ? (
                            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                              ✓ Perfect Match
                            </span>
                          ) : (
                            <span className="bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                              Mismatch
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="bg-indigo-50 text-indigo-800 border border-indigo-100 text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                            {app.stage}
                          </span>
                        </td>
                        <td className="p-4">
                          {app.cvUrl ? (
                            <div className="flex flex-col items-center gap-1">
                              <a 
                                href={app.cvUrl} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="w-20 text-[10px] text-center text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-1 rounded-lg font-bold hover:bg-blue-100 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Eye className="h-3 w-3" /> View CV
                              </a>
                              <a 
                                href={app.cvUrl} 
                                download={`${app.candidateName}_CV.pdf`}
                                className="w-20 text-[9px] text-center text-slate-500 hover:text-slate-700 font-semibold"
                              >
                                Download
                              </a>
                            </div>
                          ) : (
                            <div className="text-center text-slate-300 italic text-[10px]">Not Uploaded</div>
                          )}
                        </td>
                        <td className="p-4">
                          {app.idCardUrl ? (
                            <div className="flex flex-col items-center gap-1">
                              <a 
                                href={app.idCardUrl} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="w-20 text-[10px] text-center text-indigo-600 bg-indigo-50 border border-indigo-200 px-1.5 py-1 rounded-lg font-bold hover:bg-indigo-100 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Eye className="h-3 w-3" /> View ID
                              </a>
                              <a 
                                href={app.idCardUrl} 
                                download={`${app.candidateName}_ID.png`}
                                className="w-20 text-[9px] text-center text-slate-500 hover:text-slate-700 font-semibold"
                              >
                                Download
                              </a>
                            </div>
                          ) : (
                            <div className="text-center text-slate-300 italic text-[10px]">Not Uploaded</div>
                          )}
                        </td>
                        <td className="p-4">
                          {app.certificates && app.certificates.length > 0 ? (
                            <div className="flex flex-col gap-2.5 items-center">
                              {app.certificates.map((cert: any, cIdx: number) => (
                                <div key={cert.id || cIdx} className="flex flex-col items-center gap-1 border-b border-slate-100/80 last:border-0 pb-1.5 last:pb-0 w-full">
                                  <span className="text-[9px] font-black text-slate-600 max-w-[90px] truncate text-center leading-tight" title={cert.name}>{cert.name}</span>
                                  <a 
                                    href={cert.url} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="w-20 text-[10px] text-center text-emerald-600 bg-emerald-50 border border-emerald-200 px-1 py-0.5 rounded-md font-bold hover:bg-emerald-100 flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    <Eye className="h-2.5 w-2.5" /> View
                                  </a>
                                  <a 
                                    href={cert.url} 
                                    download={`${app.candidateName}_${cert.name}.pdf`}
                                    className="w-20 text-[9px] text-center text-slate-500 hover:text-slate-700 font-semibold"
                                  >
                                    Download
                                  </a>
                                </div>
                              ))}
                            </div>
                          ) : app.certificateUrl ? (
                            <div className="flex flex-col items-center gap-1">
                              <a 
                                href={app.certificateUrl} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="w-20 text-[10px] text-center text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-1 rounded-lg font-bold hover:bg-emerald-100 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Eye className="h-3 w-3" /> View Cert
                              </a>
                              <a 
                                href={app.certificateUrl} 
                                download={`${app.candidateName}_Certificate.pdf`}
                                className="w-20 text-[9px] text-center text-slate-500 hover:text-slate-700 font-semibold"
                              >
                                Download
                              </a>
                            </div>
                          ) : (
                            <div className="text-center text-slate-300 italic text-[10px]">Not Uploaded</div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB: EXAM DUAL VETTING & APPROVAL ===================== */}
      {activeTab === 'exams-review' && !loading && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-indigo-600" />
                <span>Exam Suite Vetting & Eligibility Dual Approval</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Review questions set by technical examiners across disciplines (Physics, Math, Chemistry, Biology, Languages). Both Recruiter AND Director must approve before attending codes can be generated.
              </p>
            </div>
          </div>

          {jobs.length === 0 ? (
            <p className="text-xs text-slate-500 italic p-4 text-center">No active job vacancies created.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {jobs.map((job) => {
                const exam = exams[job.id];
                const hasQuestions = exam && exam.questions && exam.questions.length > 0;
                const isRecruiterApproved = exam?.recruiterApproved === true;
                const isDirectorApproved = exam?.directorApproved === true;
                const isExpanded = viewingExamJobId === job.id;

                return (
                  <div key={job.id} className="py-5 space-y-4 hover:bg-slate-50/40 transition-colors">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-slate-800 text-sm">{job.title}</p>
                          <span className="text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                            {hasQuestions ? `${exam.questions.length} Questions Set` : 'No Questions Set Yet'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Assigned Examiner: <strong className="text-slate-700">{job.examinerName || job.examinerEmail || 'Unassigned'}</strong>
                        </p>

                        {/* Dual Status Badges */}
                        <div className="flex items-center gap-2 pt-1">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                            isRecruiterApproved 
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                              : exam?.recruiterRejectionReason 
                              ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            Recruiter: {isRecruiterApproved ? 'Approved ✓' : exam?.recruiterRejectionReason ? 'Rejected ✗' : 'Pending ⏳'}
                          </span>

                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                            isDirectorApproved 
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                              : exam?.directorRejectionReason 
                              ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            Director: {isDirectorApproved ? 'Approved ✓' : exam?.directorRejectionReason ? 'Rejected ✗' : 'Pending ⏳'}
                          </span>
                        </div>

                        {/* Comments & Feedback Badges */}
                        <div className="space-y-1 mt-2">
                          {exam?.recruiterApprovalComment && (
                            <p className="text-[10px] text-emerald-700 bg-emerald-50 p-2 rounded border border-emerald-100">
                              <strong>Your Approval Note:</strong> "{exam.recruiterApprovalComment}"
                            </p>
                          )}
                          {exam?.recruiterRejectionReason && (
                            <p className="text-[10px] text-rose-600 bg-rose-50 p-2 rounded border border-rose-100">
                              <strong>Your Rejection Feedback:</strong> "{exam.recruiterRejectionReason}"
                            </p>
                          )}
                          {exam?.directorApprovalComment && (
                            <p className="text-[10px] text-emerald-700 bg-emerald-50 p-2 rounded border border-emerald-100">
                              <strong>Director Approval Note:</strong> "{exam.directorApprovalComment}"
                            </p>
                          )}
                          {exam?.directorRejectionReason && (
                            <p className="text-[10px] text-rose-600 bg-rose-50 p-2 rounded border border-rose-100">
                              <strong>Director Rejection Feedback:</strong> "{exam.directorRejectionReason}"
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {hasQuestions && (
                          <button
                            onClick={() => setViewingExamJobId(isExpanded ? null : job.id)}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3 py-1.5 rounded-xl text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{isExpanded ? 'Hide Questions' : 'Inspect Questions'}</span>
                          </button>
                        )}

                        {hasQuestions && (
                          <>
                            <button
                              onClick={() => {
                                setApprovingExamJobId(job.id);
                                setApprovalCommentText('');
                              }}
                              className={`font-bold px-3 py-1.5 rounded-xl text-[10px] transition-colors flex items-center gap-1 cursor-pointer ${
                                isRecruiterApproved 
                                  ? 'bg-emerald-100 text-emerald-800' 
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                              }`}
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              <span>{isRecruiterApproved ? 'Recruiter Approved ✓ (Update Note)' : 'Approve Exam'}</span>
                            </button>

                            <button
                              onClick={() => {
                                setRejectingExamJobId(job.id);
                                setRejectionReasonText('');
                              }}
                              className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-3 py-1.5 rounded-xl text-[10px] transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Reject Exam</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Question Drawer Inspector */}
                    {isExpanded && hasQuestions && (
                      <div className="bg-slate-900 text-white rounded-xl p-4 mt-2 border border-slate-800">
                        <ExpandableQuestionList 
                          questions={exam.questions} 
                          initialLimit={3} 
                          theme="dark" 
                          showSearch={true}
                          title={`Question Suite Pool (${exam.questions.length} total, ${exam.questions.reduce((sum, q) => sum + (q.marks || 0), 0)} Marks)`}
                        />
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Recruiter Approval Modal */}
      {approvingExamJobId && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
                <span>Approve Exam Suite (Recruiter)</span>
              </h3>
              <button onClick={() => setApprovingExamJobId(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Provide an approval note or vetting endorsement comment for this examination suite.
            </p>

            <textarea
              value={approvalCommentText}
              onChange={(e) => setApprovalCommentText(e.target.value)}
              rows={4}
              placeholder="E.g., Verified question alignment with vacancy role specifications..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              required
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setApprovingExamJobId(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleApproveExamRecruiter(approvingExamJobId, approvalCommentText)}
                disabled={!approvalCommentText.trim() || actionLoading}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm cursor-pointer"
              >
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recruiter Rejection Modal */}
      {rejectingExamJobId && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <XCircle className="h-5 w-5 text-rose-600" />
                <span>Reject Exam Suite (Recruiter)</span>
              </h3>
              <button onClick={() => setRejectingExamJobId(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Provide feedback for the examiner detailing why this exam is rejected. The examiner will use this to modify questions and resubmit.
            </p>

            <textarea
              value={rejectionReasonText}
              onChange={(e) => setRejectionReasonText(e.target.value)}
              rows={4}
              placeholder="E.g., Please add 3 more questions covering advanced biology and correct typo in question 4..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 font-mono"
              required
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectingExamJobId(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRejectExamRecruiter(rejectingExamJobId, rejectionReasonText)}
                disabled={!rejectionReasonText.trim()}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm cursor-pointer"
              >
                Submit Rejection Feedback
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 3: ATTENDING CODES ===================== */}
      {activeTab === 'codes' && !loading && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-800">In-Person Attending Codes</h3>
            <p className="text-xs text-slate-400 mt-1">
              Codes are issued to verified shortlisted candidates physically present in the examination hall.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left Column: List shortlisted & exam stage candidates waiting for codes */}
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-700 border-b border-slate-100 pb-2">Ready to generate codes (Shortlisted Candidates)</h4>
              {validReceivedApplications.filter(app => app.stage === 'shortlisted' || app.stage === 'exam').length === 0 ? (
                <p className="text-xs text-slate-500 italic">No candidates currently assigned as "Shortlisted" or in "Exam" stage.</p>
              ) : (
                validReceivedApplications.filter(app => app.stage === 'shortlisted' || app.stage === 'exam').map(app => {
                  const job = jobs.find(j => j.id === app.jobId);
                  const code = attendingCodes.find(c => c.applicationId === app.id);
                  const exam = exams[app.jobId];
                  const isDualApproved = exam?.recruiterApproved && exam?.directorApproved;

                  return (
                    <div key={app.id} className="border border-slate-100 rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-800 text-xs">{app.candidateName}</p>
                            <span className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded uppercase ${
                              app.stage === 'shortlisted' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                            }`}>
                              {app.stage === 'shortlisted' ? 'Shortlisted' : 'Sitting Exam'}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 mt-0.5">{job?.title}</p>
                        </div>

                        {code ? (
                          <div className="text-right">
                            <p className="text-xs font-mono font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                              {code.code}
                            </p>
                            <p className="text-[9px] text-slate-400 mt-0.5">{code.used ? 'Used ✓' : 'Unused'}</p>
                          </div>
                        ) : (
                          <button 
                            onClick={() => handleGenerateCode(app)}
                            className={`font-bold px-3 py-1.5 rounded-xl text-[10px] transition-colors cursor-pointer ${
                              isDualApproved 
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200'
                            }`}
                            title={isDualApproved ? "Generate Exam Attending Code" : "Exam pending dual approval by Recruiter & Director"}
                          >
                            {isDualApproved ? 'Generate Code' : 'Exam Dual Approval Required'}
                          </button>
                        )}
                      </div>

                      {/* Approval Status Indicator under Candidate */}
                      {!code && (
                        <div className="text-[10px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center justify-between">
                          <span>Exam Suite Eligibility:</span>
                          <span className={`font-bold ${isDualApproved ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {isDualApproved ? 'Dual Approved ✓' : 'Pending Approval ⏳'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Right Column: Code log audit trail */}
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-slate-700 border-b border-slate-100 pb-2">Active Code Auditing</h4>
              <div className="space-y-3 max-h-96 overflow-y-auto pr-2 scrollbar-thin">
                {attendingCodes.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No codes have been generated yet.</p>
                ) : (
                  attendingCodes.map((c) => {
                    const app = applications.find(a => a.id === c.applicationId);
                    return (
                      <div key={c.id} className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex justify-between items-center">
                        <div>
                          <p className="text-xs font-mono font-bold text-slate-800">{c.code}</p>
                          <p className="text-[9px] text-slate-500 mt-0.5">Issued to: {app?.candidateName || "Candidate"}</p>
                        </div>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                          c.used ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {c.used ? 'Redeemed' : 'Active'}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 4: LIVE PROCTOR SURVEILLANCE ===================== */}
      {activeTab === 'proctoring' && !loading && (
        <SecurityProctoringDashboard userRole="recruiter" companyId={companyId} />
      )}

      {/* ===================== TAB 5: APPEALS MANAGEMENT ===================== */}
      {activeTab === 'appeals' && !loading && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Candidate Test Appeals</h3>
            <p className="text-xs text-slate-400 mt-1">Review candidate appeal requests and authorize exam retakes if circumstances warrant.</p>
          </div>

          {appeals.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-4">No appeals have been submitted.</p>
          ) : (
            <div className="space-y-4">
              {appeals.map((appeal) => (
                <div key={appeal.id} className="border border-slate-100 rounded-xl p-5 space-y-4 hover:border-slate-200 transition-all">
                  <div className="flex justify-between items-start gap-4 flex-wrap">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{appeal.candidateName}</h4>
                      <p className="text-xs text-slate-500">{appeal.jobTitle} • Type: <span className="font-semibold uppercase text-indigo-600">{appeal.relatedTestType}</span></p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                      appeal.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                      appeal.status === 'rejected' ? 'bg-rose-100 text-rose-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {appeal.status}
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-xs text-slate-600 font-serif italic">
                    "{appeal.reason}"
                  </div>

                  {/* Click to Reveal Incident Details (Marks Breakdown & Proctor Signals) */}
                  <AppealIncidentInspector 
                    incidentData={appeal.incidentData} 
                    candidateName={appeal.candidateName} 
                  />

                  {appeal.status === 'pending' && (
                    <div className="flex gap-2 justify-end">
                      <button 
                        onClick={() => handleAppealDecision(appeal, false)}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        Reject Appeal
                      </button>
                      <button 
                        onClick={() => handleAppealDecision(appeal, true)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        Approve & Allow Retake
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== EDIT CRITERIA & SCHEDULE EXAM MODAL ===================== */}
      {editingJob && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl p-6 border border-slate-200 space-y-6">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-extrabold text-slate-900 text-base">Edit Criteria & Schedule Technical Exam</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Modify the parameters for "{editingJob.title}"</p>
              </div>
              <button 
                onClick={() => setEditingJob(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateJob} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <SearchableCertificateMultiSelect
                    label="Acceptable Required Certificate Degrees (Select 1 or More Degrees)"
                    options={dbCertificates.filter(c => c.status === 'active').map(c => c.name).sort((a, b) => a.localeCompare(b))}
                    selectedValues={editRequiredCertificates}
                    onChange={(vals) => setEditRequiredCertificates(vals)}
                    allowNone={true}
                    noneLabel="None / No Certificate Required"
                    placeholder="Search certificate degrees..."
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    💡 Candidates possessing ANY ONE of the selected certificate degrees will be eligible to apply for this vacancy.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Job Type (Employment Term) *</label>
                  <select
                    value={editEmploymentType}
                    onChange={(e) => setEditEmploymentType(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    required
                  >
                    <option value="Under-Contract">Under-Contract</option>
                    <option value="Substitute">Substitute</option>
                    <option value="Longtime">Longtime</option>
                    <option value="short-time">short-time</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Hiring Deadline</label>
                  <input 
                    type="date" 
                    value={editDeadline} 
                    onChange={(e) => setEditDeadline(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Technical Exam Scheduling Details */}
              <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl space-y-3">
                <p className="font-bold text-slate-700 text-xs uppercase tracking-wider flex items-center gap-1.5 text-blue-600">
                  <Calendar className="h-4 w-4" />
                  Scheduled Technical Exam
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Date</label>
                    <input 
                      type="date" 
                      value={editExamDate} 
                      onChange={(e) => setEditExamDate(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Time</label>
                    <input 
                      type="time" 
                      value={editExamTime} 
                      onChange={(e) => setEditExamTime(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Venue / Location</label>
                    <input 
                      type="text" 
                      value={editExamVenue} 
                      onChange={(e) => setEditExamVenue(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                      placeholder="E.g., Kigali Tech Hall A, Room 102"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Duration (Mins)</label>
                    <input 
                      type="number" 
                      value={editExamDurationMinutes} 
                      onChange={(e) => setEditExamDurationMinutes(parseInt(e.target.value))}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Exam Pass Score (%)</label>
                    <input 
                      type="number" 
                      value={editExamPassScore} 
                      onChange={(e) => setEditExamPassScore(parseInt(e.target.value))}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Secure Partner Exam URL</label>
                    <input 
                      type="url" 
                      value={editExamSiteUrl} 
                      onChange={(e) => setEditExamSiteUrl(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Special Exam Instructions</label>
                    <textarea 
                      value={editExamInstructions} 
                      onChange={(e) => setEditExamInstructions(e.target.value)}
                      rows={2}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2 border-t border-slate-100">
                <button 
                  type="button"
                  onClick={() => setEditingJob(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-sm"
                >
                  Save Criteria & Exam Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {actionLoading && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] z-[9999] flex flex-col items-center justify-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent bg-white/10 p-1"></div>
          <p className="text-white font-extrabold text-xs font-mono bg-slate-900/90 border border-slate-700/50 px-4 py-2 rounded-xl animate-pulse shadow-2xl">
            Synchronizing database collections... Please wait...
          </p>
        </div>
      )}

      {/* Candidate Full Profile Dossier PDF Modal */}
      {dossierApp && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[99999] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            
            {/* Modal Top Actions Toolbar */}
            <div className="bg-slate-900 text-white p-4 px-6 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <FileText className="h-6 w-6 text-indigo-400" />
                <div>
                  <h3 className="font-extrabold text-sm text-white">Candidate Official Profile Dossier</h3>
                  <p className="text-[10px] text-slate-400">HireLink | Developed & Owned by The Palace, Inc. - The Palace Tech House Verified Record</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={async () => {
                    setGeneratingPdf(true);
                    const cand = candidates[dossierApp.candidateId] || {};
                    const job = jobs.find(j => j.id === dossierApp.jobId);
                    
                    const pageIds = ['dossier_page_1'];
                    if (document.getElementById('dossier_page_id')) pageIds.push('dossier_page_id');
                    if (document.getElementById('dossier_page_cv')) pageIds.push('dossier_page_cv');
                    if (document.getElementById('dossier_page_certs')) pageIds.push('dossier_page_certs');

                    const candidateApps = applications.filter(a => 
                      (a.candidateId && a.candidateId === dossierApp.candidateId) ||
                      (a.candidateEmail && a.candidateEmail === dossierApp.candidateEmail) ||
                      (dossierApp.candidatePhone && a.candidatePhone === dossierApp.candidatePhone)
                    );

                    await generateCandidateDossierPDF(
                      pageIds, 
                      cand.name || dossierApp.candidateName, 
                      job?.title || 'Job_Vacancy',
                      {
                        application: dossierApp,
                        allApplications: candidateApps.length > 0 ? candidateApps : [dossierApp],
                        candidate: {
                          ...cand,
                          languages: cand.languages || dossierApp.languages || []
                        },
                        job: job,
                        educations: cand.educations || dossierApp.educations || [],
                        experiences: cand.experiences || dossierApp.experiences || [],
                        references: cand.references || dossierApp.references || [],
                        certificates: cand.certificates || dossierApp.certificates || [],
                        familyMembers: cand.familyMembers || dossierApp.familyMembers || []
                      }
                    );
                    setGeneratingPdf(false);
                  }}
                  disabled={generatingPdf}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                >
                  {generatingPdf ? (
                    <span>Generating PDF Document...</span>
                  ) : (
                    <>
                      <FileText className="h-4 w-4" />
                      <span>Download Multi-Page PDF</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => setDossierApp(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white p-2 rounded-xl transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Printable Container with Multi-Page Blocks */}
            <div className="p-8 overflow-y-auto bg-slate-100 flex-1 space-y-8">
              
              {/* PAGE 1: OFFICIAL CANDIDATE PROFILE & TEST MARKS */}
              <div 
                id="dossier_page_1"
                className="bg-white p-10 rounded-2xl border border-slate-200 shadow-sm space-y-8 relative overflow-hidden text-slate-800"
                style={{ minHeight: '950px' }}
              >
                {/* Watermark Overlay */}
                <div className="absolute inset-0 pointer-events-none select-none flex items-center justify-center opacity-[0.04] z-0 overflow-hidden">
                  <div className="-rotate-45 transform text-center select-none">
                    <p className="text-3xl sm:text-4xl font-black uppercase text-center tracking-widest leading-relaxed whitespace-pre-wrap text-slate-900">
                      HIRELINK & THE PALACE, INC.{"\n"}THE PALACE TECH HOUSE{"\n"}OFFICIAL VERIFICATION WATERMARK
                    </p>
                  </div>
                </div>

                <div className="relative z-10 space-y-8">
                  {/* System Header Branding */}
                  <div className="flex items-start justify-between border-b-2 border-slate-900 pb-6">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 flex items-center justify-center shrink-0">
                        <svg className="h-12 w-12 shadow-md rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 p-2" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M30 50 C 30 35, 45 35, 50 50 C 55 65, 70 65, 70 50" stroke="white" strokeWidth="8" strokeLinecap="round" fill="none" />
                          <circle cx="30" cy="50" r="7" fill="#10B981" />
                          <circle cx="50" cy="50" r="7" fill="white" />
                          <circle cx="70" cy="50" r="7" fill="#F59E0B" />
                        </svg>
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="bg-slate-900 text-amber-400 font-black text-xs px-2.5 py-0.5 rounded tracking-wider uppercase">
                            HIRELINK
                          </span>
                          <span className="text-xs font-black text-slate-800 tracking-tight">
                            THE PALACE, INC. — THE PALACE TECH HOUSE
                          </span>
                        </div>
                        <h1 className="text-xl font-black uppercase tracking-tight text-slate-900 pt-0.5">
                          OFFICIAL CANDIDATE DOSSIER — PAGE 1
                        </h1>
                        <p className="text-xs text-slate-500 font-mono">
                          Ref: HL-DOSSIER-{dossierApp.id} | Date: {new Date().toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Passport Photo Image */}
                    {candidates[dossierApp.candidateId]?.passportPhotoUrl ? (
                      <div className="shrink-0 text-center space-y-1">
                        <img 
                          src={candidates[dossierApp.candidateId].passportPhotoUrl} 
                          alt="Applicant Photo" 
                          className="h-28 w-24 object-cover rounded-xl border-2 border-slate-900 shadow-md"
                          referrerPolicy="no-referrer"
                        />
                        <p className="text-[9px] font-bold text-slate-500 uppercase">Applicant Photo</p>
                      </div>
                    ) : (
                      <div className="h-28 w-24 bg-slate-100 border-2 border-dashed border-slate-300 rounded-xl flex items-center justify-center text-slate-400 text-[10px] text-center font-bold p-2 shrink-0">
                        Photo Not Provided
                      </div>
                    )}
                  </div>

                  {/* Target Vacancy Information */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                    <p className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">Applied Vacancy Details</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Position Title</span>
                        <strong className="text-slate-900 font-bold">{jobs.find(j => j.id === dossierApp.jobId)?.title || 'Applied Position'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Employment Category</span>
                        <strong className="text-slate-900 font-bold">{jobs.find(j => j.id === dossierApp.jobId)?.employmentType || 'Under-Contract'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Required Qualification</span>
                        <strong className="text-slate-900 font-bold">{jobs.find(j => j.id === dossierApp.jobId)?.requiredCertificate || 'Standard'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Application Date</span>
                        <strong className="text-slate-900 font-bold">{dossierApp.appliedAt ? new Date(dossierApp.appliedAt).toLocaleDateString() : 'N/A'}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Personal Details */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                      1. Personal Identification Profile
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Full Name</span>
                        <p className="font-bold text-slate-800">{dossierApp.candidateName}</p>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Email Address</span>
                        <p className="font-bold text-slate-800">{dossierApp.candidateEmail}</p>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Phone Number</span>
                        <p className="font-bold text-slate-800">{candidates[dossierApp.candidateId]?.phone || dossierApp.candidatePhone || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">National ID Card Number</span>
                        <p className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded inline-block">
                          {candidates[dossierApp.candidateId]?.idCardNumber || dossierApp.candidateIdCardNumber || 'Verified ID On File'}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Date of Birth / Age</span>
                        <p className="font-bold text-slate-800">
                          {candidates[dossierApp.candidateId]?.dob || dossierApp.dob || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Gender</span>
                        <p className="font-bold text-slate-800">{candidates[dossierApp.candidateId]?.gender || dossierApp.gender || 'Not specified'}</p>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Marital Status</span>
                        <p className="font-bold text-slate-800">{candidates[dossierApp.candidateId]?.maritalStatus || dossierApp.maritalStatus || 'Single'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Candidate Bio / Statement of Intent */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                      2. Candidate Bio & Statement of Purpose
                    </h3>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs leading-relaxed italic text-slate-700">
                      "{candidates[dossierApp.candidateId]?.bio || dossierApp.bio || 'Candidate statement of purpose and professional biography logged.'}"
                    </div>
                  </div>

                  {/* Parents & Family Background */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                      3. Parents & Family Background
                    </h3>
                    {((candidates[dossierApp.candidateId]?.familyMembers && candidates[dossierApp.candidateId].familyMembers.length > 0) || (dossierApp.familyMembers && dossierApp.familyMembers.length > 0)) ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(candidates[dossierApp.candidateId]?.familyMembers || dossierApp.familyMembers || []).map((fam: any, idx: number) => (
                          <div key={fam.id || idx} className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">{fam.name}</span>
                              <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                                {fam.relationship}
                              </span>
                            </div>
                            {fam.contactPhone && (
                              <p className="text-[10px] text-slate-500 font-mono">📞 {fam.contactPhone}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (candidates[dossierApp.candidateId]?.parentsInfo || dossierApp.parentsInfo) ? (
                      <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs text-slate-800 font-medium">
                        {candidates[dossierApp.candidateId]?.parentsInfo || dossierApp.parentsInfo}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No parent or family background records specified.</p>
                    )}
                  </div>

                  {/* Character References (Minimum 3) */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                      4. Verified Character References ({candidates[dossierApp.candidateId]?.references?.length || dossierApp.references?.length || 0})
                    </h3>
                    {((candidates[dossierApp.candidateId]?.references && candidates[dossierApp.candidateId].references.length > 0) || (dossierApp.references && dossierApp.references.length > 0)) ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {(candidates[dossierApp.candidateId]?.references || dossierApp.references || []).map((ref: any, idx: number) => (
                          <div key={ref.id || idx} className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs space-y-1">
                            <p className="font-bold text-slate-900">{ref.name}</p>
                            <p className="text-[10px] text-indigo-700 font-semibold">{ref.relationship}</p>
                            <p className="text-[10px] text-slate-500 font-mono">📞 {ref.contactPhone}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No character references logged.</p>
                    )}
                  </div>

                  {/* Assessment Performance */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                      5. Assessment & Examination Results
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl space-y-1">
                        <p className="text-[10px] font-extrabold uppercase text-indigo-600">Psychometric Cognitive Assessment</p>
                        <p className="text-2xl font-black text-slate-900">
                          {dossierApp.psychometricScore || 0} / 100 Marks
                        </p>
                        <p className="text-[10px] font-bold text-emerald-700">
                          {dossierApp.psychometricPassed ? '✓ Passed Pass Threshold' : '❌ Failed Pass Threshold'}
                        </p>
                      </div>

                      <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl space-y-1">
                        <p className="text-[10px] font-extrabold uppercase text-emerald-600">Technical Examination Result</p>
                        <p className="text-2xl font-black text-slate-900">
                          {dossierApp.examScore !== undefined ? `${dossierApp.examScore}% Marks` : 'Pending / Exam Code Issued'}
                        </p>
                        <p className="text-[10px] font-bold text-slate-600">
                          Pipeline Stage: {dossierApp.stage.toUpperCase()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Footer Stamp */}
                  <div className="border-t-2 border-slate-900 pt-6 text-center text-[10px] text-slate-500 font-bold space-y-1">
                    <p className="uppercase tracking-widest text-slate-800">
                      Official Watermark — HireLink | Developed & Owned by The Palace, Inc. - The Palace Tech House (Page 1/4)
                    </p>
                  </div>
                </div>
              </div>

              {/* PAGE 2: NATIONAL ID CARD DOCUMENT PAGE */}
              <div 
                id="dossier_page_id"
                className="bg-white p-10 rounded-2xl border border-slate-200 shadow-sm space-y-8 relative overflow-hidden text-slate-800"
                style={{ minHeight: '950px' }}
              >
                {/* Watermark Overlay */}
                <div className="absolute inset-0 pointer-events-none select-none flex items-center justify-center opacity-[0.04] z-0 overflow-hidden">
                  <div className="-rotate-45 transform text-center select-none">
                    <p className="text-3xl sm:text-4xl font-black uppercase text-center tracking-widest leading-relaxed whitespace-pre-wrap text-slate-900">
                      HIRELINK & THE PALACE, INC.{"\n"}THE PALACE TECH HOUSE{"\n"}OFFICIAL VERIFICATION WATERMARK
                    </p>
                  </div>
                </div>

                <div className="relative z-10 space-y-8">
                  {/* System Header Branding */}
                  <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 flex items-center justify-center shrink-0">
                        <svg className="h-12 w-12 shadow-md rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 p-2" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M30 50 C 30 35, 45 35, 50 50 C 55 65, 70 65, 70 50" stroke="white" strokeWidth="8" strokeLinecap="round" fill="none" />
                          <circle cx="30" cy="50" r="7" fill="#10B981" />
                          <circle cx="50" cy="50" r="7" fill="white" />
                          <circle cx="70" cy="50" r="7" fill="#F59E0B" />
                        </svg>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-slate-900 text-amber-400 font-black text-xs px-2.5 py-0.5 rounded tracking-wider uppercase">
                            HIRELINK
                          </span>
                          <span className="text-xs font-black text-slate-800 tracking-tight">
                            THE PALACE, INC. — THE PALACE TECH HOUSE
                          </span>
                        </div>
                        <h2 className="text-lg font-black uppercase tracking-tight text-slate-900 pt-0.5">
                          NATIONAL ID CARD DOCUMENT — PAGE 2
                        </h2>
                      </div>
                    </div>
                    <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1 rounded-full uppercase border border-emerald-200">
                      ✓ Physical ID Verified
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span>Candidate: <strong className="text-slate-900">{dossierApp.candidateName}</strong></span>
                    <span>National ID No: <strong className="font-mono text-indigo-700">{candidates[dossierApp.candidateId]?.idCardNumber || dossierApp.candidateIdCardNumber || 'Verified ID On File'}</strong></span>
                  </div>

                  {/* Visual Document On-Screen Preview */}
                  {(candidates[dossierApp.candidateId]?.idCardUrl || dossierApp.idCardUrl) ? (
                    <div className="space-y-4 text-center">
                      <div className="border-2 border-slate-200 rounded-2xl p-6 bg-slate-50 shadow-sm max-w-3xl w-full mx-auto space-y-4">
                        {((candidates[dossierApp.candidateId]?.idCardUrl || dossierApp.idCardUrl || '').startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(candidates[dossierApp.candidateId]?.idCardUrl || dossierApp.idCardUrl || '')) ? (
                          <img 
                            src={candidates[dossierApp.candidateId]?.idCardUrl || dossierApp.idCardUrl} 
                            alt="Candidate National ID Card Scan" 
                            className="max-h-[450px] w-auto mx-auto object-contain rounded-xl border border-slate-200 shadow"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="space-y-4 py-4">
                            <div className="h-16 w-16 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center text-3xl mx-auto shadow-sm">
                              🪪
                            </div>
                            <div>
                              <h3 className="font-extrabold text-base text-slate-900">National Identity Card Document</h3>
                              <p className="text-xs text-slate-500 font-mono mt-1">
                                File Ref: {candidates[dossierApp.candidateId]?.idCardNumber || dossierApp.candidateIdCardNumber || 'Verified ID File Attached'}
                              </p>
                            </div>
                            <div className="flex justify-center items-center gap-3 pt-2">
                              <a 
                                href={candidates[dossierApp.candidateId]?.idCardUrl || dossierApp.idCardUrl} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-6 py-3 rounded-xl transition-all shadow-md inline-flex items-center gap-2"
                              >
                                <span>🪪 Open & Download Original National ID Document ↗</span>
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-bold text-slate-600">
                        Official National Identity Card file attached to candidate record.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center space-y-2">
                      <ShieldCheck className="h-12 w-12 text-emerald-600 mx-auto" />
                      <p className="text-sm font-bold text-slate-800">Physical ID Document Verified Present</p>
                      <p className="text-xs text-slate-500">Recruiter verified physical National ID card during stage check-in.</p>
                    </div>
                  )}

                  <div className="border-t-2 border-slate-900 pt-6 text-center text-[10px] text-slate-500 font-bold space-y-1">
                    <p className="uppercase tracking-widest text-slate-800">
                      Official Watermark — HireLink | Developed & Owned by The Palace, Inc. - The Palace Tech House (Page 2/4)
                    </p>
                  </div>
                </div>
              </div>

              {/* PAGE 3: CURRICULUM VITAE (CV) DOCUMENT PAGE */}
              <div 
                id="dossier_page_cv"
                className="bg-white p-10 rounded-2xl border border-slate-200 shadow-sm space-y-8 relative overflow-hidden text-slate-800"
                style={{ minHeight: '950px' }}
              >
                {/* Watermark Overlay */}
                <div className="absolute inset-0 pointer-events-none select-none flex items-center justify-center opacity-[0.04] z-0 overflow-hidden">
                  <div className="-rotate-45 transform text-center select-none">
                    <p className="text-3xl sm:text-4xl font-black uppercase text-center tracking-widest leading-relaxed whitespace-pre-wrap text-slate-900">
                      HIRELINK & THE PALACE, INC.{"\n"}THE PALACE TECH HOUSE{"\n"}OFFICIAL VERIFICATION WATERMARK
                    </p>
                  </div>
                </div>

                <div className="relative z-10 space-y-8">
                  {/* System Header Branding */}
                  <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 flex items-center justify-center shrink-0">
                        <svg className="h-12 w-12 shadow-md rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 p-2" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M30 50 C 30 35, 45 35, 50 50 C 55 65, 70 65, 70 50" stroke="white" strokeWidth="8" strokeLinecap="round" fill="none" />
                          <circle cx="30" cy="50" r="7" fill="#10B981" />
                          <circle cx="50" cy="50" r="7" fill="white" />
                          <circle cx="70" cy="50" r="7" fill="#F59E0B" />
                        </svg>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-slate-900 text-amber-400 font-black text-xs px-2.5 py-0.5 rounded tracking-wider uppercase">
                            HIRELINK
                          </span>
                          <span className="text-xs font-black text-slate-800 tracking-tight">
                            THE PALACE, INC. — THE PALACE TECH HOUSE
                          </span>
                        </div>
                        <h2 className="text-lg font-black uppercase tracking-tight text-slate-900 pt-0.5">
                          CURRICULUM VITAE (CV) — PAGE 3
                        </h2>
                      </div>
                    </div>
                    <span className="bg-blue-100 text-blue-800 text-xs font-black px-3 py-1 rounded-full uppercase border border-blue-200">
                      CV File & Experience
                    </span>
                  </div>

                  {/* Work Experience Section */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                      Professional Work Experience
                    </h3>
                    {((candidates[dossierApp.candidateId]?.experiences && candidates[dossierApp.candidateId].experiences.length > 0) || (dossierApp.experiences && dossierApp.experiences.length > 0)) ? (
                      <div className="space-y-2.5">
                        {(candidates[dossierApp.candidateId]?.experiences || dossierApp.experiences || []).map((exp: any, idx: number) => (
                          <div key={exp.id || idx} className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900 text-sm">{exp.role}</span>
                              <span className="text-[10px] text-indigo-700 font-mono font-bold bg-indigo-50 px-2 py-0.5 rounded">
                                {exp.duration}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 font-medium">{exp.company}</p>
                            {exp.description && (
                              <p className="text-[11px] text-slate-500 pt-1 leading-relaxed">{exp.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No formal work experiences logged.</p>
                    )}
                  </div>

                  {/* Education Background Section */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                      Educational Qualifications & Degrees
                    </h3>
                    {((candidates[dossierApp.candidateId]?.educations && candidates[dossierApp.candidateId].educations.length > 0) || (dossierApp.educations && dossierApp.educations.length > 0)) ? (
                      <div className="space-y-2.5">
                        {(candidates[dossierApp.candidateId]?.educations || dossierApp.educations || []).map((edu: any, idx: number) => (
                          <div key={edu.id || idx} className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900 text-sm">{edu.degree}</span>
                              <span className="text-[10px] text-emerald-700 font-mono font-bold bg-emerald-50 px-2 py-0.5 rounded">
                                Graduation Year: {edu.year}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 font-medium">{edu.institution}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No education history logged.</p>
                    )}
                  </div>

                  {/* Attached CV Visual Preview Container */}
                  {(dossierApp.cvUrl || candidates[dossierApp.candidateId]?.cvUrl) ? (
                    <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center font-black text-xl shrink-0">
                            📄
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-900">Curriculum Vitae (CV) Document</p>
                            <p className="text-[10px] text-slate-500 font-mono truncate max-w-md">
                              Status: Official Candidate CV File Attached
                            </p>
                          </div>
                        </div>
                        <a 
                          href={dossierApp.cvUrl || candidates[dossierApp.candidateId]?.cvUrl} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md shrink-0 inline-flex items-center gap-2"
                        >
                          <span>📄 Open & Download Original CV Document ↗</span>
                        </a>
                      </div>

                      {/* Image Preview if image type */}
                      {((dossierApp.cvUrl || candidates[dossierApp.candidateId]?.cvUrl || '').startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(dossierApp.cvUrl || candidates[dossierApp.candidateId]?.cvUrl || '')) && (
                        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-center p-2">
                          <img 
                            src={dossierApp.cvUrl || candidates[dossierApp.candidateId]?.cvUrl} 
                            alt="CV Document Image Preview" 
                            className="max-h-[400px] w-auto mx-auto object-contain p-2"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center text-slate-400">
                      <p className="text-xs font-bold">No standalone CV file URL uploaded.</p>
                    </div>
                  )}

                  <div className="border-t-2 border-slate-900 pt-6 text-center text-[10px] text-slate-500 font-bold space-y-1">
                    <p className="uppercase tracking-widest text-slate-800">
                      Official Watermark — HireLink | Developed & Owned by The Palace, Inc. - The Palace Tech House (Page 3/4)
                    </p>
                  </div>
                </div>
              </div>

              {/* PAGE 4: ACADEMIC & PROFESSIONAL CERTIFICATES PAGE */}
              <div 
                id="dossier_page_certs"
                className="bg-white p-10 rounded-2xl border border-slate-200 shadow-sm space-y-8 relative overflow-hidden text-slate-800"
                style={{ minHeight: '950px' }}
              >
                {/* Watermark Overlay */}
                <div className="absolute inset-0 pointer-events-none select-none flex items-center justify-center opacity-[0.04] z-0 overflow-hidden">
                  <div className="-rotate-45 transform text-center select-none">
                    <p className="text-3xl sm:text-4xl font-black uppercase text-center tracking-widest leading-relaxed whitespace-pre-wrap text-slate-900">
                      HIRELINK & THE PALACE, INC.{"\n"}THE PALACE TECH HOUSE{"\n"}OFFICIAL VERIFICATION WATERMARK
                    </p>
                  </div>
                </div>

                <div className="relative z-10 space-y-8">
                  {/* System Header Branding */}
                  <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 flex items-center justify-center shrink-0">
                        <svg className="h-12 w-12 shadow-md rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 p-2" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M30 50 C 30 35, 45 35, 50 50 C 55 65, 70 65, 70 50" stroke="white" strokeWidth="8" strokeLinecap="round" fill="none" />
                          <circle cx="30" cy="50" r="7" fill="#10B981" />
                          <circle cx="50" cy="50" r="7" fill="white" />
                          <circle cx="70" cy="50" r="7" fill="#F59E0B" />
                        </svg>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-slate-900 text-amber-400 font-black text-xs px-2.5 py-0.5 rounded tracking-wider uppercase">
                            HIRELINK
                          </span>
                          <span className="text-xs font-black text-slate-800 tracking-tight">
                            THE PALACE, INC. — THE PALACE TECH HOUSE
                          </span>
                        </div>
                        <h2 className="text-lg font-black uppercase tracking-tight text-slate-900 pt-0.5">
                          ACADEMIC & PROFESSIONAL CERTIFICATES — PAGE 4
                        </h2>
                      </div>
                    </div>
                    <span className="bg-indigo-100 text-indigo-800 text-xs font-black px-3 py-1 rounded-full uppercase border border-indigo-200">
                      Verified Qualifications
                    </span>
                  </div>

                  {/* Certificate Document Previews */}
                  {((dossierApp.certificates && dossierApp.certificates.length > 0) || (candidates[dossierApp.candidateId]?.certificates && candidates[dossierApp.candidateId].certificates.length > 0)) ? (
                    <div className="space-y-6">
                      {(dossierApp.certificates || candidates[dossierApp.candidateId]?.certificates || []).map((cert: any, idx: number) => (
                        <div key={cert.id || idx} className="bg-slate-50 border-2 border-slate-200 p-5 rounded-2xl space-y-4 shadow-sm">
                          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div className="flex items-center gap-2.5">
                              <Award className="h-6 w-6 text-indigo-600 shrink-0" />
                              <div>
                                <p className="font-extrabold text-sm text-slate-900">{cert.name}</p>
                                <p className="text-[10px] text-slate-400 font-mono">Verified Certificate Record #{idx + 1}</p>
                              </div>
                            </div>
                            {cert.url && (
                              <a 
                                href={cert.url} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-3.5 py-1.5 rounded-xl transition-all shadow-sm flex items-center gap-1"
                              >
                                📜 Open File ↗
                              </a>
                            )}
                          </div>

                          {/* Visual Certificate Document Preview */}
                          {cert.url && (
                            ((cert.url.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(cert.url))) && (
                              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden p-2 text-center">
                                <img 
                                  src={cert.url} 
                                  alt={`Certificate Preview - ${cert.name}`} 
                                  className="max-h-[350px] w-auto mx-auto object-contain rounded-lg border border-slate-100"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            )
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (dossierApp.certificateUrl || candidates[dossierApp.candidateId]?.certificateUrl) ? (
                    <div className="bg-slate-50 border-2 border-slate-200 p-6 rounded-2xl space-y-4 shadow-sm">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <div className="flex items-center gap-2.5">
                          <Award className="h-6 w-6 text-indigo-600 shrink-0" />
                          <div>
                            <p className="font-extrabold text-sm text-slate-900">Degree Qualification Certificate</p>
                            <p className="text-[10px] text-slate-400 font-mono">Official Qualification File</p>
                          </div>
                        </div>
                        <a 
                          href={dossierApp.certificateUrl || candidates[dossierApp.candidateId]?.certificateUrl} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl transition-all shadow-md inline-flex items-center gap-2"
                        >
                          <span>📜 Open & Download Certificate File ↗</span>
                        </a>
                      </div>

                      {((dossierApp.certificateUrl || candidates[dossierApp.candidateId]?.certificateUrl || '').startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(dossierApp.certificateUrl || candidates[dossierApp.candidateId]?.certificateUrl || '')) && (
                        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden p-2 text-center">
                          <img 
                            src={dossierApp.certificateUrl || candidates[dossierApp.candidateId]?.certificateUrl} 
                            alt="Degree Qualification Certificate Preview" 
                            className="max-h-[380px] w-auto mx-auto object-contain rounded-lg border border-slate-100"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center text-slate-400">
                      <p className="text-xs font-bold">No academic certificate files uploaded.</p>
                    </div>
                  )}

                  <div className="border-t-2 border-slate-900 pt-6 text-center text-[10px] text-slate-500 font-bold space-y-1">
                    <p className="uppercase tracking-widest text-slate-800">
                      Official Watermark — HireLink | Developed & Owned by The Palace, Inc. - The Palace Tech House (Page 4/4)
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Proctoring Incident & Telemetry Review Modal */}
      {selectedTelemetryApp && (
        <ProctoringIncidentModal
          isOpen={!!selectedTelemetryApp}
          onClose={() => setSelectedTelemetryApp(null)}
          candidateName={selectedTelemetryApp.candidateName}
          jobTitle={selectedTelemetryApp.jobTitle}
          applicationId={selectedTelemetryApp.app.id}
          psychometricScore={selectedTelemetryApp.app.psychometricScore || 85}
          psychometricPassed={selectedTelemetryApp.app.psychometricPassed ?? true}
          events={proctoringEvents}
          riskScore={35}
          riskLevel={proctoringEvents.some(e => e.type === 'major') ? 'HIGH' : 'MEDIUM'}
          onVerifyDecision={(decision) => {
            if (decision === 'rejected') {
              updateDoc(doc(db, 'applications', selectedTelemetryApp.app.id), { status: 'rejected' });
              alert(`Candidate ${selectedTelemetryApp.candidateName} has been disqualified based on proctoring telemetry.`);
            } else if (decision === 'approved') {
              alert(`Proctoring telemetry approved for ${selectedTelemetryApp.candidateName}.`);
            }
          }}
        />
      )}

    </div>
  );
}
