import React, { useState, useEffect } from 'react';
import { 
  collection, 
  collectionGroup,
  getDocs, 
  getDoc,
  doc, 
  setDoc, 
  updateDoc,
  addDoc, 
  deleteDoc,
  query, 
  where,
  onSnapshot
} from 'firebase/firestore';
import { db, getSimilarity, calculateSimpleHash, seedQuestions } from '../firebase';
import { sendSystemNotificationEmail } from '../utils/statusNotificationService';
import { GlobalQuestion, Company, Exam } from '../types';
import { normalizeCategory, PSYCHOMETRIC_CATEGORIES } from '../utils/categoryUtils';
import { 
  ShieldAlert, 
  Plus, 
  Building2, 
  Activity, 
  CheckCircle, 
  XCircle, 
  AlertOctagon, 
  Sparkles, 
  Trash2, 
  HelpCircle,
  TrendingUp,
  Fingerprint,
  UserCheck,
  Award,
  FileText,
  Lock,
  Unlock,
  Shield,
  Clock,
  Eye,
  Check,
  X,
  Search,
  FolderArchive
} from 'lucide-react';
import CandidateDossierManager from './CandidateDossierManager';
import SecurityProctoringDashboard from './SecurityProctoringDashboard';
import InstitutionDirectoryView from './InstitutionDirectoryView';
import InAppNotificationsBanner from './InAppNotificationsBanner';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<'candidate_dossiers' | 'institutions_hierarchy' | 'monitor' | 'organizations' | 'questions' | 'certificates' | 'workers' | 'exams' | 'communications'>('candidate_dossiers');
  const [questions, setQuestions] = useState<GlobalQuestion[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [directors, setDirectors] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [coordinatorComms, setCoordinatorComms] = useState<any[]>([]);
  const [inappNotifications, setInappNotifications] = useState<any[]>([]);
  
  // High level system statistics
  const [applications, setApplications] = useState<any[]>([]);
  const [proctorEvents, setProctorEvents] = useState<any[]>([]);
  const [examSessions, setExamSessions] = useState<any[]>([]);
  const [appeals, setAppeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Worker Form state
  const [workerName, setWorkerName] = useState('');
  const [workerEmail, setWorkerEmail] = useState('');
  const [workerRole, setWorkerRole] = useState<'coordinator' | 'registrar'>('coordinator');
  const [workerSuccess, setWorkerSuccess] = useState(false);

  // New Company form states
  const [companyName, setCompanyName] = useState('');
  const [companyPlan, setCompanyPlan] = useState<'Free' | 'Growth' | 'Enterprise'>('Growth');
  const [directorId, setDirectorId] = useState('director_user');

  // New Question form states
  const [category, setCategory] = useState('Abstract Reasoning');
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(2);
  const [questionText, setQuestionText] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState<number>(0); // 0-3 index
  const [marks, setMarks] = useState<number>(2);

  // New Certificate form states
  const [certName, setCertName] = useState('');
  const [certCategory, setCertCategory] = useState('Academic');
  const [certIssuer, setCertIssuer] = useState('');
  const [certDesc, setCertDesc] = useState('');
  const [certSearchFilter, setCertSearchFilter] = useState('');

  // Duplicate Check Alert states
  const [isDuplicateDetected, setIsDuplicateDetected] = useState(false);
  const [duplicateMatchScore, setDuplicateMatchScore] = useState(0);
  const [duplicateMatchedWith, setDuplicateMatchedWith] = useState<GlobalQuestion | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  useEffect(() => {
    // 1. Listen to global questions
    const unsubQuestions = onSnapshot(collection(db, 'globalQuestions'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GlobalQuestion));
      setQuestions(list);
    });

    // 2. Listen to organizations
    const unsubCompanies = onSnapshot(collection(db, 'companies'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Company));
      setCompanies(list);
    });

    // 3. Listen to directors
    const unsubDirectors = onSnapshot(
      query(collection(db, 'users'), where('role', '==', 'director')),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setDirectors(list);
      }
    );

    // 4. Listen to coordinators and registrars
    const unsubWorkers = onSnapshot(
      query(collection(db, 'users'), where('role', 'in', ['coordinator', 'registrar'])),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setWorkers(list);
      }
    );

    // 5. Listen to allowed certificates
    const unsubCerts = onSnapshot(collection(db, 'allowed_certificates'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCertificates(list);
    });

    // 5b. Listen to exams for Admin Master Overwrite
    const unsubExams = onSnapshot(collection(db, 'exams'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Exam));
      setExams(list);
    });

    // 6. Listen to job applications across all company job trees for analytics
    const unsubApps = onSnapshot(collectionGroup(db, 'applications'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setApplications(list);
    }, (err) => {
      console.warn("CollectionGroup applications listener error:", err);
    });

    // 7. Listen to proctoring events
    const unsubProctors = onSnapshot(collection(db, 'proctoringEvents'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProctorEvents(list);
    });

    // 8. Listen to active exam sessions for God's Eye live surveillance
    const unsubSessions = onSnapshot(collection(db, 'examSessions'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setExamSessions(list);
    });

    // 9. Listen to appeals
    const unsubAppeals = onSnapshot(collection(db, 'appeals'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAppeals(list);
    });

    // 10. Listen to coordinator communications
    const unsubComms = onSnapshot(collection(db, 'coordinator_communications'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCoordinatorComms(list);
    });

    // 11. Listen to in-app notifications
    const unsubNotifs = onSnapshot(collection(db, 'inapp_notifications'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setInappNotifications(list);
    });

    setLoading(false);

    return () => {
      unsubQuestions();
      unsubCompanies();
      unsubDirectors();
      unsubWorkers();
      unsubCerts();
      unsubApps();
      unsubProctors();
      unsubSessions();
      unsubAppeals();
      unsubComms();
      unsubNotifs();
    };
  }, []);

  const handleForceTerminateSession = async (sessionId: string) => {
    const reason = prompt('Enter official reason for force-terminating candidate exam session:', 'Cheat detection or protocol violation flagged by Admin');
    if (!reason) return;
    try {
      await updateDoc(doc(db, 'examSessions', sessionId), {
        terminated: true,
        terminationReason: reason,
        terminatedAt: new Date().toISOString()
      });
      alert("✓ Candidate exam session force-terminated via God's Eye Override.");
    } catch (e) {
      console.error("Error terminating session:", e);
      alert("Failed to terminate session.");
    }
  };

  const handleResetSessionFlags = async (sessionId: string) => {
    if (!confirm("Are you sure you want to clear proctor flags for this candidate session?")) return;
    try {
      await updateDoc(doc(db, 'examSessions', sessionId), {
        warningCount: 0,
        terminated: false,
        terminationReason: null
      });
      alert("✓ Proctor warning flags cleared.");
    } catch (e) {
      console.error("Error clearing session flags:", e);
    }
  };

  const handleApproveDirector = async (director: any) => {
    try {
      // 1. Update user status to approved
      await setDoc(doc(db, 'users', director.id), {
        status: 'approved'
      }, { merge: true });

      // 2. Create the company workspace
      const companyId = `comp_${director.id}`;
      await setDoc(doc(db, 'companies', companyId), {
        id: companyId,
        name: director.institutionName || `${director.name}'s Workspace`,
        plan: 'Growth',
        billingStatus: 'Active',
        directorId: director.id
      });

      // 3. Send acceptance email
      sendSystemNotificationEmail({
        type: 'institution_accepted',
        recipientEmail: director.email,
        recipientName: director.name,
        institutionName: director.institutionName || `${director.name}'s Workspace`
      }).catch(err => console.warn("Background email error:", err));
    } catch (err) {
      console.error("Error approving director:", err);
    }
  };

  // Onboard new company manually
  const handleOnboardCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    const companyId = `comp_${Date.now()}`;
    try {
      const newComp: Company = {
        id: companyId,
        name: companyName,
        plan: companyPlan,
        billingStatus: 'Active',
        directorId
      };
      await setDoc(doc(db, 'companies', companyId), newComp);
      setCompanyName('');
    } catch (e) {
      console.error(e);
    }
  };

  // Update subscription plans
  const handleChangeCompanyPlan = async (cId: string, newPlan: 'Free' | 'Growth' | 'Enterprise') => {
    try {
      await setDoc(doc(db, 'companies', cId), { plan: newPlan }, { merge: true });
    } catch (err) {
      console.error(err);
    }
  };

  // Suspend/Resume company billing & workspace status
  const handleToggleCompanyStatus = async (company: Company) => {
    try {
      const isCurrentlyActive = company.status === 'active' || company.billingStatus === 'Active' || !company.status;
      const nextBilling = isCurrentlyActive ? 'Delinquent' : 'Active';
      const nextStatus = isCurrentlyActive ? 'disabled' : 'active';

      // Locate associated director email with robust multi-stage fallbacks
      let targetEmail = '';
      let targetName = 'Institutional Director';

      const assocDirector = directors.find(d => d.id === company.directorId || d.companyId === company.id);
      if (assocDirector && assocDirector.email) {
        targetEmail = assocDirector.email;
        targetName = assocDirector.name || assocDirector.institutionName || 'Director';
      } else if (company.directorId) {
        try {
          const dSnap = await getDoc(doc(db, 'users', company.directorId));
          if (dSnap.exists()) {
            const dData = dSnap.data();
            if (dData?.email) {
              targetEmail = dData.email;
              targetName = dData.name || 'Director';
            }
          }
        } catch (err) {
          console.warn("Could not fetch director user doc directly:", err);
        }
      }

      if (!targetEmail && company.id) {
        try {
          const qSnap = await getDocs(query(collection(db, 'users'), where('companyId', '==', company.id)));
          if (!qSnap.empty) {
            const uData = qSnap.docs[0].data();
            if (uData?.email) {
              targetEmail = uData.email;
              targetName = uData.name || 'Director';
            }
          }
        } catch (err) {
          console.warn("Could not query user doc by companyId:", err);
        }
      }

      if (!targetEmail) {
        const compAny = company as any;
        targetEmail = compAny.directorEmail || compAny.contactEmail || compAny.email || '';
        targetName = compAny.directorName || compAny.contactName || compAny.name || 'Director';
      }

      let reason = '';
      if (isCurrentlyActive) {
        reason = window.prompt(`Enter reason for DISABLING ${company.name}:`, "Administrative compliance review") || 'Disabled by Admin';
      }

      await setDoc(doc(db, 'companies', company.id), { 
        status: nextStatus,
        billingStatus: nextBilling,
        disableReason: isCurrentlyActive ? reason : '',
        disabledAt: isCurrentlyActive ? new Date().toISOString() : null,
        disabledBy: isCurrentlyActive ? 'Super Admin' : null
      }, { merge: true });

      // Trigger email to Director
      if (targetEmail) {
        sendSystemNotificationEmail({
          type: isCurrentlyActive ? 'institution_disabled' : 'institution_enabled',
          recipientEmail: targetEmail,
          recipientName: targetName,
          institutionName: company.name,
          reason: isCurrentlyActive ? reason : undefined
        }).catch(err => console.warn("Background email error:", err));
      } else {
        console.warn(`⚠️ No director email found for company ${company.name} (${company.id}). Email not dispatched.`);
      }

      alert(`✓ Workspace ${company.name} is now ${nextStatus.toUpperCase()} (${nextBilling}).${targetEmail ? ` Notification sent to ${targetEmail}.` : ''}`);
    } catch (err) {
      console.error(err);
    }
  };

  // Delete workspace
  const handleDeleteCompany = async (cId: string) => {
    if (window.confirm("CRITICAL WARNING: Are you sure you want to completely erase this corporate workspace? This action is irreversible.")) {
      try {
        await deleteDoc(doc(db, 'companies', cId));
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Add a Ireme SchoolHub Worker (Staff assignment: Coordinator, Registrar, Examiner, Recruiter)
  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorkerSuccess(false);
    const emailLower = workerEmail.trim().toLowerCase();

    try {
      const uId = `staff_${Date.now()}`;
      
      // Save user profile in status unclaimed so they can set a password upon first login
      const newStaff = {
        uid: uId,
        id: uId,
        name: workerName.trim(),
        email: emailLower,
        role: workerRole,
        status: 'unclaimed',
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'users', uId), newStaff);

      // Send email to new staff informing them about profile creation & claim process
      sendSystemNotificationEmail({
        type: 'claim_profile',
        recipientEmail: emailLower,
        recipientName: workerName.trim(),
        institutionName: 'Ireme SchoolHub Central Workspace',
        role: workerRole
      }).catch(err => console.warn("Background worker email error:", err));
      
      setWorkerName('');
      setWorkerEmail('');
      setWorkerSuccess(true);
    } catch (err) {
      console.error("Error creating Ireme SchoolHub worker:", err);
    }
  };

  // Admin Master Overwrite on Exams
  const handleAdminOverwriteExam = async (examId: string, action: 'approve' | 'reject' | 'unlock') => {
    try {
      const examRef = doc(db, 'exams', examId);
      if (action === 'approve') {
        const comment = window.prompt("Enter Admin Approval Note:", "Approved via Admin Master Overwrite");
        if (comment === null) return;
        await setDoc(examRef, {
          directorApproved: true,
          recruiterApproved: true,
          status: 'approved',
          adminOverwritten: true,
          adminOverwrittenAt: new Date().toISOString(),
          directorApprovalComment: comment || 'Approved via Admin Master Overwrite'
        }, { merge: true });
        alert("✓ Exam Suite Force-Approved by Admin.");
      } else if (action === 'reject') {
        const reason = window.prompt("Enter Admin Rejection Reason:", "Rejected via Admin Master Overwrite");
        if (reason === null) return;
        await setDoc(examRef, {
          directorApproved: false,
          recruiterApproved: false,
          status: 'rejected',
          directorRejectionReason: reason || 'Rejected via Admin Master Overwrite',
          adminOverwritten: true,
          adminOverwrittenAt: new Date().toISOString()
        }, { merge: true });
        alert("✓ Exam Suite Force-Rejected by Admin.");
      } else if (action === 'unlock') {
        await setDoc(examRef, {
          directorApproved: false,
          recruiterApproved: false,
          status: 'submitted_for_review',
          directorRejectionReason: '',
          directorApprovalComment: '',
          recruiterRejectionReason: '',
          recruiterApprovalComment: '',
          adminUnlocked: true,
          adminUnlockedAt: new Date().toISOString()
        }, { merge: true });
        alert("🔓 Exam Suite Unlocked successfully. Director and Recruiter can now make fresh decisions.");
      }
    } catch (err) {
      console.error("Error overwriting exam decision:", err);
    }
  };

  // Admin Overwrite/Delete In-App Notification
  const handleAdminDeleteNotification = async (notifId: string) => {
    if (!window.confirm("Are you sure you want to delete this in-app notification? It will immediately disappear from all user dashboards.")) return;
    try {
      await deleteDoc(doc(db, 'inapp_notifications', notifId));
      alert("✓ Notification deleted from system.");
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdminOverwriteNotification = async (notifId: string, currentTitle: string, currentMsg: string) => {
    const newTitle = window.prompt("Edit Notification Title:", currentTitle);
    if (newTitle === null) return;
    const newMsg = window.prompt("Edit Notification Message:", currentMsg);
    if (newMsg === null) return;

    try {
      await updateDoc(doc(db, 'inapp_notifications', notifId), {
        title: newTitle,
        message: newMsg,
        overwrittenByAdmin: true,
        overwrittenAt: new Date().toISOString()
      });
      alert("✓ Notification content overwritten by Admin.");
    } catch (err) {
      console.error(err);
    }
  };

  // Admin Overwrite/Delete Communication Registry Entry
  const handleAdminDeleteCommunication = async (commId: string) => {
    if (!window.confirm("Are you sure you want to delete this communication log entry?")) return;
    try {
      await deleteDoc(doc(db, 'coordinator_communications', commId));
      alert("✓ Communication log entry deleted.");
    } catch (err) {
      console.error(err);
    }
  };

  // Demote or remove worker account
  const handleRemoveWorker = async (wId: string) => {
    if (window.confirm("Are you sure you want to remove this staff worker? This locks out their authentication credentials as well.")) {
      try {
        const worker = workers.find(x => x.id === wId);
        await deleteDoc(doc(db, 'users', wId));
        if (worker && worker.email) {
          await deleteDoc(doc(db, 'user_auth', worker.email.trim().toLowerCase()));
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Upload Question with Duplicate check algorithm (90% Levenshtein threshold)
  const handleUploadQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsDuplicateDetected(false);
    setDuplicateMatchedWith(null);
    setUploadSuccess(false);

    let maxSimilarity = 0;
    let matchedQ: GlobalQuestion | null = null;

    const currentBank = questions.length > 0 ? questions : (seedQuestions as any[]);

    for (const q of currentBank) {
      const sim = getSimilarity(questionText, q.question);
      if (sim > maxSimilarity) {
        maxSimilarity = sim;
        matchedQ = q;
      }
    }

    const similarityPercentage = Math.round(maxSimilarity * 100);

    // If similarity >= 90%, REJECT as duplicate
    if (similarityPercentage >= 90) {
      setIsDuplicateDetected(true);
      setDuplicateMatchScore(similarityPercentage);
      setDuplicateMatchedWith(matchedQ);
      return;
    }

    try {
      const qId = `q_glob_${Date.now()}`;
      const hash = calculateSimpleHash(questionText);
      const newQuestion: GlobalQuestion = {
        id: qId,
        category: normalizeCategory(category),
        difficulty,
        question: questionText,
        options: [optionA, optionB, optionC, optionD],
        correctAnswer,
        marks,
        duplicateCheckHash: hash,
        createdAt: new Date().toISOString(),
        createdBy: "super_admin"
      };

      await setDoc(doc(db, 'globalQuestions', qId), newQuestion);
      setUploadSuccess(true);
      setQuestionText('');
      setOptionA('');
      setOptionB('');
      setOptionC('');
      setOptionD('');
    } catch (err) {
      console.error(err);
    }
  };

  // Super Admin delete question override
  const handleDeleteQuestion = async (qId: string) => {
    if (window.confirm("Are you sure you want to delete this question? This removes it globally from all active pools.")) {
      try {
        await deleteDoc(doc(db, 'globalQuestions', qId));
      } catch (err) {
        console.error(err);
      }
    }
  };

  // New allowed certificate
  const handleAddAllowedCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const certId = `cert_${Date.now()}`;
      const newCert = {
        id: certId,
        name: certName.trim(),
        category: certCategory,
        issuer: certIssuer.trim(),
        status: 'active',
        description: certDesc.trim() || 'No description provided.',
        createdAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'allowed_certificates', certId), newCert);
      setCertName('');
      setCertIssuer('');
      setCertDesc('');
      alert("Allowed certificate registered successfully!");
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCertificate = async (cId: string) => {
    if (window.confirm("Are you sure you want to delete this allowed certificate reference?")) {
      try {
        await deleteDoc(doc(db, 'allowed_certificates', cId));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const storedUserStr = localStorage.getItem('hirelink_user');
  const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;

  if (!loggedInUser || loggedInUser.role !== 'admin') {
    return (
      <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center space-y-4" id="admin_access_denied">
        <ShieldAlert className="h-12 w-12 text-rose-500 mx-auto animate-bounce" />
        <h3 className="text-lg font-black text-rose-400">Security Access Denied</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Your account does not have authorization to access the Super Admin workspace. This attempt has been logged by the proctoring engine.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8" id="admin_panel_root">
      
      {/* Global In-App Notifications Banner */}
      <InAppNotificationsBanner />

      {/* GOD'S MODE NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto scrollbar-none w-full">
        <button
          onClick={() => setActiveTab('communications')}
          className={`py-2.5 px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0 ${
            activeTab === 'communications' 
              ? 'bg-blue-600 text-white ring-2 ring-blue-400' 
              : 'bg-blue-50 text-blue-800 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800'
          }`}
        >
          <Clock className="h-4 w-4 text-blue-500 dark:text-blue-400 shrink-0" />
          <span className="hidden sm:inline">Communications & Notifications ({coordinatorComms.length + inappNotifications.length})</span>
          <span className="sm:hidden">Comms & Notifs</span>
        </button>

        <button
          onClick={() => setActiveTab('candidate_dossiers')}
          className={`py-2.5 px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0 ${
            activeTab === 'candidate_dossiers' 
              ? 'bg-emerald-600 text-white ring-2 ring-emerald-400' 
              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800'
          }`}
        >
          <FolderArchive className="h-4 w-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
          <span className="hidden sm:inline">Vacancies & ZIP Dossiers ({applications.length})</span>
          <span className="sm:hidden">Dossiers ({applications.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('monitor')}
          className={`py-2 px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'monitor' 
              ? 'bg-slate-900 text-white dark:bg-slate-150 dark:text-slate-950' 
              : 'text-slate-500 hover:text-slate-700 bg-slate-100 dark:bg-slate-950'
          }`}
        >
          <Activity className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">God's Eye Monitor</span>
          <span className="sm:hidden">Monitor</span>
        </button>
        <button
          onClick={() => setActiveTab('institutions_hierarchy')}
          className={`py-2 px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'institutions_hierarchy' 
              ? 'bg-indigo-600 text-white shadow-md' 
              : 'text-slate-500 hover:text-slate-700 bg-slate-100 dark:bg-slate-950'
          }`}
        >
          <Building2 className="h-4 w-4 text-indigo-300 shrink-0" />
          <span className="hidden sm:inline">Institution Directory & Staff Hierarchy</span>
          <span className="sm:hidden">Directory</span>
        </button>

        <button
          onClick={() => setActiveTab('organizations')}
          className={`py-2 px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'organizations' 
              ? 'bg-slate-900 text-white dark:bg-slate-150 dark:text-slate-950' 
              : 'text-slate-500 hover:text-slate-700 bg-slate-100 dark:bg-slate-950'
          }`}
        >
          <Building2 className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Organizations ({companies.length})</span>
          <span className="sm:hidden">Orgs ({companies.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('questions')}
          className={`py-2 px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'questions' 
              ? 'bg-slate-900 text-white dark:bg-slate-150 dark:text-slate-950' 
              : 'text-slate-500 hover:text-slate-700 bg-slate-100 dark:bg-slate-950'
          }`}
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Questions Override ({questions.length})</span>
          <span className="sm:hidden">Questions ({questions.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('certificates')}
          className={`py-2 px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'certificates' 
              ? 'bg-slate-900 text-white dark:bg-slate-150 dark:text-slate-950' 
              : 'text-slate-500 hover:text-slate-700 bg-slate-100 dark:bg-slate-950'
          }`}
        >
          <Award className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Certificate Standards ({certificates.length})</span>
          <span className="sm:hidden">Certificates ({certificates.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('workers')}
          className={`py-2 px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'workers' 
              ? 'bg-slate-900 text-white dark:bg-slate-150 dark:text-slate-950' 
              : 'text-slate-500 hover:text-slate-700 bg-slate-100 dark:bg-slate-950'
          }`}
        >
          <Shield className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Ireme SchoolHub Workers ({workers.length})</span>
          <span className="sm:hidden">Workers ({workers.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('exams')}
          className={`py-2 px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'exams' 
              ? 'bg-slate-900 text-white dark:bg-slate-150 dark:text-slate-950' 
              : 'text-slate-500 hover:text-slate-700 bg-slate-100 dark:bg-slate-950'
          }`}
        >
          <Sparkles className="h-4 w-4 text-amber-500 shrink-0" />
          <span className="hidden sm:inline">Exam Master Overwrites ({exams.length})</span>
          <span className="sm:hidden">Exams ({exams.length})</span>
        </button>
      </div>

      {/* RENDER TAB: CANDIDATE DOSSIERS & ZIP EXPORTS */}
      {activeTab === 'candidate_dossiers' && (
        <CandidateDossierManager userRole="admin" />
      )}

      {/* RENDER TAB: INSTITUTION DIRECTORY & STAFF HIERARCHY */}
      {activeTab === 'institutions_hierarchy' && (
        <InstitutionDirectoryView userRole="admin" />
      )}

      {/* RENDER TAB: MONITOR (GOD'S EYE LIVE SURVEILLANCE) */}
      {activeTab === 'monitor' && (
        <div className="space-y-6">
          {/* Top KPI Metrics Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-wider">Live Examinees</p>
                </div>
                <p className="text-2xl font-black text-white mt-1">
                  {examSessions.filter(s => !s.submittedAt && !s.terminated).length} active
                </p>
              </div>
              <Activity className="h-8 w-8 text-emerald-400" />
            </div>

            <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Proctor Warning Flags</p>
                <p className="text-2xl font-black text-rose-400 mt-1">{proctorEvents.length}</p>
              </div>
              <Fingerprint className="h-8 w-8 text-rose-400" />
            </div>

            <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Candidate Appeals</p>
                <p className="text-2xl font-black text-amber-400 mt-1">
                  {appeals.filter(a => a.status === 'pending').length} pending
                </p>
              </div>
              <ShieldAlert className="h-8 w-8 text-amber-400" />
            </div>

            <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Applications</p>
                <p className="text-2xl font-black text-indigo-400 mt-1">{applications.length}</p>
              </div>
              <FileText className="h-8 w-8 text-indigo-400" />
            </div>
          </div>

          {/* QUICK ACCESS BANNER FOR VACANCY DOSSIERS & ZIP EXPORTS */}
          <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-indigo-950 border border-emerald-500/30 rounded-2xl p-5 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FolderArchive className="h-5 w-5 text-emerald-400" />
                <h4 className="font-extrabold text-white text-sm">Vacancy Candidates & ZIP Dossier Exporter</h4>
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-black px-2.5 py-0.5 rounded-full border border-emerald-400/30">
                  {applications.length} Total Applications
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Sort candidates by vacancies, inspect candidate credentials, and export sealed .ZIP dossier packages for any or all vacancy positions in the system.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('candidate_dossiers')}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-black px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-md"
            >
              <FolderArchive className="h-4 w-4" />
              <span>Export Vacancy ZIPs & Candidates →</span>
            </button>
          </div>

          {/* LIVE CANDIDATE EXAM SURVEILLANCE MONITOR */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-slate-100 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Eye className="h-5 w-5 text-indigo-400 animate-pulse" />
                  <h3 className="text-base font-extrabold text-white uppercase tracking-wider">
                    God's Eye Live Exam Surveillance Engine
                  </h3>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Real-time active candidate exam feeds, anti-cheat focus telemetry, and direct admin session override controls.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-[11px] font-mono text-emerald-400 font-bold self-start sm:self-auto">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                <span>REAL-TIME STREAM CONNECTED</span>
              </div>
            </div>

            {/* Active Sessions Grid */}
            {examSessions.filter(s => !s.submittedAt && !s.terminated).length === 0 ? (
              <div className="bg-slate-950/60 rounded-xl p-8 border border-slate-800/80 text-center space-y-2">
                <Eye className="h-10 w-10 text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-300">No active candidate exam sessions currently in progress.</p>
                <p className="text-[11px] text-slate-500">
                  When candidates enter their attending code and start an exam, God's Eye live surveillance feed will appear here instantly.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {examSessions.filter(s => !s.submittedAt && !s.terminated).map((sess) => {
                  const relatedApp = applications.find(a => a.id === sess.applicationId);
                  const sessEvents = proctorEvents.filter(e => e.sessionId === sess.id);
                  const isHighRisk = (sess.warningCount || sessEvents.length) >= 2;

                  return (
                    <div 
                      key={sess.id} 
                      className={`p-4 rounded-xl border space-y-3 transition-all ${
                        isHighRisk 
                          ? 'bg-rose-950/30 border-rose-600/50 shadow-rose-900/20' 
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-sm text-white">
                            {sess.candidateName || relatedApp?.candidateName || `Candidate (${sess.candidateId?.slice(-6)})`}
                          </p>
                          <p className="text-[11px] text-slate-400">{sess.candidateEmail || relatedApp?.candidateEmail || 'Candidate Email'}</p>
                        </div>
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                          isHighRisk ? 'bg-rose-500 text-white animate-pulse' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {isHighRisk ? 'HIGH RISK' : 'STABLE STREAM'}
                        </span>
                      </div>

                      <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80 space-y-1 text-[11px] text-slate-300">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Session ID:</span>
                          <span className="font-mono text-slate-300">{sess.id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Started At:</span>
                          <span className="font-mono text-slate-300">
                            {sess.startedAt ? new Date(sess.startedAt).toLocaleTimeString() : 'Recently'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Proctor Warnings:</span>
                          <span className={`font-bold ${sessEvents.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {sessEvents.length} flags
                          </span>
                        </div>
                      </div>

                      {/* Admin God's Eye Intervention Actions */}
                      <div className="pt-1 flex gap-2">
                        <button
                          onClick={() => handleResetSessionFlags(sess.id)}
                          className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold py-1.5 px-2 rounded-lg transition-colors cursor-pointer"
                        >
                          Clear Warnings
                        </button>
                        <button
                          onClick={() => handleForceTerminateSession(sess.id)}
                          className="flex-1 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-extrabold py-1.5 px-2 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1 shadow-sm"
                        >
                          <ShieldAlert className="h-3 w-3" />
                          Force Terminate
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* VACANCY SECURITY & PROCTORING AUDIT ENGINE */}
          <SecurityProctoringDashboard userRole="admin" />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Stage Breakdown & Cheating Analytics */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm lg:col-span-2 space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-white">Active System Activity & Analytics Reports</h3>
                <p className="text-xs text-slate-400">Aggregated application stages breakdown and proctoring metrics.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-850 space-y-2 text-xs">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300">Application Stages Breakdown</h4>
                  <div className="space-y-1">
                    {['applied', 'screening', 'psychometric', 'exam', 'shortlisted', 'waiting_list', 'interview', 'offer', 'onboarding', 'rejected'].map(stage => {
                      const count = applications.filter(a => a.stage === stage).length;
                      const pct = applications.length ? Math.round((count / applications.length) * 100) : 0;
                      return (
                        <div key={stage} className="flex justify-between items-center text-[11px]">
                          <span className="capitalize text-slate-500">{stage}:</span>
                          <span className="font-bold text-slate-700 dark:text-slate-300">{count} ({pct}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-850 space-y-2 text-xs">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300">System Anti-Cheat Incident Summary</h4>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-500">Major Anti-Cheat Violations:</span>
                      <span className="font-bold text-rose-500">{proctorEvents.filter(e => e.type === 'major').length} cases</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-500">Focus Deviations & Tab Switches:</span>
                      <span className="font-bold text-amber-500">{proctorEvents.filter(e => e.type === 'minor').length} counts</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-500 font-bold">Total Recorded Flags:</span>
                      <span className="font-black text-slate-700 dark:text-slate-300">{proctorEvents.length} flags</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-200/40 text-[10px] text-slate-400">
                    Proctoring telemetry provides end-to-end browser focus and camera lock on active testing tabs.
                  </div>
                </div>
              </div>

              {/* CANDIDATE APPEALS OVERSIGHT IN GOD'S EYE */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-amber-500" />
                    System Candidate Appeals Overview
                  </h4>
                  <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded font-bold">
                    {appeals.length} total submitted
                  </span>
                </div>

                {appeals.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">No candidate appeals filed across the platform.</p>
                ) : (
                  <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                    {appeals.map((appl) => (
                      <div key={appl.id} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 flex justify-between items-center gap-3 text-xs">
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-200">{appl.candidateName || 'Candidate'}</p>
                          <p className="text-[11px] text-slate-500">{appl.jobTitle || 'Job'} • Grounds: <span className="italic">{appl.claimCategory || appl.reason}</span></p>
                        </div>
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                          appl.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                          appl.status === 'rejected' ? 'bg-rose-100 text-rose-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {appl.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Proctor Alert Feed */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-4 text-xs">
              <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                <Fingerprint className="h-4 w-4 text-rose-500" />
                Live Anti-Cheat Alert Stream
              </h3>
              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {proctorEvents.length === 0 ? (
                  <p className="text-slate-400 text-center py-8">No proctoring violations recorded.</p>
                ) : (
                  proctorEvents.slice(0, 15).map((evt, idx) => (
                    <div key={evt.id || idx} className="p-2.5 bg-rose-500/5 rounded-xl border border-rose-500/10 space-y-1 text-[11px]">
                      <div className="flex justify-between text-[10px]">
                        <span className="font-bold text-rose-500 capitalize">{evt.type} WARNING</span>
                        <span className="text-slate-400 font-mono">ID: {evt.sessionId?.slice(-4)}</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 font-semibold">{evt.category}</p>
                      <p className="text-[10px] text-slate-400 italic">"{evt.note}"</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB: ORGANIZATIONS */}
      {activeTab === 'organizations' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-6 lg:col-span-1">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-5 text-xs">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Manually Onboard Company</h3>
                <p className="text-slate-400 mt-1">Directly inject corporate entities with premium/growth plans bypassed.</p>
              </div>

              <form onSubmit={handleOnboardCompany} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Company Name</label>
                  <input 
                    type="text" 
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 text-slate-100"
                    placeholder="E.g., Kigali Tech Hub"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Director User ID</label>
                  <input 
                    type="text" 
                    value={directorId}
                    onChange={(e) => setDirectorId(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 text-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Subscription Tier Plan</label>
                  <select
                    value={companyPlan}
                    onChange={(e) => setCompanyPlan(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold"
                  >
                    <option value="Free">Free</option>
                    <option value="Growth">Growth</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-xl cursor-pointer"
                >
                  Create Workspace
                </button>
              </form>
            </div>

            {/* Approvals Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-4 text-xs">
              <h3 className="font-bold text-slate-800 dark:text-white uppercase tracking-wider">Pending Director Approvals</h3>
              <div className="space-y-3">
                {directors.filter(d => d.status === 'pending_approval').length === 0 ? (
                  <p className="text-slate-400 text-center py-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">No pending approvals.</p>
                ) : (
                  directors.filter(d => d.status === 'pending_approval').map(d => (
                    <div key={d.id} className="p-3 bg-amber-500/5 rounded-xl border border-amber-500/10 space-y-2">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-white">{d.institutionName || 'Academy'}</p>
                        <p className="text-[10px] text-slate-400">By: {d.name} ({d.email})</p>
                      </div>
                      <button
                        onClick={() => handleApproveDirector(d)}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1 px-2 rounded-lg text-[10px]"
                      >
                        Approve & Provision
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right 2 columns: Active workspaces list, financial summary, and cancellation audit */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm lg:col-span-2 space-y-6 text-xs">
            
            {/* Financial Overview & System-Wide Totals */}
            <div className="p-4 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl shadow-lg space-y-3">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <div>
                  <p className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">System-Wide Financial Audit</p>
                  <h4 className="text-base font-extrabold text-white">Grand Total Revenue Collected</h4>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-emerald-400 tracking-tight">
                    {companies.reduce((sum, c) => sum + (c.monthlyPayments ? c.monthlyPayments.reduce((s, m) => s + (m.paid ? (m.amountRWF || 9000) : 0), 0) : 0), 0).toLocaleString()} RWF
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium">All Institutions Combined</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                <div className="bg-slate-800/80 p-2 rounded-xl border border-slate-700/60">
                  <p className="text-slate-400 font-bold uppercase text-[8px]">Registered Institutions</p>
                  <p className="text-sm font-black text-white mt-0.5">{companies.length}</p>
                </div>
                <div className="bg-emerald-950/40 p-2 rounded-xl border border-emerald-800/50">
                  <p className="text-emerald-400 font-bold uppercase text-[8px]">Active Workspaces</p>
                  <p className="text-sm font-black text-emerald-300 mt-0.5">
                    {companies.filter(c => c.billingStatus === 'Active' && c.status !== 'disabled').length}
                  </p>
                </div>
                <div className="bg-rose-950/40 p-2 rounded-xl border border-rose-800/50">
                  <p className="text-rose-400 font-bold uppercase text-[8px]">Disabled / Suspended</p>
                  <p className="text-sm font-black text-rose-300 mt-0.5">
                    {companies.filter(c => c.status === 'disabled' || c.billingStatus === 'Suspended' || c.billingStatus === 'Cancelled').length}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Institutional Sub-Tenants Audit</h3>
              <span className="text-[10px] text-slate-400 font-mono">{companies.length} Total Sub-Tenants</span>
            </div>

            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
              {companies.map(c => {
                const director = directors.find(d => d.id === c.directorId || `comp_${d.id}` === c.id);
                const totalPaidCompany = c.monthlyPayments 
                  ? c.monthlyPayments.reduce((s, m) => s + (m.paid ? (m.amountRWF || 9000) : 0), 0)
                  : 0;
                const paidMonthsCount = c.monthlyPayments ? c.monthlyPayments.filter(m => m.paid).length : 0;
                const isDisabled = c.status === 'disabled' || c.billingStatus === 'Suspended' || c.billingStatus === 'Cancelled';

                return (
                  <div 
                    key={c.id} 
                    className={`p-4 border rounded-2xl space-y-3 transition-all ${
                      isDisabled 
                        ? 'bg-rose-50/10 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40' 
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-150 dark:border-slate-850'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-extrabold text-slate-800 dark:text-white text-sm">{c.name}</p>
                          <span className="text-[9px] bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 px-2 py-0.5 rounded font-black uppercase">
                            {c.plan || 'Free'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">Workspace ID: {c.id}</p>
                        {director && (
                          <p className="text-[11px] text-indigo-500 font-bold mt-0.5">Director: {director.name} ({director.email})</p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <div className="mb-1">
                          {isDisabled ? (
                            <span className="text-[9px] bg-rose-100 text-rose-800 border border-rose-200 px-2 py-0.5 rounded-full font-black uppercase">
                              Disabled / Suspended
                            </span>
                          ) : (
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-black uppercase">
                              Active Workspace
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                          {totalPaidCompany.toLocaleString()} RWF Total Paid
                        </p>
                        <p className="text-[9px] text-slate-400 font-bold">{paidMonthsCount} / 12 Months Recorded</p>
                      </div>
                    </div>

                    {/* Monthly Payment Matrix for Growth Tier */}
                    {c.plan === 'Growth' && (
                      <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800/60 space-y-1">
                        <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300">12-Month Subscription Payments (9,000 RWF/mo):</p>
                        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
                          {(c.monthlyPayments && c.monthlyPayments.length === 12 
                            ? c.monthlyPayments 
                            : Array.from({ length: 12 }, (_, i) => ({ monthIndex: i, paid: false }))
                          ).map((m, idx) => (
                            <div 
                              key={idx}
                              className={`py-0.5 rounded text-[8px] font-extrabold text-center border ${
                                m.paid 
                                  ? 'bg-emerald-600 text-white border-emerald-500' 
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              M{idx+1}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Official Disable Reason provided by Coordinator */}
                    {(c.disableReason || isDisabled) && (
                      <div className="p-3 bg-rose-100/50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl space-y-1 text-xs">
                        <span className="font-extrabold text-rose-800 dark:text-rose-300 block uppercase text-[9px] tracking-wider">
                          Coordinator Disabling / Suspension Reason:
                        </span>
                        <p className="text-slate-800 dark:text-slate-200 font-bold italic">
                          "{c.disableReason || 'Institution disabled by Central Coordinator.'}"
                        </p>
                        {c.disabledAt && (
                          <p className="text-[10px] text-slate-400">
                            Disabled on: {new Date(c.disabledAt).toLocaleString()} {c.disabledBy ? `by ${c.disabledBy}` : ''}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Cancellation Audit Reasons (Director & Coordinator) */}
                    {(c.cancellationReason || c.coordinatorCancellationReason || c.cancellationRequested) && (
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl space-y-2 text-xs">
                        <p className="font-bold text-amber-900 dark:text-amber-300 text-[11px] flex items-center justify-between">
                          <span>Cancellation Audit Trail:</span>
                          {c.cancellationApprovedByCoordinator && (
                            <span className="text-[9px] bg-amber-200 text-amber-900 font-black px-1.5 py-0.5 rounded uppercase">
                              Approved by Coordinator
                            </span>
                          )}
                        </p>

                        {c.cancellationReason && (
                          <div>
                            <span className="text-[9px] text-amber-800 dark:text-amber-400 font-bold block uppercase">
                              Director's Request Reason:
                            </span>
                            <p className="text-slate-800 dark:text-slate-200 italic">"{c.cancellationReason}"</p>
                          </div>
                        )}

                        {c.coordinatorCancellationReason && (
                          <div>
                            <span className="text-[9px] text-amber-800 dark:text-amber-400 font-bold block uppercase">
                              Coordinator's Approval Reason:
                            </span>
                            <p className="text-slate-800 dark:text-slate-200 italic">"{c.coordinatorCancellationReason}"</p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/50 dark:border-slate-800/50">
                      <select
                        value={c.plan}
                        onChange={(e) => handleChangeCompanyPlan(c.id, e.target.value as any)}
                        className="text-[10px] px-2 py-1 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded font-bold"
                      >
                        <option value="Free">Free Tier</option>
                        <option value="Growth">Growth Tier (9k/mo)</option>
                        <option value="Enterprise">Enterprise Grade</option>
                      </select>

                      <button
                        onClick={() => handleToggleCompanyStatus(c)}
                        className={`text-[10px] py-1 px-2.5 rounded font-bold transition-all cursor-pointer ${
                          c.billingStatus === 'Active' 
                            ? 'bg-amber-100 hover:bg-amber-200 text-amber-800' 
                            : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                        }`}
                      >
                        {c.billingStatus === 'Active' ? 'Suspend Workspace' : 'Activate Workspace'}
                      </button>

                      <button
                        onClick={() => handleDeleteCompany(c.id)}
                        className="text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 hover:border-rose-200 font-bold py-1 px-2.5 rounded transition-all cursor-pointer"
                      >
                        Delete Workspace
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB: QUESTIONS OVERRIDE */}
      {activeTab === 'questions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-6 text-xs lg:col-span-1">
            <div>
              <h3 className="text-sm font-bold text-slate-850 dark:text-white uppercase tracking-wider">Super Admin Question Designer</h3>
              <p className="text-slate-400 mt-1">Super Admin can bypass/create questions directly.</p>
            </div>

            <form onSubmit={handleUploadQuestion} className="space-y-4">
              {isDuplicateDetected && duplicateMatchedWith && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl space-y-1">
                  <p className="font-bold">⚠️ DUPLICATE MATCH ({duplicateMatchScore}%)</p>
                  <p className="text-[10px]">Rejected: Similar to ID {duplicateMatchedWith.id}.</p>
                </div>
              )}

              {uploadSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl font-bold">
                  ✓ Uploaded successfully!
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Category</label>
                <select 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-750 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                >
                  {PSYCHOMETRIC_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.subLabel.split(',')[0]})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Question Statement</label>
                <textarea 
                  value={questionText} 
                  onChange={(e) => setQuestionText(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-750 rounded-xl dark:bg-slate-800 text-slate-100 font-medium"
                  rows={2}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input type="text" value={optionA} onChange={(e) => setOptionA(e.target.value)} placeholder="Option A" className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-750 rounded-lg dark:bg-slate-800 text-slate-100" required />
                <input type="text" value={optionB} onChange={(e) => setOptionB(e.target.value)} placeholder="Option B" className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-750 rounded-lg dark:bg-slate-800 text-slate-100" required />
                <input type="text" value={optionC} onChange={(e) => setOptionC(e.target.value)} placeholder="Option C" className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-750 rounded-lg dark:bg-slate-800 text-slate-100" required />
                <input type="text" value={optionD} onChange={(e) => setOptionD(e.target.value)} placeholder="Option D" className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-750 rounded-lg dark:bg-slate-800 text-slate-100" required />
              </div>

              <button type="submit" className="w-full bg-blue-600 text-white font-bold py-2 rounded-xl text-xs">
                Scan & Upload
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm lg:col-span-2 space-y-4 text-xs">
            <h3 className="font-bold text-slate-800 dark:text-white uppercase tracking-wider">Super Override Question Bank Management</h3>
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
              {questions.map(q => (
                <div key={q.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 rounded-xl space-y-1.5 relative">
                  <div className="flex justify-between">
                    <span className="text-[9px] bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold px-1.5 py-0.2 rounded font-mono">{q.category}</span>
                    <button 
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="text-rose-600 font-bold hover:underline text-[10px]"
                    >
                      Delete Override
                    </button>
                  </div>
                  <p className="font-bold text-slate-800 dark:text-slate-200">"{q.question}"</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB: CERTIFICATE STANDARDS */}
      {activeTab === 'certificates' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-5 text-xs lg:col-span-1">
            <h3 className="font-bold text-slate-850 dark:text-white uppercase tracking-wider">Super Override allowed credentials</h3>
            <form onSubmit={handleAddAllowedCertificate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Certificate Standard Name</label>
                <input 
                  type="text" 
                  value={certName}
                  onChange={(e) => setCertName(e.target.value)}
                  placeholder="AWS Certified Solutions Architect"
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-750 rounded-xl dark:bg-slate-800 text-slate-100"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Issuer</label>
                <input 
                  type="text" 
                  value={certIssuer}
                  onChange={(e) => setCertIssuer(e.target.value)}
                  placeholder="Amazon Web Services"
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-750 rounded-xl dark:bg-slate-800 text-slate-100"
                  required
                />
              </div>
              <button type="submit" className="w-full bg-slate-900 text-white font-bold py-2 rounded-xl">Register Standard</button>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm lg:col-span-2 space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-bold text-slate-800 dark:text-white uppercase tracking-wider">Registered Standard Credentials Pool ({certificates.length})</h3>
              
              {/* Dynamic Certificate Search Input */}
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search certificate standard..."
                  value={certSearchFilter}
                  onChange={(e) => setCertSearchFilter(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {certificates
                .filter(c => (c.name || '').toLowerCase().includes(certSearchFilter.toLowerCase()) || (c.issuer || '').toLowerCase().includes(certSearchFilter.toLowerCase()))
                .map(c => (
                  <div key={c.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 rounded-xl flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 dark:text-white break-words whitespace-normal leading-snug">{c.name}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Issuer: {c.issuer || 'Standard'} | Category: {c.category || 'Academic'}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteCertificate(c.id)}
                      className="text-rose-500 hover:text-rose-600 font-bold shrink-0 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              {certificates.filter(c => (c.name || '').toLowerCase().includes(certSearchFilter.toLowerCase()) || (c.issuer || '').toLowerCase().includes(certSearchFilter.toLowerCase())).length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs font-semibold">
                  No matching certificate standards found for "{certSearchFilter}".
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB: HIRE_LINK WORKERS STAFF ASSIGNMENTS */}
      {activeTab === 'workers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-6 lg:col-span-1">
            
            {/* New Worker Registration Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-5 text-xs">
              <div>
                <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider">Assign Ireme SchoolHub Staff Worker</h3>
                <p className="text-slate-400 mt-1">
                  Assign trusted colleagues to specialized roles. They will set their login passwords when claiming their accounts for the first time.
                </p>
              </div>

              {workerSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-semibold">
                  ✓ Worker pre-assigned successfully! They can now claim their account by logging in.
                </div>
              )}

              <form onSubmit={handleAddWorker} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
                  <input 
                    type="text" 
                    value={workerName}
                    onChange={(e) => setWorkerName(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-750 rounded-xl dark:bg-slate-800 text-slate-100"
                    placeholder="Jean-Pierre Nsanzimana"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Outreach Email Address</label>
                  <input 
                    type="email" 
                    value={workerEmail}
                    onChange={(e) => setWorkerEmail(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-750 rounded-xl dark:bg-slate-800 text-slate-100"
                    placeholder="jp@hirelink.rw"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Specialized Worker Role</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWorkerRole('coordinator')}
                      className={`py-2 px-3 border rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                        workerRole === 'coordinator' 
                          ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-800' 
                          : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <HelpCircle className="h-4 w-4" />
                      <span>Coordinator</span>
                      <span className="text-[9px] font-medium opacity-70">Questions & Orgs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWorkerRole('registrar')}
                      className={`py-2 px-3 border rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                        workerRole === 'registrar' 
                          ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-800' 
                          : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <Award className="h-4 w-4" />
                      <span>Registrar</span>
                      <span className="text-[9px] font-medium opacity-70">Certificates Standards</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl cursor-pointer"
                >
                  Create & Issue Claim Email
                </button>
              </form>
            </div>
          </div>

          {/* Active Ireme SchoolHub Worker Listing */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm lg:col-span-2 space-y-4 text-xs">
            <h3 className="font-bold text-slate-800 dark:text-white uppercase tracking-wider">Registered Ireme SchoolHub Staff & Workers</h3>
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
              {workers.length === 0 ? (
                <p className="text-slate-400 text-center py-8">No assigned Ireme SchoolHub workers registered yet. Assign coordinators and registrars to begin delegating.</p>
              ) : (
                workers.map(w => (
                  <div key={w.id} className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 rounded-xl flex justify-between items-center">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <p className="font-extrabold text-slate-800 dark:text-white">{w.name}</p>
                        {w.status === 'unclaimed' ? (
                          <span className="text-[9px] bg-amber-100 text-amber-850 border border-amber-200 px-1.5 rounded-md font-bold uppercase">Unclaimed</span>
                        ) : (
                          <span className="text-[9px] bg-emerald-100 text-emerald-850 border border-emerald-200 px-1.5 rounded-md font-bold uppercase">Active</span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono">Email: {w.email}</p>
                      <span className="inline-block text-[9px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.2 rounded uppercase mt-0.5">
                        Role: {w.role}
                      </span>
                    </div>

                    <button
                      onClick={() => handleRemoveWorker(w.id)}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold py-1 px-2.5 border border-rose-100 hover:border-rose-200 rounded text-[11px] transition-colors cursor-pointer"
                    >
                      Remove Worker
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB: EXAM MASTER OVERWRITES */}
      {activeTab === 'exams' && (
        <div className="space-y-6 text-xs">
          <div className="bg-gradient-to-r from-amber-500/10 via-slate-900/10 to-indigo-500/10 p-5 rounded-2xl border border-amber-500/20 space-y-1">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>Super Admin Exam Decision Overwrite Engine</span>
            </h3>
            <p className="text-slate-500 text-[11px]">
              As Super Admin, you hold executive priority over Director & Recruiter exam vetting decisions. You can force-approve, force-reject, or unlock any exam suite for immediate re-evaluation.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h4 className="font-extrabold text-slate-800 dark:text-white uppercase tracking-wider text-xs">
              All Active Exam Suites ({exams.length})
            </h4>

            {exams.length === 0 ? (
              <p className="text-slate-400 text-center py-10">No exam suites registered in system memory yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {exams.map((ex) => {
                  const isDirApproved = ex.directorApproved === true;
                  const isDirRejected = ex.directorApproved === false && Boolean(ex.directorRejectionReason);
                  const isRecApproved = ex.recruiterApproved === true;

                  return (
                    <div key={ex.id} className="py-4 space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="font-black text-slate-900 dark:text-white text-sm">Exam ID / Job ID: {ex.jobId || ex.id}</p>
                            <span className="text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                              {ex.questions?.length || 0} Questions
                            </span>
                            {ex.adminOverwritten && (
                              <span className="text-[9px] font-black uppercase bg-amber-100 text-amber-800 px-2 py-0.5 rounded border border-amber-300">
                                Admin Overwritten
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 pt-1">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                              isRecApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              Recruiter: {isRecApproved ? 'Approved ✓' : 'Pending/Rejected'}
                            </span>

                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                              isDirApproved 
                                ? 'bg-emerald-100 text-emerald-800' 
                                : isDirRejected 
                                ? 'bg-rose-100 text-rose-800' 
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              Director: {isDirApproved ? 'Approved ✓' : isDirRejected ? 'Rejected ✗ (Locked)' : 'Pending ⏳'}
                            </span>
                          </div>

                          {ex.directorRejectionReason && (
                            <p className="text-[10px] text-rose-600 bg-rose-50 dark:bg-rose-950/40 p-2 rounded border border-rose-100 dark:border-rose-900 mt-1">
                              <strong>Director Rejection Reason:</strong> "{ex.directorRejectionReason}"
                            </p>
                          )}
                          {ex.directorApprovalComment && (
                            <p className="text-[10px] text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded border border-emerald-100 dark:border-emerald-900 mt-1">
                              <strong>Director Approval Note:</strong> "{ex.directorApprovalComment}"
                            </p>
                          )}
                        </div>

                        {/* Admin Master Overwrite Action Controls */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleAdminOverwriteExam(ex.id, 'approve')}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-3 py-1.5 rounded-xl text-[10px] flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                          >
                            <CheckCircle className="h-3.5 w-3.5" />
                            <span>Force Approve</span>
                          </button>

                          <button
                            onClick={() => handleAdminOverwriteExam(ex.id, 'reject')}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-black px-3 py-1.5 rounded-xl text-[10px] flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Force Reject</span>
                          </button>

                          <button
                            onClick={() => handleAdminOverwriteExam(ex.id, 'unlock')}
                            className="bg-amber-500 hover:bg-amber-600 text-white font-black px-3 py-1.5 rounded-xl text-[10px] flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                          >
                            <Clock className="h-3.5 w-3.5" />
                            <span>Unlock Decision</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9. COMMUNICATIONS & IN-APP NOTIFICATIONS OVERSIGHT VIEW */}
      {activeTab === 'communications' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl p-6 shadow-md border border-blue-800 space-y-2">
            <div className="flex items-center gap-3">
              <Clock className="h-7 w-7 text-blue-300" />
              <h3 className="text-xl font-black">Communications & In-App Banner Oversight</h3>
            </div>
            <p className="text-xs text-blue-200 max-w-3xl leading-relaxed font-medium">
              Super Admin master controls: Audit all emails sent by Coordinators, manage active in-app notification banners sent to Directors, modify content, or force-delete prompt notices at any time.
            </p>
          </div>

          {/* In-App Notifications Registry */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                <AlertOctagon className="h-5 w-5 text-amber-500" />
                Active & Prompt In-App Notifications ({inappNotifications.length})
              </h4>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                Auto-filtered by TTL expiration
              </span>
            </div>

            {inappNotifications.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center italic font-medium">
                No active in-app notifications in the database.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inappNotifications.map(notif => {
                  const isExpired = new Date(notif.expiresAt) < new Date();
                  return (
                    <div 
                      key={notif.id} 
                      className={`p-4 rounded-xl border space-y-3 relative ${
                        isExpired 
                          ? 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-60' 
                          : 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h5 className="font-extrabold text-slate-900 dark:text-white text-sm">
                              {notif.title}
                            </h5>
                            {notif.overwrittenByAdmin && (
                              <span className="text-[9px] font-black uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                                Overwritten by Admin
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                            Target: {notif.targetUserEmail || notif.targetUserType || 'All Users'}
                          </p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          isExpired ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {isExpired ? 'Expired' : 'Active Banner'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200/60 dark:border-slate-700 font-medium">
                        "{notif.message}"
                      </p>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium pt-1">
                        <span>By: <strong>{notif.createdBy || 'Coordinator'}</strong></span>
                        <span>Disappears: <strong>{new Date(notif.expiresAt).toLocaleString()}</strong></span>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                        <button
                          onClick={() => handleAdminOverwriteNotification(notif.id, notif.title, notif.message)}
                          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          <span>Overwrite Content</span>
                        </button>

                        <button
                          onClick={() => handleAdminDeleteNotification(notif.id)}
                          className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer transition-all shadow-xs ml-auto"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete Notice</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Coordinator Email & Outreach Communications Registry */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                Coordinator Outreach & Email Dispatch History ({coordinatorComms.length})
              </h4>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                Logged across Resend API / In-App Channels
              </span>
            </div>

            {coordinatorComms.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center italic font-medium">
                No coordinator communications logged in registry yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {coordinatorComms.map(comm => (
                  <div key={comm.id} className="py-4 space-y-2">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-black text-slate-900 dark:text-white">
                          Subject: {comm.subject}
                        </span>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Recipient: <strong className="text-slate-700 dark:text-slate-300">{comm.directorName}</strong> ({comm.institutionName || 'Director'}) — <span className="text-blue-600 font-mono">{comm.directorEmail}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                          {comm.type}
                        </span>
                        <button
                          onClick={() => handleAdminDeleteCommunication(comm.id)}
                          className="text-rose-600 hover:text-rose-700 p-1 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded transition-all cursor-pointer"
                          title="Delete Communication Registry Entry"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl border border-slate-100 dark:border-slate-800 font-medium">
                      "{comm.message}"
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium pt-0.5">
                      <span>Dispatched by: <strong>{comm.sentBy || 'Coordinator'}</strong></span>
                      <span>Timestamp: <strong>{new Date(comm.sentAt).toLocaleString()}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
