import React, { useState, useEffect } from 'react';
import FormattedQuestionText from './FormattedQuestionText';
import SchoolInfoSection from './SchoolInfoSection';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  updateDoc,
  deleteDoc, 
  query, 
  where,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../firebase';
import { OrgUser, Job, Company, Exam, Appeal, Application } from '../types';
import SecurityProctoringDashboard from './SecurityProctoringDashboard';
import CandidateDossierManager from './CandidateDossierManager';
import InAppNotificationsBanner from './InAppNotificationsBanner';
import { sendCandidateStatusEmail, sendSystemNotificationEmail, sendAppealDecisionEmailNotification } from '../utils/statusNotificationService';
import { 
  Users, 
  UserPlus, 
  Trash2, 
  TrendingUp, 
  CreditCard, 
  CheckCircle, 
  BarChart3, 
  User, 
  Briefcase, 
  Coins,
  PhoneCall,
  Clock,
  X,
  Send,
  CheckCircle2,
  XCircle,
  FileText,
  AlertCircle,
  ShieldAlert,
  AlertTriangle,
  Eye,
  BookOpen,
  Building2,
  GraduationCap,
  Globe,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Save,
  Plus,
  Sparkles,
  Upload,
  Camera,
  Image as ImageIcon
} from 'lucide-react';

export const KNOWN_SCHOOL_PROGRAMS = [
  'International Baccalaureate (IB)',
  'Cambridge Assessment International Education (CAIE)',
  'National Local Curriculum (REB / WDA)',
  'Advanced Placement (AP)',
  'Pearson Edexcel',
  'TVET / Technical & Vocational Education',
  'French Baccalauréat (AEFE)',
  'Montessori & Early Childhood',
  'STEM & Robotics Specialized Program',
  'Bilingual / Dual High School Diploma Program'
];

