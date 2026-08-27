import React, { useState, useEffect } from 'react';
import { 
  collection, 
  getDocs, 
  doc, 
  query, 
  where,
  onSnapshot,
  addDoc,
  deleteDoc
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
  Trash2,
  Bell,
  Send,
  MessageSquare,
  Copy,
  Radio,
  Megaphone,
  AlertTriangle,
  Layers,
  Sparkles,
  RefreshCw
} from 'lucide-react';

interface InstitutionDirectoryViewProps {
  userRole: 'coordinator' | 'admin';
  initialCompanyId?: string;
}

interface ActiveBroadcastNotification {
  id: string;
  title: string;
  message: string;
  targetUserType?: string;
  targetRole?: string;
  targetInstitutionId?: string;
  targetInstitutionName?: string;
  targetUserId?: string;
  targetUserEmail?: string;
  disappearingDurationHours?: number;
  priority?: string;
  createdAt: string;
  expiresAt?: string;
  createdBy?: string;
  createdByRole?: string;
  status?: string;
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

  // Active Broadcast Notifications
  const [activeNotifications, setActiveNotifications] = useState<ActiveBroadcastNotification[]>([]);
  const [showBroadcastsList, setShowBroadcastsList] = useState(false);

  // Broadcast Modal State
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [broadcastAudience, setBroadcastAudience] = useState<'applicants' | 'examiners' | 'recruiters' | 'directors' | 'institution_all' | 'global_all'>('applicants');
  const [broadcastScope, setBroadcastScope] = useState<'current_institution' | 'all_institutions'>('current_institution');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastDurationHours, setBroadcastDurationHours] = useState<number>(24);
  const [broadcastPriority, setBroadcastPriority] = useState<'normal' | 'important' | 'critical'>('normal');
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  // Direct In-App Message Modal State
  const [directMessageUser, setDirectMessageUser] = useState<{
    user: any;
    role: string;
    email: string;
    name: string;
    phone?: string;
  } | null>(null);
  const [dmTitle, setDmTitle] = useState('');
  const [dmMessage, setDmMessage] = useState('');
  const [dmDurationHours, setDmDurationHours] = useState<number>(24);
  const [isSendingDm, setIsSendingDm] = useState(false);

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

  // 2. Fetch Active In-App Notifications
  useEffect(() => {
    const unsubNotifs = onSnapshot(collection(db, 'inapp_notifications'), (snapshot) => {
      const notifs: ActiveBroadcastNotification[] = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      } as ActiveBroadcastNotification));
      // Sort newest first
      notifs.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      setActiveNotifications(notifs);
    });
    return () => unsubNotifs();
  }, []);

  // 3. Fetch Attached Data when Selected Company Changes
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
        phone: app.candidatePhone || 'N/A',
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

  // Helper for copying text
  const copyToClipboard = (text: string, label: string) => {
    if (!text || text === 'N/A') return;
    navigator.clipboard.writeText(text);
    alert(`Copied ${label}: ${text} to clipboard!`);
  };

  // Push Broadcast Handler
  const handlePushBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) {
      alert("Please enter a title and message for the broadcast.");
      return;
    }
    setIsBroadcasting(true);

    try {
      const storedUserStr = localStorage.getItem('hirelink_user');
      const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;
      const durationHours = Number(broadcastDurationHours) || 24;
      const nowMs = Date.now();
      const expiresAt = new Date(nowMs + durationHours * 3600 * 1000).toISOString();

      let targetUserType: 'role_based' | 'all_users' | 'all_directors' = 'role_based';
      let targetRole = '';

      if (broadcastAudience === 'applicants') {
        targetUserType = 'role_based';
        targetRole = 'candidate';
      } else if (broadcastAudience === 'examiners') {
        targetUserType = 'role_based';
        targetRole = 'examiner';
      } else if (broadcastAudience === 'recruiters') {
        targetUserType = 'role_based';
        targetRole = 'recruiter';
      } else if (broadcastAudience === 'directors') {
        targetUserType = 'all_directors';
        targetRole = 'director';
      } else if (broadcastAudience === 'institution_all' || broadcastAudience === 'global_all') {
        targetUserType = 'all_users';
        targetRole = 'all';
      }

      const targetInstitutionId = (broadcastScope === 'current_institution' && activeCompany) ? activeCompany.id : 'all';
      const targetInstitutionName = (broadcastScope === 'current_institution' && activeCompany) ? activeCompany.name : 'All Registered Institutions';

      await addDoc(collection(db, 'inapp_notifications'), {
        title: broadcastTitle.trim(),
        message: broadcastMessage.trim(),
        targetUserType,
        targetRole,
        targetInstitutionId,
        targetInstitutionName,
        disappearingDurationHours: durationHours,
        priority: broadcastPriority,
        createdAt: new Date().toISOString(),
        expiresAt,
        createdBy: loggedInUser?.name || 'Central Coordinator',
        createdByRole: userRole || 'coordinator',
        status: 'active',
        overwrittenByAdmin: false
      });

      // Log in coordinator_communications for administrative audit
      await addDoc(collection(db, 'coordinator_communications'), {
        subject: `[BROADCAST TO ${broadcastAudience.toUpperCase()}] ${broadcastTitle.trim()}`,
        message: broadcastMessage.trim(),
        type: 'broadcast_push',
        targetAudience: broadcastAudience,
        targetInstitution: targetInstitutionName,
        priority: broadcastPriority,
        disappearingDurationHours: durationHours,
        sentAt: new Date().toISOString(),
        sentBy: loggedInUser?.name || 'Central Coordinator'
      });

      setBroadcastTitle('');
      setBroadcastMessage('');
      setBroadcastModalOpen(false);
      alert(`✓ Push notification successfully broadcasted to ${broadcastAudience.replace('_', ' ')}! (Auto-TTL: ${durationHours} hours)`);
    } catch (err: any) {
      console.error("Broadcast push error:", err);
      alert("Failed to broadcast notification: " + (err?.message || err));
    } finally {
      setIsBroadcasting(false);
    }
  };

  // Direct In-App Message Handler
  const handleSendDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directMessageUser || !dmTitle.trim() || !dmMessage.trim()) {
      alert("Title and message are required.");
      return;
    }
    setIsSendingDm(true);

    try {
      const storedUserStr = localStorage.getItem('hirelink_user');
      const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;
      const durationHours = Number(dmDurationHours) || 24;
      const nowMs = Date.now();
      const expiresAt = new Date(nowMs + durationHours * 3600 * 1000).toISOString();

      const targetUserId = directMessageUser.user?.id || directMessageUser.user?.uid || '';
      const targetEmail = (directMessageUser.email || directMessageUser.user?.email || '').trim().toLowerCase();
      const targetName = directMessageUser.name || directMessageUser.user?.name || 'User';

      await addDoc(collection(db, 'inapp_notifications'), {
        title: dmTitle.trim(),
        message: dmMessage.trim(),
        targetUserType: 'specific_user',
        targetUserId,
        targetUserEmail: targetEmail,
        targetRole: directMessageUser.role,
        targetInstitutionId: activeCompany?.id || 'all',
        targetInstitutionName: activeCompany?.name || '',
        disappearingDurationHours: durationHours,
        createdAt: new Date().toISOString(),
        expiresAt,
        createdBy: loggedInUser?.name || 'Central Coordinator',
        createdByRole: userRole || 'coordinator',
        status: 'active',
        overwrittenByAdmin: false
      });

      await addDoc(collection(db, 'coordinator_communications'), {
        recipientId: targetUserId,
        recipientName: targetName,
        recipientEmail: targetEmail,
        recipientRole: directMessageUser.role,
        subject: dmTitle.trim(),
        message: dmMessage.trim(),
        type: 'direct_inapp_message',
        institutionName: activeCompany?.name || '',
        disappearingDurationHours: durationHours,
        sentAt: new Date().toISOString(),
        sentBy: loggedInUser?.name || 'Central Coordinator'
      });

      setDmTitle('');
      setDmMessage('');
      setDirectMessageUser(null);
      alert(`✓ In-App message delivered to ${targetName} (${directMessageUser.role})! (Auto-TTL: ${durationHours} hours)`);
    } catch (err: any) {
      console.error("Direct in-app message error:", err);
      alert("Failed to send message: " + (err?.message || err));
    } finally {
      setIsSendingDm(false);
    }
  };

  // Revoke / Delete Notification Handler
  const handleRevokeNotification = async (notifId: string) => {
    if (!window.confirm("Are you sure you want to revoke and delete this broadcast notification immediately?")) return;
    try {
      await deleteDoc(doc(db, 'inapp_notifications', notifId));
      alert("✓ Broadcast notification revoked from the live system banner.");
    } catch (err: any) {
      console.error("Error revoking notification:", err);
      alert("Failed to revoke: " + (err?.message || err));
    }
  };

  return (
    <div className="space-y-6" id="institution_directory_root">
      {/* Header Banner with Push Broadcast Action */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="h-6 w-6 text-indigo-400" />
              <h2 className="text-xl font-black tracking-tight">Institution Directory & Staff Hierarchy</h2>
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Inspect organizational structures, verified staff hierarchy, and dispatch targeted broadcast push notifications to Applicants, Examiners, Recruiters, and Directors.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setBroadcastModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <Megaphone className="h-4 w-4 text-indigo-200 animate-pulse" />
              <span>Push Broadcast Notification</span>
            </button>
            <button
              type="button"
              onClick={() => setShowBroadcastsList(!showBroadcastsList)}
              className={`text-xs font-bold px-3.5 py-2.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                showBroadcastsList 
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-black' 
                  : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/20'
              }`}
            >
              <Bell className="h-4 w-4" />
              <span>Active Broadcasts ({activeNotifications.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Broadcasts Manager Panel */}
      {showBroadcastsList && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-indigo-600 animate-pulse" />
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                Live Active In-App Broadcast Notifications ({activeNotifications.length})
              </h3>
            </div>
            <button 
              onClick={() => setShowBroadcastsList(false)}
              className="text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              Close Panel
            </button>
          </div>

          {activeNotifications.length === 0 ? (
            <p className="text-xs text-slate-500 italic text-center py-4">No active broadcast notifications currently published in the system.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
              {activeNotifications.map(notif => (
                <div key={notif.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col justify-between gap-2 text-xs">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900 dark:text-white text-xs truncate">{notif.title}</span>
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                        notif.priority === 'critical' ? 'bg-rose-100 text-rose-800' :
                        notif.priority === 'important' ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-800'
                      }`}>
                        {notif.targetRole || notif.targetUserType || 'Audience'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{notif.message}</p>
                    <div className="text-[10px] text-slate-400 font-mono mt-2 flex flex-wrap gap-2">
                      <span>Scope: {notif.targetInstitutionName || 'Global'}</span>
                      <span>• TTL: {notif.disappearingDurationHours || 24}h</span>
                      <span>• By: {notif.createdBy || 'Coordinator'}</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRevokeNotification(notif.id)}
                      className="px-2.5 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Revoke Broadcast</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-indigo-600" />
                      Staff Hierarchy & User Dossiers
                    </p>
                    <span className="text-[11px] text-slate-500 italic">
                      Contact info shown below for external reach. Use In-App message for portal alerts.
                    </span>
                  </div>

                  {/* LEVEL 1: INSTITUTION DIRECTOR */}
                  <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-4 rounded-xl space-y-3 shadow-md">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-amber-400 text-slate-950 text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full">
                          Level 1: Executive Director
                        </span>
                        <span className="text-sm font-extrabold text-white">
                          {resolvedDirector?.name || activeCompany.name + ' Executive Director'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDirectMessageUser({
                            user: resolvedDirector,
                            role: 'director',
                            email: resolvedDirector?.email || activeCompany.directorId || '',
                            name: resolvedDirector?.name || 'Executive Director',
                            phone: resolvedDirector?.phone
                          })}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>In-App Message</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedUserModal({
                            user: resolvedDirector,
                            role: 'director',
                            details: activeCompany
                          })}
                          className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-indigo-300" />
                          <span>Open File</span>
                        </button>
                      </div>
                    </div>

                    {/* Direct Contact Info Details Display */}
                    <div className="bg-slate-800/80 rounded-lg p-2.5 border border-indigo-900/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300 truncate mr-2">Email: {resolvedDirector?.email || activeCompany.directorId || 'N/A'}</span>
                        {resolvedDirector?.email && (
                          <button 
                            type="button"
                            onClick={() => copyToClipboard(resolvedDirector.email, 'Email')}
                            className="p-1 hover:text-indigo-300 text-slate-400"
                            title="Copy Email"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300 truncate mr-2">Phone: {resolvedDirector?.phone || '+250 788 000 000'}</span>
                        {resolvedDirector?.phone && (
                          <button 
                            type="button"
                            onClick={() => copyToClipboard(resolvedDirector.phone, 'Phone')}
                            className="p-1 hover:text-indigo-300 text-slate-400"
                            title="Copy Phone"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        )}
                      </div>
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
                          <div key={rec.id || rec.uid || rec.email} className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2.5">
                            <div>
                              <p className="text-xs font-bold text-slate-900 dark:text-white">{rec.name || rec.recruiterName || 'Recruitment Officer'}</p>
                              <div className="mt-1 space-y-0.5 text-[11px] text-slate-500 font-mono">
                                <div className="flex items-center justify-between">
                                  <span className="truncate mr-2">Email: {rec.email || 'N/A'}</span>
                                  {rec.email && (
                                    <button onClick={() => copyToClipboard(rec.email, 'Email')} className="p-0.5 text-slate-400 hover:text-indigo-600">
                                      <Copy className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="truncate mr-2">Phone: {rec.phone || 'N/A'}</span>
                                  {rec.phone && (
                                    <button onClick={() => copyToClipboard(rec.phone, 'Phone')} className="p-0.5 text-slate-400 hover:text-indigo-600">
                                      <Copy className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => setDirectMessageUser({
                                  user: rec,
                                  role: 'recruiter',
                                  email: rec.email || '',
                                  name: rec.name || 'Recruitment Officer',
                                  phone: rec.phone
                                })}
                                className="flex-1 py-1 px-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold rounded-lg hover:bg-indigo-100 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <MessageSquare className="h-3 w-3" />
                                <span>In-App Message</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedUserModal({ user: rec, role: 'recruiter' })}
                                className="py-1 px-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold rounded-lg hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="h-3 w-3" />
                                <span>View File</span>
                              </button>
                            </div>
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
                          <div key={ex.id || ex.email} className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2.5">
                            <div>
                              <p className="text-xs font-bold text-slate-900 dark:text-white">{ex.name || 'Technical Examiner'}</p>
                              {ex.assignedVacancy && (
                                <p className="text-[10px] text-purple-600 font-bold">Assigned Vacancy: {ex.assignedVacancy}</p>
                              )}
                              <div className="mt-1 space-y-0.5 text-[11px] text-slate-500 font-mono">
                                <div className="flex items-center justify-between">
                                  <span className="truncate mr-2">Email: {ex.email || 'N/A'}</span>
                                  {ex.email && (
                                    <button onClick={() => copyToClipboard(ex.email, 'Email')} className="p-0.5 text-slate-400 hover:text-purple-600">
                                      <Copy className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="truncate mr-2">Phone: {ex.phone || 'N/A'}</span>
                                  {ex.phone && (
                                    <button onClick={() => copyToClipboard(ex.phone, 'Phone')} className="p-0.5 text-slate-400 hover:text-purple-600">
                                      <Copy className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => setDirectMessageUser({
                                  user: ex,
                                  role: 'examiner',
                                  email: ex.email || '',
                                  name: ex.name || 'Technical Examiner',
                                  phone: ex.phone
                                })}
                                className="flex-1 py-1 px-2 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-[10px] font-bold rounded-lg hover:bg-purple-100 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <MessageSquare className="h-3 w-3" />
                                <span>In-App Message</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedUserModal({ user: ex, role: 'examiner' })}
                                className="py-1 px-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold rounded-lg hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="h-3 w-3" />
                                <span>View File</span>
                              </button>
                            </div>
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
                            <div key={cand.id} className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2">
                              <div>
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{cand.name}</p>
                                <div className="mt-1 space-y-0.5 text-[10px] text-slate-500 font-mono">
                                  <div className="flex items-center justify-between">
                                    <span className="truncate mr-1">Email: {cand.email || 'N/A'}</span>
                                    {cand.email && (
                                      <button onClick={() => copyToClipboard(cand.email, 'Email')} className="p-0.5 text-slate-400 hover:text-emerald-600">
                                        <Copy className="h-2.5 w-2.5" />
                                      </button>
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="truncate mr-1">Phone: {cand.phone || 'N/A'}</span>
                                    {cand.phone && (
                                      <button onClick={() => copyToClipboard(cand.phone, 'Phone')} className="p-0.5 text-slate-400 hover:text-emerald-600">
                                        <Copy className="h-2.5 w-2.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <p className="text-[10px] text-indigo-600 font-medium truncate mt-1">
                                  NID: {cand.idCardNumber || 'N/A'} • {userApps.length} Applications
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                                <button
                                  type="button"
                                  onClick={() => setDirectMessageUser({
                                    user: cand,
                                    role: 'candidate',
                                    email: cand.email || '',
                                    name: cand.name || 'Candidate',
                                    phone: cand.phone
                                  })}
                                  className="flex-1 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded hover:bg-indigo-100 flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <MessageSquare className="h-3 w-3" />
                                  <span>In-App</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedUserModal({ user: cand, role: 'candidate', apps: userApps })}
                                  className="flex-1 py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded hover:bg-emerald-100 flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>Dossier</span>
                                </button>
                              </div>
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

      {/* BROADCAST PUSH NOTIFICATION MODAL */}
      {broadcastModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-2xl animate-scale-in text-sm">
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Megaphone className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  Push Broadcast Notification
                </h3>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                  Push live in-app notifications to targeted cohorts across the portal.
                </p>
              </div>
              <button 
                onClick={() => setBroadcastModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePushBroadcast} className="space-y-4">
              {/* Category Selector */}
              <div>
                <label className="block font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                  1. Target Audience Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setBroadcastAudience('applicants')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                      broadcastAudience === 'applicants'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <User className="h-4 w-4" />
                    <span>Applicants / Candidates</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroadcastAudience('examiners')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                      broadcastAudience === 'examiners'
                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Examiners</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroadcastAudience('recruiters')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                      broadcastAudience === 'recruiters'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Briefcase className="h-4 w-4" />
                    <span>Recruiters</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroadcastAudience('directors')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                      broadcastAudience === 'directors'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Building2 className="h-4 w-4" />
                    <span>Directors</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroadcastAudience('institution_all')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                      broadcastAudience === 'institution_all'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                    <span>Institution (All Staff)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroadcastAudience('global_all')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                      broadcastAudience === 'global_all'
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Layers className="h-4 w-4" />
                    <span>Global (All Users)</span>
                  </button>
                </div>
              </div>

              {/* Institution Scope & TTL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-xs text-slate-700 dark:text-slate-300 mb-1">
                    2. Institution Scope
                  </label>
                  <select
                    value={broadcastScope}
                    onChange={(e: any) => setBroadcastScope(e.target.value)}
                    className="w-full text-xs font-bold px-3 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="current_institution">Current Institution: {activeCompany?.name || 'Selected'}</option>
                    <option value="all_institutions">All Registered Institutions (Global)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-xs text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-indigo-600" />
                    <span>3. Disappearing Duration (TTL)</span>
                  </label>
                  <select
                    value={broadcastDurationHours}
                    onChange={(e) => setBroadcastDurationHours(Number(e.target.value))}
                    className="w-full text-xs font-bold px-3 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value={1}>1 Hour</option>
                    <option value={6}>6 Hours</option>
                    <option value={12}>12 Hours</option>
                    <option value={24}>24 Hours (1 Day)</option>
                    <option value={48}>48 Hours (2 Days)</option>
                    <option value={72}>72 Hours (3 Days)</option>
                    <option value={168}>7 Days</option>
                    <option value={720}>30 Days</option>
                  </select>
                </div>
              </div>

              {/* Notification Priority */}
              <div>
                <label className="block font-bold text-xs text-slate-700 dark:text-slate-300 mb-1">
                  4. Priority Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['normal', 'important', 'critical'] as const).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setBroadcastPriority(p)}
                      className={`py-2 px-2 text-xs font-bold rounded-lg border capitalize cursor-pointer transition-all ${
                        broadcastPriority === p
                          ? p === 'critical' ? 'bg-rose-600 text-white border-rose-600' :
                            p === 'important' ? 'bg-amber-500 text-white border-amber-500' : 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-xs text-slate-700 dark:text-slate-300 mb-1">
                  5. Headline / Title
                </label>
                <input 
                  type="text" 
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="e.g. Schedule Update for Psychometric Examination Cohorts"
                  className="w-full text-sm px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-xs"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-xs text-slate-700 dark:text-slate-300 mb-1">
                  6. Broadcast Message Content
                </label>
                <textarea 
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  rows={4}
                  placeholder="Enter detailed broadcast notification instructions..."
                  className="w-full text-sm px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-xs"
                  required
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isBroadcasting}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all text-sm"
                >
                  <Send className="h-4 w-4" />
                  <span>{isBroadcasting ? 'Broadcasting...' : `Push Notification to ${broadcastAudience.replace('_', ' ').toUpperCase()}`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIRECT IN-APP MESSAGE MODAL */}
      {directMessageUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-2xl animate-scale-in text-sm">
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  Send In-App Message
                </h3>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                  Direct in-app banner delivery to user's portal dashboard.
                </p>
              </div>
              <button 
                onClick={() => setDirectMessageUser(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Recipient Details */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-white">{directMessageUser.name}</span>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                  {directMessageUser.role}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="truncate mr-1">Email: {directMessageUser.email || 'N/A'}</span>
                  {directMessageUser.email && (
                    <button onClick={() => copyToClipboard(directMessageUser.email, 'Email')} className="p-0.5 text-slate-400 hover:text-indigo-600">
                      <Copy className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="truncate mr-1">Phone: {directMessageUser.phone || 'N/A'}</span>
                  {directMessageUser.phone && (
                    <button onClick={() => copyToClipboard(directMessageUser.phone, 'Phone')} className="p-0.5 text-slate-400 hover:text-indigo-600">
                      <Copy className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <form onSubmit={handleSendDirectMessage} className="space-y-4">
              <div>
                <label className="block font-bold text-xs text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Active Duration (Auto-TTL)</span>
                </label>
                <select
                  value={dmDurationHours}
                  onChange={(e) => setDmDurationHours(Number(e.target.value))}
                  className="w-full text-xs font-bold px-3 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value={1}>1 Hour</option>
                  <option value={6}>6 Hours</option>
                  <option value={12}>12 Hours</option>
                  <option value={24}>24 Hours (1 Day)</option>
                  <option value={48}>48 Hours (2 Days)</option>
                  <option value={72}>72 Hours (3 Days)</option>
                  <option value={168}>7 Days</option>
                  <option value={720}>30 Days</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-xs text-slate-700 dark:text-slate-300 mb-1">Subject / Headline</label>
                <input 
                  type="text" 
                  value={dmTitle}
                  onChange={(e) => setDmTitle(e.target.value)}
                  placeholder="Official Notice / Review Feedback"
                  className="w-full text-sm px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-xs"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-xs text-slate-700 dark:text-slate-300 mb-1">Message Content</label>
                <textarea 
                  value={dmMessage}
                  onChange={(e) => setDmMessage(e.target.value)}
                  rows={4}
                  placeholder="Write direct message to be displayed on user's portal dashboard..."
                  className="w-full text-sm px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-xs"
                  required
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSendingDm}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all text-sm"
                >
                  <Send className="h-4 w-4" />
                  <span>{isSendingDm ? 'Delivering...' : 'Send In-App Message to User'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700 dark:text-slate-300 font-mono">
                <div className="flex items-center justify-between">
                  <span><span className="text-slate-400">Full Name:</span> <strong className="text-slate-900 dark:text-white">{selectedUserModal.user.name || 'N/A'}</strong></span>
                </div>
                <div className="flex items-center justify-between">
                  <span><span className="text-slate-400">Email:</span> <strong className="text-slate-900 dark:text-white">{selectedUserModal.user.email || 'N/A'}</strong></span>
                  {selectedUserModal.user.email && (
                    <button onClick={() => copyToClipboard(selectedUserModal.user.email, 'Email')} className="p-1 text-slate-400 hover:text-indigo-600">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div><span className="text-slate-400">System Role:</span> <strong className="text-indigo-600 uppercase">{selectedUserModal.role}</strong></div>
                <div><span className="text-slate-400">User ID / UID:</span> <strong>{selectedUserModal.user.id || selectedUserModal.user.uid || 'N/A'}</strong></div>
                <div className="flex items-center justify-between">
                  <span><span className="text-slate-400">National ID:</span> <strong>{selectedUserModal.user.idCardNumber || 'N/A'}</strong></span>
                  {selectedUserModal.user.idCardNumber && (
                    <button onClick={() => copyToClipboard(selectedUserModal.user.idCardNumber, 'National ID')} className="p-1 text-slate-400 hover:text-indigo-600">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span><span className="text-slate-400">Phone:</span> <strong>{selectedUserModal.user.phone || 'N/A'}</strong></span>
                  {selectedUserModal.user.phone && (
                    <button onClick={() => copyToClipboard(selectedUserModal.user.phone, 'Phone')} className="p-1 text-slate-400 hover:text-indigo-600">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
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

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  const targetUser = selectedUserModal.user;
                  const targetRole = selectedUserModal.role;
                  setSelectedUserModal(null);
                  setDirectMessageUser({
                    user: targetUser,
                    role: targetRole,
                    email: targetUser.email || '',
                    name: targetUser.name || 'User',
                    phone: targetUser.phone
                  });
                }}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Send In-App Message</span>
              </button>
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
