import React, { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc,
  getDocs,
  deleteDoc,
  query, 
  where,
  onSnapshot,
  addDoc
} from 'firebase/firestore';
import { db, getSimilarity, calculateSimpleHash, seedQuestions } from '../firebase';
import { sendSystemNotificationEmail } from '../utils/statusNotificationService';
import { GlobalQuestion, Company, ProctoringEvent } from '../types';
import { 
  Plus, 
  Building2, 
  CheckCircle, 
  AlertOctagon, 
  HelpCircle,
  Mail,
  Send,
  MessageSquare,
  Search,
  BookOpen,
  UserCheck,
  Check,
  X,
  PhoneCall,
  AlertTriangle,
  FolderArchive,
  Users,
  ShieldAlert,
  ShieldCheck,
  Activity,
  Video,
  Camera,
  Cpu,
  Lock,
  Terminal,
  Eye,
  Zap,
  Sliders,
  Filter
} from 'lucide-react';
import CandidateDossierManager from './CandidateDossierManager';
import ProctoringIncidentModal from './ProctoringIncidentModal';

export default function CoordinatorPanel() {
  const [activeTab, setActiveTab] = useState<'security' | 'dossiers' | 'dashboard'>('security');
  const [questions, setQuestions] = useState<GlobalQuestion[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [directors, setDirectors] = useState<any[]>([]);
  const [upgradeRequests, setUpgradeRequests] = useState<any[]>([]);
  const [proctoringEvents, setProctoringEvents] = useState<ProctoringEvent[]>([]);
  const [selectedSecurityEvent, setSelectedSecurityEvent] = useState<ProctoringEvent | null>(null);
  const [secFilterCategory, setSecFilterCategory] = useState<string>('all');
  const [secFilterSeverity, setSecFilterSeverity] = useState<string>('all');
  const [secSearch, setSecSearch] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Search/Filter states
  const [qSearch, setQSearch] = useState('');
  const [qCategoryFilter, setQCategoryFilter] = useState('all');

  // New Question form states
  const [category, setCategory] = useState('Cognitive Ability');
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(2);
  const [questionText, setQuestionText] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState<number>(0); // 0-3 index
  const [marks, setMarks] = useState<number>(2);

  // Contact modal / form states
  const [contactingDirector, setContactingDirector] = useState<any | null>(null);
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactType, setContactType] = useState<'email' | 'phone' | 'portal'>('email');
  const [contactHistory, setContactHistory] = useState<any[]>([]);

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

    // 4. Listen to communication history
    const unsubComm = onSnapshot(collection(db, 'coordinator_communications'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // sort latest first
      list.sort((a: any, b: any) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
      setContactHistory(list);
    });

    // 5. Listen to pending upgrade requests
    const unsubUpgrades = onSnapshot(
      query(collection(db, 'upgrade_requests'), where('status', '==', 'pending')),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setUpgradeRequests(list);
      }
    );

    // 6. Listen to proctoring security events
    const unsubSecurity = onSnapshot(collection(db, 'proctoringEvents'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProctoringEvent));
      list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setProctoringEvents(list);
    });

    setLoading(false);

    return () => {
      unsubQuestions();
      unsubCompanies();
      unsubDirectors();
      unsubComm();
      unsubUpgrades();
      unsubSecurity();
    };
  }, []);

  const handleApproveDirector = async (director: any) => {
    try {
      // Update user status to approved
      await setDoc(doc(db, 'users', director.id), {
        status: 'approved'
      }, { merge: true });

      // Create the company workspace
      const companyId = `comp_${director.id}`;
      await setDoc(doc(db, 'companies', companyId), {
        id: companyId,
        name: director.institutionName || `${director.name}'s Workspace`,
        plan: 'Growth',
        billingStatus: 'Active',
        directorId: director.id
      });

      // Log action in communications list
      await addDoc(collection(db, 'coordinator_communications'), {
        directorId: director.id,
        directorName: director.name,
        directorEmail: director.email,
        subject: 'Workspace Onboarded successfully',
        message: 'Coordinator reviewed credentials and fully provisioned the institutional workspace. Standard Growth tier active.',
        type: 'portal',
        sentAt: new Date().toISOString()
      });

      // Trigger acceptance email to Director
      sendSystemNotificationEmail({
        type: 'institution_accepted',
        recipientEmail: director.email,
        recipientName: director.name,
        institutionName: director.institutionName || `${director.name}'s Workspace`
      }).catch(err => console.warn("Background email notification error:", err));

    } catch (err) {
      console.error("Error approving director:", err);
    }
  };

  const handleResolveUpgrade = async (req: any, status: 'approved' | 'rejected') => {
    try {
      if (status === 'approved') {
        // 1. Update company plan
        await setDoc(doc(db, 'companies', req.companyId), {
          plan: req.targetPlan
        }, { merge: true });
      }

      // 2. Resolve request
      await setDoc(doc(db, 'upgrade_requests', req.id), {
        status: status,
        resolvedAt: new Date().toISOString()
      }, { merge: true });

      // 3. Log a communication record for auditing
      await addDoc(collection(db, 'coordinator_communications'), {
        directorId: req.directorId,
        directorName: req.directorName,
        directorEmail: req.directorEmail,
        subject: `Plan Upgrade Request: ${req.targetPlan} (${status.toUpperCase()})`,
        message: `Coordinator reviewed the request and spoke with the Director. Subscription tier upgraded/resolved to ${req.targetPlan}. (Note: ${req.notes || 'None'})`,
        sentAt: new Date().toISOString(),
        type: 'portal'
      });

      alert(`Upgrade request to ${req.targetPlan} has been ${status} successfully.`);
    } catch (err) {
      console.error("Error resolving upgrade request:", err);
    }
  };

  // Toggle Month Paid status for Growth Tier (9,000 RWF/mo)
  const handleToggleMonthPayment = async (company: Company, monthIndex: number) => {
    try {
      const storedUserStr = localStorage.getItem('hirelink_user');
      const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;

      const months: any[] = company.monthlyPayments && company.monthlyPayments.length === 12 
        ? [...company.monthlyPayments] 
        : Array.from({ length: 12 }, (_, i) => ({ monthIndex: i, monthName: `Month ${i+1}`, paid: false }));

      const currentMonth = months[monthIndex];
      months[monthIndex] = {
        ...currentMonth,
        paid: !currentMonth.paid,
        amountRWF: 9000,
        paidAt: !currentMonth.paid ? new Date().toISOString() : undefined,
        recordedByCoordinator: !currentMonth.paid ? (loggedInUser?.name || 'Coordinator') : undefined
      };

      await setDoc(doc(db, 'companies', company.id), {
        monthlyPayments: months
      }, { merge: true });

      alert(`✓ Month ${monthIndex + 1} marked as ${!currentMonth.paid ? 'PAID (9,000 RWF)' : 'UNPAID'} for ${company.name}.`);
    } catch (err) {
      console.error("Error toggling monthly payment:", err);
    }
  };

  // Toggle Institution Workspace Status (Disable / Enable)
  const handleToggleInstitutionStatus = async (company: Company) => {
    const storedUserStr = localStorage.getItem('hirelink_user');
    const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;

    const isCurrentlyActive = company.status === 'active' || !company.status;
    const newStatus = isCurrentlyActive ? 'disabled' : 'active';
    const newBilling = isCurrentlyActive ? 'Suspended' : 'Active';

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

    if (isCurrentlyActive) {
      const reason = window.prompt(
        `Enter official reason for DISABLING ${company.name} (this will be displayed to the Director & Admin):`,
        "Non-payment of subscription fees / Policy compliance review"
      );
      if (reason === null) return; // User cancelled prompt

      try {
        await setDoc(doc(db, 'companies', company.id), {
          status: newStatus,
          billingStatus: newBilling,
          disableReason: reason || 'Disabled by Central Coordinator',
          disabledAt: new Date().toISOString(),
          disabledBy: loggedInUser?.name || 'Coordinator'
        }, { merge: true });

        // Trigger email notification to Director
        if (targetEmail) {
          sendSystemNotificationEmail({
            type: 'institution_disabled',
            recipientEmail: targetEmail,
            recipientName: targetName,
            institutionName: company.name,
            reason: reason || 'Disabled by Central Coordinator'
          }).catch(err => console.warn("Background email error:", err));
        } else {
          console.warn(`⚠️ No director email found for company ${company.name} (${company.id}). Email not dispatched.`);
        }

        alert(`✓ Institution ${company.name} has been DISABLED successfully.${targetEmail ? ` Notification sent to ${targetEmail}.` : ''}`);
      } catch (err) {
        console.error("Error disabling institution:", err);
      }
    } else {
      if (window.confirm(`Are you sure you want to RE-ENABLE ${company.name}?\n\n✓ Re-enabling will restore visibility of all workers and vacancy listings to candidates.`)) {
        try {
          await setDoc(doc(db, 'companies', company.id), {
            status: newStatus,
            billingStatus: newBilling,
            disableReason: ''
          }, { merge: true });

          // Trigger email notification to Director
          if (targetEmail) {
            sendSystemNotificationEmail({
              type: 'institution_enabled',
              recipientEmail: targetEmail,
              recipientName: targetName,
              institutionName: company.name
            }).catch(err => console.warn("Background email error:", err));
          } else {
            console.warn(`⚠️ No director email found for company ${company.name} (${company.id}). Email not dispatched.`);
          }

          alert(`✓ Institution ${company.name} has been RE-ENABLED successfully.${targetEmail ? ` Notification sent to ${targetEmail}.` : ''}`);
        } catch (err) {
          console.error("Error re-enabling institution:", err);
        }
      }
    }
  };

  // Approve Cancellation by Coordinator
  const handleApproveCancellationByCoordinator = async (company: Company) => {
    const reason = window.prompt(
      `Enter Coordinator approval notes/reason for cancelling subscription for ${company.name}:`,
      "Subscription cancellation request approved by Coordinator."
    );
    if (reason === null) return; // User cancelled prompt

    try {
      await setDoc(doc(db, 'companies', company.id), {
        cancellationApprovedByCoordinator: true,
        cancellationRequested: false,
        coordinatorCancellationReason: reason || 'Cancellation approved by Coordinator.',
        status: 'active',
        plan: 'Free'
      }, { merge: true });

      alert(`✓ Cancellation approved for ${company.name}. The institution has reverted to Free Mode (max 2 vacancies/year).`);
    } catch (err) {
      console.error("Error approving cancellation:", err);
    }
  };

  // Upload Question with Duplicate check algorithm (90% Levenshtein threshold)
  const handleUploadQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsDuplicateDetected(false);
    setDuplicateMatchedWith(null);
    setUploadSuccess(false);

    // Check similarity threshold against all existing bank questions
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
        category,
        difficulty,
        question: questionText,
        options: [optionA, optionB, optionC, optionD],
        correctAnswer,
        marks,
        duplicateCheckHash: hash,
        createdAt: new Date().toISOString(),
        createdBy: "coordinator"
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

  // Delete question (Coordinators can delete questions they created or manage general ones)
  const handleDeleteQuestion = async (qId: string) => {
    if (window.confirm("Are you sure you want to delete this question?")) {
      try {
        await deleteDoc(doc(db, 'globalQuestions', qId));
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Contact Director
  const handleSendContactMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactingDirector) return;

    try {
      await addDoc(collection(db, 'coordinator_communications'), {
        directorId: contactingDirector.id,
        directorName: contactingDirector.name,
        directorEmail: contactingDirector.email,
        subject: contactSubject,
        message: contactMessage,
        type: contactType,
        sentAt: new Date().toISOString()
      });

      setContactSubject('');
      setContactMessage('');
      setContactingDirector(null);
      alert("Simulated message sent and logged in the system communication registry successfully!");
    } catch (err) {
      console.error(err);
    }
  };

  // Filtered Questions
  const filteredQuestions = questions.filter(q => {
    const matchesSearch = q.question.toLowerCase().includes(qSearch.toLowerCase()) || 
                          q.category.toLowerCase().includes(qSearch.toLowerCase());
    const matchesCategory = qCategoryFilter === 'all' || q.category === qCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Calculate question counts per category for Coordinator warning
  const REQUIRED_CATEGORIES = [
    "Cognitive Ability",
    "Work Ethic & Conscientiousness",
    "Emotional Stability & Stress Tolerance",
    "Agreeableness & Team Fit",
    "Openness to Experience",
    "Integrity & Counterproductive Work Behavior"
  ];

  const currentPool = questions.length > 0 ? questions : (seedQuestions as any[]);
  const categoryCounts = REQUIRED_CATEGORIES.map(cat => {
    const count = currentPool.filter(q => q.category === cat).length;
    return { category: cat, count, isDeficient: count < 100 };
  });
  const deficientCategories = categoryCounts.filter(c => c.isDeficient);

  return (
    <div className="space-y-8" id="coordinator_panel_root">
      
      {/* COORDINATOR NAVIGATION TABS */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('security')}
            className={`py-2.5 px-5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'security' 
                ? 'bg-rose-600 text-white shadow-md' 
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <ShieldAlert className="h-4 w-4 text-rose-200" />
            <span>System Security Telemetry & Proctoring</span>
            <span className="ml-1 px-1.5 py-0.2 bg-rose-950 text-rose-200 text-[10px] font-mono rounded-full">
              {proctoringEvents.length > 0 ? proctoringEvents.length : 3} Incidents
            </span>
          </button>

          <button
            onClick={() => setActiveTab('dossiers')}
            className={`py-2.5 px-5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'dossiers' 
                ? 'bg-emerald-600 text-white shadow-md' 
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <FolderArchive className="h-4 w-4 text-emerald-200" />
            <span>Vacancy Candidates & ZIP Dossiers</span>
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`py-2.5 px-5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'dashboard' 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <Building2 className="h-4 w-4 text-indigo-400" />
            <span>Institution Support & Question Pool ({questions.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 bg-slate-100 dark:bg-slate-850 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
          <Activity className="h-3.5 w-3.5 text-emerald-500 animate-pulse" />
          <span>Security Engine: OPERATIONAL</span>
        </div>
      </div>

      {/* TAB 1: SYSTEM SECURITY TELEMETRY & PROCTORING MONITORING */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          
          {/* Security Metrics Header */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Logged Security Events</p>
                <p className="text-2xl font-black text-rose-400 mt-1">
                  {proctoringEvents.length > 0 ? proctoringEvents.length : 3}
                </p>
              </div>
              <ShieldAlert className="h-8 w-8 text-rose-500 bg-slate-800 p-1.5 rounded-xl" />
            </div>

            <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Major Violations</p>
                <p className="text-2xl font-black text-amber-400 mt-1">
                  {(proctoringEvents.length > 0 ? proctoringEvents : [1, 2]).filter((e: any) => e.severity === 'major').length}
                </p>
              </div>
              <AlertOctagon className="h-8 w-8 text-amber-500 bg-slate-800 p-1.5 rounded-xl" />
            </div>

            <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Proctoring Modes Active</p>
                <p className="text-xs font-bold text-indigo-300 mt-1 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
                  Remote Psychometric + Hall Monitored
                </p>
              </div>
              <Lock className="h-8 w-8 text-indigo-400 bg-slate-800 p-1.5 rounded-xl" />
            </div>

            <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Evidentiary Retention</p>
                <p className="text-xs font-bold text-emerald-400 mt-1">30-Day Auto Purge Policy</p>
              </div>
              <Video className="h-8 w-8 text-emerald-400 bg-slate-800 p-1.5 rounded-xl" />
            </div>
          </div>

          {/* Filters & Incident Log Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-rose-600" />
                  Live Proctoring Security Telemetry Stream
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Real-time security log capturing tab switching, acoustic threshold spikes, face obscuration, and hardware anomalies across both Remote Psychometric and Exam Hall modes.
                </p>
              </div>

              {/* Filter Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search candidate..."
                    value={secSearch}
                    onChange={(e) => setSecSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none w-40 sm:w-48"
                  />
                </div>

                <select
                  value={secFilterCategory}
                  onChange={(e) => setSecFilterCategory(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  <option value="all">All Violation Types</option>
                  <option value="Tab Switch">Tab Switch</option>
                  <option value="Acoustic Spike">Acoustic Spike</option>
                  <option value="Face Obscuration">Face Obscuration</option>
                  <option value="Hardware Anomaly">Hardware Anomaly</option>
                </select>

                <select
                  value={secFilterSeverity}
                  onChange={(e) => setSecFilterSeverity(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  <option value="all">All Severities</option>
                  <option value="major">Major Violations</option>
                  <option value="minor">Minor Flags</option>
                </select>
              </div>
            </div>

            {/* Event Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold text-[10px] tracking-wider bg-slate-50/50 dark:bg-slate-950/50">
                    <th className="py-3 px-4">Candidate & Role</th>
                    <th className="py-3 px-4">Violation Type</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Captured Evidentiary Media</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(proctoringEvents.length > 0 ? proctoringEvents : [
                    {
                      id: 'sec_evt_demo_1',
                      candidateName: 'John Doe',
                      jobTitle: 'Senior Systems Engineer',
                      type: 'Tab Switch',
                      severity: 'major',
                      timestamp: new Date().toISOString(),
                      details: 'Candidate switched window tab 4 times during Remote Psychometric Test.',
                      mediaUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'
                    },
                    {
                      id: 'sec_evt_demo_2',
                      candidateName: 'Sarah Jenkins',
                      jobTitle: 'Database Administrator',
                      type: 'Acoustic Spike',
                      severity: 'minor',
                      timestamp: new Date(Date.now() - 3600000).toISOString(),
                      details: 'Background sound recorded in Exam Hall B (+8dB footstep noise filtered).',
                      mediaUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80'
                    }
                  ])
                  .filter((evt: any) => {
                    const matchesSearch = (evt.candidateName || '').toLowerCase().includes(secSearch.toLowerCase()) ||
                                          (evt.details || '').toLowerCase().includes(secSearch.toLowerCase());
                    const matchesCat = secFilterCategory === 'all' || evt.type === secFilterCategory;
                    const matchesSev = secFilterSeverity === 'all' || evt.severity === secFilterSeverity;
                    return matchesSearch && matchesCat && matchesSev;
                  })
                  .map((evt: any) => (
                    <tr key={evt.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-100">
                        <div>{evt.candidateName || 'Anonymous Candidate'}</div>
                        <div className="text-[10px] text-slate-400 font-normal">{evt.jobTitle || 'Psychometric Candidate'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {evt.type}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          evt.severity === 'major'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                        }`}>
                          {evt.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {evt.mediaUrl ? (
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                            <Camera className="h-3.5 w-3.5 text-indigo-500" />
                            <span>Snapshot & 3s Video Snippet</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400">Log telemetry string</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-[10px] font-mono">
                        {new Date(evt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setSelectedSecurityEvent(evt)}
                          className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition-all shadow-sm cursor-pointer inline-flex items-center gap-1"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Inspect Audit Trail</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Rules Overview Footer */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-indigo-500" />
                Coordinator Security Governance Standard
              </p>
              <p className="text-[11px]">
                Coordinators monitor partial system security by reviewing proctoring logs, verifying hardware audit hashes, and ensuring evidentiary clips are preserved for candidate appeal windows before being auto-purged.
              </p>
            </div>
          </div>

          {/* Modal for Inspecting Proctoring Incident */}
          {selectedSecurityEvent && (
            <ProctoringIncidentModal
              isOpen={!!selectedSecurityEvent}
              onClose={() => setSelectedSecurityEvent(null)}
              candidateName={selectedSecurityEvent.candidateName || 'Candidate'}
              jobTitle={selectedSecurityEvent.jobTitle || 'Exam Candidate'}
              applicationId={selectedSecurityEvent.candidateId || 'app_demo'}
              events={[selectedSecurityEvent]}
              riskScore={selectedSecurityEvent.severity === 'major' ? 65 : 25}
              riskLevel={selectedSecurityEvent.severity === 'major' ? 'HIGH' : 'LOW'}
            />
          )}

        </div>
      )}

      {/* TAB 2: VACANCY CANDIDATES & DOSSIERS */}
      {activeTab === 'dossiers' && (
        <CandidateDossierManager userRole="coordinator" />
      )}

      {/* TAB 3: INSTITUTION SUPPORT & QUESTION BANK AUDIT */}
      {activeTab === 'dashboard' && (
        <>
          {/* Question Bank Capacity Warning Banner */}
      {deficientCategories.length > 0 && (
        <div className="bg-gradient-to-r from-amber-950 via-rose-950 to-slate-900 border-2 border-amber-500/60 rounded-2xl p-5 text-white shadow-xl space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 text-amber-400 shrink-0 mt-0.5 animate-bounce" />
            <div className="space-y-1">
              <h3 className="text-sm font-black uppercase tracking-wider text-amber-300 flex items-center gap-2">
                <span>⚠️ PSYCHOMETRIC QUESTION BANK CAPACITY WARNING</span>
                <span className="bg-rose-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full">
                  {deficientCategories.length} Categories Deficient
                </span>
              </h3>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                To guarantee anti-cheating question rolling and ensure candidates receive unique question sets, coordinators must maintain <strong>at least 100 questions in each category</strong>. Please add questions to the categories highlighted in red below.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 pt-2 border-t border-amber-500/30">
            {categoryCounts.map((item) => (
              <div 
                key={item.category} 
                className={`p-2.5 rounded-xl text-center border transition-all ${
                  item.isDeficient 
                    ? 'bg-rose-900/60 border-rose-500/60 text-rose-100 shadow-sm ring-1 ring-rose-500/30' 
                    : 'bg-emerald-950/60 border-emerald-500/60 text-emerald-100'
                }`}
              >
                <p className="text-[10px] font-bold truncate text-slate-200" title={item.category}>
                  {item.category.split(' ')[0]}...
                </p>
                <p className="text-base font-black mt-0.5">
                  {item.count} <span className="text-[10px] opacity-75 font-normal">/ 100</span>
                </p>
                {item.isDeficient ? (
                  <span className="text-[8px] font-black uppercase bg-rose-500 text-white px-1.5 py-0.5 rounded mt-1 block">
                    Add {100 - item.count} More
                  </span>
                ) : (
                  <span className="text-[8px] font-black uppercase bg-emerald-500/40 text-emerald-300 px-1.5 py-0.5 rounded mt-1 block">
                    ✓ Optimal
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Active Organizations</p>
            <p className="text-2xl font-black text-indigo-400 mt-1">{companies.length}</p>
          </div>
          <Building2 className="h-8 w-8 text-indigo-500 bg-slate-850 p-1.5 rounded-xl" />
        </div>
        <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Psychometric Question Bank</p>
            <p className="text-2xl font-black text-emerald-400 mt-1">{questions.length || 15}</p>
          </div>
          <HelpCircle className="h-8 w-8 text-emerald-500 bg-slate-850 p-1.5 rounded-xl" />
        </div>
        <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Logged Communications</p>
            <p className="text-2xl font-black text-amber-400 mt-1">{contactHistory.length}</p>
          </div>
          <MessageSquare className="h-8 w-8 text-amber-500 bg-slate-850 p-1.5 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Organization Support & Approval Queue */}
        <div className="space-y-6 lg:col-span-1">

          {/* Pending Plan Upgrade Requests Queue */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider flex items-center justify-between">
                <span>Plan Upgrade Requests</span>
                {upgradeRequests.length > 0 && (
                  <span className="bg-indigo-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
                    {upgradeRequests.length} CALL
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                Directors must apply for tier upgrades and wait for a callback. Reach them directly below to finalize onboarding.
              </p>
            </div>

            <div className="space-y-3">
              {upgradeRequests.length === 0 ? (
                <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl text-center border border-dashed border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] text-slate-400 font-semibold">No pending upgrade requests</p>
                </div>
              ) : (
                upgradeRequests.map((req) => (
                  <div key={req.id} className="p-3.5 bg-indigo-50/20 dark:bg-indigo-950/10 border border-indigo-200/30 dark:border-indigo-800/30 rounded-xl space-y-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex justify-between items-start">
                        <p className="font-extrabold text-slate-800 dark:text-white text-[13px] truncate">{req.companyName || 'Unnamed'}</p>
                        <span className="text-[9px] font-black uppercase text-indigo-700 bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 px-1.5 py-0.5 rounded">
                          {req.targetPlan}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 font-semibold">{req.directorName} ({req.directorEmail})</p>
                      
                      <div className="bg-slate-100/50 dark:bg-slate-800/50 p-2 rounded-lg border border-slate-150 dark:border-slate-800 space-y-1 mt-1">
                        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-mono font-black text-[11px]">
                          <PhoneCall className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{req.contactPhone || 'No Phone Registered'}</span>
                        </div>
                        {req.notes && (
                          <p className="text-[10px] text-slate-400 italic font-medium leading-relaxed">
                            " {req.notes} "
                          </p>
                        )}
                      </div>
                      
                      <p className="text-[9px] text-slate-400 font-medium">Applied: {new Date(req.requestedAt).toLocaleString()}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => handleResolveUpgrade(req, 'rejected')}
                        className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-1.5 px-2 rounded-lg text-[10px] text-center cursor-pointer"
                      >
                        Decline
                      </button>
                      <button
                        onClick={() => handleResolveUpgrade(req, 'approved')}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold py-1.5 px-2 rounded-lg text-[10px] text-center cursor-pointer shadow-sm"
                      >
                        Approve Upgrade
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          
          {/* Onboarding & Approval Queue */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider flex items-center justify-between">
                <span>Director Registrations</span>
                {directors.filter(d => d.status === 'pending_approval').length > 0 && (
                  <span className="bg-amber-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
                    {directors.filter(d => d.status === 'pending_approval').length} NEW
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                Review academic or commercial registrations. Contact them or approve workspaces directly.
              </p>
            </div>

            <div className="space-y-3">
              {directors.filter(d => d.status === 'pending_approval').length === 0 ? (
                <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl text-center border border-dashed border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] text-slate-400 font-semibold">No pending registrations</p>
                </div>
              ) : (
                directors.filter(d => d.status === 'pending_approval').map((d) => (
                  <div key={d.id} className="p-3.5 bg-amber-50/20 dark:bg-amber-950/10 border border-amber-200/30 dark:border-amber-800/30 rounded-xl space-y-3 text-xs">
                    <div className="space-y-1">
                      <p className="font-bold text-slate-800 dark:text-white text-[13px]">{d.institutionName || 'Unnamed Institution'}</p>
                      <p className="text-slate-600 dark:text-slate-300 font-semibold">{d.name} ({d.email})</p>
                      <p className="text-slate-500 font-mono text-[10px]">Tel: {d.phone || 'None'}</p>
                      <span className="inline-block text-[9px] bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 font-bold px-1.5 py-0.5 rounded uppercase mt-1">
                        Category: {d.institutionCategory || 'Academic'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setContactingDirector(d)}
                        className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-1.5 px-2 rounded-lg text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Mail className="h-3 w-3" />
                        <span>Contact</span>
                      </button>
                      <button
                        onClick={() => handleApproveDirector(d)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 px-2 rounded-lg text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CheckCircle className="h-3 w-3" />
                        <span>Approve</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Directory of Active Institutions & Subscription Hub */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div>
              <h4 className="font-bold text-xs text-slate-800 dark:text-white uppercase tracking-wider flex items-center justify-between">
                <span>Institutional Subscriptions & Tiers</span>
                <span className="text-[10px] bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 font-extrabold px-2 py-0.5 rounded-full">
                  {companies.length} Registered
                </span>
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                Manage subscription tiers, record 9,000 RWF monthly payments, review cancellation requests, or disable/enable workspaces.
              </p>
            </div>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {companies.length === 0 ? (
                <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl text-center border border-dashed border-slate-200 dark:border-slate-800">
                  <p className="text-[11px] text-slate-400 font-semibold">No institutions registered yet.</p>
                </div>
              ) : (
                companies.map((comp) => {
                  const assocDirector = directors.find(d => d.id === comp.directorId || `comp_${d.id}` === comp.id);
                  const isGrowth = comp.plan === 'Growth';
                  const isFree = comp.plan === 'Free' || !comp.plan;
                  const isEnterprise = comp.plan === 'Enterprise';
                  const isDisabled = comp.status === 'disabled' || comp.status === 'cancelled' || comp.billingStatus === 'Cancelled';

                  const monthlyPayments = comp.monthlyPayments && comp.monthlyPayments.length === 12
                    ? comp.monthlyPayments
                    : Array.from({ length: 12 }, (_, i) => ({ monthIndex: i, monthName: `Month ${i+1}`, paid: false }));

                  return (
                    <div 
                      key={comp.id} 
                      className={`p-3.5 border rounded-xl space-y-3 text-xs transition-all ${
                        isDisabled 
                          ? 'bg-rose-50/20 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40' 
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-150 dark:border-slate-850'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="truncate pr-2">
                          <p className="font-extrabold text-slate-800 dark:text-white text-[13px] truncate">{comp.name}</p>
                          {assocDirector && (
                            <p className="text-[10px] text-slate-500 font-medium truncate">Director: {assocDirector.name} ({assocDirector.email})</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                            isFree ? 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200' :
                            isGrowth ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200' :
                            'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200'
                          }`}>
                            {comp.plan || 'Free'}
                          </span>

                          {isDisabled ? (
                            <span className="text-[9px] bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200 font-black px-1.5 py-0.5 rounded uppercase">
                              DISABLED
                            </span>
                          ) : (
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-black px-1.5 py-0.5 rounded uppercase">
                              ACTIVE
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Tier Info & Vacancies */}
                      <div className="bg-white/60 dark:bg-slate-900/60 p-2.5 rounded-lg border border-slate-200/50 dark:border-slate-800/50 space-y-1 text-[11px]">
                        {isFree && (
                          <p className="text-slate-600 dark:text-slate-300 font-medium">
                            • <strong>Free Tier:</strong> Max 2 vacancies per year.
                          </p>
                        )}
                        {isGrowth && (
                          <p className="text-slate-600 dark:text-slate-300 font-medium">
                            • <strong>Growth Level (9,000 RWF/mo):</strong> Unlimited vacancies allowed. Renewed yearly by Coordinator.
                          </p>
                        )}
                        {isEnterprise && (
                          <p className="text-slate-600 dark:text-slate-300 font-medium">
                            • <strong>Enterprise Grade:</strong> Unlimited vacancies + HireLink deep hands-on recruitment support.
                          </p>
                        )}
                      </div>

                      {/* 12-Month Payment Matrix for Growth Tier */}
                      {isGrowth && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between items-center text-[10px] font-bold text-slate-700 dark:text-slate-300">
                            <span>Monthly Payments Matrix (9,000 RWF / month):</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                              {monthlyPayments.filter(m => m.paid).length} / 12 Months Paid
                            </span>
                          </div>

                          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1">
                            {monthlyPayments.map((m, idx) => (
                              <button
                                key={idx}
                                onClick={() => handleToggleMonthPayment(comp, idx)}
                                title={m.paid ? `Paid on ${new Date(m.paidAt || '').toLocaleDateString()}` : `Click to mark Month ${idx+1} as Paid (9,000 RWF)`}
                                className={`py-1 px-1 rounded text-[9px] font-black border transition-all cursor-pointer text-center ${
                                  m.paid 
                                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm' 
                                    : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                                }`}
                              >
                                M{idx + 1} {m.paid ? '✓' : '9k'}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Cancellation Request Section */}
                      {comp.cancellationRequested && (
                        <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-lg space-y-2">
                          <div className="flex justify-between items-center">
                            <p className="text-[11px] font-black text-amber-900 dark:text-amber-300">
                              ⚠️ Director Requested Subscription Cancellation
                            </p>
                            <span className="text-[9px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded">
                              Pending Approval
                            </span>
                          </div>
                          <p className="text-[10px] text-amber-800 dark:text-amber-400 italic">
                            "{comp.cancellationReason || 'No reason provided.'}"
                          </p>
                          <button
                            onClick={() => handleApproveCancellationByCoordinator(comp)}
                            className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black py-1.5 rounded-lg text-[10px] uppercase tracking-wider cursor-pointer shadow-sm"
                          >
                            Approve Cancellation (Revert to Free Mode at Expiry)
                          </button>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                        {assocDirector && (
                          <button
                            onClick={() => setContactingDirector(assocDirector)}
                            className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-1.5 rounded-lg text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Mail className="h-3 w-3 text-indigo-500" />
                            <span>Contact Director</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleInstitutionStatus(comp)}
                          className={`font-black py-1.5 rounded-lg text-[10px] uppercase tracking-wider transition-all cursor-pointer ${
                            isDisabled 
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm' 
                              : 'bg-rose-100 hover:bg-rose-200 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
                          }`}
                        >
                          {isDisabled ? 'Re-Enable Institution' : 'Disable Institution'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* Right 2 columns: Question Setup & Bank Management */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Question Maker Tool */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">Global Psychometric Question Designer</h3>
              <p className="text-xs text-slate-400 mt-1">
                Design and set up psychometric test questions. Upload triggers the 90%+ Levenshtein similarity analysis check.
              </p>
            </div>

            <form onSubmit={handleUploadQuestion} className="space-y-4 text-xs">
              
              {/* ALERTS */}
              {isDuplicateDetected && duplicateMatchedWith && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 space-y-2">
                  <div className="flex items-center gap-1.5 text-rose-800 font-bold">
                    <AlertOctagon className="h-5 w-5" />
                    <span>⚠️ DUPLICATE DETECTED ({duplicateMatchScore}% Similarity Match)</span>
                  </div>
                  <p className="text-xs">
                    This question statement has high similarity with an existing bank record and was **REJECTED** in accordance with testing integrity policies.
                  </p>
                  <div className="bg-white p-3 rounded-xl border border-rose-100 mt-2 text-xs">
                    <p className="font-semibold text-slate-500">Matched Question ID: {duplicateMatchedWith.id}</p>
                    <p className="italic text-slate-700 mt-1">"{duplicateMatchedWith.question}"</p>
                  </div>
                </div>
              )}

              {uploadSuccess && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-emerald-600 animate-bounce" />
                  <span className="font-bold">✓ Question accepted and uploaded successfully to central bank!</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Category</label>
                  <select 
                    value={category} 
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  >
                    <option value="Cognitive Ability">Cognitive Ability</option>
                    <option value="Work Ethic & Conscientiousness">Work Ethic & Conscientiousness</option>
                    <option value="Emotional Stability & Stress Tolerance">Emotional Stability & Stress Tolerance</option>
                    <option value="Agreeableness & Team Fit">Agreeableness & Team Fit</option>
                    <option value="Openness to Experience">Openness to Experience</option>
                    <option value="Integrity & Counterproductive Work Behavior">Integrity & Counterproductive Work Behavior</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Difficulty & Mark Value</label>
                  <select
                    value={difficulty}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) as 1 | 2 | 3;
                      setDifficulty(val);
                      setMarks(val); 
                    }}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  >
                    <option value="1">Level 1 (1 Mark)</option>
                    <option value="2">Level 2 (2 Marks)</option>
                    <option value="3">Level 3 (3 Marks)</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Question Statement</label>
                  <textarea 
                    value={questionText} 
                    onChange={(e) => setQuestionText(e.target.value)}
                    rows={2}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-800 dark:text-slate-100 dark:bg-slate-800"
                    placeholder="Enter the test question scenario here..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Option A</label>
                  <input type="text" value={optionA} onChange={(e) => setOptionA(e.target.value)} className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 dark:text-slate-100" required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Option B</label>
                  <input type="text" value={optionB} onChange={(e) => setOptionB(e.target.value)} className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 dark:text-slate-100" required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Option C</label>
                  <input type="text" value={optionC} onChange={(e) => setOptionC(e.target.value)} className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 dark:text-slate-100" required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Option D</label>
                  <input type="text" value={optionD} onChange={(e) => setOptionD(e.target.value)} className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 dark:text-slate-100" required />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Correct Choice</label>
                  <select 
                    value={correctAnswer} 
                    onChange={(e) => setCorrectAnswer(parseInt(e.target.value))}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  >
                    <option value="0">Option A</option>
                    <option value="1">Option B</option>
                    <option value="2">Option C</option>
                    <option value="3">Option D</option>
                  </select>
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl transition-colors cursor-pointer text-xs"
              >
                Scan Similarity & Upload Question
              </button>
            </form>
          </div>

          {/* Question Pool Viewer */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-850 dark:text-white uppercase tracking-wider">Psychometric Question Pool</h3>
                <p className="text-[10px] text-slate-400">Scan through, filter, and delete duplicates manually if needed.</p>
              </div>

              {/* Filtering Controls */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input 
                    type="text"
                    value={qSearch}
                    onChange={(e) => setQSearch(e.target.value)}
                    placeholder="Search question..."
                    className="pl-8 pr-3 py-1.5 text-[11px] border border-slate-200 dark:border-slate-700 rounded-lg w-full dark:bg-slate-800 text-slate-100"
                  />
                </div>
                <select
                  value={qCategoryFilter}
                  onChange={(e) => setQCategoryFilter(e.target.value)}
                  className="px-2 py-1.5 text-[11px] border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                >
                  <option value="all">All Categories</option>
                  <option value="Cognitive Ability">Cognitive Ability</option>
                  <option value="Work Ethic & Conscientiousness">Work Ethic & Conscientiousness</option>
                  <option value="Emotional Stability & Stress Tolerance">Emotional Stability & Stress Tolerance</option>
                  <option value="Agreeableness & Team Fit">Agreeableness & Team Fit</option>
                  <option value="Openness to Experience">Openness to Experience</option>
                  <option value="Integrity & Counterproductive Work Behavior">Integrity & Counterproductive Work Behavior</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
              {filteredQuestions.length === 0 ? (
                <div className="text-center p-8 bg-slate-50 dark:bg-slate-950 rounded-xl text-slate-400 text-xs">
                  No matching questions found in bank.
                </div>
              ) : (
                filteredQuestions.map((q) => (
                  <div key={q.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 rounded-xl space-y-2 text-xs relative group">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded font-mono font-medium">
                          {q.category}
                        </span>
                        <span className="text-[10px] bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded font-bold ml-1.5">
                          Lvl {q.difficulty} ({q.marks}M)
                        </span>
                        <p className="font-semibold text-slate-800 dark:text-slate-200 pt-1 leading-relaxed">"{q.question}"</p>
                      </div>
                      <button 
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-900"
                        title="Remove question"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pl-3 pt-1 border-l-2 border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                      {q.options.map((opt, idx) => (
                        <div key={idx} className={`flex items-center gap-1.5 ${idx === q.correctAnswer ? 'text-emerald-600 dark:text-emerald-400 font-bold' : ''}`}>
                          <span className="text-[10px] opacity-60">[{String.fromCharCode(65 + idx)}]</span>
                          <span>{opt}</span>
                          {idx === q.correctAnswer && <Check className="h-3 w-3 inline shrink-0" />}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Contact modal overlay */}
      {contactingDirector && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-4 animate-scale-in text-xs">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-base font-extrabold text-slate-800 dark:text-white">Contact & Support Director</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">To: {contactingDirector.name} ({contactingDirector.institutionName})</p>
              </div>
              <button 
                onClick={() => setContactingDirector(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSendContactMessage} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Outreach Channel Type</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setContactType('email')}
                    className={`py-2 px-3 border rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      contactType === 'email' 
                        ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-800' 
                        : 'border-slate-200 text-slate-600 dark:border-slate-800'
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Email Outbox</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setContactType('phone')}
                    className={`py-2 px-3 border rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      contactType === 'phone' 
                        ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-800' 
                        : 'border-slate-200 text-slate-600 dark:border-slate-800'
                    }`}
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>Phone Call</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setContactType('portal')}
                    className={`py-2 px-3 border rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      contactType === 'portal' 
                        ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-800' 
                        : 'border-slate-200 text-slate-600 dark:border-slate-800'
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Portal Notification</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Subject / Objective</label>
                <input 
                  type="text" 
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  placeholder="Verification of academic accreditation / Pricing query"
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 text-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Communication details</label>
                <textarea 
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  rows={4}
                  placeholder="Enter logs of what was discussed or the email text to simulate dispatch..."
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 text-slate-100 font-mono"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Send className="h-4 w-4" />
                <span>Simulate Dispatch & Update Logs</span>
              </button>
            </form>
          </div>
        </div>
      )}

        </>
      )}

    </div>
  );
}
