import React, { useState, useEffect } from 'react';
import { 
  collection, 
  getDocs, 
  doc, 
  query, 
  where,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../firebase';
import { Company, Job, Application, OrgUser, Candidate } from '../types';
import { 
  Building2, 
  Users, 
  Briefcase, 
  FileText, 
  ShieldCheck, 
  UserCheck, 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Award, 
  Search, 
  Eye, 
  X, 
  ChevronRight, 
  BookOpen, 
  AlertCircle,
  FileCheck,
  Download,
  CheckCircle,
  Clock,
  Trash2
} from 'lucide-react';

interface InstitutionDirectoryViewProps {
  userRole: 'coordinator' | 'admin';
  initialCompanyId?: string;
}

export default function InstitutionDirectoryView({ userRole, initialCompanyId }: InstitutionDirectoryViewProps) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(initialCompanyId || '');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Institution Data States
  const [directorUser, setDirectorUser] = useState<any | null>(null);
  const [companySubUsers, setCompanySubUsers] = useState<any[]>([]);
  const [globalUsers, setGlobalUsers] = useState<any[]>([]);
  const [orgUsersList, setOrgUsersList] = useState<any[]>([]);
  const [institutionJobs, setInstitutionJobs] = useState<Job[]>([]);
  const [institutionApps, setInstitutionApps] = useState<Application[]>([]);
  const [candidatesList, setCandidatesList] = useState<Candidate[]>([]);

  // User Profile Modal State
  const [selectedUserModal, setSelectedUserModal] = useState<{
    user: any;
    role: string;
    details?: any;
    apps?: Application[];
  } | null>(null);

  // 1. Fetch Companies List
  useEffect(() => {
    const unsubCompanies = onSnapshot(collection(db, 'companies'), (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Company));
      setCompanies(list);
      if (list.length > 0 && !selectedCompanyId) {
        setSelectedCompanyId(list[0].id);
      }
      setLoading(false);
    });
    return () => unsubCompanies();
  }, []);

  // 2. Fetch Attached Data when Selected Company Changes
  useEffect(() => {
    if (!selectedCompanyId) return;

    // A. Fetch Jobs for Company
    const unsubJobs = onSnapshot(collection(db, 'companies', selectedCompanyId, 'jobs'), (snapshot) => {
      const jList = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Job));
      setInstitutionJobs(jList);

      // B. Fetch Applications for each job
      const allApps: Application[] = [];
      const fetchApps = async () => {
        for (const jDoc of snapshot.docs) {
          const appSnap = await getDocs(collection(db, 'companies', selectedCompanyId, 'jobs', jDoc.id, 'applications'));
          appSnap.docs.forEach(ad => {
            allApps.push({ id: ad.id, ...ad.data() } as Application);
          });
        }
        setInstitutionApps(allApps);
      };
      fetchApps();
    });

    // C. Fetch Company Users Subcollection (companies/{selectedCompanyId}/users)
    const unsubCompUsers = onSnapshot(collection(db, 'companies', selectedCompanyId, 'users'), (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setCompanySubUsers(list);
    });

    // D. Fetch Global users collection
    const unsubGlobalUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setGlobalUsers(list);
    });

    // E. Fetch Global orgUsers collection
    const unsubOrgUsers = onSnapshot(collection(db, 'orgUsers'), (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setOrgUsersList(list);
    });

    // F. Fetch Director User Details
    const selectedComp = companies.find(c => c.id === selectedCompanyId);
    if (selectedComp && selectedComp.directorId) {
      getDocs(query(collection(db, 'users'), where('uid', '==', selectedComp.directorId))).then(snap => {
        if (!snap.empty) {
          setDirectorUser({ id: snap.docs[0].id, ...snap.docs[0].data() });
        } else {
          setDirectorUser(null);
        }
      });
    }

    // G. Fetch Candidates List
    const unsubCandidates = onSnapshot(collection(db, 'candidates'), (snapshot) => {
      const cList = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Candidate));
      setCandidatesList(cList);
    });

    return () => {
      unsubJobs();
      unsubCompUsers();
      unsubGlobalUsers();
      unsubOrgUsers();
      unsubCandidates();
    };
  }, [selectedCompanyId, companies]);

  const activeCompany = companies.find(c => c.id === selectedCompanyId);

  // Combine staff across all sources for active company
  const staffMap = new Map<string, any>();

  const processStaff = (u: any) => {
    if (!u) return;
    const key = (u.email || u.uid || u.id || '').toLowerCase();
    if (!key) return;
    if (!staffMap.has(key)) {
      staffMap.set(key, u);
    } else {
      staffMap.set(key, { ...staffMap.get(key), ...u });
    }
  };

  companySubUsers.forEach(processStaff);

  globalUsers.forEach(u => {
    if (
      u.companyId === selectedCompanyId ||
      (activeCompany && u.companyName && u.companyName.toLowerCase() === activeCompany.name.toLowerCase()) ||
      (activeCompany && activeCompany.directorId && (u.uid === activeCompany.directorId || u.email === activeCompany.directorId))
    ) {
      processStaff(u);
    }
  });

  orgUsersList.forEach(u => {
    if (u.companyId === selectedCompanyId) {
      processStaff(u);
    }
  });

  const allStaff = Array.from(staffMap.values());

  // Level 1: Executive Director
  const directorMatch = allStaff.find(u => u.role === 'director' || u.uid === activeCompany?.directorId || u.email === activeCompany?.directorId) || directorUser;
  const resolvedDirector = directorMatch || {
    name: activeCompany ? activeCompany.name + ' Executive Director' : 'Executive Director',
    email: activeCompany?.directorId || 'N/A',
    uid: activeCompany?.directorId || 'DIR-EXEC',
    role: 'director'
  };

  // Level 2: Recruitment Officers
  const recruiters = allStaff.filter(u => u.role === 'recruiter' || u.role === 'recruitment_officer');

  // Level 3: Technical Examination Officers
  const examinersMap = new Map<string, any>();
  allStaff.filter(u => u.role === 'examiner').forEach(u => {
    const key = (u.email || u.id || u.uid || '').toLowerCase();
    if (key) examinersMap.set(key, u);
  });

  institutionJobs.forEach(job => {
    if (job.examinerEmail || job.examinerName) {
      const key = (job.examinerEmail || job.examinerName || job.examinerId || '').toLowerCase();
      if (key && !examinersMap.has(key)) {
        examinersMap.set(key, {
          id: job.examinerId || `ex_${job.id}`,
          name: job.examinerName || job.examinerEmail || 'Technical Examiner',
          email: job.examinerEmail || 'Assigned to: ' + job.title,
          role: 'examiner',
          assignedVacancy: job.title
        });
      }
    }
  });

  const examiners = Array.from(examinersMap.values());

  // Level 4: Applicants & Candidate Cohort
  const candidateMap = new Map<string, any>();
  candidatesList.forEach(c => {
    const key = (c.email || c.id || c.uid || '').toLowerCase();
    if (key) candidateMap.set(key, c);
  });

  institutionApps.forEach(app => {
    const emailKey = (app.candidateEmail || '').toLowerCase();
    const idKey = (app.candidateId || '').toLowerCase();
    const existing = candidateMap.get(idKey) || candidateMap.get(emailKey);

    if (!existing && (app.candidateEmail || app.candidateName)) {
      candidateMap.set(emailKey || idKey || app.id, {
        id: app.candidateId || app.id,
        name: app.candidateName || 'Applicant Candidate',
        email: app.candidateEmail || 'N/A',
        idCardNumber: app.candidateIdCardNumber || 'Verified Candidate',
        role: 'candidate'
      });
    }
  });

  const companyCandidates = Array.from(candidateMap.values()).filter(cand => {
    return institutionApps.some(a =>
      (a.candidateId && cand.id && a.candidateId === cand.id) ||
      (a.candidateEmail && cand.email && a.candidateEmail.toLowerCase() === cand.email.toLowerCase()) ||
      (a.candidateName && cand.name && a.candidateName.toLowerCase() === cand.name.toLowerCase())
    );
  });

  // Search filtering
  const filteredCompanies = companies.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.plan.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6" id="institution_directory_root">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="h-6 w-6 text-indigo-400" />
              <h2 className="text-xl font-black tracking-tight">Institution Hierarchy & User File Directory</h2>
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Comprehensive institutional management portal for {userRole === 'admin' ? 'Super Admins' : 'System Coordinators'}. Inspect organizational structures, attached directors, recruitment officers, examination officers, candidate dossiers, vacancies, and exams.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-xs font-mono font-bold px-3 py-1 rounded-full uppercase">
              {companies.length} Registered Institutions
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Institution Selector, Right Hierarchy Details */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Institution List */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Filter institutions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {filteredCompanies.map(c => {
              const isSelected = c.id === selectedCompanyId;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCompanyId(c.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-800 shadow-sm' 
                      : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-slate-900 dark:text-white truncate">{c.name}</span>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                      c.plan === 'Enterprise' ? 'bg-purple-100 text-purple-800' :
                      c.plan === 'Growth' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {c.plan}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2 font-mono">
                    <span>Status: <strong className={c.status === 'disabled' ? 'text-red-600' : 'text-emerald-600'}>{c.status || 'active'}</strong></span>
                    <ChevronRight className={`h-3 w-3 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Hierarchy Tree & Detail Directory */}
        <div className="lg:col-span-3 space-y-6">
          {activeCompany ? (
            <>
              {/* Selected Institution Banner & Overview */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-5 w-5 text-indigo-600" />
                      <h3 className="text-lg font-black text-slate-900 dark:text-white">{activeCompany.name}</h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        ID: {activeCompany.id}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Billing Plan: <strong>{activeCompany.plan}</strong> ({activeCompany.billingStatus}) • Account Status: <strong className={activeCompany.status === 'disabled' ? 'text-rose-600' : 'text-emerald-600'}>{activeCompany.status || 'Active'}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <div className="bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 p-2.5 rounded-xl text-center min-w-[90px]">
                      <p className="text-[10px] font-bold text-indigo-600 uppercase">Vacancies</p>
                      <p className="text-base font-black text-slate-900 dark:text-white">{institutionJobs.length}</p>
                    </div>
                    <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-900 p-2.5 rounded-xl text-center min-w-[90px]">
                      <p className="text-[10px] font-bold text-emerald-600 uppercase">Applicants</p>
                      <p className="text-base font-black text-slate-900 dark:text-white">{institutionApps.length}</p>
                    </div>
                    <div className="bg-purple-50 dark:bg-purple-950/50 border border-purple-100 dark:border-purple-900 p-2.5 rounded-xl text-center min-w-[90px]">
                      <p className="text-[10px] font-bold text-purple-600 uppercase">Attached Staff</p>
                      <p className="text-base font-black text-slate-900 dark:text-white">{recruiters.length + examiners.length + (resolvedDirector ? 1 : 0)}</p>
                    </div>
                  </div>
                </div>

                {/* Structured Organizational Hierarchy Section */}
                <div className="space-y-4">
                  <p className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-indigo-600" />
                    Organizational Hierarchy & User File Directory
                  </p>

                  {/* LEVEL 1: INSTITUTION DIRECTOR */}
                  <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-4 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="bg-amber-400 text-slate-950 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                          Level 1: Executive Director
                        </span>
                        <span className="text-xs font-extrabold text-white">
                          {resolvedDirector?.name || activeCompany.name + ' Executive Director'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedUserModal({
                          user: resolvedDirector,
                          role: 'director',
                          details: activeCompany
                        })}
                        className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="h-3 w-3 text-indigo-300" />
                        <span>Open Director File</span>
                      </button>
                    </div>
                    <div className="text-xs text-slate-300 font-mono flex flex-wrap gap-4">
                      <span>Email: {resolvedDirector?.email || activeCompany.directorId || 'N/A'}</span>
                      <span>UID: {resolvedDirector?.uid || resolvedDirector?.id || activeCompany.directorId || 'DIR-EXEC'}</span>
                      <span>Status: Verified Executive</span>
                    </div>
                  </div>

                  {/* LEVEL 2: RECRUITMENT OFFICERS */}
                  <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <Briefcase className="h-3.5 w-3.5 text-indigo-600" />
                        Level 2: Recruitment Officers ({recruiters.length})
                      </span>
                    </div>
                    {recruiters.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No recruiters attached to this institution yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {recruiters.map(rec => (
                          <div key={rec.id || rec.uid || rec.email} className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                            <div>
                              <p className="text-xs font-bold text-slate-900 dark:text-white">{rec.name || rec.recruiterName || 'Recruitment Officer'}</p>
                              <p className="text-[10px] text-slate-500 font-mono">{rec.email}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedUserModal({ user: rec, role: 'recruiter' })}
                              className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded-md hover:bg-indigo-100 flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                              <span>View File</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* LEVEL 3: EXAMINERS PANEL */}
                  <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-purple-600" />
                        Level 3: Technical Examination Officers ({examiners.length})
                      </span>
                    </div>
                    {examiners.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No technical examiners attached or assigned to vacancies yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {examiners.map(ex => (
                          <div key={ex.id || ex.email} className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                            <div>
                              <p className="text-xs font-bold text-slate-900 dark:text-white">{ex.name || 'Technical Examiner'}</p>
                              <p className="text-[10px] text-slate-500 font-mono">{ex.email}</p>
                              {ex.assignedVacancy && (
                                <p className="text-[9px] text-purple-600 font-medium">Vacancy: {ex.assignedVacancy}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedUserModal({ user: ex, role: 'examiner' })}
                              className="px-2.5 py-1 bg-purple-50 text-purple-700 text-[10px] font-bold rounded-md hover:bg-purple-100 flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                              <span>View File</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* LEVEL 4: CANDIDATE POOL */}
                  <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-emerald-600" />
                        Level 4: Applicants & Candidates Pool ({companyCandidates.length})
                      </span>
                    </div>
                    {companyCandidates.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No candidates registered or applied to this institution's vacancies yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1">
                        {companyCandidates.map(cand => {
                          const userApps = institutionApps.filter(a => a.candidateId === cand.id || a.candidateEmail === cand.email);
                          return (
                            <div key={cand.id} className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                              <div>
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{cand.name}</p>
                                <p className="text-[10px] text-slate-500 font-mono truncate">{cand.email}</p>
                                <p className="text-[10px] text-indigo-600 font-medium truncate mt-0.5">
                                  NID: {cand.idCardNumber || 'N/A'} • {userApps.length} Applications
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedUserModal({ user: cand, role: 'candidate', apps: userApps })}
                                className="w-full py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded hover:bg-emerald-100 flex items-center justify-center gap-1"
                              >
                                <Eye className="h-3 w-3" />
                                <span>Inspect Candidate File</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Vacancies & Exams Detailed Overview */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
                <p className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-indigo-600" />
                  Vacancies & Technical Examinations Catalog
                </p>

                <div className="space-y-3">
                  {institutionJobs.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No vacancies posted by this institution.</p>
                  ) : (
                    institutionJobs.map(job => {
                      const jobApps = institutionApps.filter(a => a.jobId === job.id);
                      return (
                        <div key={job.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900 dark:text-white">{job.title}</span>
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                job.status === 'published' ? 'bg-emerald-100 text-emerald-800' :
                                job.status === 'deletion_requested' ? 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse' :
                                job.status === 'deleted' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                              }`}>
                                {job.status === 'deletion_requested' ? '⚠️ Deletion Pending Approval' : job.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Contract: <strong>{job.employmentType || 'Under-Contract'}</strong> • Applicants: <strong>{jobApps.length}</strong> • Pass score: <strong>{job.examPassScore}%</strong>
                            </p>
                            {job.deletionReason && (
                              <p className="text-[10px] text-amber-700 dark:text-amber-300 font-mono bg-amber-50 dark:bg-amber-950/40 p-1.5 rounded border border-amber-200">
                                Deletion Reason: "{job.deletionReason}"
                              </p>
                            )}
                          </div>
                          <div className="text-right text-[11px] text-slate-500 font-mono">
                            <div>Exam Site: <span className="text-indigo-600 font-bold">{job.examSiteUrl || 'Default'}</span></div>
                            <div>Duration: {job.examDurationMinutes} Mins</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-slate-500 text-xs">
              Select an institution from the left sidebar to inspect its organizational structure, user files, and vacancies.
            </div>
          )}
        </div>
      </div>

      {/* USER DOSSIER & PROFILE FILE MODAL */}
      {selectedUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                  User File Profile: {selectedUserModal.role}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {selectedUserModal.user.name || selectedUserModal.user.email}
                </h3>
              </div>
              <button
                onClick={() => setSelectedUserModal(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3 text-slate-700 dark:text-slate-300 font-mono">
                <div><span className="text-slate-400">Full Name:</span> <strong className="text-slate-900 dark:text-white">{selectedUserModal.user.name || 'N/A'}</strong></div>
                <div><span className="text-slate-400">Email Address:</span> <strong className="text-slate-900 dark:text-white">{selectedUserModal.user.email || 'N/A'}</strong></div>
                <div><span className="text-slate-400">System Role:</span> <strong className="text-indigo-600 uppercase">{selectedUserModal.role}</strong></div>
                <div><span className="text-slate-400">User ID / UID:</span> <strong>{selectedUserModal.user.id || selectedUserModal.user.uid || 'N/A'}</strong></div>
                <div><span className="text-slate-400">National ID Card:</span> <strong>{selectedUserModal.user.idCardNumber || 'N/A'}</strong></div>
                <div><span className="text-slate-400">Contact Phone:</span> <strong>{selectedUserModal.user.phone || 'N/A'}</strong></div>
              </div>

              {/* Candidates Specific Info */}
              {selectedUserModal.role === 'candidate' && selectedUserModal.apps && (
                <div className="space-y-2">
                  <p className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                    Candidate Submitted Applications ({selectedUserModal.apps.length})
                  </p>
                  <div className="space-y-2">
                    {selectedUserModal.apps.map(app => (
                      <div key={app.id} className="p-3 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-lg border border-indigo-100 dark:border-indigo-900/50 text-[11px] flex justify-between items-center">
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">Applied Stage: <span className="text-indigo-600 uppercase">{app.stage}</span></p>
                          <p className="text-[10px] text-slate-500">Psychometric: {app.psychometricScore || 0}% | Exam: {app.examScore || 0}%</p>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                          {app.certificateMatch ? 'Certificate Matched' : 'Pending Verification'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedUserModal(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all cursor-pointer"
              >
                Close User File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