export default function DirectorPanel({ companyId = "comp_kigali_tech" }: { companyId?: string }) {
  const storedUserStr = localStorage.getItem('hirelink_user');
  const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;

  const [recruiters, setRecruiters] = useState<OrgUser[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'dossiers' | 'security' | 'schoolProfile'>('overview');

  // School / Institution Profile Management States
  const [institutionType, setInstitutionType] = useState<'educational' | 'corporate' | 'healthcare' | 'government' | 'general'>('educational');
  const [schoolLogoUrl, setSchoolLogoUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoFileInputRef = React.useRef<HTMLInputElement>(null);
  const [schoolName, setSchoolName] = useState('');
  const [schoolSubjects, setSchoolSubjects] = useState('');
  const [schoolLocation, setSchoolLocation] = useState('');
  const [schoolPrograms, setSchoolPrograms] = useState<string[]>([]);
  const [customProgramInput, setCustomProgramInput] = useState('');
  const [schoolContactEmail, setSchoolContactEmail] = useState('');
  const [schoolContactPhone, setSchoolContactPhone] = useState('');
  const [schoolWebsite, setSchoolWebsite] = useState('');
  const [schoolFoundedYear, setSchoolFoundedYear] = useState('');
  const [schoolDescription, setSchoolDescription] = useState('');
  const [savingSchoolProfile, setSavingSchoolProfile] = useState(false);
  const [schoolProfileSaved, setSchoolProfileSaved] = useState(false);
  const [isProfileInitialized, setIsProfileInitialized] = useState(false);

  // Recruiter form states
  const [recruiterName, setRecruiterName] = useState('');
  const [recruiterEmail, setRecruiterEmail] = useState('');

  // Billing active plan states
  const [activePlan, setActivePlan] = useState<'Free' | 'Growth' | 'Enterprise'>('Growth');

  // Cancellation States
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');
  const [submittingCancellation, setSubmittingCancellation] = useState(false);

  // Upgrade Request States
  const [applyingForPlan, setApplyingForPlan] = useState<'Free' | 'Growth' | 'Enterprise' | null>(null);
  const [preferredPhone, setPreferredPhone] = useState(loggedInUser?.phone || '');
  const [upgradeNotes, setUpgradeNotes] = useState('');
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [upgradeSuccessMessage, setUpgradeSuccessMessage] = useState('');

  // Exam Vetting & Dual Approval States
  const [exams, setExams] = useState<{ [jobId: string]: Exam }>({});
  const [rejectingJobId, setRejectingJobId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [approvingJobId, setApprovingJobId] = useState<string | null>(null);
  const [approvalComment, setApprovalComment] = useState<string>('');
  const [viewingExamJobId, setViewingExamJobId] = useState<string | null>(null);

  useEffect(() => {
    // 0. Listen to exams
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
    // 1. Fetch Company details
    const unsubComp = onSnapshot(doc(db, 'companies', companyId), (docSnap) => {
      if (docSnap.exists()) {
        const cData = docSnap.data() as Company;
        cData.id = companyId;
        setCompany(cData);
        setActivePlan(cData.plan);

        if (!isProfileInitialized) {
          setInstitutionType(cData.institutionType || 'educational');
          setSchoolLogoUrl(cData.logoUrl || '');
          setSchoolName(cData.name || '');
          setSchoolSubjects(cData.subjects || '');
          setSchoolLocation(cData.location || 'Kigali, Rwanda');
          setSchoolPrograms(cData.programs && cData.programs.length > 0 ? cData.programs : ['National Local Curriculum (REB / WDA)', 'Cambridge Assessment International Education (CAIE)']);
          setSchoolContactEmail(cData.contactEmail || loggedInUser?.email || '');
          setSchoolContactPhone(cData.contactPhone || loggedInUser?.phone || '');
          setSchoolWebsite(cData.website || '');
          setSchoolFoundedYear(cData.foundedYear ? String(cData.foundedYear) : '2005');
          setSchoolDescription(cData.description || '');
          setIsProfileInitialized(true);
        }
      }
    });

    // 2. Fetch Recruiters
    const unsubRecruiters = onSnapshot(collection(db, 'companies', companyId, 'users'), (snapshot) => {
      const list = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as OrgUser))
        .filter(u => u.role === 'recruiter');
      setRecruiters(list);
    });

    // 3. Fetch Job listings
    const unsubJobs = onSnapshot(collection(db, 'companies', companyId, 'jobs'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Job));
      setJobs(list);
    });

    // 4. Fetch Pending Upgrade Requests
    const unsubUpgrades = onSnapshot(
      query(
        collection(db, 'upgrade_requests'), 
        where('companyId', '==', companyId), 
        where('status', '==', 'pending')
      ),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setPendingRequests(list);
      }
    );

    // 5. Fetch Applications for all jobs reactively
    const activeUnsubs: { [jobId: string]: () => void } = {};
    const appsMap: { [jobId: string]: any[] } = {};

    const unsubJobsAndApps = onSnapshot(collection(db, 'companies', companyId, 'jobs'), (snapshot) => {
      const currentJobIds = snapshot.docs.map(doc => doc.id);

      // Clean up unsubscribed jobs
      let deletedJobsCount = 0;
      Object.keys(activeUnsubs).forEach(jobId => {
        if (!currentJobIds.includes(jobId)) {
          if (activeUnsubs[jobId]) activeUnsubs[jobId]();
          delete activeUnsubs[jobId];
          delete appsMap[jobId];
          deletedJobsCount++;
        }
      });
      if (deletedJobsCount > 0) {
        setApplications(Object.values(appsMap).flat());
      }

      // Subscribe to active jobs applications
      snapshot.docs.forEach((jDoc) => {
        const jobId = jDoc.id;
        if (!activeUnsubs[jobId]) {
          activeUnsubs[jobId] = onSnapshot(collection(db, 'companies', companyId, 'jobs', jobId, 'applications'), (appSnapshot) => {
            appsMap[jobId] = appSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            // Rebuild complete applications array
            const allApps = Object.values(appsMap).flat();
            setApplications(allApps);
          });
        }
      });
    });

    // 6. Fetch Appeals
    const unsubAppeals = onSnapshot(collection(db, 'appeals'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appeal));
      setAppeals(list);
    });

    setLoading(false);

    return () => {
      unsubExams();
      unsubComp();
      unsubRecruiters();
      unsubJobs();
      unsubUpgrades();
      unsubJobsAndApps();
      unsubAppeals();
      Object.values(activeUnsubs).forEach(fn => fn());
    };
  }, [companyId]);

  // Director Appeal Decision Handler
  const handleDirectorAppealDecision = async (appeal: Appeal, accept: boolean) => {
    try {
      const decisionStatus = accept ? 'approved' : 'rejected';
      const adminNoteText = `Decision processed by Director (${loggedInUser?.email || loggedInUser?.name || 'Institutional Director'}) on ${new Date().toLocaleString()}`;

      await updateDoc(doc(db, 'appeals', appeal.id), {
        status: decisionStatus,
        adminNotes: adminNoteText,
        reviewedAt: new Date().toISOString(),
        reviewedBy: loggedInUser?.email || loggedInUser?.name || 'Director'
      });

      // Find candidate application across jobs in this company or top level
      let matchedAppDocId: string | null = null;
      let matchedJobId: string | null = null;
      let targetAppData: Application | null = null;

      const jobsSnap = await getDocs(collection(db, 'companies', companyId, 'jobs'));
      for (const jDoc of jobsSnap.docs) {
        const appsCol = collection(db, 'companies', companyId, 'jobs', jDoc.id, 'applications');
        const matchedApp = await getDocs(query(appsCol, where('candidateId', '==', appeal.candidateId)));
        if (!matchedApp.empty) {
          matchedAppDocId = matchedApp.docs[0].id;
          matchedJobId = jDoc.id;
          targetAppData = matchedApp.docs[0].data() as Application;
          break;
        }
      }

      if (matchedAppDocId && matchedJobId && targetAppData) {
        if (accept) {
          const restoredStage = (appeal.relatedTestType === 'psychometric' || targetAppData.stage === 'psychometric' || !targetAppData.examScore) 
            ? 'psychometric' 
            : 'exam';

          const updatedAppData: Partial<Application> = {
            stage: restoredStage,
            isStopped: false,
            stoppedReason: undefined,
            isFlagged: false,
            flagReason: undefined,
            flagStatus: 'cleared',
            flagApprovalStatus: 'approved',
            appealApproved: true,
            appealStatus: 'approved',
            examScore: undefined,
            examPassed: undefined,
            stageHistory: [
              ...(targetAppData.stageHistory || []),
              {
                stage: restoredStage,
                timestamp: new Date().toISOString(),
                note: `Director Appeal Approval: Claim approved by Institutional Director. Security flag cleared and re-examination authorized.`
              }
            ]
          };

          const cleanUpdated = JSON.parse(JSON.stringify(updatedAppData));
          await setDoc(doc(db, 'companies', companyId, 'jobs', matchedJobId, 'applications', matchedAppDocId), cleanUpdated, { merge: true });
          
          try {
            await setDoc(doc(db, 'applications', matchedAppDocId), cleanUpdated, { merge: true });
          } catch (topErr) {
            console.warn("Top-level applications doc sync:", topErr);
          }
        } else {
          // Appeal Denied / Rejected
          const updatedAppData: Partial<Application> = {
            stage: 'rejected',
            isStopped: true,
            isFlagged: true,
            flagStatus: 'flagged',
            flagApprovalStatus: 'denied',
            appealApproved: false,
            appealStatus: 'rejected',
            stageHistory: [
              ...(targetAppData.stageHistory || []),
              {
                stage: 'rejected',
                timestamp: new Date().toISOString(),
                note: `Director Appeal Review: Claim denied by Institutional Director. Flag affirmed and test access remains locked.`
              }
            ]
          };

          const cleanUpdated = JSON.parse(JSON.stringify(updatedAppData));
          await setDoc(doc(db, 'companies', companyId, 'jobs', matchedJobId, 'applications', matchedAppDocId), cleanUpdated, { merge: true });
          
          try {
            await setDoc(doc(db, 'applications', matchedAppDocId), cleanUpdated, { merge: true });
          } catch (topErr) {
            console.warn("Top-level applications doc sync:", topErr);
          }
        }
      }

      // Automated Email Notification to the Candidate
      const candidateEmail = appeal.candidateEmail || targetAppData?.candidateEmail;
      const candidateName = appeal.candidateName || targetAppData?.candidateName || 'Candidate';
      const jobTitle = appeal.jobTitle || targetAppData?.jobTitle || 'Position Assessment';
      const compName = appeal.companyName || company?.name || 'HireLink Partner';

      if (candidateEmail && candidateEmail.includes('@')) {
        sendAppealDecisionEmailNotification({
          recipientEmail: candidateEmail,
          recipientName: candidateName,
          jobTitle: jobTitle,
          companyName: compName,
          decision: accept ? 'approved' : 'denied',
          reason: appeal.reason || appeal.claimReason || '',
          adminNotes: adminNoteText,
          reviewerRole: 'Institutional Executive Directorate'
        }).catch(emailErr => console.warn("Background appeal decision email dispatch error:", emailErr));
      }

      alert(`✓ Appeal claim ${accept ? 'APPROVED' : 'DENIED'}. Application status updated and official decision email dispatched to candidate (${candidateEmail || 'N/A'}).`);
    } catch (e) {
      console.error("Error processing appeal decision:", e);
      alert("Failed to record appeal decision: " + (e as Error).message);
    }
  };

  // Director Approval of Exam Suite with mandatory comment
  const handleApproveExamDirector = async (jobId: string, commentText: string) => {
    const exam = exams[jobId];
    if (!exam || !commentText.trim()) return;

    const isRecruiterApproved = exam.recruiterApproved === true;
    const isRecruiterRejected = exam.recruiterApproved === false;
    
    let newStatus: 'approved' | 'rejected' | 'submitted_for_review' = 'submitted_for_review';
    if (isRecruiterApproved) {
      newStatus = 'approved';
    } else if (isRecruiterRejected) {
      newStatus = 'rejected';
    }

    const updatedExam: Exam = {
      ...exam,
      directorApproved: true,
      directorApprovedAt: new Date().toISOString(),
      directorApprovedBy: loggedInUser?.email || 'Director',
      directorApprovalComment: commentText.trim(),
      directorRejectionReason: '',
      status: newStatus
    };

    try {
      await setDoc(doc(db, 'exams', exam.id), updatedExam);
      setApprovingJobId(null);
      setApprovalComment('');
    } catch (err) {
      console.error("Error approving exam by director:", err);
    }
  };

  // Director Rejection of Exam Suite with Reason
  const handleRejectExamDirector = async (jobId: string, reasonText: string) => {
    const exam = exams[jobId];
    if (!exam || !reasonText.trim()) return;

    const updatedExam: Exam = {
      ...exam,
      directorApproved: false,
      directorRejectionReason: reasonText.trim(),
      directorApprovalComment: '',
      status: 'rejected'
    };

    try {
      await setDoc(doc(db, 'exams', exam.id), updatedExam);
      setRejectingJobId(null);
      setRejectionReason('');
    } catch (err) {
      console.error("Error rejecting exam by director:", err);
    }
  };

  // Add new recruiter account
  const handleAddRecruiter = async (e: React.FormEvent) => {
    e.preventDefault();
    const uId = `rec_${Date.now()}`;
    const emailLower = recruiterEmail.trim().toLowerCase();

    try {
      const staffKey = `rec_num_${Math.floor(Math.random() * 900) + 100}`;
      const newUser: OrgUser = {
        id: uId,
        email: emailLower,
        role: 'recruiter',
        name: recruiterName,
        recruiterId: staffKey,
        status: 'unclaimed',
        companyId: companyId
      };

      // Create in companies subcollection
      await setDoc(doc(db, 'companies', companyId, 'users', uId), newUser);
      
      // Also create in global users collection for login claim detection
      await setDoc(doc(db, 'users', uId), {
        uid: uId,
        email: emailLower,
        role: 'recruiter',
        name: recruiterName,
        recruiterId: staffKey,
        status: 'unclaimed',
        companyId: companyId,
        createdAt: new Date().toISOString()
      });

      setRecruiterName('');
      setRecruiterEmail('');

      // Send email to new recruiter informing them about profile creation & claim process
      const currentCompany = companyId ? { name: companyId } : undefined;
      sendSystemNotificationEmail({
        type: 'claim_profile',
        recipientEmail: emailLower,
        recipientName: recruiterName,
        institutionName: currentCompany?.name || 'Institutional Workspace',
        role: 'recruiter'
      }).catch(err => console.warn("Background recruiter email notification error:", err));
    } catch (e) {
      console.error(e);
    }
  };

  // Remove recruiter account
  const handleRemoveRecruiter = async (rId: string) => {
    try {
      const rec = recruiters.find(x => x.id === rId);
      await deleteDoc(doc(db, 'companies', companyId, 'users', rId));
      await deleteDoc(doc(db, 'users', rId));
      if (rec && rec.email) {
        await deleteDoc(doc(db, 'user_auth', rec.email.trim().toLowerCase()));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Prompt the upgrade request modal
  const handleUpgradePlan = (planName: 'Free' | 'Growth' | 'Enterprise') => {
    setApplyingForPlan(planName);
  };

  // Submit upgrade request to Coordinator queue
  const handleSubmitUpgradeRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingForPlan || !company) return;

    try {
      const reqId = `req_up_${companyId}_${applyingForPlan}`;
      await setDoc(doc(db, 'upgrade_requests', reqId), {
        id: reqId,
        companyId: companyId,
        companyName: company.name,
        currentPlan: activePlan,
        targetPlan: applyingForPlan,
        requestedAt: new Date().toISOString(),
        status: 'pending',
        directorId: loggedInUser?.uid || 'unknown_director',
        directorName: loggedInUser?.name || 'Director',
        directorEmail: loggedInUser?.email || '',
        contactPhone: preferredPhone,
        notes: upgradeNotes
      });

      alert(`Your upgrade request to the ${applyingForPlan} Edition has been submitted. A HireLink Coordinator will review your details and call you back shortly.`);
      setApplyingForPlan(null);
      setUpgradeNotes('');
    } catch (err) {
      console.error("Error submitting upgrade request:", err);
    }
  };

  // Upload logo directly from director's device to ImageKit
  const handleLogoDeviceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    try {
      const publicKey = (import.meta as any).env?.VITE_IMAGEKIT_PUBLIC_KEY;
      const privateKey = (import.meta as any).env?.VITE_IMAGEKIT_PRIVATE_KEY;
      const urlEndpoint = (import.meta as any).env?.VITE_IMAGEKIT_URL_ENDPOINT;

      let finalUrl = '';

      if (publicKey && privateKey && urlEndpoint) {
        try {
          const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
          const expire = Math.floor(Date.now() / 1000) + 1800;

          const encoder = new TextEncoder();
          const keyBuffer = encoder.encode(privateKey);
          const dataBuffer = encoder.encode(token + expire);

          const cryptoKey = await window.crypto.subtle.importKey(
            "raw",
            keyBuffer,
            { name: "HMAC", hash: "SHA-1" },
            false,
            ["sign"]
          );

          const signatureBuffer = await window.crypto.subtle.sign(
            "HMAC",
            cryptoKey,
            dataBuffer
          );

          const signature = Array.from(new Uint8Array(signatureBuffer))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');

          const formData = new FormData();
          formData.append("file", file);
          formData.append("fileName", `logo_${companyId || 'comp'}_${Date.now()}_${file.name}`);
          formData.append("publicKey", publicKey);
          formData.append("signature", signature);
          formData.append("expire", expire.toString());
          formData.append("token", token);

          const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
            method: "POST",
            body: formData
          });

          if (response.ok) {
            const resData = await response.json();
            finalUrl = resData.url;
          } else {
            throw new Error("ImageKit direct upload failed");
          }
        } catch (err) {
          console.warn("ImageKit live upload fallback to DataURL:", err);
          finalUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
        }
      } else {
        // Instant preview fallback Data URL
        finalUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      }

      setSchoolLogoUrl(finalUrl);
    } catch (err) {
      console.error("Error uploading logo:", err);
      alert("Failed to upload image. Please try again.");
    } finally {
      setUploadingLogo(false);
    }
  };

  // Save School / Institution Profile
  const handleSaveSchoolProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;

    setSavingSchoolProfile(true);
    try {
      const updatedData: Partial<Company> = {
        institutionType,
        name: schoolName,
        logoUrl: schoolLogoUrl,
        subjects: schoolSubjects,
        location: schoolLocation,
        programs: schoolPrograms,
        contactEmail: schoolContactEmail,
        contactPhone: schoolContactPhone,
        website: schoolWebsite,
        foundedYear: schoolFoundedYear,
        description: schoolDescription
      };

      await setDoc(doc(db, 'companies', companyId), updatedData, { merge: true });

      setSchoolProfileSaved(true);
      setTimeout(() => setSchoolProfileSaved(false), 4000);
    } catch (err) {
      console.error("Error saving school profile:", err);
      alert("Failed to save school profile: " + (err as Error).message);
    } finally {
      setSavingSchoolProfile(false);
    }
  };

  const toggleProgram = (prog: string) => {
    if (schoolPrograms.includes(prog)) {
      setSchoolPrograms(schoolPrograms.filter(p => p !== prog));
    } else {
      setSchoolPrograms([...schoolPrograms, prog]);
    }
  };

  const addCustomProgram = () => {
    if (!customProgramInput.trim()) return;
    const trimmed = customProgramInput.trim();
    if (!schoolPrograms.includes(trimmed)) {
      setSchoolPrograms([...schoolPrograms, trimmed]);
    }
    setCustomProgramInput('');
  };

  // Submit Cancellation Request to Coordinator and Admin
  const handleRequestCancellation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;

    setSubmittingCancellation(true);
    try {
      await setDoc(doc(db, 'companies', company.id), {
        cancellationRequested: true,
        cancellationReason: cancellationReason || 'Director requested subscription cancellation.',
        cancellationRequestedAt: new Date().toISOString(),
        cancellationApprovedByAdmin: false,
        cancellationApprovedByCoordinator: false,
        status: 'pending_cancellation'
      }, { merge: true });

      alert("✓ Cancellation request submitted successfully.\n\nIt will be reviewed by the Central Admin and Coordinator. Approved cancellations take effect at the end of your current subscription period, after which your account will revert to Free mode.");
      setShowCancelModal(false);
      setCancellationReason('');
    } catch (err) {
      console.error("Error submitting cancellation request:", err);
    } finally {
      setSubmittingCancellation(false);
    }
  };

  // Place waiting list candidate into active stage
  const handlePlaceCandidate = async (app: any, targetStage: string) => {
    try {
      const updatedApp = {
        ...app,
        stage: targetStage,
        stageHistory: [
          ...app.stageHistory,
          {
            stage: targetStage,
            timestamp: new Date().toISOString(),
            note: `Placed into ${targetStage} stage by the Organization Director.`
          }
        ]
      };
      await setDoc(doc(db, 'companies', companyId, 'jobs', app.jobId, 'applications', app.id), updatedApp);
      setUpgradeSuccessMessage(`Successfully placed ${app.candidateName} into the ${targetStage} stage.`);
      setTimeout(() => setUpgradeSuccessMessage(''), 4000);

      // Send status notification email to candidate
      const matchedJob = jobs.find(j => j.id === app.jobId);
      sendCandidateStatusEmail({
        recipientEmail: app.candidateEmail,
        recipientName: app.candidateName,
        jobTitle: matchedJob?.title || app.jobTitle || 'Applied Position',
        companyName: company?.name || 'HireLink Organization',
        stage: targetStage,
        note: `The Organization Director has reviewed your waiting list profile and promoted you to the ${targetStage} stage.`
      }).catch(err => console.warn("Background email notification error:", err));
    } catch (err) {
      console.error("Error placing candidate:", err);
    }
  };

  const handleRemoveExaminer = async (jobId: string) => {
    try {
      const jobRef = doc(db, 'companies', companyId, 'jobs', jobId);
      await updateDoc(jobRef, {
        examinerName: null,
        examinerEmail: null,
        examinerId: null
      });
      setUpgradeSuccessMessage("Successfully unassigned the examiner.");
      setTimeout(() => setUpgradeSuccessMessage(''), 4000);
    } catch (err) {
      console.error("Error removing examiner:", err);
    }
  };

  const handleApproveVacancyDeletion = async (job: Job) => {
    if (!confirm(`Are you sure you want to approve permanent deletion of vacancy "${job.title}"?\n\nThis will:\n- Delete the technical exam set for this vacancy\n- Delete candidate applications and motivation letters for this vacancy\n- Permanently delete the vacancy record\n- Candidate user accounts will be preserved.`)) {
      return;
    }

    try {
      // 1. Delete associated technical exam set from 'exams' collection
      try {
        const examsQuerySnap = await getDocs(query(collection(db, 'exams'), where('jobId', '==', job.id)));
        for (const exDoc of examsQuerySnap.docs) {
          await deleteDoc(doc(db, 'exams', exDoc.id));
        }
        await deleteDoc(doc(db, 'exams', `exam_${job.id}`)).catch(() => {});
        await deleteDoc(doc(db, 'exams', job.id)).catch(() => {});
      } catch (examErr) {
        console.warn("Notice: Error clearing associated exam:", examErr);
      }

      // 2. Clear candidate dossiers, applications & attached motivation letters
      const appsSnap = await getDocs(collection(db, 'companies', companyId, 'jobs', job.id, 'applications'));
      for (const aDoc of appsSnap.docs) {
        const app = aDoc.data() as Application;

        if (app.candidateEmail) {
          sendCandidateStatusEmail({
            recipientEmail: app.candidateEmail,
            recipientName: app.candidateName || 'Valued Candidate',
            jobTitle: job.title,
            companyName: company?.name || 'HireLink Partner',
            stage: 'vacancy_deleted',
            note: `Vacancy Update Notice: The open position for "${job.title}" at ${company?.name || 'our institution'} has been cancelled and closed. Reason: ${job.deletionReason || 'Administrative decision'}. Your candidate user account remains active in the system for future opportunities.`
          });
        }

        // Delete application document (clears application dossier and motivation letter)
        await deleteDoc(doc(db, 'companies', companyId, 'jobs', job.id, 'applications', aDoc.id)).catch(() => {});
      }

      // Clear any root applications matching jobId
      try {
        const rootAppsSnap = await getDocs(query(collection(db, 'applications'), where('jobId', '==', job.id)));
        for (const rDoc of rootAppsSnap.docs) {
          await deleteDoc(doc(db, 'applications', rDoc.id)).catch(() => {});
        }
      } catch (rErr) {}

      // 3. Permanently delete the job document itself from Firestore
      await deleteDoc(doc(db, 'companies', companyId, 'jobs', job.id));
      await deleteDoc(doc(db, 'jobs', job.id)).catch(() => {});

      setUpgradeSuccessMessage(`Vacancy "${job.title}" permanently deleted. Technical exam, candidate dossiers & motivation letters cleared.`);
      setTimeout(() => setUpgradeSuccessMessage(''), 5000);
    } catch (err) {
      console.error("Error approving vacancy deletion:", err);
    }
  };

  const handleRejectVacancyDeletion = async (job: Job) => {
    try {
      await updateDoc(doc(db, 'companies', companyId, 'jobs', job.id), {
        status: 'published',
        deletionRequested: false,
        deletionReason: null
      });
      setUpgradeSuccessMessage(`Rejected deletion request for "${job.title}". Vacancy restored to published status.`);
      setTimeout(() => setUpgradeSuccessMessage(''), 4000);
    } catch (err) {
      console.error("Error rejecting vacancy deletion:", err);
    }
  };

  if (!loggedInUser || (loggedInUser.role !== 'director' && loggedInUser.role !== 'admin')) {
    return (
      <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center space-y-4" id="director_access_denied">
        <Users className="h-12 w-12 text-rose-500 mx-auto animate-bounce" />
        <h3 className="text-lg font-black text-rose-400">Director Authorization Required</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Your account is not registered under an approved Director role. Please contact system support for active workspace onboarding.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8" id="director_panel_root">
      
      {/* Global In-App System Notifications Banner */}
      <InAppNotificationsBanner />

      {/* 1. Header & Overview stats */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center">
            <TrendingUp className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">
              Director Workspace: {company?.name || 'Kigali Tech Innovations'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Manage recruit accounts, track subscription limits, and audit organization metrics.
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <div className="flex items-center gap-3 bg-indigo-50 dark:bg-indigo-950/40 px-4 py-2 rounded-xl border border-indigo-100 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200">
            <CreditCard className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <p className="text-xs text-indigo-400 font-bold uppercase tracking-wider">Active Plan</p>
              <p className="text-sm font-extrabold">{activePlan} Edition</p>
            </div>
          </div>

          <div className="bg-slate-800 dark:bg-slate-950 px-4 py-2 rounded-xl border border-slate-700 text-center flex flex-col justify-center">
            <p className="text-sm font-extrabold tracking-tight text-emerald-400">+250 792 612 139</p>
            <p className="text-[9px] text-slate-400 font-medium">Call us anytime for workspace support</p>
          </div>
        </div>
      </div>

      {/* Disabled Institution Notice Banner */}
      {(company?.status === 'disabled' || company?.status === 'cancelled' || company?.billingStatus === 'Cancelled') && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-500/40 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-2xl shrink-0">
              <ShieldAlert className="h-8 w-8 animate-bounce" />
            </div>
            <div className="space-y-3 w-full">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-rose-700 dark:text-rose-300 uppercase tracking-tight">
                  Institutional Workspace Disabled / Suspended
                </h3>
                <span className="text-[10px] bg-rose-200 dark:bg-rose-900 dark:text-rose-200 text-rose-900 font-extrabold px-2 py-0.5 rounded-full uppercase">
                  Action Required
                </span>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                Access to <strong className="text-slate-900 dark:text-white font-bold">{company?.name}</strong> workspace has been suspended by the Central Coordinator team. In accordance with platform security policy, <strong>all vacancies and workers for this institution are completely hidden from candidate search listings</strong> until re-enabled by the Coordinator.
              </p>

              {/* Official Reason Provided by Coordinator */}
              <div className="bg-white/80 dark:bg-slate-900/80 p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/50 text-xs space-y-1">
                <span className="font-black text-rose-800 dark:text-rose-300 block uppercase text-[10px] tracking-wider">
                  Official Coordinator Disabling / Suspension Reason:
                </span>
                <p className="text-slate-800 dark:text-slate-200 font-bold italic">
                  "{company?.disableReason || company?.coordinatorCancellationReason || 'Workspace suspended by Central Coordinator for administrative compliance review.'}"
                </p>
                {company?.disabledAt && (
                  <p className="text-[10px] text-slate-400">
                    Recorded on: {new Date(company.disabledAt).toLocaleString()} {company.disabledBy ? `by ${company.disabledBy}` : ''}
                  </p>
                )}
              </div>

              {/* Helpline Call-to-Action */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-4 bg-rose-100/60 dark:bg-rose-900/30 p-3.5 rounded-xl border border-rose-300/50 dark:border-rose-800/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-rose-600 text-white rounded-xl flex items-center justify-center shrink-0 shadow-md">
                    <PhoneCall className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-rose-800 dark:text-rose-300 tracking-wider">
                      HireLink Coordinator Team Hotline:
                    </p>
                    <p className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                      +250 792 612 139 / +250 794 678 527 (WhatsApp)
                    </p>
                  </div>
                </div>
                <div className="sm:ml-auto">
                  <a
                    href="tel:+250792612139"
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all inline-flex items-center gap-2"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>Call Coordinator Team Now</span>
                  </a>
                </div>
              </div>

              <p className="text-[11px] text-rose-700 dark:text-rose-400 font-semibold italic">
                ⚠️ All administrative modifications on your dashboard are locked while your workspace is disabled.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto scrollbar-none w-full">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <Users className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Institutional Overview & Staff</span>
          <span className="sm:hidden">Staff Overview</span>
        </button>
        <button
          onClick={() => setActiveTab('dossiers')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'dossiers'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <FileText className="h-4 w-4 text-emerald-300 shrink-0" />
          <span className="hidden sm:inline">Candidate Dossiers & Documents</span>
          <span className="sm:hidden">Dossiers</span>
        </button>
        <button
          onClick={() => setActiveTab('security')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'security'
              ? 'bg-rose-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <ShieldAlert className="h-4 w-4 text-amber-300 shrink-0" />
          <span className="hidden sm:inline">Vacancy Security & Proctoring Audit</span>
          <span className="sm:hidden">Security Audit</span>
        </button>
        <button
          onClick={() => setActiveTab('schoolProfile')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'schoolProfile'
              ? 'bg-purple-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <Building2 className="h-4 w-4 text-purple-300 shrink-0" />
          <span className="hidden sm:inline">School / Institution Profile</span>
          <span className="sm:hidden">Profile</span>
        </button>
      </div>

      {activeTab === 'schoolProfile' && (
        <div className="space-y-6">
          {/* Information & Compliance Banner */}
          <div className="bg-purple-950/40 border border-purple-800/60 p-5 rounded-2xl text-purple-100 space-y-2 shadow-sm">
            <div className="flex items-center gap-2 text-purple-300 font-extrabold text-sm uppercase tracking-wider">
              <Building2 className="h-5 w-5 text-purple-400" />
              <span>School & Academic Institution Master Profile</span>
            </div>
            <p className="text-xs text-purple-200/90 leading-relaxed">
              Directors are required to populate all school-related details below. Candidates are presented with your institution's verified logo, academic programs (International, Cambridge, REB Local, etc.), contacts, and general description <strong>before clicking to apply</strong> on any vacancy posted by your institution.
            </p>
          </div>

          {schoolProfileSaved && (
            <div className="p-4 bg-emerald-950/80 border border-emerald-500/50 rounded-2xl flex items-center gap-3 text-emerald-200 text-xs font-bold animate-fade-in shadow-lg">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
              <span>✓ School Profile updated successfully! Candidates can now view your institution's complete profile on all posted vacancies.</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Form Column */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-indigo-500" />
                <span>Edit Institution Details</span>
              </h3>

              <form onSubmit={handleSaveSchoolProfile} className="space-y-4">
                {/* Institution Category Type Selector */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5">
                    Institution Organization Category <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { type: 'educational', label: '🏫 Educational (School/College)', desc: 'Academic & Schools' },
                      { type: 'corporate', label: '🏢 Corporate Enterprise', desc: 'Companies & Businesses' },
                      { type: 'healthcare', label: '🏥 Healthcare / Medical', desc: 'Hospitals & Clinics' },
                      { type: 'government', label: '🏛️ Government / NGO', desc: 'Public & Non-Profits' },
                      { type: 'general', label: '⚡ General Organization', desc: 'Other Institutions' }
                    ].map(item => (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setInstitutionType(item.type as any)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          institutionType === item.type
                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-md ring-2 ring-indigo-400/30'
                            : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                        }`}
                      >
                        <p className="text-xs font-extrabold truncate">{item.label}</p>
                        <p className={`text-[9px] mt-0.5 ${institutionType === item.type ? 'text-indigo-100' : 'text-slate-400'}`}>{item.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* School / Company Name */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    {institutionType === 'educational' ? 'Institution / School Name' : 'Organization / Company Name'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder={institutionType === 'educational' ? "e.g., International School of Kigali" : "e.g., Kigali Tech Innovations Ltd"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Device Logo Upload (ImageKit) & URL Input */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    Institution Emblem / Logo
                  </label>
                  
                  <input
                    type="file"
                    ref={logoFileInputRef}
                    accept="image/*"
                    onChange={handleLogoDeviceUpload}
                    className="hidden"
                  />

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    {schoolLogoUrl ? (
                      <div className="relative shrink-0">
                        <img
                          src={schoolLogoUrl}
                          alt="Institution Logo Preview"
                          referrerPolicy="no-referrer"
                          className="h-14 w-14 rounded-xl object-cover border-2 border-indigo-500/40 shadow-sm bg-white p-1"
                        />
                        <button
                          type="button"
                          onClick={() => setSchoolLogoUrl('')}
                          className="absolute -top-1.5 -right-1.5 p-0.5 bg-rose-600 text-white rounded-full hover:bg-rose-700 shadow-md cursor-pointer"
                          title="Remove logo"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="h-14 w-14 rounded-xl bg-indigo-950/40 border border-indigo-800/50 flex items-center justify-center text-indigo-400 shrink-0">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                    )}

                    <div className="flex-1 space-y-2 w-full">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={uploadingLogo}
                          onClick={() => logoFileInputRef.current?.click()}
                          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {uploadingLogo ? (
                            <>
                              <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              <span>Uploading to ImageKit...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="h-3.5 w-3.5" />
                              <span>Upload Logo from Device</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSchoolLogoUrl('https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=200&auto=format&fit=crop')}
                          className="px-2.5 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          Demo Logo
                        </button>
                      </div>

                      <input
                        type="url"
                        value={schoolLogoUrl}
                        onChange={(e) => setSchoolLogoUrl(e.target.value)}
                        placeholder="Or enter logo web image URL (e.g. https://...)"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-[11px] font-semibold"
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">Upload a high-resolution logo from your device. It will upload automatically to ImageKit and reflect across all job postings.</p>
                </div>

                {/* Location & Founded Year */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                      Location / Physical Address <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <MapPin className="h-4 w-4 text-rose-500 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        value={schoolLocation}
                        onChange={(e) => setSchoolLocation(e.target.value)}
                        placeholder="e.g. Kigali, Gasabo District, Rwanda"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                      Year Founded <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Calendar className="h-4 w-4 text-amber-500 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        value={schoolFoundedYear}
                        onChange={(e) => setSchoolFoundedYear(e.target.value)}
                        placeholder="e.g. 1998"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Contact Email, Phone & Website */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      value={schoolContactEmail}
                      onChange={(e) => setSchoolContactEmail(e.target.value)}
                      placeholder="info@institution.rw"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                      Contact Phone
                    </label>
                    <input
                      type="text"
                      value={schoolContactPhone}
                      onChange={(e) => setSchoolContactPhone(e.target.value)}
                      placeholder="+250 788 000 000"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                      Official Website
                    </label>
                    <input
                      type="text"
                      value={schoolWebsite}
                      onChange={(e) => setSchoolWebsite(e.target.value)}
                      placeholder="https://institution.rw"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold"
                    />
                  </div>
                </div>

                {/* Educational Programs Selectors (Selective for Educational Institutions) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
                      {institutionType === 'educational' ? 'Curriculum Programs Offered' : 'Specialized Operational Programs & Certifications'}
                    </label>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      institutionType === 'educational'
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      {institutionType === 'educational' ? 'Required for Schools' : 'Optional for Non-Educational'}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mb-2">
                    {institutionType === 'educational'
                      ? 'Select accredited curriculum programs taught at your educational school:'
                      : 'Optionally select or add key operational programs, standards, or industry certifications:'}
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl scrollbar-thin">
                    {KNOWN_SCHOOL_PROGRAMS.map(prog => {
                      const isChecked = schoolPrograms.includes(prog);
                      return (
                        <button
                          key={prog}
                          type="button"
                          onClick={() => toggleProgram(prog)}
                          className={`p-2 rounded-lg text-xs font-bold text-left transition-all flex items-center justify-between cursor-pointer border ${
                            isChecked
                              ? 'bg-purple-600 text-white border-purple-500 shadow-xs'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-purple-300'
                          }`}
                        >
                          <span className="truncate pr-1">{prog}</span>
                          {isChecked && <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Add Custom Program */}
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={customProgramInput}
                      onChange={(e) => setCustomProgramInput(e.target.value)}
                      placeholder={institutionType === 'educational' ? "Add custom curriculum program..." : "Add custom certification / operational program..."}
                      className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={addCustomProgram}
                      className="px-3 py-1.5 bg-purple-600 text-white rounded-xl text-xs font-bold hover:bg-purple-700 cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {/* Optional Subjects & Departments */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    {institutionType === 'educational' ? 'Academic Subjects & Departments (Optional)' : 'Departments & Key Focus Areas (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={schoolSubjects}
                    onChange={(e) => setSchoolSubjects(e.target.value)}
                    placeholder={institutionType === 'educational' ? "e.g., Mathematics, Physics, Chemistry, Tech & ICT, Literature" : "e.g., Software Engineering, Data Science, HR, Finance, Operations"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Specify key departments or specialization areas offered at your organization.</p>
                </div>

                {/* General Description */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    General Institution Overview & Mission <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={schoolDescription}
                    onChange={(e) => setSchoolDescription(e.target.value)}
                    placeholder={institutionType === 'educational' ? "Provide a detailed description of your school, student body size, educational philosophy, achievements..." : "Provide a comprehensive overview of your organization, services, company culture, and achievements..."}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Save Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingSchoolProfile}
                    className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-black rounded-xl text-xs transition-all shadow-lg shadow-purple-950/20 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {savingSchoolProfile ? (
                      <>
                        <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Saving School Profile...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        <span>Save & Publish School Master Profile</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Live Candidate Preview Column */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                  <Eye className="h-4 w-4 text-purple-400" />
                  <span>Candidate Application Preview</span>
                </h4>
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                  Live View
                </span>
              </div>

              <p className="text-[11px] text-slate-400">
                This card preview displays how candidates will see your institution's verified details prior to submitting their application:
              </p>

              <SchoolInfoSection
                company={{
                  name: schoolName || 'Your School Name',
                  logoUrl: schoolLogoUrl,
                  subjects: schoolSubjects,
                  location: schoolLocation || 'Kigali, Rwanda',
                  programs: schoolPrograms.length > 0 ? schoolPrograms : ['National Local Curriculum (REB / WDA)', 'Cambridge Assessment International Education (CAIE)'],
                  contactEmail: schoolContactEmail,
                  contactPhone: schoolContactPhone,
                  website: schoolWebsite,
                  foundedYear: schoolFoundedYear || '2005',
                  description: schoolDescription || 'Provide your school overview description above...'
                }}
                darkTheme={true}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'dossiers' && (
        <CandidateDossierManager companyIdFilter={companyId} userRole="director" />
      )}

      {activeTab === 'security' && (
        <SecurityProctoringDashboard userRole="director" companyId={companyId} />
      )}

      {/* 2. Main content columns */}
      {activeTab === 'overview' && (
      <div className="space-y-6">
        {/* PENDING VACANCY DELETION REQUESTS */}
        {jobs.filter(j => j.status === 'deletion_requested' || j.deletionRequested).length > 0 && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-800 p-6 rounded-2xl space-y-4 shadow-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600 animate-pulse shrink-0" />
              <h3 className="text-sm font-black text-amber-950 dark:text-amber-200 uppercase tracking-wider">
                Pending Vacancy Deletion Requests ({jobs.filter(j => j.status === 'deletion_requested' || j.deletionRequested).length})
              </h3>
            </div>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              The recruiter has submitted a request to cancel and delete the following open vacancy position(s). Upon approval, all shortlisted candidates will receive automated cancellation email notifications, and the vacancy record will enter a 5-day retention notice state.
            </p>

            <div className="space-y-3">
              {jobs.filter(j => j.status === 'deletion_requested' || j.deletionRequested).map(job => (
                <div key={job.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-amber-200 dark:border-amber-900 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="space-y-1">
                    <p className="font-extrabold text-xs text-slate-900 dark:text-white">{job.title}</p>
                    <p className="text-[11px] text-slate-500">
                      Requested by: <strong className="text-slate-800 dark:text-slate-200">{job.deletionRequestedBy || 'Recruiter'}</strong> on {job.deletionRequestedAt ? new Date(job.deletionRequestedAt).toLocaleDateString() : 'Recent'}
                    </p>
                    <p className="text-[11px] text-amber-900 dark:text-amber-300 italic bg-amber-50/80 dark:bg-amber-950/50 p-2 rounded-lg border border-amber-200 dark:border-amber-900">
                      Reason: "{job.deletionReason || 'No reason specified'}"
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => handleRejectVacancyDeletion(job)}
                      className="flex-1 sm:flex-initial px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                    >
                      Reject Request
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApproveVacancyDeletion(job)}
                      className="flex-1 sm:flex-initial px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve Deletion & Notify Candidates</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Recruiters list & adding form */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Recruiters List */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" />
                Manage Recruiting Monitors
              </h3>
              <p className="text-xs text-slate-400 mt-1">Recruiters are authorized to publish jobs, generate entry codes, and verify physical IDs.</p>
            </div>

            {recruiters.length === 0 ? (
              <div className="p-6 text-center text-slate-500">
                <p className="text-xs italic">No recruiters registered yet. Onboard recruiter staff below.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {recruiters.map((r) => (
                  <div key={r.id} className="p-4 flex justify-between items-center hover:bg-slate-50/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 bg-slate-100 rounded-lg flex items-center justify-center font-bold text-slate-600">
                        {r.name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-slate-800 text-sm">{r.name}</p>
                          {r.status === 'unclaimed' ? (
                            <span className="text-[9px] bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.2 rounded-md font-semibold">Unclaimed</span>
                          ) : (
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 py-0.2 rounded-md font-semibold">Active</span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono">{r.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-mono text-slate-400 text-[10px]">Staff Key: {r.recruiterId || 'rec_000'}</span>
                      <button 
                        onClick={() => handleRemoveRecruiter(r.id)}
                        className="text-rose-500 hover:text-rose-600 p-1.5 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Recruiter Account"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Inline Success Notification Banner */}
          {upgradeSuccessMessage && (
            <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-4 py-3 rounded-xl flex items-center justify-between text-xs font-bold animate-pulse">
              <span className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-600" />
                {upgradeSuccessMessage}
              </span>
              <button 
                onClick={() => setUpgradeSuccessMessage('')}
                className="text-emerald-500 hover:text-emerald-700 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Candidates Waiting List Placement */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="director_waiting_list">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-500 animate-pulse" />
                <span>Waiting List Placement Queue</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">Candidates on this list have completed their technical exam and require Director-level assignment to their next pipeline stage.</p>
            </div>

            {applications.filter(app => app.stage === 'waiting_list').length === 0 ? (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <CheckCircle className="h-10 w-10 mx-auto text-slate-300" />
                <p className="font-bold text-xs">No candidates currently on the waiting list.</p>
                <p className="text-[10px]">When candidates finish their exams, they are automatically placed here for your review.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {applications.filter(app => app.stage === 'waiting_list').map((app) => {
                  const job = jobs.find(j => j.id === app.jobId);
                  return (
                    <div key={app.id} className="p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-50/30 transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-800 text-sm">{app.candidateName}</p>
                          <span className="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">Waiting List</span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono">{app.candidateEmail}</p>
                        <p className="text-[11px] text-slate-600">Target vacancy: <span className="font-bold text-indigo-600">{job?.title || 'Unknown Position'}</span></p>
                        <div className="flex gap-4 pt-1 text-[10px] text-slate-400 font-mono">
                          <span>🧠 Psychometric: <strong className="text-emerald-600">{app.psychometricScore || 0}%</strong></span>
                          <span>📝 Tech Exam: <strong className="text-blue-600">{app.examScore || 0}%</strong> ({app.examPassed ? 'Passed' : 'Failed'})</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button
                          onClick={() => handlePlaceCandidate(app, 'interview')}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-3 py-1.5 rounded-xl text-[10px] cursor-pointer shadow-sm transition-colors"
                        >
                          Place to Interview
                        </button>
                        <button
                          onClick={() => handlePlaceCandidate(app, 'offer')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-3 py-1.5 rounded-xl text-[10px] cursor-pointer shadow-sm transition-colors"
                        >
                          Place to Offer
                        </button>
                        <button
                          onClick={() => handlePlaceCandidate(app, 'rejected')}
                          className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-3 py-1.5 rounded-xl text-[10px] cursor-pointer transition-colors"
                        >
                          Reject Candidate
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Exam Suite Vetting & Dual Approval Queue */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="director_exam_vetting">
            <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Send className="h-5 w-5 text-indigo-600" />
                  <span>Exam Suite Dual Approval Queue</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Review and confirm eligibility of multi-disciplinary exams submitted by assigned technical examiners before candidate codes can be generated.
                </p>
              </div>
            </div>

            {jobs.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <p className="font-bold text-xs">No active vacancies posted.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {jobs.map((job) => {
                  const exam = exams[job.id];
                  const hasQuestions = exam && exam.questions && exam.questions.length > 0;
                  const isDirectorApproved = exam?.directorApproved === true;
                  const isDirectorRejected = exam?.directorApproved === false && Boolean(exam?.directorRejectionReason);
                  const isDirectorDecisionLocked = isDirectorApproved || isDirectorRejected;
                  const isRecruiterApproved = exam?.recruiterApproved === true;
                  const isExpanded = viewingExamJobId === job.id;

                  return (
                    <div key={job.id} className="p-5 space-y-4 hover:bg-slate-50/40 transition-colors">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-800 text-sm">{job.title}</p>
                            <span className="text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                              {hasQuestions ? `${exam.questions.length} Questions Set` : 'No Questions Yet'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            Examiner: <span className="font-bold text-slate-700">{job.examinerName || job.examinerEmail || 'Not Assigned'}</span>
                          </p>
                          
                          {/* Approval Status Badges */}
                          <div className="flex items-center gap-3 pt-1">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 ${
                              isRecruiterApproved 
                                ? 'bg-emerald-100 text-emerald-800' 
                                : exam?.recruiterRejectionReason 
                                ? 'bg-rose-100 text-rose-800' 
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              Recruiter: {isRecruiterApproved ? 'Approved ✓' : exam?.recruiterRejectionReason ? 'Rejected ✗' : 'Pending ⏳'}
                            </span>

                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 ${
                              isDirectorApproved 
                                ? 'bg-emerald-100 text-emerald-800' 
                                : exam?.directorRejectionReason 
                                ? 'bg-rose-100 text-rose-800' 
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              Director: {isDirectorApproved ? 'Approved ✓' : exam?.directorRejectionReason ? 'Rejected ✗' : 'Pending ⏳'}
                            </span>
                          </div>

                          {/* Comments & Feedback Badges */}
                          <div className="space-y-1 mt-2">
                            {isDirectorDecisionLocked && (
                              <p className="text-[10px] font-bold text-amber-700 bg-amber-50 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200 dark:border-amber-800 flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                <span>🔒 Decision Locked ({isDirectorApproved ? 'Approved ✓' : 'Rejected ✗'}). Disabled from changing until examiner modifies & resubmits questions, or Admin overwrites.</span>
                              </p>
                            )}
                            {exam?.recruiterApprovalComment && (
                              <p className="text-[10px] text-emerald-700 bg-emerald-50 p-2 rounded border border-emerald-100">
                                <strong>Recruiter Approval Note:</strong> "{exam.recruiterApprovalComment}"
                              </p>
                            )}
                            {exam?.recruiterRejectionReason && (
                              <p className="text-[10px] text-rose-600 bg-rose-50 p-2 rounded border border-rose-100">
                                <strong>Recruiter Rejection Feedback:</strong> "{exam.recruiterRejectionReason}"
                              </p>
                            )}
                            {exam?.directorApprovalComment && (
                              <p className="text-[10px] text-emerald-700 bg-emerald-50 p-2 rounded border border-emerald-100">
                                <strong>Your Approval Note:</strong> "{exam.directorApprovalComment}"
                              </p>
                            )}
                            {exam?.directorRejectionReason && (
                              <p className="text-[10px] text-rose-600 bg-rose-50 p-2 rounded border border-rose-100">
                                <strong>Your Rejection Reason:</strong> "{exam.directorRejectionReason}"
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons */}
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
                                disabled={isDirectorDecisionLocked}
                                onClick={() => {
                                  if (isDirectorDecisionLocked) return;
                                  setApprovingJobId(job.id);
                                  setApprovalComment('');
                                }}
                                title={isDirectorDecisionLocked ? "Decision is locked until examiner resubmits the exam suite." : "Approve this exam suite"}
                                className={`font-bold px-3 py-1.5 rounded-xl text-[10px] transition-colors flex items-center gap-1 ${
                                  isDirectorDecisionLocked
                                    ? isDirectorApproved
                                      ? 'bg-emerald-100 text-emerald-800 opacity-80 cursor-not-allowed border border-emerald-200'
                                      : 'bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed border border-slate-200'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer'
                                }`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>{isDirectorApproved ? 'Approved ✓ (Locked)' : 'Approve Exam'}</span>
                              </button>

                              <button
                                disabled={isDirectorDecisionLocked}
                                onClick={() => {
                                  if (isDirectorDecisionLocked) return;
                                  setRejectingJobId(job.id);
                                  setRejectionReason('');
                                }}
                                title={isDirectorDecisionLocked ? "Decision is locked until examiner resubmits the exam suite." : "Reject this exam suite"}
                                className={`font-bold px-3 py-1.5 rounded-xl text-[10px] transition-colors flex items-center gap-1 ${
                                  isDirectorDecisionLocked
                                    ? isDirectorRejected
                                      ? 'bg-rose-100 text-rose-800 opacity-80 cursor-not-allowed border border-rose-200'
                                      : 'bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed border border-slate-200'
                                    : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer'
                                }`}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>{isDirectorRejected ? 'Rejected ✗ (Locked)' : 'Reject Exam'}</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Question Drawer Inspector */}
                      {isExpanded && hasQuestions && (
                        <div className="bg-slate-900 text-white rounded-xl p-4 space-y-3 mt-2 border border-slate-800 font-mono text-[11px]">
                          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                            <span className="font-bold text-indigo-300">Exam Question Suite ({exam.questions.length} questions)</span>
                            <span className="text-slate-400">Total Marks: {exam.questions.reduce((sum, q) => sum + (q.marks || 0), 0)}</span>
                          </div>

                          <div className="space-y-3 max-h-72 overflow-y-auto pr-1 scrollbar-thin">
                            {exam.questions.map((q, idx) => (
                              <div key={q.id || idx} className="bg-slate-800/80 p-3 rounded-lg border border-slate-700 space-y-1.5">
                                <div className="flex justify-between items-start">
                                  <span className="text-[9px] bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded uppercase font-bold">
                                    {q.subjectCategory || 'General'}
                                  </span>
                                  <span className="text-emerald-400 font-bold">{q.marks} Marks</span>
                                </div>
                                <div className="flex items-start gap-1.5 font-bold text-slate-100">
                                  <span className="shrink-0">Q{idx + 1}.</span>
                                  <FormattedQuestionText text={q.question} className="flex-1 text-xs" />
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-300 pt-1">
                                  {q.options.map((opt, oIdx) => (
                                    <div key={oIdx} className={`p-1.5 rounded border flex items-center justify-between ${
                                      q.correctAnswer === oIdx 
                                        ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200 font-bold' 
                                        : 'bg-slate-900/50 border-slate-700'
                                    }`}>
                                      <div className="flex items-center gap-1">
                                        <span>{String.fromCharCode(65 + oIdx)}.</span>
                                        <FormattedQuestionText text={opt} className="inline-block" />
                                      </div>
                                      {q.correctAnswer === oIdx && <span>✓</span>}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Director Approval Modal */}
          {approvingJobId && (
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
                <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
                  <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    <span>Approve Exam Suite (Director)</span>
                  </h3>
                  <button onClick={() => setApprovingJobId(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Provide an approval note or compliance endorsement comment for this examination suite.
                </p>

                <textarea
                  value={approvalComment}
                  onChange={(e) => setApprovalComment(e.target.value)}
                  rows={4}
                  placeholder="E.g., Exam suite reviewed and approved for standard candidate testing..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                  required
                />

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setApprovingJobId(null)}
                    className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleApproveExamDirector(approvingJobId, approvalComment)}
                    disabled={!approvalComment.trim()}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm cursor-pointer"
                  >
                    Confirm Approval
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Director Rejection Reason Modal */}
          {rejectingJobId && (
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
                <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
                  <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <XCircle className="h-5 w-5 text-rose-600" />
                    <span>Reject Exam Suite</span>
                  </h3>
                  <button onClick={() => setRejectingJobId(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Provide specific reasons for rejecting this exam. The examiner will see your feedback so they can re-set the questions and resubmit.
                </p>

                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={4}
                  placeholder="E.g., Questions in physics require clearer formulas and option C in Q3 has a typo..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 font-mono"
                  required
                />

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setRejectingJobId(null)}
                    className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleRejectExamDirector(rejectingJobId, rejectionReason)}
                    disabled={!rejectionReason.trim()}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm cursor-pointer"
                  >
                    Submit Rejection Reason
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Active Vacancies & Exam Staffing */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="director_vacancies_staffing">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-indigo-600" />
                <span>Vacancies & Exam Staffing</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Oversee the active job postings and the technical examiners assigned to proctor candidate submissions.
              </p>
            </div>

            {jobs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <Briefcase className="h-10 w-10 mx-auto text-slate-300" />
                <p className="font-bold text-xs">No active vacancies posted yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {jobs.map((job) => (
                  <div key={job.id} className="p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-50/30 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-slate-800 text-sm">{job.title}</p>
                        <span className="text-[10px] font-extrabold uppercase bg-rose-50 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded">
                          {job.employmentType || 'Under-Contract'}
                        </span>
                      </div>
                      <p className="text-[10px] text-indigo-600 font-semibold uppercase tracking-wider">Required Certificate: {job.requiredCertificate}</p>
                      <div className="text-[11px] text-slate-500 pt-1">
                        {job.examinerEmail ? (
                          <p>
                            Assigned Examiner: <strong className="text-slate-800">{job.examinerName}</strong> ({job.examinerEmail})
                          </p>
                        ) : (
                          <p className="italic text-amber-600">No examiner assigned to this vacancy yet.</p>
                        )}
                      </div>
                    </div>

                    {job.examinerEmail && (
                      <button
                        onClick={() => handleRemoveExaminer(job.id)}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-extrabold px-3 py-1.5 rounded-xl text-[10px] cursor-pointer transition-colors"
                      >
                        Remove Examiner
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Recruiter Form */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-1.5">
              <UserPlus className="h-5 w-5 text-indigo-600" />
              Onboard Recruiter Staff
            </h3>

            <form onSubmit={handleAddRecruiter} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Full Name</label>
                <input 
                  type="text" 
                  value={recruiterName}
                  onChange={(e) => setRecruiterName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="Jean Bosco"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Email Address</label>
                <input 
                  type="email" 
                  value={recruiterEmail}
                  onChange={(e) => setRecruiterEmail(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="bosco@organization.rw"
                  required
                />
              </div>
              <button 
                type="submit"
                className="md:col-span-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-xl text-xs transition-colors cursor-pointer"
              >
                Onboard Recruiter
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Analytics overview & Billing tier management */}
        <div className="space-y-6">
          
          {/* Company Analytics Audit */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-indigo-600" />
              Corporate Analytics
            </h3>

            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Active Vacancies:</span>
                <span className="font-bold text-slate-800">{jobs.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Recruitment Staff:</span>
                <span className="font-bold text-slate-800">{recruiters.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Aggregate Success Rate:</span>
                <span className="font-extrabold text-emerald-600">68.4%</span>
              </div>
              
              <div className="pt-3 border-t border-slate-100">
                <p className="text-[10px] text-slate-400 font-mono text-center uppercase tracking-wider">
                  Rwanda Operations Verified
                </p>
              </div>
            </div>
          </div>

          {/* Billing plans selection */}
          {/* Director Candidate Appeals & Claims Review Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-amber-500" />
                  Candidate Appeals & Re-Exam Claims
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Review stopped application claims and authorize legitimate candidate re-examinations.
                </p>
              </div>
              <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-xl">
                {appeals.filter(a => a.status === 'pending').length} Pending
              </span>
            </div>

            {appeals.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">No candidate appeals currently submitted.</p>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {appeals.map((appl) => (
                  <div key={appl.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-bold text-sm text-slate-800">{appl.candidateName}</p>
                        <p className="text-xs text-slate-500">{appl.jobTitle} • Type: <span className="font-bold text-indigo-600 uppercase">{appl.relatedTestType}</span></p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        appl.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                        appl.status === 'rejected' ? 'bg-rose-100 text-rose-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {appl.status}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs text-slate-600 italic">
                      <p className="font-semibold not-italic text-slate-700 text-[11px] mb-1">Claim Grounds: {appl.claimCategory || 'General Appeal'}</p>
                      "{appl.reason || appl.claimReason}"
                    </div>

                    {appl.status === 'pending' && (
                      <div className="flex gap-2 justify-end pt-1">
                        <button
                          onClick={() => handleDirectorAppealDecision(appl, false)}
                          className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          Reject Claim
                        </button>
                        <button
                          onClick={() => handleDirectorAppealDecision(appl, true)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          Approve & Grant Re-Exam
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <Coins className="h-5 w-5 text-blue-600" />
                Institutional Plan Tiers
              </h3>
              {company?.cancellationRequested && (
                <span className="text-[10px] font-black uppercase bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-300 animate-pulse">
                  Cancellation Requested
                </span>
              )}
            </div>

            <div className="space-y-3">
              {[
                { name: 'Free', price: '0 RWF', desc: 'Free account for whole institution. Max 2 vacancies per year.' },
                { name: 'Growth', price: '9,000 RWF / mo', desc: 'Unlimited vacancies. Renewed yearly by Coordinator.' },
                { name: 'Enterprise', price: 'Custom Grade', desc: 'Unlimited vacancies + HireLink deep hands-on recruitment support.' }
              ].map((p) => {
                const isActive = activePlan === p.name;
                const hasPending = pendingRequests.some(r => r.targetPlan === p.name);

                return (
                  <div 
                    key={p.name}
                    className={`border rounded-xl p-3.5 flex justify-between items-center transition-all ${
                      isActive ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-400 ring-1 ring-indigo-300' : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-white">{p.name} Tier</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{p.desc}</p>
                    </div>

                    <div className="text-right shrink-0 ml-3">
                      <p className="text-xs font-black text-slate-900 dark:text-slate-100">{p.price}</p>
                      {isActive ? (
                        <span className="text-[9px] text-indigo-700 bg-indigo-100 dark:bg-indigo-900 dark:text-indigo-200 font-bold px-2 py-0.5 rounded inline-block mt-1">Active Plan</span>
                      ) : hasPending ? (
                        <span className="text-[9px] text-amber-700 bg-amber-100 dark:bg-amber-950 dark:text-amber-200 font-bold px-2 py-0.5 rounded animate-pulse inline-block mt-1">Pending Callback</span>
                      ) : (
                        <button 
                          onClick={() => handleUpgradePlan(p.name as any)}
                          className="text-[9px] text-blue-600 dark:text-blue-400 hover:underline font-extrabold cursor-pointer mt-1 block"
                        >
                          Request Upgrade
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cancellation Option for active paid plans */}
            {activePlan !== 'Free' && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                {company?.cancellationRequested ? (
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl space-y-1 text-xs">
                    <p className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Cancellation Request Under Dual Review</span>
                    </p>
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
                      Your cancellation request has been submitted to Admin and Coordinator. Upon approval, cancellation takes effect at the end of your current subscription period, after which your account will revert to Free mode.
                    </p>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowCancelModal(true)}
                    className="w-full text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-800/50 py-2 rounded-xl transition-all cursor-pointer text-center"
                  >
                    Request Subscription Cancellation
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Support Helpline Card */}
          <div className="bg-indigo-600 text-white rounded-2xl p-5 space-y-3 shadow-sm border border-indigo-500">
            <div className="flex items-center gap-2">
              <PhoneCall className="h-5 w-5 text-indigo-200" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-100">Live Workspace Support</h4>
            </div>
            <p className="text-xs text-indigo-100 leading-relaxed">
              Have questions about subscription billing, candidate credential audits, or proctor logs? Reach out to our team:
            </p>
            <div className="bg-white/10 p-3 rounded-xl border border-white/10 text-center space-y-1">
              <p className="text-sm font-extrabold tracking-tight">+250 792 612 139</p>
              <p className="text-[10px] text-indigo-200 uppercase font-semibold">Our Organization Helpline</p>
            </div>
            <p className="text-[10px] text-indigo-200 text-center">Call us directly whenever you need immediate assistance or support.</p>
          </div>

        </div>
      </div>
      </div>
      )}

      {/* Upgrade Request Application Modal */}
      {applyingForPlan && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-white uppercase tracking-wider">Apply for Plan Upgrade</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Target: {applyingForPlan} Edition</p>
              </div>
              <button 
                onClick={() => setApplyingForPlan(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitUpgradeRequest} className="space-y-4">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                In accordance with HireLink subscription policies, switching billing tiers requires a verbal or consultation call with our central Coordinator to finalize onboarding details.
              </p>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Confirm Director Call Number</label>
                <input 
                  type="text" 
                  value={preferredPhone}
                  onChange={(e) => setPreferredPhone(e.target.value)}
                  placeholder="E.g., +250 792 612 139"
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Optional Notes / Requirements</label>
                <textarea 
                  value={upgradeNotes}
                  onChange={(e) => setUpgradeNotes(e.target.value)}
                  rows={3}
                  placeholder="Specify why you need this upgrade, or any specific billing preference..."
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-lg transition-colors text-xs uppercase tracking-wider"
              >
                Submit Upgrade Application
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Cancellation Request Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-extrabold text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Request Subscription Cancellation</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Institution: {company?.name}</p>
              </div>
              <button 
                onClick={() => setShowCancelModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRequestCancellation} className="space-y-4">
              <div className="bg-rose-50 dark:bg-rose-950/30 p-3 rounded-xl border border-rose-200 dark:border-rose-800/50 space-y-1.5 text-slate-700 dark:text-slate-300">
                <p className="font-bold text-rose-900 dark:text-rose-300">Cancellation Policy:</p>
                <p className="text-[11px] leading-relaxed">
                  • Cancellation requests require approval from the Central Admin and Coordinator.<br />
                  • <strong>Takes effect ONLY at the end of your current subscription period.</strong><br />
                  • Upon subscription expiry, your institution will automatically revert to Free mode (max 2 vacancies/year).
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Reason for Cancellation</label>
                <textarea 
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  rows={3}
                  placeholder="Please state why you wish to cancel your subscription..."
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold py-2.5 rounded-xl text-center cursor-pointer"
                >
                  Keep Subscription
                </button>
                <button
                  type="submit"
                  disabled={submittingCancellation}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold py-2.5 rounded-xl shadow-lg transition-colors text-center cursor-pointer"
                >
                  {submittingCancellation ? 'Submitting...' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
