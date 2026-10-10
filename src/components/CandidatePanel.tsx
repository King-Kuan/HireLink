import React, { useState, useEffect, useRef } from 'react';
import FormattedQuestionText from './FormattedQuestionText';
import SchoolInfoSection from './SchoolInfoSection';
import { isCategoryMatch } from '../utils/categoryUtils';
import { calculateQuestionScore } from '../utils/psychometricScoring';
import { 
  runHardwareAudit, 
  AudioDbMeter, 
  analyzeVideoFrame, 
  HardwareAuditResult, 
  VisionAnalysisResult,
  calculateCheatingRiskScore,
  ViolationMediaRecorder,
  createSyntheticWebcamStream,
  CalibratedEnvironmentAudioProfile,
  DetectedProhibitedObject,
  MovementAnalysis
} from '../utils/proctoringEngine';
import ProctoringIncidentModal from './ProctoringIncidentModal';
import { FaceTrackerOverlay } from './FaceTrackerOverlay';
import SearchableCertificateSelect from './SearchableCertificateSelect';
import AppealIncidentInspector from './AppealIncidentInspector';
import { 
  collection, 
  getDocs, 
  getDoc,
  doc, 
  setDoc, 
  updateDoc, 
  addDoc, 
  query, 
  where,
  onSnapshot,
  increment
} from 'firebase/firestore';
import { 
  db, 
  getSimilarity, 
  calculateSimpleHash,
  seedQuestions
} from '../firebase';
import { sendCandidateStatusEmail } from '../utils/statusNotificationService';
import { buildVacancyShareUrl } from '../utils/shareUtils';
import { validateCandidateProfile, isCandidateProfileComplete } from '../utils/candidateProfileValidation';
import { 
  Job, 
  Application, 
  Candidate, 
  Exam,
  PsychometricAttempt, 
  AttendingCode, 
  ExamSession, 
  ProctoringEvent, 
  Appeal,
  WorkExperience,
  EducationBackground,
  AllowedCertificate,
  CandidateCertificate,
  FamilyMember,
  CandidateReference,
  QuestionResultRecord,
  ProctorIncidentSignal,
  AppealIncidentData
} from '../types';
import { 
  Briefcase, 
  CheckCircle, 
  CheckCircle2,
  AlertCircle,
  XCircle, 
  AlertTriangle, 
  Upload, 
  Clock, 
  User, 
  FileText, 
  Award, 
  Camera, 
  Mic, 
  ShieldAlert, 
  ShieldCheck,
  Lock,
  Play, 
  Cpu, 
  Send, 
  TrendingUp, 
  RefreshCw,
  FileCheck,
  ChevronRight,
  ArrowRight,
  Calendar,
  MapPin,
  GraduationCap,
  Key,
  Plus,
  Trash2,
  Users,
  X,
  Heart,
  Info,
  Eye,
  Download,
  AlertOctagon,
  Volume2,
  Maximize2,
  Building2,
  Share2,
  Check,
  Smartphone,
  Laptop,
  Headphones,
  VolumeX,
  Shield,
  CheckSquare,
  Square,
  Sliders,
  ChevronDown,
  Sparkles
} from 'lucide-react';
import { generateCandidateDossierPDF } from '../utils/pdfGenerator';
import { motion, AnimatePresence } from 'motion/react';
import InAppNotificationsBanner from './InAppNotificationsBanner';

interface CandidatePanelProps {
  candidateId: string;
}

const ScreeningCountdown = ({ screenedAt }: { screenedAt: string }) => {
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    const updateCountdown = () => {
      const screenedTime = new Date(screenedAt).getTime();
      const limitTime = screenedTime + 2 * 24 * 60 * 60 * 1000; // 2 days in ms
      const now = Date.now();
      const diff = limitTime - now;

      if (diff <= 0) {
        setTimeLeft('Countdown Expired');
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s remaining`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [screenedAt]);

  return (
    <span className="text-[11px] font-mono font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
      {timeLeft || 'Calculating...'}
    </span>
  );
};

const TwoDayAppealCountdown = ({ baseTimestamp }: { baseTimestamp: string }) => {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isExpired, setIsExpired] = useState<boolean>(false);

  useEffect(() => {
    const update = () => {
      const baseTime = new Date(baseTimestamp).getTime();
      const deadline = baseTime + 2 * 24 * 60 * 60 * 1000; // 48 hours
      const diff = deadline - Date.now();

      if (diff <= 0) {
        setIsExpired(true);
        setTimeLeft('Appeal Window Closed (2-Day Deadline Expired)');
      } else {
        setIsExpired(false);
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s remaining`);
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [baseTimestamp]);

  return (
    <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
      isExpired 
        ? 'text-slate-500 bg-slate-100 border-slate-200' 
        : 'text-rose-600 bg-rose-50 border-rose-200 animate-pulse'
    }`}>
      {timeLeft || 'Calculating...'}
    </span>
  );
};

const FiveDayAppealReviewCountdown = ({ appealSubmittedAt }: { appealSubmittedAt: string }) => {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isAutoRejected, setIsAutoRejected] = useState<boolean>(false);

  useEffect(() => {
    const update = () => {
      const baseTime = new Date(appealSubmittedAt).getTime();
      const deadline = baseTime + 5 * 24 * 60 * 60 * 1000; // 5 days (120 hours)
      const diff = deadline - Date.now();

      if (diff <= 0) {
        setIsAutoRejected(true);
        setTimeLeft('Auto-Decision: Rejected (5 Consecutive Days Expired)');
      } else {
        setIsAutoRejected(false);
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s until auto-expiration`);
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [appealSubmittedAt]);

  return (
    <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
      isAutoRejected
        ? 'text-rose-700 bg-rose-100 border-rose-300'
        : 'text-amber-700 bg-amber-50 border-amber-200'
    }`}>
      {timeLeft || 'Calculating...'}
    </span>
  );
};

export default function CandidatePanel({ candidateId }: CandidatePanelProps) {
  const [profile, setProfile] = useState<Candidate | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [exams, setExams] = useState<{ [jobId: string]: Exam }>({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedJobForModal, setSelectedJobForModal] = useState<Job | null>(null);

  // Profile Form States
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidatePhone, setCandidatePhone] = useState('');
  const [certificateName, setCertificateName] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isDownloadingDossier, setIsDownloadingDossier] = useState(false);

  const handleDownloadMyDossierPDF = async () => {
    if (!profile) return;
    setIsDownloadingDossier(true);
    try {
      const dossierData = {
        candidate: {
          ...profile,
          name: candidateName || profile.name,
          phone: candidatePhone || profile.phone,
          idCardNumber: idCardNumber || profile.idCardNumber,
          gender: gender || profile.gender,
          dob: candidateDob || profile.dob,
          maritalStatus: maritalStatus || profile.maritalStatus,
          hobbies: hobbies || profile.hobbies,
          bio: candidateBio || profile.bio,
          parentsInfo: parentsInfo || profile.parentsInfo,
          languages: candidateLanguages.length > 0 ? candidateLanguages : (profile.languages || []),
          cvUrl: profile.cvUrl,
          idCardUrl: profile.idCardUrl,
          passportPhotoUrl: profile.passportPhotoUrl
        },
        application: applications[0] || undefined,
        allApplications: applications,
        job: { title: applications[0]?.jobTitle || "Executive Candidate Dossier", department: "Talent Profile", companyId: "HireLink" },
        educations,
        experiences,
        references,
        certificates: candidateCertificates,
        familyMembers
      };

      await generateCandidateDossierPDF(
        [],
        candidateName || profile.name || 'Candidate',
        "Executive_Profile",
        dossierData
      );
    } catch (err) {
      console.error("Error downloading candidate dossier:", err);
      alert("Could not generate profile dossier PDF. Please try again.");
    } finally {
      setIsDownloadingDossier(false);
    }
  };

  // Extra detailed profile states
  const [candidateDob, setCandidateDob] = useState('');

  const calculateAge = (dobString: string): number | '' => {
    if (!dobString) return '';
    const today = new Date();
    const birthDate = new Date(dobString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? age : '';
  };
  const [gender, setGender] = useState('');
  const [maritalStatus, setMaritalStatus] = useState('');
  const [hobbies, setHobbies] = useState('');
  const [parentsInfo, setParentsInfo] = useState('');
  const [candidateBio, setCandidateBio] = useState('');
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [educations, setEducations] = useState<EducationBackground[]>([]);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [famMemberName, setFamMemberName] = useState('');
  const [famMemberRelationship, setFamMemberRelationship] = useState('');
  const [famMemberPhone, setFamMemberPhone] = useState('');
  
  // National ID Card & References states
  const [idCardNumber, setIdCardNumber] = useState('');
  const [idCardApproved, setIdCardApproved] = useState(false);
  const [references, setReferences] = useState<CandidateReference[]>([]);
  const [refName, setRefName] = useState('');
  const [refRelationship, setRefRelationship] = useState('');
  const [refPhone, setRefPhone] = useState('');

  // Languages sector state
  const [candidateLanguages, setCandidateLanguages] = useState<string[]>([]);
  const [customLanguageInput, setCustomLanguageInput] = useState('');
  const [languageProficiency, setLanguageProficiency] = useState<'Native' | 'Fluent' | 'Intermediate' | 'Basic'>('Fluent');
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);

  const handleCopyJobLink = (job: Job) => {
    const shareUrl = buildVacancyShareUrl(job);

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

  const PRESET_LANGUAGES = ['Kinyarwanda', 'English', 'French', 'Swahili', 'Spanish', 'German', 'Mandarin Chinese', 'Arabic', 'Portuguese'];

  const handleAddPresetLanguage = (langName: string) => {
    const langEntry = `${langName} (${languageProficiency})`;
    if (!candidateLanguages.includes(langEntry) && !candidateLanguages.some(l => l.startsWith(langName))) {
      setCandidateLanguages(prev => [...prev, langEntry]);
    }
  };

  const handleAddCustomLanguage = () => {
    if (!customLanguageInput.trim()) return;
    const trimmed = customLanguageInput.trim();
    const langEntry = `${trimmed} (${languageProficiency})`;
    if (!candidateLanguages.includes(langEntry)) {
      setCandidateLanguages(prev => [...prev, langEntry]);
    }
    setCustomLanguageInput('');
  };

  const handleRemoveLanguage = (langToRemove: string) => {
    setCandidateLanguages(prev => prev.filter(l => l !== langToRemove));
  };

  const handleAddReference = () => {
    if (!refName.trim() || !refRelationship.trim() || !refPhone.trim()) {
      alert("Please fill in reference Name, Relationship, and Contact Phone.");
      return;
    }
    const newRef: CandidateReference = {
      id: `ref_${Date.now()}`,
      name: refName.trim(),
      relationship: refRelationship.trim(),
      contactPhone: refPhone.trim()
    };
    setReferences(prev => [...prev, newRef]);
    setRefName('');
    setRefRelationship('');
    setRefPhone('');
  };

  const handleRemoveReference = (index: number) => {
    setReferences(prev => prev.filter((_, i) => i !== index));
  };

  const [isProfileFormExpanded, setIsProfileFormExpanded] = useState(true);

  // Certificates multiple upload & database state
  const [dbCertificates, setDbCertificates] = useState<AllowedCertificate[]>([]);
  const [candidateCertificates, setCandidateCertificates] = useState<CandidateCertificate[]>([]);
  const [newCertInputName, setNewCertInputName] = useState('');
  const [customCertName, setCustomCertName] = useState('');
  const [newCertFile, setNewCertFile] = useState<File | null>(null);
  const [newCertFileUploading, setNewCertFileUploading] = useState(false);

  // Temporary sub-item states
  const [expCompany, setExpCompany] = useState('');
  const [expRole, setExpRole] = useState('');
  const [expDuration, setExpDuration] = useState('');
  const [expDescription, setExpDescription] = useState('');

  const [eduInstitution, setEduInstitution] = useState('');
  const [eduDegree, setEduDegree] = useState('');
  const [eduYear, setEduYear] = useState('');

  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: boolean }>({});

  // Active Application/Quiz state
  const [activeQuiz, setActiveQuiz] = useState<{
    job: Job;
    application: Application;
  } | null>(null);
  
  // Hardware test states
  const [hardwareChecked, setHardwareChecked] = useState(false);
  const [cameraAccess, setCameraAccess] = useState(false);
  const [micAccess, setMicAccess] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showQuizMode, setShowQuizMode] = useState(false);

  // Rule-Based Exam Proctoring & Sandbox Engine States
  const [examEnvironmentMode, setExamEnvironmentMode] = useState<'psychometric_remote' | 'technical_hall'>('psychometric_remote');
  const [hardwareAudit, setHardwareAudit] = useState<HardwareAuditResult | null>(null);
  const [liveAudioDb, setLiveAudioDb] = useState<number>(35);
  const [visionAnalysis, setVisionAnalysis] = useState<VisionAnalysisResult | null>(null);
  const [isTelemetryModalOpen, setIsTelemetryModalOpen] = useState(false);
  const [telemetryEvents, setTelemetryEvents] = useState<ProctoringEvent[]>([]);
  const audioMeterRef = useRef<AudioDbMeter | null>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Counter refs for debouncing rule triggers
  const spikeCounterRef = useRef(0);
  const faceObscuredCounterRef = useRef(0);
  const headTurnCounterRef = useRef(0);
  const earAnomalyCounterRef = useRef(0);

  // Quiz Execution States
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qId: string]: number }>({});
  const [quizTimeLeft, setQuizTimeLeft] = useState(3000); // 50 minutes (in seconds)
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isTerminated, setIsTerminated] = useState(false);
  const [terminationReason, setTerminationReason] = useState('');
  const [internetFailed, setInternetFailed] = useState(false);
  const [fontSizeScale, setFontSizeScale] = useState<'normal' | 'large' | 'xlarge' | 'ultra'>('large');

  // Attending Code Exam States
  const [showExamInput, setShowExamInput] = useState<string | null>(null); // applicationId
  const [attendingCodeText, setAttendingCodeText] = useState('');
  const [examError, setExamError] = useState('');
  const [activeExamSession, setActiveExamSession] = useState<{
    session: ExamSession;
    application: Application;
    job: Job;
  } | null>(null);
  const [examScoreSim, setExamScoreSim] = useState('85');

  // Appeals and Digital Signature states
  const [appealReason, setAppealReason] = useState('');
  const [appealCategory, setAppealCategory] = useState('Missed Exam Deadline (Power/Network/Emergency)');
  const [appealClaimDetails, setAppealClaimDetails] = useState('');
  const [appealIncidentDate, setAppealIncidentDate] = useState('');
  const [appealEvidenceUrl, setAppealEvidenceUrl] = useState('');
  const [activeAppealApp, setActiveAppealApp] = useState<Application | null>(null);
  const [activeOfferApp, setActiveOfferApp] = useState<Application | null>(null);
  const [signatureText, setSignatureText] = useState('');

  // Enhanced Proctoring & Pre-Check States
  const [faceWarningActive, setFaceWarningActive] = useState(false);
  const [audioWarningActive, setAudioWarningActive] = useState(false);
  const [showEarlySubmitModal, setShowEarlySubmitModal] = useState(false);
  const [isStartingQuiz, setIsStartingQuiz] = useState(false);
  const [startingQuizStep, setStartingQuizStep] = useState('Initializing Proctor Vision & Security Seals...');
  const [isFullscreenLocked, setIsFullscreenLocked] = useState(true);
  const [preCheckVision, setPreCheckVision] = useState<{
    faceDetected: boolean;
    faceObscured: boolean;
    isHeadTurned: boolean;
    qualityScore: number;
    lightingQuality: 'OPTIMAL' | 'LOW_LIGHT' | 'OVEREXPOSED';
    statusMessage: string;
    faceCentroid: { x: number; y: number } | null;
    hasProhibitedDevice: boolean;
    prohibitedObjects: DetectedProhibitedObject[];
    prohibitedDeviceReason?: string;
    movementAnalysis?: MovementAnalysis;
  }>({
    faceDetected: false,
    faceObscured: true,
    isHeadTurned: false,
    qualityScore: 0,
    lightingQuality: 'LOW_LIGHT',
    statusMessage: "Initializing live video stream and facial verification engine...",
    faceCentroid: null,
    hasProhibitedDevice: false,
    prohibitedObjects: []
  });

  // Environmental Acoustic Calibration & Prohibited Tools Clearance States
  const [calibratedAudioProfile, setCalibratedAudioProfile] = useState<CalibratedEnvironmentAudioProfile | null>(null);
  const [isCalibratingAudio, setIsCalibratingAudio] = useState(false);
  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [calibrationStepDb, setCalibrationStepDb] = useState(0);

  // International Standard Clearance Confirmations
  const [clearedPhone, setClearedPhone] = useState(false);
  const [clearedSecondaryScreen, setClearedSecondaryScreen] = useState(false);
  const [clearedEarphones, setClearedEarphones] = useState(false);
  const [clearedDeskMaterials, setClearedDeskMaterials] = useState(false);

  // Proctoring Violation Counters
  const prohibitedDeviceCounterRef = useRef(0);
  const downwardGazeCounterRef = useRef(0);
  const erraticMotionCounterRef = useRef(0);

  // Handler for Environmental Audio Room Calibration
  const handleCalibrateAudio = async () => {
    if (!audioMeterRef.current) return;
    setIsCalibratingAudio(true);
    setCalibrationProgress(0);
    try {
      const profile = await audioMeterRef.current.calibrateEnvironment(3500, (pct, currentDb) => {
        setCalibrationProgress(pct);
        setCalibrationStepDb(currentDb);
      });
      setCalibratedAudioProfile(profile);
    } catch (err) {
      console.error("Audio calibration error:", err);
    } finally {
      setIsCalibratingAudio(false);
    }
  };

  const sessionStartTimeRef = useRef(0);

  // Video streams
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Tab switching surveillance refs
  const strikeCountRef = useRef(0);
  const strikeLogsRef = useRef<string[]>([]);

  // Automatically attach media stream to videoRef whenever mounted and auto-start hardware check if active
  useEffect(() => {
    if (activeQuiz && !streamRef.current) {
      startHardwareCheck();
    }
    if (videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.muted = true;
      videoRef.current.volume = 0;
      videoRef.current.play().catch(() => {});
    }
  }, [activeQuiz, showQuizMode]);

  // Real-time pre-check face visibility & prohibited device loop (before exam starts)
  useEffect(() => {
    if (!activeQuiz || showQuizMode) return;
    const interval = setInterval(() => {
      if (videoRef.current && hiddenCanvasRef.current) {
        const vision = analyzeVideoFrame(videoRef.current, hiddenCanvasRef.current, examEnvironmentMode);
        setPreCheckVision({
          faceDetected: vision.faceDetected,
          faceObscured: vision.faceObscured,
          isHeadTurned: vision.isHeadTurned,
          qualityScore: vision.qualityScore,
          lightingQuality: vision.lightingQuality,
          statusMessage: vision.qualityStatus,
          faceCentroid: vision.faceCentroid,
          hasProhibitedDevice: vision.hasProhibitedDevice,
          prohibitedObjects: vision.prohibitedObjects,
          prohibitedDeviceReason: vision.prohibitedDeviceReason,
          movementAnalysis: vision.movementAnalysis
        });
      }
    }, 350);
    return () => clearInterval(interval);
  }, [activeQuiz, showQuizMode, examEnvironmentMode]);

  // Persist quiz progress to sessionStorage so browser refresh does not reset question set or answers
  useEffect(() => {
    if (showQuizMode && activeQuiz && quizQuestions.length > 0) {
      const sessionKey = `psychometric_quiz_${activeQuiz.job.id}_${activeQuiz.application.id}`;
      const sessionData = {
        questions: quizQuestions,
        currentQuestionIndex,
        selectedAnswers,
        quizTimeLeft,
        sessionStartTime: sessionStartTimeRef.current,
      };
      sessionStorage.setItem(sessionKey, JSON.stringify(sessionData));
    }
  }, [showQuizMode, activeQuiz, currentQuestionIndex, selectedAnswers, quizTimeLeft, quizQuestions]);

  useEffect(() => {
    const checkDevice = () => {
      const ua = navigator.userAgent;
      const hasTouch = navigator.maxTouchPoints > 0;
      const isMobileUA = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
      const isSmallScreen = window.innerWidth < 1024;
      setIsMobileDevice(isMobileUA || (hasTouch && isSmallScreen) || isSmallScreen);
    };
    checkDevice();
    window.addEventListener('resize', checkDevice);

    // 1. Fetch Candidate Profile or create default
    const loadData = async () => {
      try {
        const candidateRef = doc(db, 'candidates', candidateId);
        const cSnap = await getDoc(candidateRef);
        let currentCandId = candidateId;
        
        if (cSnap.exists()) {
          const cData = cSnap.data() as Candidate;
          cData.id = cSnap.id;
          setProfile(cData);
          currentCandId = cData.id;
          setCandidateName(cData.name || '');
          setCandidateEmail(cData.email || '');
          setCandidatePhone(cData.phone || '');
          setCertificateName(cData.certificateName || '');
          setGender(cData.gender || '');
          setCandidateDob(cData.dob || '');
          setMaritalStatus(cData.maritalStatus || '');
          setHobbies(cData.hobbies || '');
          setParentsInfo(cData.parentsInfo || '');
          setCandidateBio(cData.bio || '');
          setExperiences(cData.experiences || []);
          setEducations(cData.educations || []);
          setFamilyMembers(cData.familyMembers || []);
          setIdCardNumber(cData.idCardNumber || '');
          setIdCardApproved(cData.idCardApproved || false);
          setReferences(cData.references || []);
          setCandidateLanguages(cData.languages || []);
          setIsProfileFormExpanded(!cData.profileComplete);

          let initialCerts = cData.certificates || [];
          if (initialCerts.length === 0 && cData.certificateName && cData.certificateUrl) {
            initialCerts = [{
              id: 'legacy',
              name: cData.certificateName,
              url: cData.certificateUrl,
              uploadedAt: cData.createdAt || new Date().toISOString()
            }];
          }
          setCandidateCertificates(initialCerts);
        } else {
          // Fetch user credentials from user profile collection to preserve real data
          const uSnap = await getDoc(doc(db, 'users', candidateId));
          const uData = uSnap.exists() ? uSnap.data() : null;
          
          const defaultCand: Candidate = {
            id: candidateId,
            name: uData?.name || "Candidate",
            email: uData?.email || "",
            phone: uData?.phone || '',
            idCardUrl: '',
            certificateUrl: '',
            certificateName: '',
            cvUrl: '',
            profileComplete: false,
            createdAt: new Date().toISOString(),
            gender: '',
            dob: '',
            maritalStatus: '',
            hobbies: '',
            parentsInfo: '',
            bio: '',
            experiences: [],
            educations: [],
            certificates: [],
            familyMembers: [],
            idCardNumber: '',
            references: [],
            banned: false,
            banReason: ''
          } as any;
          await setDoc(candidateRef, defaultCand);
          setProfile(defaultCand);
          setCandidateName(defaultCand.name);
          setCandidateEmail(defaultCand.email);
          setCandidatePhone(defaultCand.phone);
          setCertificateName(defaultCand.certificateName);
          setCandidateDob('');
          setMaritalStatus('');
          setHobbies('');
          setParentsInfo('');
          setCandidateBio('');
          setExperiences([]);
          setEducations([]);
          setCandidateCertificates([]);
          setFamilyMembers([]);
          setIdCardNumber('');
          setReferences([]);
          setIsProfileFormExpanded(true);
        }

        // Fetch Allowed Certificates from Firestore
        try {
          const certsSnap = await getDocs(collection(db, 'allowed_certificates'));
          const certsList: AllowedCertificate[] = certsSnap.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as AllowedCertificate[];
          setDbCertificates(certsList);
        } catch (certsErr) {
          console.error("Error loading allowed certificates from DB:", certsErr);
        }

        // 2. Load Jobs
        const jSnap = await getDocs(collection(db, 'companies'));
        const jobsList: Job[] = [];
        for (const companyDoc of jSnap.docs) {
          const compData = companyDoc.data();
          // Filter out disabled/cancelled institution jobs
          if (compData.status === 'disabled' || compData.status === 'cancelled' || compData.billingStatus === 'Cancelled') {
            continue;
          }
          const jColSnap = await getDocs(collection(db, 'companies', companyDoc.id, 'jobs'));
          jColSnap.docs.forEach(doc => {
            const jData = doc.data() as Job;
            jData.id = doc.id;
            jData.companyId = companyDoc.id;
            jData.companyName = compData.name;
            (jData as any).companyInfo = {
              id: companyDoc.id,
              name: compData.name,
              logoUrl: compData.logoUrl,
              subjects: compData.subjects,
              location: compData.location,
              programs: compData.programs,
              contactEmail: compData.contactEmail,
              contactPhone: compData.contactPhone,
              website: compData.website,
              foundedYear: compData.foundedYear,
              description: compData.description
            };
            jobsList.push(jData);
          });
        }
        setJobs(jobsList);

        // 3. Listen to applications in real time
        const appsList: Application[] = [];
        for (const companyDoc of jSnap.docs) {
          const jColSnap = await getDocs(collection(db, 'companies', companyDoc.id, 'jobs'));
          for (const jobDoc of jColSnap.docs) {
            const appColSnap = collection(db, 'companies', companyDoc.id, 'jobs', jobDoc.id, 'applications');
            onSnapshot(appColSnap, (snapshot) => {
              snapshot.docs.forEach(doc => {
                const app = doc.data() as Application;
                app.id = doc.id;
                app.jobId = jobDoc.id;
                app.companyId = companyDoc.id;
                if (app.candidateId === currentCandId) {
                  setApplications(prev => {
                    const filtered = prev.filter(p => p.id !== app.id);
                    return [...filtered, app];
                  });
                }
              });
            });
          }
        }

        // 4. Listen to exams collection for real-time vetting updates
        const unsubExams = onSnapshot(collection(db, 'exams'), (snap) => {
          const exMap: { [jobId: string]: Exam } = {};
          snap.docs.forEach(doc => {
            const exData = doc.data() as Exam;
            exData.id = doc.id;
            if (exData.jobId) {
              exMap[exData.jobId] = exData;
            }
          });
          setExams(exMap);
        });

        setLoading(false);
      } catch (err) {
        console.error("Error loading data:", err);
        setLoading(false);
      }
    };

    loadData();
    return () => {
      window.removeEventListener('resize', checkDevice);
    };
  }, [candidateId]);

  // Request camera, microphone, and execute hardware driver audit
  const startHardwareCheck = async () => {
    // Clean up any existing stream/meter first
    stopHardwareStream();

    // 1. Run Deterministic Hardware Driver Audit
    const audit = runHardwareAudit();
    setHardwareAudit(audit);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setCameraAccess(true);
      setMicAccess(true);
      setHardwareChecked(true);

      // Initialize Web Audio Decibel Meter
      try {
        audioMeterRef.current = new AudioDbMeter();
        audioMeterRef.current.init(stream);
      } catch (err) {
        console.warn("Audio meter init notice:", err);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        videoRef.current.volume = 0;
        videoRef.current.play().catch(() => {});
      }
    } catch (e) {
      console.warn("Could not access physical camera/mic. Utilizing synthetic HD proctor stream fallback.", e);
      const synthStream = createSyntheticWebcamStream();
      streamRef.current = synthStream;
      setCameraAccess(true); // Simulator active
      setMicAccess(true);
      setHardwareChecked(true);

      if (videoRef.current) {
        videoRef.current.srcObject = synthStream;
        videoRef.current.muted = true;
        videoRef.current.volume = 0;
        videoRef.current.play().catch(() => {});
      }
    }
  };

  const stopHardwareStream = () => {
    if (audioMeterRef.current) {
      audioMeterRef.current.close();
      audioMeterRef.current = null;
    }
    if (streamRef.current) {
      if ((streamRef.current as any)._customStop) {
        try { (streamRef.current as any)._customStop(); } catch (e) {}
      }
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  // Profile update submission
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setIsUpdatingProfile(true);
    try {
      if (!idCardNumber.trim()) {
        alert("Please specify your National ID Card Number.");
        setIsUpdatingProfile(false);
        return;
      }
      if (!gender.trim()) {
        alert("Please select your Gender.");
        setIsUpdatingProfile(false);
        return;
      }
      if (references.length < 3) {
        alert("You must add at least three professional references before you can save your profile.");
        setIsUpdatingProfile(false);
        return;
      }
      if (educations.length === 0) {
        alert("You must add at least one education record before saving your profile.");
        setIsUpdatingProfile(false);
        return;
      }
      if (experiences.length === 0) {
        alert("You must add at least one work experience entry before saving your profile.");
        setIsUpdatingProfile(false);
        return;
      }

      // Check if this National ID Card Number is already used by another account
      const q = query(
        collection(db, 'candidates'),
        where('idCardNumber', '==', idCardNumber.trim())
      );
      const qSnap = await getDocs(q);
      let duplicateFound = false;
      qSnap.forEach((docSnap) => {
        if (docSnap.id !== profile.id) {
          duplicateFound = true;
        }
      });

      if (duplicateFound) {
        // Automatically BAN!
        const updatedBan: Partial<Candidate> = {
          idCardNumber: idCardNumber.trim(),
          banned: true,
          banReason: `Duplicate ID Card Number (${idCardNumber.trim()}) detected. This account has been automatically banned because this ID number is already registered under another candidate account.`
        };
        await updateDoc(doc(db, 'candidates', profile.id), updatedBan);
        setProfile(prev => prev ? { ...prev, ...updatedBan } as Candidate : null);
        alert("AUTOMATIC BAN TRIGGERED! Duplicate ID Card Number detected. This National ID Card Number is already associated with another account. This account has been permanently locked.");
        setIsUpdatingProfile(false);
        return;
      }

      const calculatedAge = calculateAge(candidateDob);
      const sortedCerts = [...candidateCertificates].sort((a, b) => a.name.localeCompare(b));
      const firstCert = sortedCerts[0];
      const updated: Partial<Candidate> = {
        name: candidateName,
        phone: candidatePhone,
        certificateName: firstCert ? firstCert.name : '',
        certificateUrl: firstCert ? firstCert.url : '',
        gender: gender.trim(),
        dob: candidateDob,
        age: calculatedAge === '' ? undefined : Number(calculatedAge),
        maritalStatus: maritalStatus,
        hobbies: hobbies,
        parentsInfo: parentsInfo,
        familyMembers: familyMembers,
        bio: candidateBio,
        experiences: experiences,
        educations: educations,
        certificates: sortedCerts,
        idCardNumber: (profile?.idCardApproved || idCardApproved) ? (profile.idCardNumber || idCardNumber.trim()) : idCardNumber.trim(),
        idCardApproved: profile?.idCardApproved || idCardApproved || false,
        references: references,
        languages: candidateLanguages,
        profileComplete: true
      };
      await updateDoc(doc(db, 'candidates', profile.id), updated);
      setProfile(prev => prev ? { ...prev, ...updated } as Candidate : null);
      setCandidateCertificates(sortedCerts);
      setIsProfileFormExpanded(false); // Collapse form after editing
      setIsUpdatingProfile(false);
    } catch (err) {
      console.error(err);
      setIsUpdatingProfile(false);
    }
  };

  // Candidate approves & locks National ID Card Number at no cost
  const handleApproveIdCard = async () => {
    if (!profile) return;
    if (!idCardNumber.trim()) {
      alert("⚠️ Please enter your National ID Card Number before approving.");
      return;
    }

    setIsUpdatingProfile(true);
    try {
      const q = query(
        collection(db, 'candidates'),
        where('idCardNumber', '==', idCardNumber.trim())
      );
      const qSnap = await getDocs(q);
      let duplicateFound = false;
      qSnap.forEach((docSnap) => {
        if (docSnap.id !== profile.id) {
          duplicateFound = true;
        }
      });

      if (duplicateFound) {
        alert("⛔ DUPLICATE ID CARD NUMBER: This National ID Card Number is already registered under another candidate account. Account cannot be approved with a duplicate ID number.");
        setIsUpdatingProfile(false);
        return;
      }

      const now = new Date().toISOString();
      const updated: Partial<Candidate> = {
        idCardNumber: idCardNumber.trim(),
        idCardApproved: true,
        idCardApprovedAt: now
      };

      await updateDoc(doc(db, 'candidates', profile.id), updated);
      setProfile(prev => prev ? { ...prev, ...updated } as Candidate : null);
      setIdCardApproved(true);
      alert("✓ National ID Card Number Confirmed & Approved! Your National ID number is now permanently locked at no cost.");
    } catch (err) {
      console.error("Error approving ID card:", err);
      alert("Failed to approve National ID Card. Please try again.");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Generic upload helper through API keys and end-url to ImageKit if keys are present, else simulated
  const uploadFileDirect = async (file: File, filenamePrefix: string): Promise<string> => {
    if (!profile) return '';

    const publicKey = (import.meta as any).env?.VITE_IMAGEKIT_PUBLIC_KEY;
    const privateKey = (import.meta as any).env?.VITE_IMAGEKIT_PRIVATE_KEY;
    const urlEndpoint = (import.meta as any).env?.VITE_IMAGEKIT_URL_ENDPOINT;

    let finalUrl = '';

    if (publicKey && privateKey && urlEndpoint) {
      try {
        const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        const expire = Math.floor(Date.now() / 1000) + 1800; // 30 mins expiry

        // Sign client-side using native browser Web Crypto API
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
        formData.append("fileName", `${filenamePrefix}_${profile.id}_${file.name}`);
        formData.append("publicKey", publicKey);
        formData.append("signature", signature);
        formData.append("expire", expire.toString());
        formData.append("token", token);

        const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
          method: "POST",
          body: formData
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Upload failed: ${response.statusText} (${errText})`);
        }

        const resData = await response.json();
        finalUrl = resData.url;
      } catch (err) {
        console.error("ImageKit live upload failed, falling back to simulated upload:", err);
        finalUrl = `https://hirelink.rw/uploads/${profile.id}/${filenamePrefix}_${encodeURIComponent(file.name)}`;
      }
    } else {
      // Simulation mode
      finalUrl = `https://hirelink.rw/uploads/${profile.id}/${filenamePrefix}_${encodeURIComponent(file.name)}`;
    }
    return finalUrl;
  };

  // Upload file through helper
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'idCardUrl' | 'certificateUrl' | 'cvUrl' | 'passportPhotoUrl') => {
    if (!profile) return;
    if (field === 'idCardUrl' && (profile.idCardApproved || idCardApproved)) {
      alert("🔒 ID Card Locked: Your National ID Card details have been confirmed and locked. They cannot be modified or replaced.");
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadProgress(prev => ({ ...prev, [field]: true }));
    try {
      const finalUrl = await uploadFileDirect(file, field);
      if (finalUrl) {
        const updated: Partial<Candidate> = {
          [field]: finalUrl
        };
        await updateDoc(doc(db, 'candidates', profile.id), updated);
        setProfile(prev => prev ? { ...prev, ...updated } as Candidate : null);
      }
    } catch (err) {
      console.error("Failed to update file state:", err);
    } finally {
      setUploadProgress(prev => ({ ...prev, [field]: false }));
    }
  };

  // Clear simulated/real upload
  const handleFileClear = async (field: 'idCardUrl' | 'certificateUrl' | 'cvUrl' | 'passportPhotoUrl') => {
    if (!profile) return;
    if (field === 'idCardUrl' && (profile.idCardApproved || idCardApproved)) {
      alert("🔒 ID Card Locked: Your National ID Card details have been confirmed and locked. They cannot be removed.");
      return;
    }
    try {
      const updated: Partial<Candidate> = {
        [field]: ''
      };
      await updateDoc(doc(db, 'candidates', profile.id), updated);
      setProfile(prev => prev ? { ...prev, ...updated } as Candidate : null);
    } catch (err) {
      console.error("Failed to clear file state:", err);
    }
  };

  // Multiple certificates handlers
  const handleAddNewCertificate = async () => {
    const finalName = newCertInputName === 'Custom' ? customCertName : newCertInputName;
    if (!finalName.trim()) {
      alert("Please select or type a certificate name.");
      return;
    }
    if (!newCertFile) {
      alert("Please choose a certificate document file to upload.");
      return;
    }

    // Check duplicates case-insensitively as requested
    const isDup = candidateCertificates.some(
      c => c.name.toLowerCase().trim() === finalName.toLowerCase().trim()
    );
    if (isDup) {
      alert("Duplicates are not allowed. You already have this certificate listed!");
      return;
    }

    setNewCertFileUploading(true);
    try {
      const fileUrl = await uploadFileDirect(newCertFile, 'cert');
      if (fileUrl) {
        const newCert: CandidateCertificate = {
          id: `cert_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
          name: finalName.trim(),
          url: fileUrl,
          uploadedAt: new Date().toISOString()
        };
        setCandidateCertificates(prev => {
          const updated = [...prev, newCert];
          return updated.sort((a, b) => a.name.localeCompare(b.name));
        });
        setNewCertInputName('');
        setCustomCertName('');
        setNewCertFile(null);
      }
    } catch (err) {
      console.error("Error adding certificate:", err);
    } finally {
      setNewCertFileUploading(false);
    }
  };

  const handleReplaceCertFile = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const certId = candidateCertificates[index].id;
    setUploadProgress(prev => ({ ...prev, [`cert_${certId}`]: true }));
    try {
      const fileUrl = await uploadFileDirect(file, 'cert_replace');
      if (fileUrl) {
        const updated = [...candidateCertificates];
        updated[index] = { ...updated[index], url: fileUrl };
        setCandidateCertificates(updated);

        if (profile) {
          const firstCert = updated[0];
          await updateDoc(doc(db, 'candidates', profile.id), {
            certificates: updated,
            certificateName: firstCert ? firstCert.name : '',
            certificateUrl: firstCert ? firstCert.url : ''
          });
          setProfile(prev => prev ? { 
            ...prev, 
            certificates: updated,
            certificateName: firstCert ? firstCert.name : '',
            certificateUrl: firstCert ? firstCert.url : ''
          } : null);
        }
      }
    } catch (err) {
      console.error("Error replacing certificate file:", err);
    } finally {
      setUploadProgress(prev => ({ ...prev, [`cert_${certId}`]: false }));
    }
  };

  const handleRemoveCert = async (index: number) => {
    const updated = candidateCertificates.filter((_, i) => i !== index);
    setCandidateCertificates(updated);

    if (profile) {
      const firstCert = updated[0];
      await updateDoc(doc(db, 'candidates', profile.id), {
        certificates: updated,
        certificateName: firstCert ? firstCert.name : '',
        certificateUrl: firstCert ? firstCert.url : ''
      });
      setProfile(prev => prev ? { 
        ...prev, 
        certificates: updated,
        certificateName: firstCert ? firstCert.name : '',
        certificateUrl: firstCert ? firstCert.url : ''
      } : null);
    }
  };

  const handleAddFamilyMember = () => {
    if (!famMemberName.trim() || !famMemberRelationship.trim()) {
      alert("Please provide the Name and Relationship for the family member.");
      return;
    }
    const newMember: FamilyMember = {
      id: `fam_${Date.now()}`,
      name: famMemberName.trim(),
      relationship: famMemberRelationship.trim(),
      contactPhone: famMemberPhone.trim()
    };
    setFamilyMembers(prev => [...prev, newMember]);
    setFamMemberName('');
    setFamMemberRelationship('');
    setFamMemberPhone('');
  };

  const handleRemoveFamilyMember = (index: number) => {
    setFamilyMembers(prev => prev.filter((_, i) => i !== index));
  };

  // Job Qualification logic helper
  const isQualified = (candidateCerts: CandidateCertificate[], legacyCertName: string, jobReq: string, jobReqs?: string[]) => {
    const reqList: string[] = [];
    if (Array.isArray(jobReqs) && jobReqs.length > 0) {
      reqList.push(...jobReqs);
    } else if (jobReq) {
      reqList.push(...jobReq.split(',').map(s => s.trim()));
    }

    const validReqs = reqList.filter(r => r && r !== "None / No Certificate Required" && r !== "None");
    if (validReqs.length === 0) return true;

    const candidateNames = candidateCerts.map(c => c.name.toLowerCase().trim());
    if (legacyCertName) {
      candidateNames.push(legacyCertName.toLowerCase().trim());
    }

    // Check if candidate has ANY matching certificate in validReqs
    return validReqs.some(req => candidateNames.includes(req.toLowerCase().trim()));
  };

  const getCandidateCurrentState = (): Candidate | null => {
    if (!profile) return null;
    const firstCert = candidateCertificates[0];
    return {
      ...profile,
      name: candidateName.trim(),
      phone: candidatePhone.trim(),
      idCardNumber: idCardNumber.trim(),
      idCardApproved: profile.idCardApproved || idCardApproved,
      gender: gender.trim(),
      dob: candidateDob,
      maritalStatus: maritalStatus.trim(),
      hobbies: hobbies.trim(),
      parentsInfo: parentsInfo.trim(),
      bio: candidateBio.trim(),
      languages: candidateLanguages,
      familyMembers: familyMembers,
      references: references,
      certificates: candidateCertificates,
      certificateName: firstCert ? firstCert.name : profile.certificateName,
      certificateUrl: firstCert ? firstCert.url : profile.certificateUrl,
      cvUrl: profile.cvUrl,
      idCardUrl: profile.idCardUrl,
      passportPhotoUrl: profile.passportPhotoUrl,
      educations: educations,
      experiences: experiences
    };
  };

  const isProfileCompleteForApplication = () => {
    const current = getCandidateCurrentState();
    return isCandidateProfileComplete(current);
  };

  // Candidate applies to a job
  const handleApply = async (job: Job) => {
    if (!profile) return;
    if (profile.banned) {
      alert("⛔ ACCOUNT BANNED: Your account has been automatically banned due to a duplicate National ID Card Number registration. You cannot apply for jobs.");
      return;
    }

    // Strict Institutional Verification: Profile MUST be 100% complete before applying!
    const currentCandidate = getCandidateCurrentState();
    const profileValidation = validateCandidateProfile(currentCandidate);
    if (!profileValidation.isComplete) {
      alert(`⚠️ PROFILE INCOMPLETE: No application can be sent before completing your profile.\n\nMissing ${profileValidation.missingCount} requirement(s):\n- ${profileValidation.missingFields.slice(0, 6).join('\n- ')}\n\nPlease complete and save all required profile sections before applying.`);
      setActiveCandidateTab('profile');
      setIsProfileFormExpanded(true);
      return;
    }

    // Check if candidate already has an application for this vacancy and enforce rejection re-attempt rules
    const existingApp = applications.find(a => a.jobId === job.id);
    if (existingApp) {
      if (existingApp.stage === 'rejected' && existingApp.appealStatus !== 'approved') {
        alert("⛔ RE-ATTEMPT RESTRICTED: Your application for this vacancy was marked as rejected. You cannot re-apply or re-attempt unless an official appeal claim has been submitted and approved by management.");
        return;
      }
      if (existingApp.stage === 'rejected' && existingApp.appealStatus === 'approved') {
        alert("✓ APPEAL APPROVED: Your appeal claim for this vacancy was approved! Please navigate to your 'My Applications' tab and click 'Retake Psychometric Assessment Now' to start your re-attempt.");
        setActiveCandidateTab('applications');
        return;
      }
      alert("⚠️ You have already submitted an active application for this position.");
      return;
    }

    setActionLoading(true);
    try {
      const docId = `app_${Date.now()}`;
      const hasMatch = isQualified(candidateCertificates, profile.certificateName || '', job.requiredCertificate, job.requiredCertificates);
      const firstCert = candidateCertificates[0];
      const newApp: Application = {
        id: docId,
        jobId: job.id,
        jobTitle: job.title,
        companyId: job.companyId,
        candidateId: profile.id,
        candidateName: candidateName.trim() || profile.name,
        candidateEmail: candidateEmail.trim() || profile.email,
        candidatePhone: candidatePhone.trim() || profile.phone,
        candidateIdCardNumber: idCardNumber.trim(),
        idCardNumber: idCardNumber.trim(),
        stage: 'psychometric', // Mandatory: No application is submitted to recruiters before completing psychometric test!
        stageHistory: [
          {
            stage: 'applied',
            timestamp: new Date().toISOString(),
            note: "Application initiated via HireLink job listings. Mandatory psychometric evaluation required before submission to recruiter."
          },
          {
            stage: 'psychometric',
            timestamp: new Date().toISOString(),
            note: "Placed in psychometric assessment stage. Application will only be submitted to recruiter upon passing the proctored test."
          }
        ],
        certificateMatch: hasMatch,
        cvUrl: profile.cvUrl,
        idCardUrl: profile.idCardUrl,
        passportPhotoUrl: profile.passportPhotoUrl || '',
        certificateUrl: firstCert ? firstCert.url : (profile.certificateUrl || ''),
        certificates: candidateCertificates,
        appliedAt: new Date().toISOString(),
        gender: gender.trim() || profile.gender,
        dob: candidateDob || profile.dob,
        age: profile.age,
        maritalStatus: maritalStatus.trim() || profile.maritalStatus,
        hobbies: hobbies.trim() || profile.hobbies,
        parentsInfo: parentsInfo.trim() || profile.parentsInfo,
        familyMembers: familyMembers || [],
        references: references || [],
        bio: candidateBio.trim() || profile.bio,
        experiences: experiences || [],
        educations: educations || []
      };

      await setDoc(doc(db, 'companies', job.companyId, 'jobs', job.id, 'applications', docId), newApp);
      setApplications(prev => [...prev, newApp]);
      alert("✓ Application Registered!\n\nNext Required Step: Proctored Psychometric Assessment.\n\nUnder HireLink regulations, your application is placed in the psychometric assessment stage and will ONLY be received by the recruiter after you complete and pass your proctored psychometric test.");
      setActiveCandidateTab('applications');
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // Helper to add Work Experience locally
  const handleAddExperience = () => {
    if (!expCompany.trim() || !expRole.trim() || !expDuration.trim()) {
      alert("Please fill in Company Name, Job Role, and Duration.");
      return;
    }
    const newExp: WorkExperience = {
      id: `exp_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      company: expCompany.trim(),
      role: expRole.trim(),
      duration: expDuration.trim(),
      description: expDescription.trim()
    };
    setExperiences(prev => [...prev, newExp]);
    setExpCompany('');
    setExpRole('');
    setExpDuration('');
    setExpDescription('');
  };

  // Helper to remove Work Experience locally
  const handleRemoveExperience = (index: number) => {
    setExperiences(prev => prev.filter((_, i) => i !== index));
  };

  // Helper to add Education Background locally
  const handleAddEducation = () => {
    if (!eduInstitution.trim() || !eduDegree.trim() || !eduYear.trim()) {
      alert("Please fill in Institution, Degree/Certificate name, and Graduation Year.");
      return;
    }
    const newEdu: EducationBackground = {
      id: `edu_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      institution: eduInstitution.trim(),
      degree: eduDegree.trim(),
      year: eduYear.trim()
    };
    setEducations(prev => [...prev, newEdu]);
    setEduInstitution('');
    setEduDegree('');
    setEduYear('');
  };

  // Helper to remove Education Background locally
  const handleRemoveEducation = (index: number) => {
    setEducations(prev => prev.filter((_, i) => i !== index));
  };

  // Set up rule-based lockdown & surveillance sandbox for active quiz
  useEffect(() => {
    if (!showQuizMode || isTerminated || internetFailed) return;

    // 1. Request Browser Fullscreen
    try {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch (e) {
      console.warn("Fullscreen request:", e);
    }

    // 2. Tab & Window Focus Listeners
    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerStrike("Tab switch / minimize detected");
      }
    };

    const handleWindowBlur = () => {
      triggerStrike("Browser lost focus / switched window");
    };

    // 3. Global Keyboard Trap & Lockdown
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        e.altKey || 
        e.metaKey || 
        e.key === 'PrintScreen' || 
        e.key === 'F12' || 
        e.key === 'F11' || 
        ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'a', 'u', 's', 'p'].includes(key))
      ) {
        e.preventDefault();
        e.stopPropagation();
        triggerStrike(`Restricted OS Key Combination Blocked (${e.key || 'Alt/Cmd/Ctrl'})`);
      }
    };

    // 4. Clipboard Lockdown
    const handleClipboardEvent = (e: Event) => {
      e.preventDefault();
      try {
        if (navigator.clipboard) {
          navigator.clipboard.writeText('');
        }
      } catch (err) {}
      triggerStrike("Unauthorized Clipboard Access Attempt Blocked");
    };

    // 5. Fullscreen Exit Interception
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreenLocked(false);
        triggerStrike("Fullscreen Mode Exited");
      } else {
        setIsFullscreenLocked(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('copy', handleClipboardEvent);
    document.addEventListener('cut', handleClipboardEvent);
    document.addEventListener('paste', handleClipboardEvent);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    // 6. Audio Decibel Meter & Vision Analysis Loop (800ms interval)
    const proctoringLoop = setInterval(() => {
      // Adaptive Room Acoustic Analysis
      if (audioMeterRef.current) {
        const analysis = audioMeterRef.current.getLiveAcousticAnalysis(calibratedAudioProfile);
        setLiveAudioDb(analysis.db);

        if (analysis.isVoiceDetected) {
          spikeCounterRef.current += 1;
          setAudioWarningActive(true);
          if (spikeCounterRef.current >= 2) {
            triggerStrike(`Acoustic Violation: Human speech / conversation detected in testing room (${analysis.db} dB vs ${analysis.baseline} dB room baseline)`);
            spikeCounterRef.current = 0;
          }
        } else if (analysis.isWhisperDetected) {
          spikeCounterRef.current += 1;
          setAudioWarningActive(true);
          if (spikeCounterRef.current >= 2) {
            triggerStrike(`Acoustic Violation: Whispering / secondary vocalization detected in room (${analysis.db} dB)`);
            spikeCounterRef.current = 0;
          }
        } else if (analysis.isSpike) {
          spikeCounterRef.current += 1;
          setAudioWarningActive(true);
          if (spikeCounterRef.current >= 2) {
            triggerStrike(`Loud acoustic disturbance (${analysis.db} dB) detected in testing area`);
            spikeCounterRef.current = 0;
          }
        } else {
          spikeCounterRef.current = 0;
          setAudioWarningActive(false);
        }
      }

      // Computer Vision, Prohibited Objects & Movement Analysis
      if (videoRef.current && hiddenCanvasRef.current) {
        const vision = analyzeVideoFrame(videoRef.current, hiddenCanvasRef.current, examEnvironmentMode);
        setVisionAnalysis(vision);

        // A. Prohibited Electronic Device (Phone, 2nd computer/screen, tablet, electronic tool)
        if (vision.hasProhibitedDevice) {
          prohibitedDeviceCounterRef.current += 1;
          if (prohibitedDeviceCounterRef.current >= 2) {
            triggerStrike(`PROHIBITED ELECTRONIC OBJECT: ${vision.prohibitedDeviceReason || 'Phone / secondary device'} detected in camera viewport`);
            prohibitedDeviceCounterRef.current = 0;
          }
        } else {
          prohibitedDeviceCounterRef.current = 0;
        }

        // B. Suspicious Downward Gaze (looking down at lap, phone, or cheat notes)
        if (vision.movementAnalysis?.isSuspiciousDownwardGaze) {
          downwardGazeCounterRef.current += 1;
          if (downwardGazeCounterRef.current >= 3) {
            triggerStrike("Suspicious downward movement: Looking down off-screen at desk/lap (potential hidden device or notes)");
            downwardGazeCounterRef.current = 0;
          }
        } else {
          downwardGazeCounterRef.current = 0;
        }

        // C. Unrecognized Erratic Sudden Head / Body Movements
        if (vision.movementAnalysis?.isErraticMovement) {
          erraticMotionCounterRef.current += 1;
          if (erraticMotionCounterRef.current >= 2) {
            triggerStrike("Unrecognized erratic / sudden movement detected in testing area");
            erraticMotionCounterRef.current = 0;
          }
        } else {
          erraticMotionCounterRef.current = 0;
        }

        // D. Face Missing / Obscured
        if (vision.faceObscured) {
          faceObscuredCounterRef.current += 1;
          if (faceObscuredCounterRef.current >= 2) {
            setFaceWarningActive(true);
          }
          const elapsedSessionTime = Date.now() - sessionStartTimeRef.current;
          if (faceObscuredCounterRef.current >= 4 && elapsedSessionTime > 3000) {
            triggerStrike("Face missing or obscured from camera viewport");
            faceObscuredCounterRef.current = 0;
            setFaceWarningActive(false);
          }
        } else {
          faceObscuredCounterRef.current = 0;
          setFaceWarningActive(false);
        }

        // E. Extreme lateral head turn / off-screen gaze
        if (vision.isHeadTurned && vision.headTurnDirection !== 'down') {
          headTurnCounterRef.current += 1;
          if (headTurnCounterRef.current >= 3) {
            triggerStrike(`Suspicious lateral movement: Off-screen gaze (${vision.headTurnDirection})`);
            headTurnCounterRef.current = 0;
          }
        } else {
          headTurnCounterRef.current = 0;
        }

        // F. Ear region anomaly (Earphones / Bluetooth headset)
        if (vision.earRegionAnomaly) {
          earAnomalyCounterRef.current += 1;
          if (earAnomalyCounterRef.current >= 4) {
            triggerStrike("PROHIBITED TOOL: Earphones / Bluetooth audio headset anomaly detected");
            earAnomalyCounterRef.current = 0;
          }
        } else {
          earAnomalyCounterRef.current = 0;
        }
      }
    }, 800);

    // Timer countdown
    const timer = setInterval(() => {
      setQuizTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          submitQuiz(true); // Auto-submit when time is up
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('copy', handleClipboardEvent);
      document.removeEventListener('cut', handleClipboardEvent);
      document.removeEventListener('paste', handleClipboardEvent);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      clearInterval(proctoringLoop);
      clearInterval(timer);
    };
  }, [showQuizMode, isTerminated, internetFailed, examEnvironmentMode]);

  // Handle minor cheating warnings
  const triggerStrike = async (reason: string) => {
    strikeCountRef.current += 1;
    const count = strikeCountRef.current;
    const newLog = `Warning ${count}/3: ${reason} at ${new Date().toLocaleTimeString()}`;
    strikeLogsRef.current.push(newLog);
    setWarnings([...strikeLogsRef.current]);

    // Capture evidentiary snapshot frame
    let snapshotUrl = "";
    if (hiddenCanvasRef.current && videoRef.current) {
      try {
        snapshotUrl = hiddenCanvasRef.current.toDataURL('image/jpeg', 0.85);
      } catch (e) {
        console.warn("Canvas snapshot error:", e);
      }
    }

    // Capture evidentiary 3-second video clip using WebRTC MediaRecorder
    let videoClipUrl: string | null = null;
    if (streamRef.current) {
      try {
        videoClipUrl = await ViolationMediaRecorder.captureShortVideoClip(streamRef.current, 3000);
      } catch (e) {
        console.warn("Video clip recording error:", e);
      }
    }

    // Record violation event with evidentiary media to Firestore
    try {
      const eId = `evt_${Date.now()}`;
      const autoDeleteDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(); // 30-day appeal window
      const app = activeQuiz?.application || activeExamSession?.application;
      await setDoc(doc(db, 'proctoringEvents', eId), {
        id: eId,
        sessionId: app?.id || "unknown",
        candidateId: app?.candidateId || candidateId || "",
        candidateName: app?.candidateName || candidateName || "Candidate",
        candidateEmail: app?.candidateEmail || candidateEmail || "",
        jobId: app?.jobId || "",
        jobTitle: app?.jobTitle || "",
        companyId: app?.companyId || "",
        type: count >= 3 ? 'major' : 'minor',
        category: reason,
        timestamp: new Date().toISOString(),
        warningCount: count,
        snapshotUrl: snapshotUrl || "https://imagekit.io/hirelink/snapshots/warn_" + count + ".jpg",
        videoClipUrl: videoClipUrl || "",
        mediaType: videoClipUrl ? 'both' : 'image',
        autoDeleteAt: autoDeleteDate,
        examEnvironmentMode: examEnvironmentMode,
        note: `Candidate deviated from test area: ${reason}. Mode: ${examEnvironmentMode}. Total strikes: ${count}`,
        details: `Candidate deviated from test area: ${reason}. Mode: ${examEnvironmentMode}. Total strikes: ${count}`
      });
    } catch (e) {
      console.error("Failed to log proctoring event:", e);
    }

    if (count >= 3) {
      terminateQuiz(`Three warnings exceeded. Triggered automatic proctoring lockout.`);
    }
  };

  // Terminate quiz immediately on major violations
  const terminateQuiz = async (reason: string) => {
    setIsTerminated(true);
    setTerminationReason(reason);
    stopHardwareStream();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setIsFullscreenLocked(true);

    if (activeQuiz) {
      const { application, job } = activeQuiz;
      sessionStorage.removeItem(`psychometric_quiz_${job.id}_${application.id}`);
      try {
        // Construct comprehensive question result record & anti-cheating signals for appeal and review
        const questionsBreakdown: QuestionResultRecord[] = (quizQuestions || []).map(q => {
          const selected = selectedAnswers[q.id] !== undefined ? selectedAnswers[q.id] : -1;
          const scoreRes = calculateQuestionScore(q, selected);
          return {
            questionId: q.id || `q_${Math.random()}`,
            questionText: q.question || 'Psychometric Question',
            category: q.category || 'General',
            options: q.options || [],
            selectedOption: selected,
            selectedOptionText: selected >= 0 && q.options && q.options[selected] ? q.options[selected] : 'Not Answered / Disqualified',
            correctAnswer: typeof q.correctAnswer === 'number' ? q.correctAnswer : 0,
            correctAnswerText: q.options && typeof q.correctAnswer === 'number' && q.options[q.correctAnswer] ? q.options[q.correctAnswer] : `Option ${(q.correctAnswer || 0) + 1}`,
            isCorrect: scoreRes.isOptimal,
            marksEarned: scoreRes.earnedMarks,
            maxMarks: scoreRes.maxMarks,
            scoreTierLabel: scoreRes.scoreTierLabel
          };
        });

        const signalsTriggered: ProctorIncidentSignal[] = (strikeLogsRef.current || []).map((log, idx) => ({
          id: `sig_${Date.now()}_${idx}`,
          timestamp: new Date().toISOString(),
          category: 'Proctoring Lockout Strike',
          warningNote: log,
          warningCount: idx + 1
        }));

        if (signalsTriggered.length === 0) {
          signalsTriggered.push({
            id: `sig_${Date.now()}_0`,
            timestamp: new Date().toISOString(),
            category: 'Security Lockdown',
            warningNote: reason,
            warningCount: 1
          });
        }

        const incidentPayload: AppealIncidentData = {
          testType: 'psychometric',
          score: 0,
          passScoreRequired: job.psychometricConfig?.passScore || 60,
          passed: false,
          totalMarksEarned: 0,
          totalMarksPossible: (quizQuestions || []).reduce((acc, q) => acc + (Number(q.marks) || 1), 0) || 50,
          questionsTotal: (quizQuestions || []).length || 50,
          questionsCorrect: questionsBreakdown.filter(q => q.isCorrect).length,
          questionsWrong: questionsBreakdown.filter(q => !q.isCorrect).length,
          questionsBreakdown,
          signalsTriggered,
          warningsCount: strikeCountRef.current || signalsTriggered.length,
          terminated: true,
          terminationReason: reason,
          timestamp: new Date().toISOString()
        };

        // Record Attempt as failed/terminated
        const attemptId = `att_${Date.now()}`;
        await setDoc(doc(db, 'psychometricAttempts', attemptId), {
          applicationId: application.id,
          candidateId: profile?.id || "unknown",
          testId: `test_${job.id}`,
          answers: [],
          score: 0,
          passed: false,
          terminated: true,
          terminationReason: reason,
          startedAt: new Date().toISOString(),
          submittedAt: new Date().toISOString(),
          internetDropped: false,
          incidentData: incidentPayload
        });

        // Update application status to rejected with active flag; any prior approval expires!
        const updatedApp: Application = { 
          ...application, 
          stage: 'rejected' as const,
          isFlagged: true,
          flagStatus: 'flagged',
          flagReason: reason,
          flaggedAt: new Date().toISOString(),
          isStopped: true,
          stoppedReason: reason,
          flagApprovalStatus: 'pending_appeal',
          appealApproved: false, // Approvals expire after being flagged again
          appealSubmitted: false,
          appealStatus: undefined,
          incidentData: incidentPayload,
          latestTestAttempt: incidentPayload,
          stageHistory: [
            ...(application.stageHistory || []),
            {
              stage: 'rejected',
              timestamp: new Date().toISOString(),
              note: `Security Flagged & Assessment Terminated: ${reason}. Retake blocked until official Directorate approval.`
            }
          ]
        };

        const cleanApp = JSON.parse(JSON.stringify(updatedApp));
        await setDoc(doc(db, 'companies', job.companyId, 'jobs', job.id, 'applications', application.id), cleanApp);
        try {
          await setDoc(doc(db, 'applications', application.id), cleanApp);
        } catch (subErr) {
          console.warn("Top level sync skipped:", subErr);
        }
        setApplications(prev => prev.map(a => a.id === application.id ? updatedApp : a));
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Simulate Internet Disconnection
  const simulateInternetFailure = () => {
    setInternetFailed(true);
    stopHardwareStream();
  };

  // Restart quiz with fresh questions after internet drop
  const restartQuizAfterFailure = async () => {
    setInternetFailed(false);
    setIsTerminated(false);
    setQuizTimeLeft(1200);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    strikeCountRef.current = 0;
    strikeLogsRef.current = [];
    setWarnings([]);
    
    // Shuffle or fetch questions
    await startQuiz(activeQuiz!.job, activeQuiz!.application);
  };

  // Launch pre-check dashboard
  const enterPreCheck = async (job: Job, app: Application) => {
    if (isMobileDevice) {
      alert("⚠️ Mobile Blocked: All tests and assessments must be completed using a computer browser. This page is restricted on mobile devices.");
      return;
    }

    // Strict Institutional Verification: Profile MUST be 100% complete before taking psychometric test!
    const currentCandidate = getCandidateCurrentState();
    const profileValidation = validateCandidateProfile(currentCandidate);
    if (!profileValidation.isComplete) {
      alert(`⚠️ PROFILE INCOMPLETE: No psychometric assessment can be done before completing your profile.\n\nMissing ${profileValidation.missingCount} requirement(s):\n- ${profileValidation.missingFields.slice(0, 6).join('\n- ')}\n\nPlease complete and save all required profile sections first.`);
      setActiveCandidateTab('profile');
      setIsProfileFormExpanded(true);
      return;
    }

    const isAppFlagged = app.isFlagged === true || app.flagStatus === 'flagged' || app.isStopped === true;
    const isApprovalValid = app.flagApprovalStatus === 'approved' && app.appealApproved === true;

    if (isAppFlagged && !isApprovalValid) {
      if (app.flagApprovalStatus === 'appeal_submitted' || app.appealStatus === 'pending') {
        alert("⚠️ Assessment Access Locked: You have an active proctoring flag. Your appeal claim has been submitted and is currently pending review by the Institutional Directorate. You will receive an email notification when a decision is made.");
        return;
      } else if (app.flagApprovalStatus === 'denied' || app.appealStatus === 'rejected') {
        alert("⛔ Assessment Access Denied: Your appeal was reviewed and rejected by the Directorate. Retesting is unauthorized.");
        return;
      } else {
        alert("⚠️ Security Flagged: You have an active security flag on this assessment. Every flag must wait for an official Directorate approval. Please submit a formal appeal claim to request re-authorization.");
        setAppealCategory('Proctoring Disqualification Error');
        setActiveAppealApp(app);
        return;
      }
    }

    setExamEnvironmentMode('psychometric_remote');
    setActiveQuiz({ job, application: app });
    setHardwareChecked(false);
    setTermsAccepted(false);
    setShowQuizMode(false);
    setWarnings([]);
    setIsTerminated(false);
    setInternetFailed(false);
    strikeCountRef.current = 0;
    strikeLogsRef.current = [];
    startHardwareCheck();
  };

  const [completedQuizResult, setCompletedQuizResult] = useState<{
    scoredMarks: number;
    rawEarnedMarks: number;
    totalRawMarks: number;
    passScore: number;
    passed: boolean;
    jobTitle: string;
  } | null>(null);

  // Helper to randomly shuffle questions and options to prevent question sequence leaks
  const shuffleQuestionsAndOptions = (questions: any[]) => {
    const shuffled = [...questions];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled.map(q => {
      if (!q.options || !Array.isArray(q.options) || q.options.length <= 1) return q;

      const originalOptions: string[] = [...q.options];
      let originalCorrectValue: string | number = q.correctAnswer;
      if (typeof q.correctAnswer === 'number' && originalOptions[q.correctAnswer] !== undefined) {
        originalCorrectValue = originalOptions[q.correctAnswer];
      }

      const shuffledOpts = [...originalOptions];
      for (let i = shuffledOpts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledOpts[i], shuffledOpts[j]] = [shuffledOpts[j], shuffledOpts[i]];
      }

      let newCorrectIdx = typeof q.correctAnswer === 'number' ? q.correctAnswer : 0;
      if (typeof originalCorrectValue === 'string') {
        const foundIdx = shuffledOpts.findIndex(o => o.trim().toLowerCase() === (originalCorrectValue as string).trim().toLowerCase());
        if (foundIdx !== -1) newCorrectIdx = foundIdx;
      }

      return {
        ...q,
        options: shuffledOpts,
        correctAnswer: newCorrectIdx
      };
    });
  };

  // Start actual proctored test
  const startQuiz = async (job: Job, app: Application) => {
    // Strict Institutional Verification: Profile MUST be 100% complete before taking psychometric test!
    const currentCandidate = getCandidateCurrentState();
    const profileValidation = validateCandidateProfile(currentCandidate);
    if (!profileValidation.isComplete) {
      alert(`⚠️ PROFILE INCOMPLETE: No psychometric assessment can be done before completing your profile.\n\nMissing ${profileValidation.missingCount} requirement(s):\n- ${profileValidation.missingFields.slice(0, 6).join('\n- ')}\n\nPlease complete and save all required profile sections first.`);
      setActiveCandidateTab('profile');
      setIsProfileFormExpanded(true);
      return;
    }

    const isAppFlagged = app.isFlagged === true || app.flagStatus === 'flagged' || app.isStopped === true;
    const isApprovalValid = app.flagApprovalStatus === 'approved' && app.appealApproved === true;

    if (isAppFlagged && !isApprovalValid) {
      if (app.flagApprovalStatus === 'appeal_submitted' || app.appealStatus === 'pending') {
        alert("⚠️ Assessment Access Locked: You have an active proctoring flag. Your appeal claim has been submitted and is currently pending review by the Institutional Directorate. You will receive an email notification when a decision is made.");
        return;
      } else if (app.flagApprovalStatus === 'denied' || app.appealStatus === 'rejected') {
        alert("⛔ Assessment Access Denied: Your appeal was reviewed and rejected by the Directorate. Retesting is unauthorized.");
        return;
      } else {
        alert("⚠️ Security Flagged: Every flag must wait for an official Directorate approval. Please submit a formal appeal claim below.");
        setAppealCategory('Proctoring Disqualification Error');
        setActiveAppealApp(app);
        return;
      }
    }

    setIsStartingQuiz(true);
    setStartingQuizStep('Validating active session & hardware configuration...');
    const sessionKey = `psychometric_quiz_${job.id}_${app.id}`;

    // 0. Check if an active attempt session is already saved in sessionStorage to prevent reset on refresh
    const savedSession = sessionStorage.getItem(sessionKey);
    if (savedSession) {
      try {
        const parsed = JSON.parse(savedSession);
        const elapsedSecs = Math.floor((Date.now() - (parsed.sessionStartTime || Date.now())) / 1000);
        const remainingTime = Math.max(0, (parsed.quizTimeLeft || 3000) - elapsedSecs);

        if (remainingTime > 0 && parsed.questions && parsed.questions.length > 0) {
          setQuizQuestions(parsed.questions);
          setSelectedAnswers(parsed.selectedAnswers || {});
          setCurrentQuestionIndex(parsed.currentQuestionIndex || 0);
          setQuizTimeLeft(remainingTime);
          setShowQuizMode(true);
          sessionStartTimeRef.current = parsed.sessionStartTime || Date.now();
          setStartingQuizStep('Engaging Mandatory Fullscreen Sandbox Lockdown...');
          try {
            if (document.documentElement.requestFullscreen) {
              await document.documentElement.requestFullscreen().catch(() => {});
            }
          } catch (e) {}
          setIsFullscreenLocked(!!document.fullscreenElement);
          await startHardwareCheck();
          setIsStartingQuiz(false);
          return;
        }
      } catch (err) {
        console.warn("Could not restore saved quiz session:", err);
      }
    }

    // Load psychometric questions from globalQuestions (fallback to seedQuestions)
    try {
      setStartingQuizStep('Fetching Psychometric Question Pool & Anti-Cheat Maps...');
      const qSnap = await getDocs(collection(db, 'globalQuestions'));
      let dbQuestions = qSnap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })) as any[];
      
      if (dbQuestions.length === 0) {
        dbQuestions = [...(seedQuestions as any[])];
      }

      // 1. Filter by categories if job has specific category mix configured
      const targetCategories = (job.psychometricConfig?.categories && job.psychometricConfig.categories.length > 0)
        ? job.psychometricConfig.categories
        : [];

      let chosenQuestions: any[] = [];

      if (targetCategories.length > 0) {
        // Respect recruiter's choice of mix across selected categories
        const perCategoryQuota = Math.floor(50 / targetCategories.length);
        const remainder = 50 - (perCategoryQuota * targetCategories.length);

        targetCategories.forEach((cat, cIdx) => {
          const catPool = dbQuestions
            .filter(q => isCategoryMatch(q.category, cat))
            .sort((a, b) => (a.timesUsed || 0) - (b.timesUsed || 0) || Math.random() - 0.5);
          
          const countNeeded = perCategoryQuota + (cIdx < remainder ? 1 : 0);
          chosenQuestions.push(...catPool.slice(0, countNeeded));
        });

        // If some selected categories had fewer questions, backfill up to 50 from remaining pool
        if (chosenQuestions.length < 50) {
          const selectedIds = new Set(chosenQuestions.map(q => q.id || q.question));
          const remainingPool = dbQuestions
            .filter(q => targetCategories.some(tc => isCategoryMatch(q.category, tc)) && !selectedIds.has(q.id || q.question))
            .sort((a, b) => (a.timesUsed || 0) - (b.timesUsed || 0) || Math.random() - 0.5);
          
          chosenQuestions.push(...remainingPool.slice(0, 50 - chosenQuestions.length));
        }
      }

      // Fallback if not using category mix or pool from mix was less than 50
      if (chosenQuestions.length < 50) {
        const selectedIds = new Set(chosenQuestions.map(q => q.id || q.question));
        // Include seedQuestions in fallback pool
        const combinedPool = [...dbQuestions, ...(seedQuestions as any[])];
        const fallbackPool = combinedPool
          .filter(q => !selectedIds.has(q.id || q.question))
          .sort((a, b) => (a.timesUsed || 0) - (b.timesUsed || 0) || Math.random() - 0.5);
        
        chosenQuestions.push(...fallbackPool.slice(0, 50 - chosenQuestions.length));
      }

      // If still under 50, pad by cycling available questions to ensure candidates always get 50 questions
      if (chosenQuestions.length > 0 && chosenQuestions.length < 50) {
        let padIdx = 0;
        const availablePool = [...chosenQuestions];
        while (chosenQuestions.length < 50 && availablePool.length > 0) {
          const baseQ = availablePool[padIdx % availablePool.length];
          chosenQuestions.push({
            ...baseQ,
            id: `${baseQ.id || 'q'}_pad_${chosenQuestions.length + 1}`
          });
          padIdx++;
        }
      }

      // Ensure uniqueness or exact 50 slice
      const final50 = chosenQuestions.slice(0, 50);

      if (final50.length < 50) {
        alert(`⚠️ CANNOT START PSYCHOMETRIC TEST:\n\nThe system requires EXACTLY 50 questions for this assessment, but only ${final50.length} questions could be loaded.\n\nPlease notify the test coordinator to upload questions.`);
        setIsStartingQuiz(false);
        return;
      }

      // Preserve questions set by COORDINATOR with their original marks (1 mark, 2 marks, or 3 marks)
      const questionsWithCoordinatorMarks = final50.map(q => ({
        ...q,
        marks: Number(q.marks) || (q.difficulty === 'hard' ? 3 : q.difficulty === 'medium' ? 2 : 1)
      }));

      // 4. Atomically increment timesUsed in Firestore for drawn questions
      for (const q of final50) {
        if (q.id && !q.id.startsWith('seed_')) {
          try {
            await updateDoc(doc(db, 'globalQuestions', q.id), {
              timesUsed: increment(1)
            });
          } catch (e) {
            console.warn("Could not increment question timesUsed:", e);
          }
        }
      }

      setStartingQuizStep('Randomizing Question Sequences & Option Maps...');
      // 5. Shuffle questions and options per candidate attempt
      const randomizedQuestions = shuffleQuestionsAndOptions(questionsWithCoordinatorMarks);

      setQuizQuestions(randomizedQuestions);
      setShowQuizMode(true);
      sessionStartTimeRef.current = Date.now();
      setQuizTimeLeft(3000); // 50 minutes for 50 questions

      const initialSessionData = {
        questions: randomizedQuestions,
        currentQuestionIndex: 0,
        selectedAnswers: {},
        quizTimeLeft: 3000,
        sessionStartTime: Date.now()
      };
      sessionStorage.setItem(sessionKey, JSON.stringify(initialSessionData));

      setStartingQuizStep('Engaging Mandatory Fullscreen Sandbox Lockdown...');
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen().catch(() => {});
        }
      } catch (e) {}
      setIsFullscreenLocked(!!document.fullscreenElement);

      setStartingQuizStep('Initializing MediaPipe AI Vision & Acoustic Decibel Gate...');
      // Try starting hardware webcam view
      await startHardwareCheck();
    } catch (e) {
      console.error(e);
      alert("Error starting test session. Please try again.");
    } finally {
      setIsStartingQuiz(false);
    }
  };

  // Submit test answers
  const submitQuiz = async (timeExpired = false) => {
    if (!activeQuiz || !profile) return;
    const { job, application } = activeQuiz;
    sessionStorage.removeItem(`psychometric_quiz_${job.id}_${application.id}`);
    stopHardwareStream();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setIsFullscreenLocked(true);
    setShowQuizMode(false);

    try {
      // Calculate marks and score with support for Likert, reverse-scored traits, and cognitive items
      let scoredMarks = 0;
      let totalMarks = 0;
      const questionsBreakdown: QuestionResultRecord[] = quizQuestions.map(q => {
        const selected = selectedAnswers[q.id] !== undefined ? selectedAnswers[q.id] : -1;
        const scoreRes = calculateQuestionScore(q, selected);
        scoredMarks += scoreRes.earnedMarks;
        totalMarks += scoreRes.maxMarks;
        return {
          questionId: q.id || `q_${Math.random()}`,
          questionText: q.question || 'Psychometric Assessment Question',
          category: q.category || 'General',
          options: q.options || [],
          selectedOption: selected,
          selectedOptionText: selected >= 0 && q.options && q.options[selected] ? q.options[selected] : 'Not Answered / Blank',
          correctAnswer: typeof q.correctAnswer === 'number' ? q.correctAnswer : 0,
          correctAnswerText: q.options && typeof q.correctAnswer === 'number' && q.options[q.correctAnswer] ? q.options[q.correctAnswer] : `Option ${(q.correctAnswer || 0) + 1}`,
          isCorrect: scoreRes.isOptimal,
          marksEarned: scoreRes.earnedMarks,
          maxMarks: scoreRes.maxMarks,
          scoreRatio: scoreRes.scoreRatio,
          scoreTierLabel: scoreRes.scoreTierLabel
        };
      });

      const attemptAnswers = questionsBreakdown.map(q => ({
        questionId: q.questionId,
        selectedOption: q.selectedOption,
        isCorrect: q.isCorrect,
        marks: q.marksEarned,
        maxMarks: q.maxMarks,
        scoreRatio: q.scoreRatio,
        scoreTierLabel: q.scoreTierLabel
      }));

      const percentageScore = totalMarks > 0 ? Math.round((scoredMarks / totalMarks) * 100) : 0;
      const passScoreRequired = job.psychometricConfig?.passScore || 60;
      const passed = percentageScore >= passScoreRequired;

      const signalsTriggered: ProctorIncidentSignal[] = (strikeLogsRef.current || []).map((log, idx) => ({
        id: `sig_${Date.now()}_${idx}`,
        timestamp: new Date().toISOString(),
        category: 'Proctor Warning Strike',
        warningNote: log,
        warningCount: idx + 1
      }));

      const incidentPayload: AppealIncidentData = {
        testType: 'psychometric',
        score: percentageScore,
        passScoreRequired,
        passed,
        totalMarksEarned: scoredMarks,
        totalMarksPossible: totalMarks,
        questionsTotal: quizQuestions.length,
        questionsCorrect: questionsBreakdown.filter(q => q.isCorrect).length,
        questionsWrong: questionsBreakdown.filter(q => !q.isCorrect).length,
        questionsBreakdown,
        signalsTriggered,
        warningsCount: strikeCountRef.current || signalsTriggered.length,
        terminated: false,
        timestamp: new Date().toISOString()
      };

      // Create Attempt Record
      const attemptId = `att_${Date.now()}`;
      await setDoc(doc(db, 'psychometricAttempts', attemptId), {
        applicationId: application.id,
        candidateId: profile.id,
        testId: `test_${job.id}`,
        answers: attemptAnswers,
        score: percentageScore,
        passed,
        terminated: false,
        startedAt: new Date().toISOString(),
        submittedAt: new Date().toISOString(),
        incidentData: incidentPayload
      });

      // Update Application pipeline state
      const updatedApp: Application = {
        ...application,
        stage: passed ? 'screening' : 'rejected',
        psychometricScore: percentageScore,
        psychometricPassed: passed,
        incidentData: incidentPayload,
        latestTestAttempt: incidentPayload,
        stageHistory: [
          ...application.stageHistory,
          {
            stage: passed ? 'screening' : 'rejected',
            timestamp: new Date().toISOString(),
            note: passed 
              ? `Passed psychometric test with ${percentageScore}% (${scoredMarks}/${totalMarks} Raw Marks converted to 100%). Submitted for Recruiter Review.` 
              : `Failed psychometric test with ${percentageScore}% (${scoredMarks}/${totalMarks} Raw Marks converted to 100%). Pipeline closed.`
          }
        ]
      };

      const cleanApp = JSON.parse(JSON.stringify(updatedApp));
      await setDoc(doc(db, 'companies', job.companyId, 'jobs', job.id, 'applications', application.id), cleanApp);
      try {
        await setDoc(doc(db, 'applications', application.id), cleanApp);
      } catch (subErr) {
        console.warn("Top level sync skipped:", subErr);
      }
      setApplications(prev => prev.map(a => a.id === application.id ? updatedApp : a));

      // Show Marks Score Result Modal to Candidate
      setCompletedQuizResult({
        scoredMarks: percentageScore, // Converted score out of 100%
        rawEarnedMarks: scoredMarks,
        totalRawMarks: totalMarks,
        passScore: passScoreRequired,
        passed,
        jobTitle: job.title
      });

      setActiveQuiz(null);
    } catch (e) {
      console.error(e);
      alert("Error submitting test results. Please try refreshing.");
    }
  };

  // Validate the in-person delivered exam attending code
  const handleVerifyExamCode = async (app: Application, job: Job) => {
    setExamError('');
    if (isMobileDevice) {
      setExamError("⚠️ Mobile Blocked: All secure examinations must be completed using a desktop or laptop computer.");
      return;
    }

    const isAppFlagged = app.isFlagged === true || app.flagStatus === 'flagged' || app.isStopped === true;
    const isApprovalValid = app.flagApprovalStatus === 'approved' && app.appealApproved === true;
    if (isAppFlagged && !isApprovalValid) {
      setExamError("⛔ Test Access Locked: You have an active security flag. Every flag must wait for official Directorate approval.");
      return;
    }

    if (!attendingCodeText.startsWith('HL-')) {
      setExamError('Incorrect format. Must start with "HL-XXXX-XXXX"');
      return;
    }

    if (job.examEndDate && job.examScheduleConfirmed) {
      const endTimeStr = job.examEndTime || '23:59';
      const endDateTime = new Date(`${job.examEndDate}T${endTimeStr}`);
      if (new Date() > endDateTime) {
        setExamError(`This examination is officially closed. The closing deadline was scheduled on ${job.examEndDate} at ${endTimeStr}.`);
        return;
      }
    }

    try {
      // Fetch matching un-used codes in firestore
      const cSnap = await getDocs(query(
        collection(db, 'attendingCodes'),
        where('code', '==', attendingCodeText.trim()),
        where('applicationId', '==', app.id),
        where('used', '==', false)
      ));

      if (cSnap.empty) {
        setExamError('Invalid attending code, or code already used. Contact recruiters.');
        return;
      }

      const codeDoc = cSnap.docs[0];
      const codeId = codeDoc.id;

      // Update attending code as used
      await updateDoc(doc(db, 'attendingCodes', codeId), {
        used: true,
        usedAt: new Date().toISOString()
      });

      // Create new active exam session
      setExamEnvironmentMode('technical_hall');
      const sessId = `sess_${Date.now()}`;
      const examSession: ExamSession = {
        id: sessId,
        attendingCodeId: codeId,
        applicationId: app.id,
        candidateId: profile?.id || "unknown",
        examId: `exam_${job.id}`,
        startedAt: new Date().toISOString(),
        terminated: false
      };

      await setDoc(doc(db, 'examSessions', sessId), examSession);
      setActiveExamSession({ session: examSession, application: app, job });
      setShowExamInput(null);
      setAttendingCodeText('');
    } catch (e) {
      console.error(e);
      setExamError('Validation error. Try again.');
    }
  };

  // Candidate completes/submits simulated job exam
  const handleSimulateExamCompletion = async () => {
    if (!activeExamSession) return;
    const { session, application, job } = activeExamSession;
    const finalScore = parseFloat(examScoreSim) || 80;
    const passed = finalScore >= (job.examPassScore || 70);

    const examIncident: AppealIncidentData = {
      testType: 'exam',
      score: finalScore,
      passScoreRequired: job.examPassScore || 70,
      passed,
      totalMarksEarned: finalScore,
      totalMarksPossible: 100,
      timestamp: new Date().toISOString()
    };

    try {
      // 1. Update Exam Session
      await updateDoc(doc(db, 'examSessions', session.id), {
        submittedAt: new Date().toISOString(),
        score: finalScore,
        passed,
        incidentData: examIncident
      });

      // 2. Update Application stage to waiting_list
      const updatedApp: Application = {
        ...application,
        stage: 'waiting_list' as const,
        examScore: finalScore,
        examPassed: passed,
        incidentData: examIncident,
        latestTestAttempt: examIncident,
        stageHistory: [
          ...application.stageHistory,
          {
            stage: 'waiting_list',
            timestamp: new Date().toISOString(),
            note: `Finished proctored exam with score of ${finalScore}%. Placed on the director's waiting list for final review and placement.`
          }
        ]
      };

      await setDoc(doc(db, 'companies', job.companyId, 'jobs', job.id, 'applications', application.id), updatedApp);
      
      // Dispatch status email notification for waiting list placement
      sendCandidateStatusEmail({
        recipientEmail: application.candidateEmail,
        recipientName: application.candidateName,
        jobTitle: job.title,
        companyName: 'HireLink Organization',
        stage: 'waiting_list',
        note: `You completed your proctored assessment with an official score of ${finalScore}%. Your candidate file has been placed on the organization waiting list for final decision by the Board of Directors.`
      }).catch(err => console.warn("Background email notification error:", err));

      setActiveExamSession(null);
    } catch (e) {
      console.error(e);
    }
  };

  // Submit formal appeal
  const handlePostAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAppealApp || !profile) return;
    setActionLoading(true);
    try {
      const appealId = `appeal_${Date.now()}`;
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 4);

      const targetJob = jobs.find(j => j.id === activeAppealApp.jobId);
      const claimText = appealClaimDetails.trim() || appealReason.trim() || 'No additional narrative provided.';

      const isPsychometric = activeAppealApp.stage === 'psychometric' ||
        activeAppealApp.psychometricPassed !== undefined ||
        activeAppealApp.psychometricScore !== undefined ||
        (activeAppealApp.stageHistory || []).some(sh => 
          sh.note?.toLowerCase().includes('psychometric') || sh.stage === 'psychometric'
        );

      const relatedTestType = activeAppealApp.isScreenedOut 
        ? 'screening' 
        : (isPsychometric ? 'psychometric' : 'exam');

      const companyId = activeAppealApp.companyId || targetJob?.companyId || 'company_default';
      const jobId = activeAppealApp.jobId || targetJob?.id || 'job_default';
      const candidateId = profile.id || profile.uid || 'candidate_unknown';

      // Gather incident data from application or fallback
      let incidentData: AppealIncidentData | undefined = activeAppealApp.incidentData || activeAppealApp.latestTestAttempt;
      
      if (!incidentData) {
        if (activeAppealApp.isScreenedOut) {
          incidentData = {
            testType: 'screening',
            score: 0,
            passed: false,
            screenedOutReason: "Automatic credential requirement mismatch / insufficient qualification score",
            timestamp: activeAppealApp.screenedAt || new Date().toISOString()
          };
        } else if (activeAppealApp.psychometricScore !== undefined) {
          incidentData = {
            testType: 'psychometric',
            score: activeAppealApp.psychometricScore,
            passScoreRequired: targetJob?.psychometricConfig?.passScore || 60,
            passed: activeAppealApp.psychometricPassed || false,
            timestamp: activeAppealApp.psychometricCompletedAt || new Date().toISOString()
          };
        }
      }

      const newAppealData: Record<string, any> = {
        id: appealId,
        applicationId: activeAppealApp.id,
        candidateId,
        candidateName: profile.name || 'Candidate',
        candidateEmail: profile.email || 'candidate@hirelink.rw',
        jobId,
        jobTitle: targetJob?.title || activeAppealApp.jobTitle || "Selected Position",
        companyId,
        relatedTestType,
        claimCategory: appealCategory,
        claimReason: claimText,
        incidentDate: appealIncidentDate || new Date().toISOString(),
        submittedAt: new Date().toISOString(),
        appealDeadline: deadline.toISOString(),
        status: 'pending',
        reason: `${appealCategory}: ${claimText}`,
        incidentData: incidentData || null
      };

      if (appealEvidenceUrl && appealEvidenceUrl.trim() !== '') {
        newAppealData.evidenceUrl = appealEvidenceUrl.trim();
      }

      // Ensure JSON serializability with zero undefined values
      const cleanAppeal = JSON.parse(JSON.stringify(newAppealData));
      await setDoc(doc(db, 'appeals', appealId), cleanAppeal);

      // Move application to appeal status tracker
      const updatedApp: Application = {
        ...activeAppealApp,
        companyId,
        jobId,
        appealSubmitted: true,
        appealId,
        appealStatus: 'pending',
        flagApprovalStatus: 'appeal_submitted',
        appealApproved: false,
        appealSubmittedAt: new Date().toISOString(),
        stageHistory: [
          ...(activeAppealApp.stageHistory || []),
          {
            stage: activeAppealApp.stage,
            timestamp: new Date().toISOString(),
            note: `Submitted official claim/appeal (${appealCategory}). Ground: "${claimText}"`
          }
        ]
      };

      const cleanApp = JSON.parse(JSON.stringify(updatedApp));

      await setDoc(doc(db, 'companies', companyId, 'jobs', jobId, 'applications', activeAppealApp.id), cleanApp);

      try {
        await setDoc(doc(db, 'applications', activeAppealApp.id), cleanApp);
      } catch (subErr) {
        console.warn("Top level app doc sync skipped:", subErr);
      }

      setApplications(prev => prev.map(a => a.id === activeAppealApp.id ? updatedApp : a));

      setActiveAppealApp(null);
      setAppealReason('');
      setAppealClaimDetails('');
      setAppealEvidenceUrl('');
      setAppealIncidentDate('');
      alert("✓ Your appeal claim has been submitted. It is now under review by both the Recruiter and Director.");
    } catch (err) {
      console.error("Error posting appeal:", err);
      alert("Failed to submit appeal. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  // Candidate signs contract / offer letter
  const handleSignContract = async () => {
    if (!activeOfferApp) return;
    setActionLoading(true);
    try {
      const updatedApp: Application = {
        ...activeOfferApp,
        stage: 'onboarding',
        offerSignedAt: new Date().toISOString(),
        offerLetterUrl: `https://hirelink.rw/contracts/signed_${activeOfferApp.id}.pdf`,
        stageHistory: [
          ...activeOfferApp.stageHistory,
          {
            stage: 'onboarding',
            timestamp: new Date().toISOString(),
            note: `Offer letter signed digitally with lock ID: "${signatureText.toUpperCase()}"`
          }
        ]
      };

      await setDoc(doc(db, 'companies', activeOfferApp.companyId, 'jobs', activeOfferApp.jobId, 'applications', activeOfferApp.id), updatedApp);
      setActiveOfferApp(null);
      setSignatureText('');
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const storedUserStr = localStorage.getItem('hirelink_user');
  const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;

  if (!loggedInUser || (loggedInUser.role !== 'candidate' && loggedInUser.role !== 'admin')) {
    return (
      <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center space-y-4" id="candidate_access_denied">
        <User className="h-12 w-12 text-rose-500 mx-auto animate-bounce" />
        <h3 className="text-lg font-black text-rose-400">Candidate Authorization Required</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Please authenticate with an approved Candidate account to access the proctored application workspace.
        </p>
      </div>
    );
  }

  const [activeCandidateTab, setActiveCandidateTab] = useState<'vacancies' | 'applications' | 'profile'>('vacancies');

  return (
    <div className="space-y-8" id="candidate_panel_root">

      {/* Global In-App Notifications Banner */}
      <InAppNotificationsBanner />

      {/* Psychometric Exam Score Results Modal */}
      {completedQuizResult && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full text-center space-y-6 shadow-2xl border-4 border-indigo-500 animate-in fade-in zoom-in duration-200">
            <div className={`h-20 w-20 mx-auto rounded-full flex items-center justify-center text-3xl shadow-lg ${
              completedQuizResult.passed ? 'bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50' : 'bg-rose-100 text-rose-600 ring-8 ring-rose-50'
            }`}>
              {completedQuizResult.passed ? '🎉' : '❌'}
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-black text-slate-800">
                Psychometric Assessment Score
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Official Marks Earned for <span className="font-bold text-slate-700">{completedQuizResult.jobTitle}</span>
              </p>
            </div>

            <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-6 space-y-2">
              <p className="text-xs uppercase tracking-widest font-extrabold text-slate-400">AUTOMATICALLY CONVERTED OVERALL SCORE</p>
              <p className="text-4xl font-black text-indigo-600">
                {completedQuizResult.scoredMarks}% <span className="text-lg text-slate-400 font-bold">/ 100% Marks</span>
              </p>
              <p className="text-xs font-semibold text-slate-500">
                ({completedQuizResult.rawEarnedMarks} / {completedQuizResult.totalRawMarks} Raw Points Scored across 50 Assessment Questions)
              </p>
            </div>

            <div className={`p-4 rounded-xl text-xs font-bold ${
              completedQuizResult.passed ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}>
              {completedQuizResult.passed ? (
                <p>✓ CONGRATULATIONS! You passed the required threshold ({completedQuizResult.passScore}%). Your application has been moved to Recruiter Screening for CV & Certificate verification.</p>
              ) : (
                <p>⚠️ Did not meet pass mark ({completedQuizResult.passScore}%). Thank you for participating. Your pipeline stage has been updated.</p>
              )}
            </div>

            <button
              onClick={() => setCompletedQuizResult(null)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-3 rounded-2xl text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
            >
              Close & Continue to Dashboard
            </button>
          </div>
        </div>
      )}
      
      {/* 1. Header Information */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800" id="candidate_welcome_title">
              Candidate Workspace: {profile?.name || 'Eric Gakwaya'}
            </h2>
            <p className="text-sm text-slate-500">
              Manage your credentials, explore vacancies in Rwanda/Global, and pass proctored tests.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
          <Award className="h-5 w-5 text-emerald-500" />
          <div>
            <p className="text-xs text-slate-400">Verified Qualifications</p>
            <p className="text-sm font-semibold text-slate-700">
              {candidateCertificates.length > 0 
                ? `${candidateCertificates.length} Certificate${candidateCertificates.length > 1 ? 's' : ''} Uploaded` 
                : (profile?.certificateName || 'Not uploaded yet')}
            </p>
          </div>
        </div>
      </div>

      {/* Candidate Dashboard Aim-Based Dropdown & Navigation Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-2.5 shadow-xs">
        {/* Aim-Based Dropdown (Mobile + Clean Standard Selector) */}
        <div className="relative flex-1">
          <label htmlFor="candidate-tab-select" className="sr-only">Candidate Portal Navigation Aim</label>
          <div className="relative flex items-center">
            <select
              id="candidate-tab-select"
              value={activeCandidateTab}
              onChange={(e) => setActiveCandidateTab(e.target.value as any)}
              className="w-full appearance-none pl-9 pr-9 py-2 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/70 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-black text-slate-800 dark:text-white cursor-pointer transition-all shadow-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            >
              <option value="vacancies">🎯 Aim: Explore Verified Vacancies & Apply ({jobs.length})</option>
              <option value="applications">📂 Aim: Track My Submissions & Pipeline Milestones ({applications.length})</option>
              <option value="profile">👤 Aim: Complete Candidate Dossier & Academic Verification {isProfileCompleteForApplication() ? '✓ (Complete)' : '⚠️ (Incomplete)'}</option>
            </select>
            <div className="absolute left-3 pointer-events-none text-indigo-600 dark:text-indigo-400">
              {activeCandidateTab === 'vacancies' && <Briefcase className="h-4 w-4" />}
              {activeCandidateTab === 'applications' && <Clock className="h-4 w-4" />}
              {activeCandidateTab === 'profile' && <User className="h-4 w-4" />}
            </div>
            <div className="absolute right-3 pointer-events-none text-slate-400">
              <ChevronDown className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>

        {/* Desktop Quick-Access Buttons */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveCandidateTab('vacancies')}
            className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeCandidateTab === 'vacancies'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Vacancies ({jobs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCandidateTab('applications')}
            className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeCandidateTab === 'applications'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Applications ({applications.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCandidateTab('profile')}
            className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeCandidateTab === 'profile'
                ? 'bg-slate-900 text-white shadow-xs dark:bg-slate-800'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Profile {isProfileCompleteForApplication() ? '✓' : ''}</span>
          </button>
        </div>
      </div>

      {/* Account Ban Banner if candidate has duplicate ID Card or flag */}
      {profile?.banned && (
        <div className="bg-rose-600 text-white p-6 rounded-2xl shadow-xl border-2 border-rose-700 flex items-start gap-4">
          <ShieldAlert className="h-8 w-8 shrink-0 text-amber-300" />
          <div className="space-y-1">
            <h3 className="text-lg font-black uppercase tracking-wider text-white">
              ⛔ ACCOUNT PERMANENTLY BANNED / SUSPENDED
            </h3>
            <p className="text-xs text-rose-100 leading-relaxed font-medium">
              {profile.banReason || "Duplicate National ID Card Number detected. Your account has been automatically banned because your National ID Card Number matches another candidate account."}
            </p>
            <p className="text-[11px] text-amber-200 font-bold pt-1.5 flex items-center gap-1">
              <span>🚫 Application Submission Blocked:</span>
              <span>You cannot submit job applications or attend psychometric/technical exams.</span>
            </p>
          </div>
        </div>
      )}

      {/* Candidate Rejection Lockout Notice Banner */}
      {!profile?.banned && applications.some(a => a.stage === 'rejected' && a.appealStatus !== 'approved') && (
        <div className="bg-amber-500/10 border-2 border-amber-500/40 rounded-2xl p-5 text-amber-900 dark:text-amber-200 flex items-start gap-4 shadow-sm animate-fadeIn">
          <AlertOctagon className="h-7 w-7 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-extrabold text-sm uppercase tracking-wider text-amber-800 dark:text-amber-300">
              ⛔ RE-ATTEMPT LOCKOUT ACTIVE
            </h4>
            <p className="text-xs leading-relaxed font-medium">
              You have an application marked as <strong>Rejected</strong>. Per evaluation standards, candidates marked as rejected are strictly locked out from re-attempting or applying to vacancies until an official appeal is submitted and approved by the Board of Directors.
            </p>
            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={() => setActiveCandidateTab('applications')}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Go to My Applications & Submit Appeal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Separated Content Views by activeCandidateTab */}
      <div className="space-y-6">
        
        {/* 1. MY PROFILE TAB VIEW */}
        <div className={activeCandidateTab === 'profile' ? 'block space-y-6' : 'hidden'}>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
                  <FileCheck className="h-5 w-5 text-blue-600" />
                  Comprehensive Application Profile
                </h3>
                <p className="text-xs text-slate-500">
                  You must complete all details and upload all requested documents before you can apply for vacancies.
                </p>
              </div>

              {profile && (
                <button
                  onClick={handleDownloadMyDossierPDF}
                  disabled={isDownloadingDossier}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Download className="h-4 w-4" />
                  <span>{isDownloadingDossier ? 'Generating Dossier PDF...' : 'Download My Profile Dossier (PDF)'}</span>
                </button>
              )}
            </div>

            {!isProfileFormExpanded ? (
              <div className="space-y-6" id="profile_summary_view">
                {/* Passport Photo Preview at top of Summary */}
                {profile?.passportPhotoUrl && (
                  <div className="flex flex-col items-center gap-2 pt-2">
                    <img 
                      src={profile.passportPhotoUrl} 
                      alt="Passport Photo Preview" 
                      className="h-24 w-24 object-cover rounded-full border-2 border-indigo-100 shadow-md"
                      referrerPolicy="no-referrer"
                    />
                    <span className="text-[10px] text-slate-400">Passport photo uploaded</span>
                  </div>
                )}

                {/* Profile completed status badge */}
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl border border-emerald-100 flex items-center gap-2.5">
                  <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">Profile is Complete & Saved!</p>
                    <p className="text-[10px] text-emerald-700">You are eligible to apply for vacancies matching your skills.</p>
                  </div>
                </div>

                {/* Personal Information */}
                <div className="space-y-3">
                  <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">Personal Information</p>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2 text-xs">
                    <p className="text-slate-600"><strong className="text-slate-800">Full Name:</strong> {candidateName || profile?.name}</p>
                    <p className="text-slate-600"><strong className="text-slate-800">Phone:</strong> {candidatePhone || profile?.phone}</p>
                    <p className="text-slate-600 flex items-center gap-1.5 flex-wrap">
                      <strong className="text-slate-800">National ID Card No:</strong> 
                      <span className="font-mono font-bold text-slate-800">{idCardNumber || profile?.idCardNumber || 'Not set'}</span>
                      {(profile?.idCardApproved || idCardApproved) ? (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <Lock className="h-3 w-3" /> Approved & Locked
                        </span>
                      ) : (
                        <span className="text-[10px] bg-amber-100 text-amber-800 font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" /> Pending Confirmation (Free)
                        </span>
                      )}
                    </p>
                    <p className="text-slate-600"><strong className="text-slate-800">Gender:</strong> {gender || profile?.gender || 'Not set'}</p>
                    <p className="text-slate-600"><strong className="text-slate-800">Date of Birth:</strong> {candidateDob || 'Not set'} {candidateDob && `(Age: ${calculateAge(candidateDob)})`}</p>
                    <p className="text-slate-600"><strong className="text-slate-800">Marital Status:</strong> {maritalStatus || 'Not set'}</p>
                    <p className="text-slate-600"><strong className="text-slate-800">Hobbies:</strong> {hobbies || 'Not set'}</p>
                  </div>
                </div>

                {/* References / Character Verifiers Summary */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">
                      Character References ({references.length})
                    </p>
                    {references.length >= 3 ? (
                      <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">✓ 3+ Verified</span>
                    ) : (
                      <span className="text-[9px] bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full">⚠️ Min 3 Required</span>
                    )}
                  </div>
                  {references.length > 0 ? (
                    <div className="space-y-1.5">
                      {references.map((ref, idx) => (
                        <div key={ref.id || idx} className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl text-xs space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800">{ref.name}</span>
                            <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-full font-semibold">
                              {ref.relationship}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500">📞 {ref.contactPhone}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-rose-500 font-medium italic">⚠️ No references added. At least 3 character references are required before applying.</p>
                  )}
                </div>

                {/* Bio */}
                {candidateBio && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">Professional Bio</p>
                    <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 italic leading-relaxed">
                      "{candidateBio}"
                    </p>
                  </div>
                )}

                {/* Parents/Guardians */}
                <div className="space-y-3">
                  <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">Parents & Guardians</p>
                  {familyMembers.length > 0 ? (
                    <div className="space-y-1.5">
                      {familyMembers.map((fam) => (
                        <div key={fam.id} className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800">{fam.name}</span>
                            <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-full font-semibold">
                              {fam.relationship}
                            </span>
                          </div>
                          {fam.contactPhone && (
                            <p className="text-[10px] text-slate-400 mt-0.5">📞 {fam.contactPhone}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No family members added yet.</p>
                  )}
                </div>

                {/* Education Background */}
                <div className="space-y-3">
                  <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">Educations ({educations.length})</p>
                  {educations.length > 0 ? (
                    <div className="space-y-2">
                      {educations.map((edu, idx) => (
                        <div key={idx} className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl text-xs">
                          <p className="font-bold text-slate-800">{edu.degree}</p>
                          <p className="text-[10px] text-slate-500">{edu.institution} • {edu.year}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No education history added yet.</p>
                  )}
                </div>

                {/* Experience Summary */}
                <div className="space-y-3">
                  <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">Work Experience ({experiences.length})</p>
                  {experiences.length > 0 ? (
                    <div className="space-y-2">
                      {experiences.map((exp, idx) => (
                        <div key={idx} className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl text-xs">
                          <p className="font-bold text-slate-800">{exp.role}</p>
                          <p className="text-[10px] text-slate-500">{exp.company} • {exp.duration}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No work experience added yet.</p>
                  )}
                </div>

                {/* Academic & Professional Certificates */}
                <div className="space-y-3">
                  <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">Uploaded Certificates ({candidateCertificates.length})</p>
                  {candidateCertificates.length > 0 ? (
                    <div className="space-y-1.5">
                      {[...candidateCertificates]
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map((cert) => (
                          <div key={cert.id} className="bg-slate-50 border border-slate-100 p-2 rounded-xl flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-700 truncate max-w-[150px]">{cert.name}</span>
                            <a 
                              href={cert.url} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-blue-600 hover:text-blue-700 font-semibold hover:underline text-[10px]"
                            >
                              View File
                            </a>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <p className="text-xs text-rose-500 font-medium">⚠️ No certificates uploaded. It is mandatory to add at least one certificate before applying.</p>
                  )}
                </div>

                {/* Spoken & Written Languages */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">Languages Spoken & Written ({candidateLanguages.length})</p>
                    <span className="text-[10px] font-bold text-rose-500">* Mandatory</span>
                  </div>
                  {candidateLanguages.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {candidateLanguages.map((lang, idx) => (
                        <span key={idx} className="bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold px-2.5 py-1 rounded-lg text-[10px]">
                          🌐 {lang}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-rose-500 font-medium">⚠️ No languages added. Specify your spoken/written languages to complete your profile.</p>
                  )}
                </div>

                {/* Other Documents */}
                <div className="space-y-3">
                  <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">Other Documents Status</p>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5 text-xs">
                    <p className="flex justify-between">
                      <span className="text-slate-600">National ID Card:</span>
                      <span className={profile?.idCardUrl ? "text-emerald-600 font-bold" : "text-rose-500 font-bold"}>
                        {profile?.idCardUrl ? "Uploaded" : "Missing"}
                      </span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-600">CV:</span>
                      <span className={profile?.cvUrl ? "text-emerald-600 font-bold" : "text-rose-500 font-bold"}>
                        {profile?.cvUrl ? "Uploaded" : "Missing"}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Edit Button */}
                <button
                  type="button"
                  onClick={() => setIsProfileFormExpanded(true)}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm flex items-center justify-center gap-1 cursor-pointer"
                >
                  Edit Application Profile Details
                </button>
              </div>
            ) : (
              <form onSubmit={handleUpdateProfile} className="space-y-6">
                {/* 1. Core Contact Details */}
              <div className="space-y-3.5 pt-2">
                <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider">1. Basic Contact Info</p>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Full Name</label>
                  <input 
                    type="text" 
                    value={candidateName} 
                    onChange={(e) => setCandidateName(e.target.value)} 
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-slate-50/30"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email Address</label>
                  <input 
                    type="email" 
                    value={candidateEmail} 
                    disabled
                    className="w-full text-xs px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl cursor-not-allowed text-slate-400 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Phone Number</label>
                  <input 
                    type="text" 
                    value={candidatePhone} 
                    onChange={(e) => setCandidatePhone(e.target.value)} 
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-slate-50/30"
                    placeholder="+250 788 ..."
                    required
                  />
                </div>
              </div>

              {/* 2. Personal Information */}
              <div className="space-y-3.5 pt-4 border-t border-slate-100">
                <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  2. Personal Details
                </p>
                
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      National ID Card Number <span className="text-rose-600 font-bold">* (Unique - Mandatory)</span>
                    </label>
                    {(profile?.idCardApproved || idCardApproved) && (
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                        <Lock className="h-3 w-3" /> Approved & Locked
                      </span>
                    )}
                  </div>
                  <input 
                    type="text" 
                    value={idCardNumber} 
                    onChange={(e) => setIdCardNumber(e.target.value)} 
                    disabled={profile?.idCardApproved || idCardApproved}
                    readOnly={profile?.idCardApproved || idCardApproved}
                    className={`w-full text-xs px-3 py-2 border rounded-xl focus:outline-none font-mono font-bold ${
                      (profile?.idCardApproved || idCardApproved)
                        ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 text-slate-700 dark:text-slate-300 cursor-not-allowed'
                        : 'border-slate-200 focus:border-blue-500 bg-slate-50/30'
                    }`}
                    placeholder="1 1990 8 0000000 0 00"
                    required
                  />

                  {(profile?.idCardApproved || idCardApproved) ? (
                    <div className="bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 flex items-center justify-between gap-2 mt-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">National ID Card Approved & Sealed</p>
                          <p className="text-[10px] text-emerald-700 dark:text-emerald-300">
                            Your National ID Card Number is confirmed true & accurate, and is permanently locked from editing at no cost.
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 px-2.5 py-1 rounded-lg font-extrabold shrink-0 border border-emerald-300 dark:border-emerald-700 flex items-center gap-1">
                        <Lock className="h-3 w-3" /> LOCKED
                      </span>
                    </div>
                  ) : (
                    <div className="bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3 mt-2 space-y-2.5">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-xs text-amber-900 dark:text-amber-200">
                          <p className="font-bold">National ID Confirmation Required (Free of Charge)</p>
                          <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
                            You are required to confirm and approve that your provided National ID Card Number is true and accurate. Approval is completely free (At No Cost) and will lock your ID number to prevent future edits.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleApproveIdCard}
                        disabled={!idCardNumber.trim() || isUpdatingProfile}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
                          idCardNumber.trim() 
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Confirm & Approve ID Card Number (Free - At No Cost)</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Gender <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full text-xs px-2.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-white font-medium"
                      required
                    >
                      <option value="">-- Select --</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Date of Birth {candidateDob && `(Age: ${calculateAge(candidateDob)})`}
                    </label>
                    <input 
                      type="date" 
                      value={candidateDob} 
                      onChange={(e) => setCandidateDob(e.target.value)} 
                      className="w-full text-xs px-2.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-slate-50/30"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Marital Status</label>
                    <select
                      value={maritalStatus}
                      onChange={(e) => setMaritalStatus(e.target.value)}
                      className="w-full text-xs px-2.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-white"
                      required
                    >
                      <option value="">-- Select --</option>
                      <option value="Single">Single</option>
                      <option value="Married">Married</option>
                      <option value="Divorced">Divorced</option>
                      <option value="Widowed">Widowed</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Hobbies & Activities</label>
                  <input 
                    type="text" 
                    value={hobbies} 
                    onChange={(e) => setHobbies(e.target.value)} 
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-slate-50/30"
                    placeholder="e.g. Reading, coding, football"
                    required
                  />
                </div>

                <div className="space-y-3">
                  <label className="block text-[11px] font-semibold text-slate-600">Parents & Guardians</label>
                  
                  {familyMembers.length > 0 && (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto bg-slate-50 p-2 rounded-xl border border-slate-100">
                      {familyMembers.map((fam, idx) => (
                        <div key={fam.id} className="bg-white border border-slate-100 p-2 rounded-lg flex items-center justify-between gap-2 shadow-sm">
                          <div>
                            <span className="text-[11px] font-bold text-slate-800">{fam.name}</span>
                            <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-full font-semibold ml-2">
                              {fam.relationship}
                            </span>
                            {fam.contactPhone && (
                              <p className="text-[10px] text-slate-400 mt-0.5">{fam.contactPhone}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFamilyMember(idx)}
                            className="text-rose-600 hover:text-rose-750 p-1 rounded hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 space-y-2">
                    <p className="text-[10px] font-bold text-slate-700">Add Parent or Guardian</p>
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        type="text" 
                        placeholder="Full Name" 
                        value={famMemberName} 
                        onChange={(e) => setFamMemberName(e.target.value)} 
                        className="text-[11px] px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                      <select 
                        value={famMemberRelationship} 
                        onChange={(e) => setFamMemberRelationship(e.target.value)} 
                        className="text-[11px] px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="">Relationship</option>
                        <option value="Father">Father</option>
                        <option value="Mother">Mother</option>
                        <option value="Guardian">Guardian</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <input 
                      type="text" 
                      placeholder="Contact Number (e.g. +250 788 000 000)" 
                      value={famMemberPhone} 
                      onChange={(e) => setFamMemberPhone(e.target.value)} 
                      className="w-full text-[11px] px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddFamilyMember}
                      className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1"
                    >
                      <Plus className="h-3 w-3" /> Add Family Member
                    </button>
                  </div>
                </div>

                {/* Languages Sector */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-extrabold text-slate-700">
                      Spoken & Written Languages <span className="text-rose-600 font-bold">* (Mandatory)</span>
                    </label>
                    <span className="text-[10px] text-indigo-600 font-bold">{candidateLanguages.length} Selected</span>
                  </div>

                  {/* Added languages tags */}
                  {candidateLanguages.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 p-2 bg-indigo-50/60 rounded-xl border border-indigo-100">
                      {candidateLanguages.map((lang, idx) => (
                        <span
                          key={idx}
                          className="bg-white text-indigo-800 border border-indigo-200 font-bold px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5 shadow-xs"
                        >
                          <span>🌐 {lang}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveLanguage(lang)}
                            className="text-rose-600 hover:text-rose-800 cursor-pointer p-0.5"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Language Selector Controls */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-600 shrink-0">Proficiency Level:</span>
                      <select
                        value={languageProficiency}
                        onChange={(e) => setLanguageProficiency(e.target.value as any)}
                        className="text-[11px] px-2 py-1 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                      >
                        <option value="Native">Native / Primary</option>
                        <option value="Fluent">Fluent / Mastered</option>
                        <option value="Intermediate">Professional / Intermediate</option>
                        <option value="Basic">Basic / Working Knowledge</option>
                      </select>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold text-slate-500 mb-1.5">Quick Add Known Languages:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESET_LANGUAGES.map(lang => {
                          const isAlreadyAdded = candidateLanguages.some(l => l.startsWith(lang));
                          return (
                            <button
                              key={lang}
                              type="button"
                              disabled={isAlreadyAdded}
                              onClick={() => handleAddPresetLanguage(lang)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                isAlreadyAdded
                                  ? 'bg-slate-200 text-slate-400 border-slate-300 cursor-not-allowed'
                                  : 'bg-white hover:bg-indigo-600 hover:text-white text-slate-700 border-slate-300'
                              }`}
                            >
                              + {lang}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={customLanguageInput}
                        onChange={(e) => setCustomLanguageInput(e.target.value)}
                        placeholder="Add another language name..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomLanguage}
                        className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Personal Bio (Professional Goals)</label>
                  <textarea 
                    value={candidateBio} 
                    onChange={(e) => setCandidateBio(e.target.value)} 
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-slate-50/30 h-20 resize-none"
                    placeholder="Write a brief professional summary about yourself..."
                    required
                  />
                </div>
              </div>

              {/* 3. Educational Background */}
              <div className="space-y-3.5 pt-4 border-t border-slate-100">
                <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider flex items-center gap-1">
                  <GraduationCap className="h-3.5 w-3.5" />
                  3. Education Background ({educations.length})
                </p>

                {educations.length > 0 && (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {educations.map((edu, idx) => (
                      <div key={idx} className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-bold text-slate-800">{edu.degree}</p>
                          <p className="text-[10px] text-slate-500">{edu.institution} • {edu.year}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveEducation(idx)}
                          className="text-rose-600 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="bg-slate-50/55 p-3 rounded-xl border border-slate-100 space-y-2">
                  <p className="text-[10px] font-bold text-slate-700">Add an Attended Institution</p>
                  <input 
                    type="text" 
                    placeholder="Institution Name (e.g. University of Rwanda)" 
                    value={eduInstitution} 
                    onChange={(e) => setEduInstitution(e.target.value)} 
                    className="w-full text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                  />
                  <input 
                    type="text" 
                    placeholder="Degree/Certificate (e.g. Bachelor in CS)" 
                    value={eduDegree} 
                    onChange={(e) => setEduDegree(e.target.value)} 
                    className="w-full text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                  />
                  <input 
                    type="text" 
                    placeholder="Graduation Year (e.g. 2024)" 
                    value={eduYear} 
                    onChange={(e) => setEduYear(e.target.value)} 
                    className="w-full text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddEducation}
                    className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Education Background
                  </button>
                </div>
              </div>

              {/* 4. Work Experience */}
              <div className="space-y-3.5 pt-4 border-t border-slate-100">
                <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5" />
                  4. Professional Experience ({experiences.length})
                </p>

                {experiences.length > 0 && (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {experiences.map((exp, idx) => (
                      <div key={idx} className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-bold text-slate-800">{exp.role}</p>
                          <p className="text-[10px] text-slate-500">{exp.company} • {exp.duration}</p>
                          {exp.description && <p className="text-[9px] text-slate-400 line-clamp-2">{exp.description}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveExperience(idx)}
                          className="text-rose-600 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="bg-slate-50/55 p-3 rounded-xl border border-slate-100 space-y-2">
                  <p className="text-[10px] font-bold text-slate-700">Add a Work Experience</p>
                  <input 
                    type="text" 
                    placeholder="Company name (e.g. Bank of Kigali)" 
                    value={expCompany} 
                    onChange={(e) => setExpCompany(e.target.value)} 
                    className="w-full text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                  />
                  <input 
                    type="text" 
                    placeholder="Role (e.g. Senior Software Developer)" 
                    value={expRole} 
                    onChange={(e) => setExpRole(e.target.value)} 
                    className="w-full text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                  />
                  <input 
                    type="text" 
                    placeholder="Duration (e.g. Jan 2021 - Present)" 
                    value={expDuration} 
                    onChange={(e) => setExpDuration(e.target.value)} 
                    className="w-full text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                  />
                  <textarea 
                    placeholder="Key accomplishments..." 
                    value={expDescription} 
                    onChange={(e) => setExpDescription(e.target.value)} 
                    className="w-full text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white h-12 resize-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddExperience}
                    className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Work Experience
                  </button>
                </div>
              </div>

              {/* 5. Character References (Min 3 required) */}
              <div className="space-y-3.5 pt-4 border-t border-slate-100">
                <div className="flex justify-between items-center">
                  <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    5. Character References ({references.length}/3 minimum required)
                  </p>
                  {references.length >= 3 ? (
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full">
                      ✓ Requirement Met ({references.length})
                    </span>
                  ) : (
                    <span className="text-[10px] bg-rose-100 text-rose-800 font-extrabold px-2 py-0.5 rounded-full animate-pulse">
                      Need {3 - references.length} More
                    </span>
                  )}
                </div>

                {references.length > 0 && (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {references.map((ref, idx) => (
                      <div key={ref.id || idx} className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl flex items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-800">{ref.name}</span>
                            <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-full font-semibold">
                              {ref.relationship}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500">📞 {ref.contactPhone}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveReference(idx)}
                          className="text-rose-600 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="bg-slate-50/55 p-3 rounded-xl border border-slate-100 space-y-2">
                  <p className="text-[10px] font-bold text-slate-700">Add Professional / Character Reference</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input 
                      type="text" 
                      placeholder="Full Name" 
                      value={refName} 
                      onChange={(e) => setRefName(e.target.value)} 
                      className="text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <input 
                      type="text" 
                      placeholder="Relationship (e.g. Manager, Professor)" 
                      value={refRelationship} 
                      onChange={(e) => setRefRelationship(e.target.value)} 
                      className="text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                  <input 
                    type="text" 
                    placeholder="Contact Phone Number (+250 788 000 000)" 
                    value={refPhone} 
                    onChange={(e) => setRefPhone(e.target.value)} 
                    className="w-full text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddReference}
                    className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Character Reference
                  </button>
                </div>
              </div>

              {/* 6. Document Uploads */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div>
                  <p className="text-[11px] font-black uppercase text-indigo-600 tracking-wider flex items-center gap-1 mb-1">
                    <Award className="h-3.5 w-3.5" />
                    6. Academic & Professional Certificates ({candidateCertificates.length})
                  </p>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Add one or more verified credentials. Duplicates are not allowed. Your certificates will be automatically sorted alphabetically.
                  </p>
                </div>

                {/* Certificates List */}
                {candidateCertificates.length > 0 && (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {[...candidateCertificates]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((cert, index) => {
                        const originalIndex = candidateCertificates.findIndex(c => c.id === cert.id);
                        return (
                          <div key={cert.id} className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-slate-700 leading-tight">{cert.name}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveCert(originalIndex)}
                                className="text-rose-600 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-slate-500">
                              <a 
                                href={cert.url} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="text-blue-600 hover:text-blue-700 font-bold hover:underline flex items-center gap-0.5"
                              >
                                <Eye className="h-3 w-3" /> View / Download
                              </a>
                              <span className="text-slate-300">|</span>
                              <label className="text-indigo-600 hover:text-indigo-700 cursor-pointer font-bold hover:underline flex items-center gap-0.5">
                                {uploadProgress[`cert_${cert.id}`] ? (
                                  <span className="animate-pulse font-bold">Uploading...</span>
                                ) : (
                                  <>
                                    <RefreshCw className="h-3 w-3" /> Replace
                                  </>
                                )}
                                <input 
                                  type="file" 
                                  onChange={(e) => handleReplaceCertFile(e, originalIndex)} 
                                  className="hidden" 
                                  accept="image/*,application/pdf"
                                />
                              </label>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* Interactive Add Certificate Form */}
                <div className="bg-slate-50/55 p-3 rounded-xl border border-slate-100 space-y-2">
                  <p className="text-[10px] font-bold text-slate-700">Add a Certificate</p>
                  <div>
                    <SearchableCertificateSelect
                      label="Select Certificate Degree Standard"
                      options={[...dbCertificates].sort((a, b) => a.name.localeCompare(b.name)).map(c => c.name)}
                      value={newCertInputName}
                      onChange={(val) => {
                        setNewCertInputName(val);
                        if (val !== 'Custom') {
                          setCustomCertName('');
                        }
                      }}
                      allowCustom={true}
                      customValue={customCertName}
                      onCustomChange={(customVal) => setCustomCertName(customVal)}
                      placeholder="Type or search certificate standard..."
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-semibold text-slate-500 mb-1">Upload File (PDF/Image)</label>
                    <input 
                      type="file" 
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setNewCertFile(e.target.files[0]);
                        }
                      }} 
                      className="w-full text-[10px] text-slate-600 bg-white border border-slate-200 rounded-lg px-2.5 py-1 cursor-pointer"
                      accept="image/*,application/pdf"
                    />
                    {newCertFile && (
                      <p className="text-[9px] text-emerald-600 font-medium mt-1">✓ File: {newCertFile.name}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleAddNewCertificate}
                    disabled={newCertFileUploading}
                    className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {newCertFileUploading ? (
                      <>
                        <RefreshCw className="h-3 w-3 animate-spin" />
                        Uploading Certificate...
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        Upload & Add Certificate
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-3 pt-2">
                  <p className="text-[11px] font-bold text-slate-700">Other Required Application Documents</p>

                  {/* National ID Card */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-slate-500" />
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">National ID Card</span>
                      </div>
                      {uploadProgress['idCardUrl'] ? (
                        <span className="text-[10px] text-blue-600 font-bold animate-pulse">Uploading...</span>
                      ) : profile?.idCardUrl ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-medium">Uploaded</span>
                        </div>
                      ) : (
                        <span className="text-[10px] bg-slate-200 dark:bg-slate-850 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full font-medium">Not Uploaded</span>
                      )}
                    </div>
                    {profile?.idCardUrl && !uploadProgress['idCardUrl'] && (
                      <div className="flex items-center justify-end gap-3 px-1 text-[10px]">
                        <a 
                          href={profile.idCardUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-blue-600 hover:text-blue-700 font-bold hover:underline flex items-center gap-0.5"
                        >
                          <Eye className="h-3 w-3" /> View / Download
                        </a>
                        {(profile?.idCardApproved || idCardApproved) ? (
                          <>
                            <span className="text-slate-300">|</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                              <Lock className="h-3 w-3" /> Sealed & Locked
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-slate-300">|</span>
                            <label className="text-indigo-600 hover:text-indigo-700 cursor-pointer font-bold hover:underline flex items-center gap-0.5">
                              <RefreshCw className="h-3 w-3" /> Replace
                              <input 
                                type="file" 
                                onChange={(e) => handleFileUpload(e, 'idCardUrl')} 
                                className="hidden" 
                                accept="image/*,application/pdf"
                              />
                            </label>
                            <span className="text-slate-300">|</span>
                            <button 
                              type="button" 
                              onClick={() => handleFileClear('idCardUrl')} 
                              className="text-rose-500 hover:text-rose-600 font-bold hover:underline cursor-pointer focus:outline-none flex items-center gap-0.5"
                            >
                              <Trash2 className="h-3 w-3" /> Clear
                            </button>
                          </>
                        )}
                      </div>
                    )}
                    {!profile?.idCardUrl && !uploadProgress['idCardUrl'] && (
                      <label className="block text-[10px] text-blue-600 hover:text-blue-700 cursor-pointer font-semibold text-right">
                        Choose ID File
                        <input 
                          type="file" 
                          onChange={(e) => handleFileUpload(e, 'idCardUrl')} 
                          className="hidden" 
                          accept="image/*,application/pdf"
                        />
                      </label>
                    )}
                  </div>

                  {/* Passport Size Photo */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <Camera className="h-4 w-4 text-slate-500" />
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Passport Size Photo <span className="text-rose-500">*</span></span>
                      </div>
                      {uploadProgress['passportPhotoUrl'] ? (
                        <span className="text-[10px] text-blue-600 font-bold animate-pulse">Uploading...</span>
                      ) : profile?.passportPhotoUrl ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-medium">Uploaded</span>
                        </div>
                      ) : (
                        <span className="text-[10px] bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 px-2 py-0.5 rounded-full font-medium">Mandatory</span>
                      )}
                    </div>
                    {profile?.passportPhotoUrl && !uploadProgress['passportPhotoUrl'] && (
                      <div className="flex flex-col items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100">
                        <img 
                          src={profile.passportPhotoUrl} 
                          alt="Passport Photo" 
                          className="h-20 w-20 object-cover rounded-full border border-slate-200 shadow-sm"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex items-center justify-center gap-3 text-[10px] w-full">
                          <a 
                            href={profile.passportPhotoUrl} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-blue-600 hover:text-blue-700 font-bold hover:underline flex items-center gap-0.5"
                          >
                            <Eye className="h-3 w-3" /> View Large
                          </a>
                          <span className="text-slate-300">|</span>
                          <label className="text-indigo-600 hover:text-indigo-700 cursor-pointer font-bold hover:underline flex items-center gap-0.5">
                            <RefreshCw className="h-3 w-3" /> Replace
                            <input 
                              type="file" 
                              onChange={(e) => handleFileUpload(e, 'passportPhotoUrl')} 
                              className="hidden" 
                              accept="image/*"
                            />
                          </label>
                          <span className="text-slate-300">|</span>
                          <button 
                            type="button" 
                            onClick={() => handleFileClear('passportPhotoUrl')} 
                            className="text-rose-500 hover:text-rose-600 font-bold hover:underline cursor-pointer focus:outline-none flex items-center gap-0.5"
                          >
                            <Trash2 className="h-3 w-3" /> Clear
                          </button>
                        </div>
                      </div>
                    )}
                    {!profile?.passportPhotoUrl && !uploadProgress['passportPhotoUrl'] && (
                      <label className="block text-[10px] text-blue-600 hover:text-blue-700 cursor-pointer font-semibold text-right">
                        Choose Passport Photo Image
                        <input 
                          type="file" 
                          onChange={(e) => handleFileUpload(e, 'passportPhotoUrl')} 
                          className="hidden" 
                          accept="image/*"
                        />
                      </label>
                    )}
                  </div>

                  {/* CV */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-slate-500" />
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Curriculum Vitae (CV)</span>
                      </div>
                      {uploadProgress['cvUrl'] ? (
                        <span className="text-[10px] text-blue-600 font-bold animate-pulse">Uploading...</span>
                      ) : profile?.cvUrl ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-medium">Uploaded</span>
                        </div>
                      ) : (
                        <span className="text-[10px] bg-slate-200 dark:bg-slate-850 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full font-medium">Not Uploaded</span>
                      )}
                    </div>
                    {profile?.cvUrl && !uploadProgress['cvUrl'] && (
                      <div className="flex items-center justify-end gap-3 px-1 text-[10px]">
                        <a 
                          href={profile.cvUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-blue-600 hover:text-blue-700 font-bold hover:underline flex items-center gap-0.5"
                        >
                          <Eye className="h-3 w-3" /> View / Download
                        </a>
                        <span className="text-slate-300">|</span>
                        <label className="text-indigo-600 hover:text-indigo-700 cursor-pointer font-bold hover:underline flex items-center gap-0.5">
                          <RefreshCw className="h-3 w-3" /> Replace
                          <input 
                            type="file" 
                            onChange={(e) => handleFileUpload(e, 'cvUrl')} 
                            className="hidden" 
                            accept=".pdf,.doc,.docx"
                          />
                        </label>
                        <span className="text-slate-300">|</span>
                        <button 
                          type="button" 
                          onClick={() => handleFileClear('cvUrl')} 
                          className="text-rose-500 hover:text-rose-600 font-bold hover:underline cursor-pointer focus:outline-none flex items-center gap-0.5"
                        >
                          <Trash2 className="h-3 w-3" /> Clear
                        </button>
                      </div>
                    )}
                    {!profile?.cvUrl && !uploadProgress['cvUrl'] && (
                      <label className="block text-[10px] text-blue-600 hover:text-blue-700 cursor-pointer font-semibold text-right">
                        Choose CV File
                        <input 
                          type="file" 
                          onChange={(e) => handleFileUpload(e, 'cvUrl')} 
                          className="hidden" 
                          accept=".pdf,.doc,.docx"
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* 6. Form Submission */}
              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button 
                  type="submit" 
                  disabled={isUpdatingProfile}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {isUpdatingProfile ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Saving Profile...
                    </>
                  ) : (
                    'Save & Collapse Profile'
                  )}
                </button>
                {profile?.profileComplete && (
                  <button
                    type="button"
                    onClick={() => setIsProfileFormExpanded(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
            )}
          </div>
        </div>

        {/* 2. MY APPLICATIONS TAB VIEW */}
        <div className={activeCandidateTab === 'applications' ? 'block space-y-6' : 'hidden'}>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-indigo-600" />
              Active Application Pipeline
            </h3>

            {applications.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
                <Briefcase className="h-10 w-10 text-slate-300 mx-auto" />
                <div>
                  <p className="text-sm font-bold text-slate-700">No active applications found</p>
                  <p className="text-xs text-slate-500 mt-0.5">Explore available vacancies to apply and trigger your recruitment pipeline.</p>
                </div>
                <button
                  onClick={() => setActiveCandidateTab('vacancies')}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-5 rounded-xl transition-colors cursor-pointer shadow-sm inline-flex items-center gap-1.5"
                >
                  <Briefcase className="h-4 w-4" />
                  Browse Available Vacancies
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {applications.map((app) => {
                  const job = jobs.find(j => j.id === app.jobId);

                  const approvedTime = job?.deletionApprovedAt ? new Date(job.deletionApprovedAt).getTime() : (app.jobDeletedAt ? new Date(app.jobDeletedAt).getTime() : 0);
                  const expiresTime = approvedTime > 0 ? approvedTime + (5 * 24 * 60 * 60 * 1000) : (job?.deletionExpiresAt ? new Date(job.deletionExpiresAt).getTime() : (app.jobDeletionExpiresAt ? new Date(app.jobDeletionExpiresAt).getTime() : 0));
                  const now = Date.now();
                  const isDeletedJob = job?.status === 'deleted' || app.jobDeleted || Boolean(approvedTime);
                  const isExpired = isDeletedJob && expiresTime > 0 && now > expiresTime;

                  if (isExpired) return null;

                  return (
                    <div key={app.id} className="border border-slate-100 rounded-xl p-5 hover:border-slate-200 transition-colors">
                      {isDeletedJob && (
                        <div className="bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-300 dark:border-rose-900/60 p-4 rounded-xl space-y-2 mb-4">
                          <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 font-extrabold text-xs">
                            <AlertOctagon className="h-4 w-4 text-rose-600 animate-pulse shrink-0" />
                            <span>NOTICE: Vacancy Cancelled & Deleted by Employer</span>
                          </div>
                          <p className="text-xs text-rose-700 dark:text-rose-300">
                            The position <strong>"{job?.title || app.jobTitle || 'Applied Position'}"</strong> was officially approved for vacancy deletion by the employer. An automated notification email was dispatched to your address.
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-rose-600 dark:text-rose-400 font-mono pt-1.5 border-t border-rose-200 dark:border-rose-900/40">
                            <span>Retention Notice Window: Active ({Math.max(1, Math.ceil((expiresTime - now) / (1000 * 60 * 60 * 24)))} day(s) remaining)</span>
                            <span>Auto-purge date: {expiresTime > 0 ? new Date(expiresTime).toLocaleDateString() : '5 days'}</span>
                          </div>
                        </div>
                      )}

                      <div className="flex justify-between items-start gap-4 mb-4">
                        <div>
                          <h4 className="font-bold text-slate-800 text-base">{job?.title || "Role"}</h4>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="text-[10px] font-extrabold uppercase bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded">
                              {job?.employmentType || 'Under-Contract'}
                            </span>
                            <p className="text-xs text-slate-500 font-medium">{job?.companyName || "Organization"}</p>
                          </div>
                        </div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase ${
                          app.stage === 'rejected' ? 'bg-rose-100 text-rose-800' :
                          app.stage === 'onboarding' ? 'bg-emerald-100 text-emerald-800' :
                          'bg-indigo-100 text-indigo-800'
                        }`}>
                          Stage: {app.stage}
                        </span>
                      </div>

                      {/* Stage progress timeline visual with Reached Markers */}
                      <div className="bg-slate-50/80 dark:bg-slate-900/50 p-3 rounded-2xl border border-slate-200/60 dark:border-slate-800 mb-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Applicant Stage Progression:
                          </p>
                          <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-md">
                            Current: {app.stage === 'rejected' ? 'Rejected / Blocked' : app.stage}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-thin">
                          {(() => {
                            const stagesList = ['applied', 'psychometric', 'shortlisted', 'waiting_list', 'interview', 'offer', 'onboarding'];
                            const reachedStages = new Set<string>(['applied']);
                            
                            if (app.stageHistory && Array.isArray(app.stageHistory)) {
                              app.stageHistory.forEach(h => {
                                if (h.stage) reachedStages.add(h.stage);
                              });
                            }
                            if (app.psychometricCompletedAt || app.psychometricScore !== undefined || app.psychometricPassed !== undefined) {
                              reachedStages.add('psychometric');
                            }
                            if (['shortlisted', 'exam', 'waiting_list', 'interview', 'offer', 'onboarding'].includes(app.stage)) {
                              reachedStages.add('psychometric');
                              reachedStages.add('shortlisted');
                            }
                            if (app.stage === 'waiting_list') reachedStages.add('waiting_list');
                            if (['interview', 'offer', 'onboarding'].includes(app.stage)) reachedStages.add('interview');
                            if (['offer', 'onboarding'].includes(app.stage)) reachedStages.add('offer');
                            if (app.stage === 'onboarding') reachedStages.add('onboarding');

                            let currentEffectiveStage = app.stage;
                            if (currentEffectiveStage === 'exam') currentEffectiveStage = 'shortlisted';

                            return stagesList.map((stg, idx) => {
                              const hasReached = reachedStages.has(stg);
                              const isCurrent = currentEffectiveStage === stg && app.stage !== 'rejected';
                              const isPastReached = hasReached && !isCurrent;

                              return (
                                <React.Fragment key={stg}>
                                  {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-300 dark:text-slate-700 shrink-0" />}
                                  <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl shrink-0 transition-all border ${
                                    isCurrent 
                                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm font-bold ring-2 ring-indigo-200 dark:ring-indigo-900' 
                                      : isPastReached
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50'
                                      : 'bg-white dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800'
                                  }`}>
                                    <div className={`h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 ${
                                      isCurrent ? 'bg-white text-indigo-700' :
                                      isPastReached ? 'bg-emerald-600 text-white' :
                                      'bg-slate-200 dark:bg-slate-800 text-slate-500'
                                    }`}>
                                      {isPastReached ? '✓' : idx + 1}
                                    </div>
                                    <span className="text-[11px] capitalize whitespace-nowrap">
                                      {stg.replace('_', ' ')}
                                    </span>
                                    {isPastReached && (
                                      <span className="text-[8px] font-bold uppercase tracking-wider bg-emerald-200/70 dark:bg-emerald-900/70 text-emerald-900 dark:text-emerald-200 px-1 rounded">
                                        Reached
                                      </span>
                                    )}
                                  </div>
                                </React.Fragment>
                              );
                            });
                          })()}
                        </div>
                      </div>

                      {/* Interaction buttons depending on Stage */}
                      <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                        {app.stage === 'applied' && (
                          <div className="flex justify-between items-center text-xs text-slate-600">
                            <span>⏳ Your application is pending initial recruiter screening.</span>
                            <span className="text-slate-400">No action needed</span>
                          </div>
                        )}

                        {app.stage === 'psychometric' && job && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-bold text-slate-800">Proctored Psychometric Test Required</p>
                              <p className="text-xs text-slate-500">
                                Includes: {job.psychometricConfig?.categories?.join(', ') || 'All categories'}. default score to pass: {job.psychometricConfig?.passScore || 60}%.
                              </p>
                            </div>
                            <button 
                              onClick={() => enterPreCheck(job, app)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 self-start sm:self-center transition-colors cursor-pointer"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              Start Assessment
                            </button>
                          </div>
                        )}

                        {(app.stage === 'exam' || app.stage === 'shortlisted') && job && (
                          <div className="space-y-3">
                            {job.examEndDate && job.examScheduleConfirmed && (
                              <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 rounded-xl p-4 space-y-1.5">
                                <p className="text-xs font-extrabold text-rose-700 dark:text-rose-400 uppercase tracking-wide flex items-center gap-1.5">
                                  <Clock className="h-4 w-4 text-rose-600 animate-pulse" />
                                  Strict Testing Deadline
                                </p>
                                <p className="text-xs text-slate-700 dark:text-slate-300">
                                  This examination is set to officially close on <strong className="text-rose-600 dark:text-rose-400">{job.examEndDate} at {job.examEndTime || '23:59'}</strong>. Beyond this set date and time, no candidate will be allowed to start or attend the exam.
                                </p>
                              </div>
                            )}

                            {/* Display Exam Schedule if set by recruiter */}
                            {(job.examDate || job.examVenue) && (
                              <div className="bg-blue-50 dark:bg-slate-900 border border-blue-100 dark:border-slate-800 rounded-xl p-4 space-y-2">
                                <p className="text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wide flex items-center gap-1.5">
                                  <Calendar className="h-4 w-4 text-blue-600" />
                                  Official Scheduled Exam Details
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                  {job.examDate && (
                                    <p className="text-slate-700 dark:text-slate-300">
                                      <span className="font-semibold text-slate-500">Exam Date:</span> {job.examDate} {job.examTime ? `at ${job.examTime}` : ''}
                                    </p>
                                  )}
                                  {job.examVenue && (
                                    <p className="text-slate-700 dark:text-slate-300">
                                      <span className="font-semibold text-slate-500">Venue / Location:</span> {job.examVenue}
                                    </p>
                                  )}
                                </div>
                                {job.examInstructions && (
                                  <div className="text-[11px] text-slate-600 dark:text-slate-400 border-t border-blue-100/60 dark:border-slate-800 pt-2 mt-1">
                                    <span className="font-bold text-slate-700 dark:text-slate-300">Instructions:</span> {job.examInstructions}
                                  </div>
                                )}
                              </div>
                            )}

                             {/* Dual Approval Guard for Candidate Attending Code */}
                             {(() => {
                               const activeExam = exams[job.id];
                               const isExamApproved = activeExam?.recruiterApproved === true && activeExam?.directorApproved === true;

                               return (
                                 <div className="space-y-3">
                                   {!isExamApproved && (
                                     <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl text-xs text-amber-800 dark:text-amber-300 font-medium flex items-start gap-2">
                                       <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                       <div>
                                         <p className="font-bold">Exam Pending Vetting Approval</p>
                                         <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                                           The exam suite for this position is currently under review by the Recruiter and Director. Attending code entry is disabled until the exam is officially approved. Please wait for Recruiter approval.
                                         </p>
                                       </div>
                                     </div>
                                   )}

                                   <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                     <div>
                                       <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Secure Job Exam Portal</p>
                                       <p className="text-xs text-slate-500 dark:text-slate-400">
                                         Your in-person attending code is issued by monitors at the physical testing hall once the exam is approved.
                                       </p>
                                     </div>
                                     <button 
                                       onClick={() => {
                                         if (!isExamApproved) {
                                           alert("Exam suite is pending Recruiter and Director approval. Please wait for approval before entering your attending code.");
                                           return;
                                         }
                                         setShowExamInput(showExamInput === app.id ? null : app.id);
                                       }}
                                       disabled={!isExamApproved}
                                       className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                                         isExamApproved 
                                           ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm' 
                                           : 'bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed'
                                       }`}
                                     >
                                       <Key className="h-3.5 w-3.5" />
                                       <span>{isExamApproved ? 'Enter Attending Code' : 'Awaiting Exam Approval'}</span>
                                     </button>
                                   </div>

                                   {showExamInput === app.id && isExamApproved && (
                                     <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2 mt-2">
                                       <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Enter Code (Format: HL-XXXX-XXXX)</label>
                                       <div className="flex gap-2">
                                         <input 
                                           type="text" 
                                           value={attendingCodeText}
                                           onChange={(e) => setAttendingCodeText(e.target.value.toUpperCase())}
                                           className="flex-1 text-sm font-mono tracking-wider px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl focus:outline-none"
                                           placeholder="HL-7X4K-29QD"
                                         />
                                         <button 
                                           onClick={() => handleVerifyExamCode(app, job)}
                                           className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                                         >
                                           Verify & Start
                                         </button>
                                       </div>
                                       {examError && <p className="text-xs text-rose-600">{examError}</p>}
                                       <p className="text-[10px] text-slate-400 font-mono">
                                         💡 Recruiter can generate this in the Recruiter Dashboard under "Attending Codes".
                                       </p>
                                     </div>
                                   )}
                                 </div>
                               );
                             })()}
                          </div>
                        )}

                        {app.stage === 'waiting_list' && (
                          <div className="flex flex-col gap-2 text-xs text-slate-600">
                            <div>
                              <p className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                                <Clock className="h-4 w-4 text-amber-500 animate-pulse" />
                                On Director's Waiting List
                              </p>
                              <p className="text-slate-500 mt-1">
                                You have successfully completed your technical exam with a score of <strong className="text-blue-600">{app.examScore || 0}%</strong>.
                              </p>
                              <p className="text-slate-500 mt-1">
                                Your application is now placed on our centralized organization waiting list. The Director is currently reviewing all exam results to determine the next stage assignments.
                              </p>
                            </div>
                            <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-1 rounded-lg font-bold self-start mt-1">
                              Awaiting Director Placement
                            </span>
                          </div>
                        )}

                        {app.stage === 'interview' && (
                          <div className="flex justify-between items-center text-xs text-slate-600">
                            <div>
                              <p className="font-bold text-slate-800 text-sm">🎉 Interview Pending</p>
                              <p className="text-slate-500">Passed all examinations! Recruiters will contact you for live scheduling.</p>
                            </div>
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">Passed Exam</span>
                          </div>
                        )}

                        {app.stage === 'offer' && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-bold text-slate-800">📜 Contract Offer Letter Received</p>
                              <p className="text-xs text-slate-500">Review the offer letter and provide your secure digital signature.</p>
                            </div>
                            <button 
                              onClick={() => setActiveOfferApp(app)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Sign Offer Letter
                            </button>
                          </div>
                        )}

                        {app.stage === 'onboarding' && (
                          <div className="flex justify-between items-center text-xs text-slate-600">
                            <div>
                              <p className="font-bold text-emerald-700 text-sm">✓ Welcome to the Team!</p>
                              <p className="text-slate-500">Offer signed. Your onboarding coordinator will reach out shortly.</p>
                            </div>
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">Complete</span>
                          </div>
                        )}

                        {app.stage === 'rejected' && (() => {
                          const failureTime = app.psychometricCompletedAt || app.flaggedAt || app.screenedAt || app.appliedAt || new Date().toISOString();
                          const isTwoDayActive = (new Date(failureTime).getTime() + 2 * 24 * 60 * 60 * 1000) > Date.now();
                          const isFiveDayExpired = app.appealSubmitted && app.appealStatus === 'pending' && app.appealSubmittedAt && (Date.now() - new Date(app.appealSubmittedAt).getTime() >= 5 * 24 * 60 * 60 * 1000);
                          const effectiveAppealStatus = isFiveDayExpired ? 'rejected' : (app.appealStatus || (app.appealSubmitted ? 'pending' : null));

                          return (
                            <div className="space-y-3">
                              {app.appealSubmitted ? (
                                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                                  <div className="flex justify-between items-center">
                                    <p className="text-xs font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-100">
                                      <ShieldAlert className="h-4 w-4 text-amber-500" />
                                      Official Appeal Claim
                                    </p>
                                    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase border ${
                                      effectiveAppealStatus === 'approved' 
                                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300' 
                                        : effectiveAppealStatus === 'rejected' || effectiveAppealStatus === 'declined' 
                                        ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300' 
                                        : 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300'
                                    }`}>
                                      {effectiveAppealStatus === 'approved' ? '✓ APPROVED' :
                                       effectiveAppealStatus === 'rejected' ? '✘ REJECTED / EXPIRED' :
                                       '⏳ UNDER 5-DAY REVIEW'}
                                    </span>
                                  </div>

                                  <div className="text-xs space-y-1.5">
                                    {effectiveAppealStatus === 'approved' ? (
                                      <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-200 dark:border-emerald-900/30 text-emerald-800 dark:text-emerald-300 space-y-2">
                                        <p className="font-semibold">
                                          ✓ Management has approved your appeal. You are authorized to retake the test. (Note: Any subsequent flag will require a new appeal approval).
                                        </p>
                                        {job && (
                                          <button
                                            onClick={() => enterPreCheck(job, app)}
                                            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                                          >
                                            <Play className="h-3.5 w-3.5 fill-current" />
                                            Retake Psychometric Assessment Now
                                          </button>
                                        )}
                                      </div>
                                    ) : effectiveAppealStatus === 'rejected' ? (
                                      <div className="bg-rose-50 dark:bg-rose-950/20 p-3 rounded-lg border border-rose-200 dark:border-rose-900/30 text-rose-800 dark:text-rose-300 space-y-2">
                                        <p className="font-semibold">
                                          {isFiveDayExpired 
                                            ? '✘ Appeal decision period expired: 5 consecutive days elapsed without recruiter decision. Deemed officially rejected. Retake is permanently blocked.' 
                                            : '✘ Appeal claim reviewed and rejected by management. Retake is permanently locked.'}
                                        </p>
                                        <button
                                          disabled
                                          className="w-full py-2 bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl text-xs font-bold cursor-not-allowed flex items-center justify-center gap-1.5"
                                        >
                                          🔒 Retake Permanently Blocked
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="bg-amber-50/70 dark:bg-amber-950/20 p-3 rounded-lg border border-amber-200/70 dark:border-amber-900/30 space-y-2">
                                        <p className="text-amber-800 dark:text-amber-300">
                                          Your appeal is awaiting recruiter/director decision. If no decision is reached within 5 consecutive days, it will automatically transition to rejected.
                                        </p>
                                        {app.appealSubmittedAt && (
                                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-1 border-t border-amber-200/50">
                                            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">5-Day Decision Timer:</span>
                                            <FiveDayAppealReviewCountdown appealSubmittedAt={app.appealSubmittedAt} />
                                          </div>
                                        )}
                                        <button
                                          disabled
                                          className="w-full py-2 bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl text-xs font-bold cursor-not-allowed flex items-center justify-center gap-1.5"
                                        >
                                          🔒 Retake Disabled (Awaiting Appeal Decision)
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {/* Incident Telemetry & Marks Record Inspector */}
                                  <AppealIncidentInspector 
                                    incidentData={app.incidentData} 
                                    candidateName={app.candidateName} 
                                  />
                                </div>
                              ) : (
                                <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 rounded-xl p-4 space-y-3">
                                  <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                      <p className="text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                                        <XCircle className="h-4 w-4 shrink-0" />
                                        {app.isScreenedOut 
                                          ? 'Screened Out: Criteria Not Met' 
                                          : 'Assessment Not Passed / Flagged'}
                                      </p>
                                      <p className="text-xs text-slate-600 dark:text-slate-400">
                                        {app.isScreenedOut
                                          ? 'Your submitted qualifications did not meet recruiter criteria.'
                                          : `Score: ${app.psychometricScore !== undefined ? `${app.psychometricScore}%` : 'N/A'} (Required: ${job?.psychometricConfig?.passScore || 60}%). Retrying is strictly disabled unless an appeal is submitted.`}
                                      </p>
                                    </div>
                                    <span className="text-[10px] bg-rose-100 text-rose-800 font-extrabold px-2 py-0.5 rounded border border-rose-200 uppercase">
                                      Failed / Blocked
                                    </span>
                                  </div>

                                  {/* 2-Day Appeal Submission Window */}
                                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-rose-150 dark:border-slate-800 space-y-2">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                      <div className="space-y-0.5">
                                        <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                                          2-Day Appeal Submission Window:
                                        </p>
                                        <TwoDayAppealCountdown baseTimestamp={failureTime} />
                                      </div>

                                      {isTwoDayActive ? (
                                        <button 
                                          onClick={() => {
                                            setAppealCategory(app.isScreenedOut ? 'Screening Review Claim' : 'Proctoring Disqualification Error');
                                            setActiveAppealApp(app);
                                          }}
                                          className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow-sm transition-colors cursor-pointer self-start sm:self-center"
                                        >
                                          Submit Appeal Claim
                                        </button>
                                      ) : (
                                        <span className="text-[11px] font-bold text-slate-400 italic">
                                          Appeal deadline expired
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[10px] text-slate-400 leading-tight">
                                      {isTwoDayActive 
                                        ? 'Note: You have exactly 2 days (48 hours) from test completion to file an appeal. Once submitted, management will review.' 
                                        : 'The 2-day submission window has closed. Assessment retake is permanently unavailable.'}
                                    </p>
                                  </div>

                                  {/* Disabled Retry Button */}
                                  <button
                                    disabled
                                    className="w-full py-2 bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl text-xs font-bold cursor-not-allowed flex items-center justify-center gap-1.5"
                                  >
                                    🔒 Retake Disabled (Requires Approved Appeal)
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 3. AVAILABLE VACANCIES TAB VIEW */}
        <div className={activeCandidateTab === 'vacancies' ? 'block space-y-6' : 'hidden'}>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-6">
            {!isProfileCompleteForApplication() && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-800">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">Profile & Documents Required Before Applying</p>
                    <p className="text-[11px] text-amber-700">Complete your profile details and upload your National ID, Passport Photo, and Certificates to apply.</p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveCandidateTab('profile')}
                  className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg shrink-0 cursor-pointer shadow-sm"
                >
                  Complete Profile
                </button>
              </div>
            )}

            <div>
              <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-indigo-600" />
                Vacancies in Rwanda & Global
              </h3>
              <p className="text-xs text-slate-500">
                Explore open positions matching your qualifications and apply directly.
              </p>
            </div>

            <div className="space-y-4">
              {jobs.filter(j => j.status === 'published').map((job) => {
                // Determine eligibility badge
                const reqs = (job.requiredCertificates && job.requiredCertificates.length > 0)
                  ? job.requiredCertificates
                  : (job.requiredCertificate ? job.requiredCertificate.split(', ') : []);
                const validReqs = reqs.filter(r => r && r !== "None / No Certificate Required" && r !== "None");
                const hasNoCertReq = validReqs.length === 0;

                let badgeColor = "bg-amber-50 text-amber-800 border-amber-200";
                let badgeText = "⏳ Upload Certificate";
                let badgeIcon = <Clock className="h-3.5 w-3.5" />;
                let isEligible = false;

                if (hasNoCertReq) {
                  badgeColor = "bg-emerald-50 text-emerald-800 border-emerald-200";
                  badgeText = "✅ Open Qualification";
                  badgeIcon = <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />;
                  isEligible = true;
                } else if (candidateCertificates.length > 0 || profile?.certificateName) {
                  const match = isQualified(candidateCertificates, profile?.certificateName || '', job.requiredCertificate, job.requiredCertificates);
                  if (match) {
                    badgeColor = "bg-emerald-50 text-emerald-800 border-emerald-200";
                    badgeText = "✅ Qualified";
                    badgeIcon = <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />;
                    isEligible = true;
                  } else {
                    badgeColor = "bg-rose-50 text-rose-800 border-rose-200";
                    badgeText = "❌ Not Qualified";
                    badgeIcon = <XCircle className="h-3.5 w-3.5 text-rose-600" />;
                  }
                }

                // Check if already applied
                const alreadyApplied = applications.some(app => app.jobId === job.id);

                return (
                  <div key={job.id} className="border border-slate-100 rounded-xl p-5 hover:bg-slate-50/50 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1.5">
                          <h4 className="font-bold text-slate-800 text-base">{job.title}</h4>
                          <span className="text-[10px] font-extrabold uppercase bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-0.5 rounded-lg shrink-0">
                            {job.employmentType || 'Under-Contract'}
                          </span>
                          <div className={`flex items-center gap-1 text-[11px] font-bold border px-2 py-0.5 rounded-full ${badgeColor}`}>
                            {badgeIcon}
                            <span>{badgeText}</span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mb-1.5">
                          {job.companyName} • Requires: <span className="font-bold text-slate-700">{job.requiredCertificate}</span>
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-2">{job.description}</p>
                        
                        <div className="mt-2.5 flex items-center gap-3 flex-wrap">
                          <button
                            onClick={() => setSelectedJobForModal(job)}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                          >
                            <Building2 className="h-3.5 w-3.5 text-indigo-500" />
                            <span>View Details & Profile</span>
                          </button>

                          <button
                            onClick={() => handleCopyJobLink(job)}
                            className={`text-xs font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer ${
                              copiedJobId === job.id
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border-slate-200 hover:border-indigo-200'
                            }`}
                          >
                            {copiedJobId === job.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Link Copied!</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="h-3.5 w-3.5 text-slate-500" />
                                <span>Copy Share Link</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                       <div className="shrink-0 self-end sm:self-center">
                        {alreadyApplied ? (
                          <span className="text-xs text-slate-400 font-bold bg-slate-100 px-3 py-1.5 rounded-xl block">
                            Already Applied
                          </span>
                        ) : (
                          <div className="flex flex-col items-stretch sm:items-end gap-1">
                            <button
                              onClick={() => {
                                if (!isProfileCompleteForApplication()) {
                                  setActiveCandidateTab('profile');
                                  setIsProfileFormExpanded(true);
                                } else {
                                  handleApply(job);
                                }
                              }}
                              disabled={!isEligible || !isProfileCompleteForApplication()}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                isEligible && isProfileCompleteForApplication()
                                  ? "bg-blue-600 text-white hover:bg-blue-700 shadow-sm" 
                                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
                              }`}
                              title={!isProfileCompleteForApplication() ? "You must complete your profile before applying" : "Apply to this vacancy"}
                            >
                              {!isProfileCompleteForApplication() ? "Complete Profile to Apply" : "Apply Now"}
                            </button>
                            {!isProfileCompleteForApplication() && (
                              <button
                                onClick={() => {
                                  setActiveCandidateTab('profile');
                                  setIsProfileFormExpanded(true);
                                }}
                                className="text-[10px] text-amber-600 hover:text-amber-700 font-bold text-right cursor-pointer underline"
                              >
                                ⚠️ Complete profile & uploads first
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* Institution Master Profile & Vacancy Details Modal */}
      {selectedJobForModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl scrollbar-thin">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">{selectedJobForModal.title}</h3>
                <p className="text-xs text-indigo-400 font-semibold">{selectedJobForModal.companyName}</p>
              </div>
              <button
                onClick={() => setSelectedJobForModal(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">School & Institution Master Profile Details:</p>

            <SchoolInfoSection
              company={(selectedJobForModal as any).companyInfo || { name: selectedJobForModal.companyName }}
              darkTheme={true}
            />

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs">
              <p className="font-bold text-white uppercase tracking-wider text-[10px]">Vacancy Position Description:</p>
              <p className="text-slate-300 leading-relaxed">{selectedJobForModal.description}</p>
              <div className="pt-2 border-t border-slate-850 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Required Certificate:</span>
                <span className="font-extrabold text-indigo-400">{selectedJobForModal.requiredCertificate}</span>
              </div>
            </div>

            {/* Profile Completion Guidance when incomplete */}
            {!isProfileCompleteForApplication() && (
              <div className="p-4 bg-amber-950/40 border border-amber-700/70 rounded-xl space-y-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-amber-200">Application Locked: Profile Incomplete</p>
                    <p className="text-amber-300 text-[11px] leading-relaxed">
                      Institutional policy requires all applicants to complete their profile before applying or taking psychometric assessments. You must complete all required profile details and document uploads first.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedJobForModal(null);
                    setActiveCandidateTab('profile');
                    setIsProfileFormExpanded(true);
                  }}
                  className="w-full mt-2 py-2.5 px-3 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
                >
                  <span>Complete Profile Now to Unlock Applications</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedJobForModal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
              >
                Close
              </button>
              {!applications.some(app => app.jobId === selectedJobForModal.id) && (
                <button
                  onClick={() => {
                    if (!isProfileCompleteForApplication()) {
                      setSelectedJobForModal(null);
                      setActiveCandidateTab('profile');
                      setIsProfileFormExpanded(true);
                      return;
                    }
                    const j = selectedJobForModal;
                    setSelectedJobForModal(null);
                    handleApply(j);
                  }}
                  disabled={!isProfileCompleteForApplication()}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed flex items-center gap-1.5"
                  title={!isProfileCompleteForApplication() ? "Complete profile first" : "Apply now"}
                >
                  {!isProfileCompleteForApplication() ? (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      <span>Apply Button Disabled</span>
                    </>
                  ) : (
                    <span>Proceed to Apply Now</span>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== PROCTORING EXAM OVERLAYS ===================== */}
      <AnimatePresence>
        {activeQuiz && (
          <div className={showQuizMode 
            ? "fixed inset-0 w-screen h-screen z-50 bg-white !bg-white text-slate-900 !text-slate-900 overflow-hidden flex flex-col p-0 m-0" 
            : "fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
          }>
            {/* Hidden Canvas for Offscreen Computer Vision Processing */}
            <canvas ref={hiddenCanvasRef} width="320" height="240" className="hidden" />

            {/* Loading Overlay Modal when Launching Psychometric Test */}
            {isStartingQuiz && (
              <div className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white">
                <div className="relative mb-6">
                  <div className="h-24 w-24 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
                  <ShieldAlert className="h-10 w-10 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
                </div>
                <h3 className="text-xl font-extrabold tracking-wide uppercase text-white mb-2">
                  Initializing Secure Proctor Terminal
                </h3>
                <p className="text-sm font-semibold text-indigo-300 max-w-md mb-6 animate-pulse">
                  {startingQuizStep}
                </p>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 max-w-md w-full space-y-2.5 text-left text-xs text-slate-300 shadow-xl">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Loading 50-Question Psychometric Assessment Pool</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Anti-Cheating Random Option & Sequence Encryption</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>WebAssembly MediaPipe Facial Tracker & Sound Gate</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-indigo-400 shrink-0 animate-spin" />
                    <span>Enforcing Strict Fullscreen Sandbox Lockdown</span>
                  </div>
                </div>
              </div>
            )}

            {/* Mandatory Fullscreen Re-Lock Overlay Modal */}
            {showQuizMode && !isFullscreenLocked && !isTerminated && !internetFailed && (
              <div className="fixed inset-0 z-[90] bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white">
                <AlertOctagon className="h-16 w-16 text-rose-500 mb-4 animate-bounce" />
                <h3 className="text-2xl font-black uppercase tracking-wide text-rose-400 mb-2">
                  ⚠️ MANDATORY FULLSCREEN LOCK VIOLATION
                </h3>
                <p className="text-sm text-slate-300 max-w-lg mb-6 leading-relaxed">
                  The proctored psychometric examination requires uninterrupted <strong>Full-Screen Mode</strong>. Leaving or exiting full-screen mode has been recorded as a security compliance deviation on your proctoring log.
                </p>
                <button
                  onClick={async () => {
                    try {
                      if (document.documentElement.requestFullscreen) {
                        await document.documentElement.requestFullscreen();
                        setIsFullscreenLocked(true);
                      }
                    } catch (e) {
                      setIsFullscreenLocked(true);
                    }
                  }}
                  className="px-8 py-3.5 bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-rose-900/40 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Maximize2 className="h-5 w-5" />
                  RETURN TO MANDATORY FULLSCREEN MODE NOW
                </button>
              </div>
            )}

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={showQuizMode 
                ? "w-full h-full bg-white !bg-white text-slate-900 !text-slate-900 rounded-none border-0 shadow-none flex flex-col overflow-hidden" 
                : "bg-white rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden border border-slate-200"
              }
            >
              
              {/* IF Quiz is NOT in full simulation mode, show streamlined hardware validation screen */}
              {!showQuizMode ? (
                <div className="p-5 md:p-6 space-y-4 max-h-[88vh] overflow-y-auto scrollbar-thin">
                  {/* Institutional Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20">
                        <Shield className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-extrabold text-slate-900 leading-tight">
                            Environmental Clearance & Inspection Gateway
                          </h3>
                          <span className="text-[10px] uppercase font-mono font-black bg-emerald-50 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded">
                            ISO / ETS Standards
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Standardized verification of room acoustics, camera positioning, and area clearance.
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold font-mono">
                        50 Questions • 50 Minutes
                      </span>
                    </div>
                  </div>

                  {/* Accessible 4-Step Progress Banner for Non-Technical Applicants */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {/* Step 1 */}
                      <div className={`p-2 rounded-xl border flex items-center gap-2 transition-all ${
                        cameraAccess && preCheckVision.faceDetected && !preCheckVision.faceObscured
                          ? 'bg-emerald-50/80 border-emerald-300 text-emerald-900'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}>
                        {cameraAccess && preCheckVision.faceDetected && !preCheckVision.faceObscured ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <span className="h-4 w-4 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-mono text-[10px] font-bold shrink-0">1</span>
                        )}
                        <div className="leading-tight">
                          <p className="font-extrabold text-[11px]">1. Face Centered</p>
                          <p className="text-[9px] text-slate-500">Camera & Lighting</p>
                        </div>
                      </div>

                      {/* Step 2 */}
                      <div className={`p-2 rounded-xl border flex items-center gap-2 transition-all ${
                        !preCheckVision.hasProhibitedDevice && clearedPhone && clearedSecondaryScreen && clearedEarphones && clearedDeskMaterials
                          ? 'bg-emerald-50/80 border-emerald-300 text-emerald-900'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}>
                        {!preCheckVision.hasProhibitedDevice && clearedPhone && clearedSecondaryScreen && clearedEarphones && clearedDeskMaterials ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <span className="h-4 w-4 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-mono text-[10px] font-bold shrink-0">2</span>
                        )}
                        <div className="leading-tight">
                          <p className="font-extrabold text-[11px]">2. Clear Devices</p>
                          <p className="text-[9px] text-slate-500">No Phones/Screens</p>
                        </div>
                      </div>

                      {/* Step 3 */}
                      <div className={`p-2 rounded-xl border flex items-center gap-2 transition-all ${
                        calibratedAudioProfile?.isCalibrated
                          ? 'bg-emerald-50/80 border-emerald-300 text-emerald-900'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}>
                        {calibratedAudioProfile?.isCalibrated ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <span className="h-4 w-4 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-mono text-[10px] font-bold shrink-0">3</span>
                        )}
                        <div className="leading-tight">
                          <p className="font-extrabold text-[11px]">3. Room Audio</p>
                          <p className="text-[9px] text-slate-500">Noise Calibration</p>
                        </div>
                      </div>

                      {/* Step 4 */}
                      <div className={`p-2 rounded-xl border flex items-center gap-2 transition-all ${
                        termsAccepted
                          ? 'bg-emerald-50/80 border-emerald-300 text-emerald-900'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}>
                        {termsAccepted ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <span className="h-4 w-4 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-mono text-[10px] font-bold shrink-0">4</span>
                        )}
                        <div className="leading-tight">
                          <p className="font-extrabold text-[11px]">4. Agreement</p>
                          <p className="text-[9px] text-slate-500">Ready to Enter</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2-Column Balanced Inspection Panel */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Left Column: Live Camera & Prohibited Object Scanner */}
                    <div className="space-y-3">
                      <div className="relative h-56 bg-slate-950 rounded-2xl overflow-hidden border-2 border-slate-800 flex items-center justify-center shadow-inner">
                        <video 
                          ref={videoRef} 
                          autoPlay 
                          playsInline 
                          muted 
                          className="h-full w-full object-cover scale-x-[-1]" 
                        />
                        {!streamRef.current && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-slate-400 space-y-2 bg-slate-950/95 z-10 text-center">
                            <Camera className="h-8 w-8 text-indigo-400 animate-pulse" />
                            <p className="text-xs font-bold text-white">Connecting Secure Camera Feed...</p>
                            <button onClick={startHardwareCheck} className="text-xs text-indigo-400 font-bold underline cursor-pointer">
                              Click to Enable Webcam
                            </button>
                          </div>
                        )}
                        
                        {streamRef.current && (
                          <FaceTrackerOverlay 
                            videoRef={videoRef}
                            prohibitedObjects={preCheckVision.prohibitedObjects}
                            showHUD={true}
                            onVisionUpdate={(res) => {
                              setPreCheckVision(prev => ({
                                ...prev,
                                faceDetected: res.faceDetected,
                                faceObscured: !res.faceDetected || res.isMultiFace,
                                qualityScore: res.qualityScore,
                                statusMessage: res.statusMessage
                              }));
                            }}
                          />
                        )}

                        {/* Silhouette and HUD reticle */}
                        <div className={`absolute inset-3 border-2 rounded-2xl pointer-events-none flex flex-col justify-between p-2 transition-all ${
                          preCheckVision.faceDetected && !preCheckVision.faceObscured && !preCheckVision.hasProhibitedDevice
                            ? 'border-emerald-400/80 shadow-[0_0_15px_rgba(52,211,153,0.3)]'
                            : preCheckVision.hasProhibitedDevice
                            ? 'border-rose-500 border-dashed animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.4)]'
                            : 'border-amber-400/80 border-dashed animate-pulse'
                        }`}>
                          <div className="flex justify-between items-center text-[10px] font-mono font-bold">
                            <span className={`px-2 py-0.5 rounded ${
                              preCheckVision.hasProhibitedDevice
                                ? 'bg-rose-950/90 text-rose-300 border border-rose-700'
                                : preCheckVision.faceDetected && !preCheckVision.faceObscured 
                                ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-700' 
                                : 'bg-amber-950/90 text-amber-300 border border-amber-700'
                            }`}>
                              {preCheckVision.hasProhibitedDevice 
                                ? '🚨 PROHIBITED OBJECT SEEN' 
                                : preCheckVision.faceDetected && !preCheckVision.faceObscured 
                                ? '✓ FACE POSITION VERIFIED' 
                                : '⚠️ ALIGN HEAD TO CENTER'}
                            </span>
                            <span className="text-slate-300 bg-slate-950/90 px-1.5 py-0.5 rounded text-[9px] border border-slate-800">
                              ISO 23988 SCAN
                            </span>
                          </div>

                          <div className="text-center">
                            <span className={`text-[9px] uppercase tracking-wider font-mono px-2 py-1 rounded border shadow-sm ${
                              preCheckVision.hasProhibitedDevice
                                ? 'bg-rose-950/90 text-rose-200 border-rose-700'
                                : preCheckVision.isHeadTurned 
                                ? 'bg-amber-950/90 text-amber-200 border-amber-700' 
                                : preCheckVision.faceObscured 
                                ? 'bg-amber-950/90 text-amber-200 border-amber-700' 
                                : 'bg-slate-950/90 text-emerald-300 border-emerald-800'
                            }`}>
                              {preCheckVision.hasProhibitedDevice 
                                ? `⚠️ REMOVE ${preCheckVision.prohibitedDeviceReason?.toUpperCase()} FROM DESK` 
                                : preCheckVision.isHeadTurned 
                                ? '⚠️ LOOK DIRECTLY AT SCREEN' 
                                : preCheckVision.faceObscured 
                                ? '⚠️ STEP INTO CAMERA FRAME' 
                                : '✓ POSITION CENTERED & READY'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Real-time Prohibited Object Alert Box */}
                      {preCheckVision.hasProhibitedDevice && (
                        <div className="p-3 bg-rose-50 border-2 border-rose-400 rounded-xl flex items-start gap-2.5 text-rose-900 animate-pulse text-xs">
                          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <p className="font-black text-rose-950 uppercase tracking-wide">
                              Prohibited Electronic Tool Detected in View!
                            </p>
                            <p className="text-[11px] text-rose-800 leading-snug">
                              The scanner detected <strong>{preCheckVision.prohibitedDeviceReason}</strong>. Under international testing regulations, all mobile phones, tablets, second monitors, and earphones must be cleared from the testing area before you are allowed to proceed.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* 4 Sensor Status Badges */}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2">
                          {cameraAccess ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> : <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />}
                          <div>
                            <p className="text-[10px] text-slate-400 font-semibold leading-none">Webcam Feed</p>
                            <p className="text-xs font-bold text-slate-800">{cameraAccess ? 'Active & Clear' : 'Pending'}</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2">
                          {preCheckVision.faceDetected && !preCheckVision.faceObscured ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> : <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />}
                          <div>
                            <p className="text-[10px] text-slate-400 font-semibold leading-none">Face Centering</p>
                            <p className="text-xs font-bold text-slate-800">{preCheckVision.faceDetected && !preCheckVision.faceObscured ? 'Centered' : 'Align Head'}</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2">
                          {preCheckVision.lightingQuality === 'OPTIMAL' ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> : <AlertCircle className="h-4 w-4 text-indigo-500 shrink-0" />}
                          <div>
                            <p className="text-[10px] text-slate-400 font-semibold leading-none">Room Lighting</p>
                            <p className="text-xs font-bold text-slate-800">{preCheckVision.lightingQuality === 'OPTIMAL' ? 'Optimal' : 'Good'}</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2">
                          {!preCheckVision.hasProhibitedDevice ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> : <XCircle className="h-4 w-4 text-rose-500 shrink-0" />}
                          <div>
                            <p className="text-[10px] text-slate-400 font-semibold leading-none">Object Scanner</p>
                            <p className={`text-xs font-bold ${preCheckVision.hasProhibitedDevice ? 'text-rose-600' : 'text-slate-800'}`}>
                              {preCheckVision.hasProhibitedDevice ? 'Device Present' : 'Area Clear'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Environmental Modules */}
                    <div className="space-y-3.5 flex flex-col justify-between">
                      {/* Section 1: Environmental Room Audio Calibration */}
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
                            <Mic className="h-4 w-4 text-indigo-600" />
                            Environmental Room Audio Calibration
                          </span>
                          {calibratedAudioProfile?.isCalibrated && (
                            <span className="bg-emerald-100 text-emerald-900 text-[10px] font-black px-2 py-0.5 rounded-full border border-emerald-300">
                              ✓ Calibrated
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Rooms have different noise levels (air conditioning hums, fans, street sound). Calibrating your room noise enables the proctor system to adapt to your room and measure voices accurately without false alarms.
                        </p>

                        {!calibratedAudioProfile?.isCalibrated ? (
                          <div className="space-y-2 pt-1">
                            <button
                              type="button"
                              onClick={handleCalibrateAudio}
                              disabled={isCalibratingAudio || !micAccess}
                              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
                            >
                              {isCalibratingAudio ? (
                                <>
                                  <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  <span>Measuring Room Noise... {calibrationProgress}% ({calibrationStepDb} dB)</span>
                                </>
                              ) : (
                                <>
                                  <Sliders className="h-4 w-4" />
                                  <span>Measure & Calibrate Room Sound (3.5 Seconds)</span>
                                </>
                              )}
                            </button>
                            {isCalibratingAudio && (
                              <div className="space-y-1">
                                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                  <div className="h-full bg-indigo-600 transition-all duration-100 rounded-full" style={{ width: `${calibrationProgress}%` }} />
                                </div>
                                <p className="text-[10px] text-slate-500 text-center italic">
                                  Please stay quiet for 3.5 seconds while we sample your background sound floor...
                                </p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2 text-xs">
                            <div className="flex justify-between items-center text-[11px]">
                              <span className="text-emerald-900 font-bold">
                                Noise Floor: <strong>{calibratedAudioProfile.ambientBaselineDb} dB</strong> ({calibratedAudioProfile.environmentType.replace('_', ' ')})
                              </span>
                              <span className="text-emerald-800 font-mono text-[10px]">
                                Voice Gate: {calibratedAudioProfile.calibratedVoiceThresholdDb} dB
                              </span>
                            </div>
                            <div className="flex items-center justify-between pt-1 border-t border-emerald-200/60">
                              <span className="text-[10px] text-emerald-700 font-medium">✓ Adaptive voice filter active</span>
                              <button
                                type="button"
                                onClick={handleCalibrateAudio}
                                className="text-[10px] text-indigo-700 font-bold hover:underline cursor-pointer"
                              >
                                Recalibrate Room Sound
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Section 2: Prohibited Tools & Workspace Clearance Checklist */}
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <p className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
                          <CheckSquare className="h-4 w-4 text-indigo-600" />
                          Mandatory Workspace Clearance Confirmations:
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Please verify and check each requirement below to unlock the examination:
                        </p>

                        <div className="space-y-1.5 text-xs text-slate-700 pt-1">
                          <label className="flex items-start gap-2.5 p-2 rounded-xl bg-white border border-slate-200 cursor-pointer hover:bg-slate-50/80 transition-colors">
                            <input
                              type="checkbox"
                              checked={clearedPhone}
                              onChange={(e) => setClearedPhone(e.target.checked)}
                              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                            />
                            <div className="leading-tight">
                              <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1">
                                <Smartphone className="h-3 w-3 text-slate-500" />
                                Mobile Phone Removed:
                              </span>
                              <span className="text-[11px] text-slate-600">My smartphone is powered off and placed away from the desk.</span>
                            </div>
                          </label>

                          <label className="flex items-start gap-2.5 p-2 rounded-xl bg-white border border-slate-200 cursor-pointer hover:bg-slate-50/80 transition-colors">
                            <input
                              type="checkbox"
                              checked={clearedSecondaryScreen}
                              onChange={(e) => setClearedSecondaryScreen(e.target.checked)}
                              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                            />
                            <div className="leading-tight">
                              <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1">
                                <Laptop className="h-3 w-3 text-slate-500" />
                                No Second Screen / Tablet:
                              </span>
                              <span className="text-[11px] text-slate-600">I am using a single display; no 2nd computer, monitor, or tablet is near me.</span>
                            </div>
                          </label>

                          <label className="flex items-start gap-2.5 p-2 rounded-xl bg-white border border-slate-200 cursor-pointer hover:bg-slate-50/80 transition-colors">
                            <input
                              type="checkbox"
                              checked={clearedEarphones}
                              onChange={(e) => setClearedEarphones(e.target.checked)}
                              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                            />
                            <div className="leading-tight">
                              <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1">
                                <Headphones className="h-3 w-3 text-slate-500" />
                                No Earphones or Audio Tools:
                              </span>
                              <span className="text-[11px] text-slate-600">My ears are completely uncovered; no earphones, earbuds, or headsets are worn.</span>
                            </div>
                          </label>

                          <label className="flex items-start gap-2.5 p-2 rounded-xl bg-white border border-slate-200 cursor-pointer hover:bg-slate-50/80 transition-colors">
                            <input
                              type="checkbox"
                              checked={clearedDeskMaterials}
                              onChange={(e) => setClearedDeskMaterials(e.target.checked)}
                              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                            />
                            <div className="leading-tight">
                              <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1">
                                <FileText className="h-3 w-3 text-slate-500" />
                                Clean Desk Surface:
                              </span>
                              <span className="text-[11px] text-slate-600">My desk is clear of study notes, books, cheat sheets, or unauthorized materials.</span>
                            </div>
                          </label>
                        </div>
                      </div>

                      {/* Section 3: Examination Code of Conduct & Fullscreen */}
                      <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200">
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={termsAccepted}
                            onChange={(e) => setTermsAccepted(e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                          />
                          <span className="text-[11px] text-indigo-950 font-semibold leading-relaxed">
                            I accept the International Proctoring Code of Conduct: I will keep my face centered, not speak, avoid looking away, and keep full-screen mode active throughout the 50 minutes.
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Requirements Fulfillment Barrier & Action Buttons */}
                  {(() => {
                    const isCameraReady = Boolean(cameraAccess && preCheckVision.faceDetected && !preCheckVision.faceObscured);
                    const isAreaClear = !preCheckVision.hasProhibitedDevice;
                    const isAudioCalibrated = Boolean(calibratedAudioProfile?.isCalibrated);
                    const isChecklistComplete = Boolean(clearedPhone && clearedSecondaryScreen && clearedEarphones && clearedDeskMaterials);
                    const isTermsAccepted = Boolean(termsAccepted);
                    const canProceed = isCameraReady && isAreaClear && isAudioCalibrated && isChecklistComplete && isTermsAccepted;

                    const missingRequirements: string[] = [];
                    if (!isCameraReady) missingRequirements.push('Align your head in the center of the camera circle and ensure good lighting.');
                    if (!isAreaClear) missingRequirements.push(`Remove prohibited electronic device (${preCheckVision.prohibitedDeviceReason || 'phone/tablet/screen'}) from camera view.`);
                    if (!isAudioCalibrated) missingRequirements.push('Click "Measure & Calibrate Room Sound" so the test adapts to your room acoustics.');
                    if (!isChecklistComplete) missingRequirements.push('Confirm all 4 workspace clearance checkboxes (no phone, no 2nd screen, no earphones, clean desk).');
                    if (!isTermsAccepted) missingRequirements.push('Check the International Proctoring Code of Conduct agreement.');

                    return (
                      <div className="border-t border-slate-200 pt-3.5 space-y-3">
                        {!canProceed && (
                          <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl space-y-1.5 text-xs text-amber-900">
                            <p className="font-extrabold flex items-center gap-1.5 text-amber-950">
                              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                              Requirements Remaining Before Entering ({missingRequirements.length}):
                            </p>
                            <ul className="text-[11px] space-y-0.5 pl-5 list-disc text-amber-800">
                              {missingRequirements.map((req, rIdx) => (
                                <li key={rIdx}>{req}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => { stopHardwareStream(); setActiveQuiz(null); }}
                            className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Cancel & Return Later
                          </button>

                          <button
                            type="button"
                            disabled={!canProceed}
                            onClick={() => startQuiz(activeQuiz.job, activeQuiz.application)}
                            className={`w-full sm:w-auto px-6 py-3 rounded-xl text-xs font-black tracking-wide transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer ${
                              canProceed
                                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-300 ring-2 ring-indigo-400/50'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed opacity-90 shadow-none'
                            }`}
                            title={!canProceed ? 'Fulfill all room, audio, and device requirements above to proceed' : 'Launch Examination'}
                          >
                            {canProceed ? (
                              <>
                                <Sparkles className="h-4 w-4" />
                                <span>All Requirements Fulfilled — Launch 50-Question Assessment (50 Mins)</span>
                                <ArrowRight className="h-4 w-4" />
                              </>
                            ) : (
                              <>
                                <Lock className="h-4 w-4" />
                                <span>Assessment Locked — Complete All Requirements Above</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                
                /* EXAM RUNNING MODE - High Contrast Pure White Background with Dark Text & Accessibility Scale */
                <div 
                  onCopy={(e) => { e.preventDefault(); triggerStrike("Unauthorized Copy Attempt Blocked"); }}
                  onCut={(e) => { e.preventDefault(); triggerStrike("Unauthorized Cut Attempt Blocked"); }}
                  onPaste={(e) => { e.preventDefault(); triggerStrike("Unauthorized Paste Attempt Blocked"); }}
                  onContextMenu={(e) => e.preventDefault()}
                  className="flex flex-col md:flex-row min-h-[620px] max-h-[90vh] bg-white !bg-white text-slate-900 !text-slate-900 select-none overflow-hidden"
                >
                  
                  {/* Left Side: Exam content */}
                  <div className="flex-1 flex flex-col p-6 md:p-8 bg-white !bg-white text-slate-900 !text-slate-900 overflow-y-auto">
                    
                    {/* Header with High-Contrast Layout and Accessibility Text Sizing Controls */}
                    <div className="flex flex-wrap justify-between items-center border-b-2 border-slate-200 pb-4 mb-4 shrink-0 gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-black text-base md:text-lg text-slate-900 tracking-tight">HireLink Proctored Examination</h4>
                          <span className="bg-indigo-100 text-indigo-900 border border-indigo-300 font-extrabold text-[10px] uppercase px-2 py-0.5 rounded-md">Live Portal</span>
                        </div>
                        <p className="text-xs md:text-sm text-slate-600 font-semibold mt-0.5">{activeQuiz.job.title} Psychometric Evaluation</p>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {/* Accessibility Text Size Scaler */}
                        <div className="flex items-center gap-1 bg-slate-100 border-2 border-slate-300 rounded-xl p-1 text-slate-800">
                          <span className="text-[10px] font-extrabold text-slate-600 px-1 uppercase">Font Size:</span>
                          <button
                            onClick={() => setFontSizeScale('normal')}
                            title="Normal Font Size (16px)"
                            className={`px-2 py-0.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${fontSizeScale === 'normal' ? 'bg-indigo-600 text-white shadow-xs font-black' : 'hover:bg-slate-200 text-slate-800'}`}
                          >
                            A
                          </button>
                          <button
                            onClick={() => setFontSizeScale('large')}
                            title="Large Font Size (20px)"
                            className={`px-2 py-0.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${fontSizeScale === 'large' ? 'bg-indigo-600 text-white shadow-xs' : 'hover:bg-slate-200 text-slate-800'}`}
                          >
                            A+
                          </button>
                          <button
                            onClick={() => setFontSizeScale('xlarge')}
                            title="Extra Large Font Size (24px)"
                            className={`px-2 py-0.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${fontSizeScale === 'xlarge' ? 'bg-indigo-600 text-white shadow-xs' : 'hover:bg-slate-200 text-slate-800'}`}
                          >
                            A++
                          </button>
                          <button
                            onClick={() => setFontSizeScale('ultra')}
                            title="Ultra High-Visibility Font Size (30px) for Poor Eyesight"
                            className={`px-2 py-0.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${fontSizeScale === 'ultra' ? 'bg-indigo-600 text-white shadow-xs' : 'hover:bg-slate-200 text-slate-800'}`}
                          >
                            A+++
                          </button>
                        </div>

                        <button
                          onClick={() => setShowEarlySubmitModal(true)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs md:text-sm px-3.5 py-1.5 rounded-xl border border-slate-300 font-bold transition-colors cursor-pointer"
                        >
                          Submit Early
                        </button>
                        <div className="bg-slate-100 border-2 border-slate-300 px-3.5 py-1.5 rounded-xl text-sm md:text-base font-mono font-black text-slate-900 flex items-center gap-2 shadow-xs">
                          <Clock className="h-4 w-4 text-amber-600 animate-pulse" />
                          <span>
                            {Math.floor(quizTimeLeft / 60)}:{(quizTimeLeft % 60).toString().padStart(2, '0')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Acoustic Noise Warning Banner */}
                    {audioWarningActive && !isTerminated && !internetFailed && (
                      <div className="mb-4 bg-rose-50 border-2 border-rose-500 rounded-xl p-3.5 flex items-center gap-3 text-rose-950 shadow-sm shrink-0">
                        <Volume2 className="h-5 w-5 text-rose-600 shrink-0 animate-bounce" />
                        <div className="text-xs">
                          <p className="font-black text-rose-900">⚠️ HIGH ACOUSTIC NOISE WARNING ({liveAudioDb} dB)</p>
                          <p className="text-[11px] text-rose-800 font-semibold">Elevated sound detected in your room. Psychometric assessments require a silent testing environment.</p>
                        </div>
                      </div>
                    )}

                    {/* Face Visibility Warning Banner */}
                    {faceWarningActive && !isTerminated && !internetFailed && (
                      <div className="mb-4 bg-amber-50 border-2 border-amber-500 rounded-xl p-3.5 flex items-center gap-3 text-amber-950 shadow-sm shrink-0">
                        <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                        <div className="text-xs">
                          <p className="font-black text-amber-900">⚠️ Face Missing or Low Light Warning</p>
                          <p className="text-[11px] text-amber-800 font-semibold">Please align your face directly toward your webcam. A compliance strike will register if missing for over 8s.</p>
                        </div>
                      </div>
                    )}

                    {/* Terminated View */}
                    {isTerminated ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4 bg-white text-slate-900">
                        <ShieldAlert className="h-16 w-16 text-rose-600" />
                        <h4 className="text-xl font-black text-rose-700">Lockout Triggered: Assessment Blocked</h4>
                        <p className="text-sm text-slate-700 max-w-md font-medium">
                          {terminationReason}
                        </p>
                        <p className="text-xs text-rose-900 font-bold bg-rose-50 border-2 border-rose-200 px-4 py-2 rounded-xl">
                          Security Flag Active: Every flag must wait for Directorate approval.
                        </p>
                        <button 
                          onClick={() => { stopHardwareStream(); setActiveQuiz(null); }}
                          className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-md cursor-pointer transition-colors"
                        >
                          Close Exam Terminal
                        </button>
                      </div>
                    ) : internetFailed ? (
                      /* Internet Disconnection Screen */
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4 bg-white text-slate-900">
                        <AlertTriangle className="h-16 w-16 text-amber-600" />
                        <h4 className="text-xl font-black text-amber-700">Internet Connection Dropped</h4>
                        <p className="text-sm text-slate-700 max-w-md font-medium">
                          To maintain integrity during network disconnection, this session will restart with a new randomized question pool.
                        </p>
                        <button 
                          onClick={restartQuizAfterFailure}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-md cursor-pointer"
                        >
                          <RefreshCw className="h-4 w-4" />
                          Generate New Questions & Restart
                        </button>
                      </div>
                    ) : (
                      
                      /* Question Body - High Visibility, Scaled for Low Eyesight */
                      <div className="flex-1 flex flex-col justify-between space-y-6">
                        {quizQuestions.length > 0 && (
                          <div className="space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs md:text-sm text-slate-700 font-bold">
                                  Question {currentQuestionIndex + 1} of {quizQuestions.length}
                                </span>
                                {quizQuestions[currentQuestionIndex].category && (
                                  <span className="text-xs bg-indigo-50 text-indigo-900 border border-indigo-200 px-2.5 py-0.5 rounded-md font-extrabold">
                                    {quizQuestions[currentQuestionIndex].category}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs bg-emerald-50 text-emerald-950 border border-emerald-300 px-2.5 py-0.5 rounded-full font-black">
                                Value: {quizQuestions[currentQuestionIndex].marks} Marks
                              </span>
                            </div>

                            {/* Question Text with Dynamic Font Scaling */}
                            <div className={`font-black text-slate-900 leading-relaxed tracking-tight ${
                              fontSizeScale === 'ultra' ? 'text-3xl md:text-4xl' :
                              fontSizeScale === 'xlarge' ? 'text-2xl md:text-3xl' :
                              fontSizeScale === 'large' ? 'text-xl md:text-2xl' : 'text-lg md:text-xl'
                            }`}>
                              <FormattedQuestionText text={quizQuestions[currentQuestionIndex].question} />
                            </div>

                            {/* Options List with High-Contrast White Background, Bold Dark Typography */}
                            <div className="space-y-3 pt-2">
                              {quizQuestions[currentQuestionIndex].options.map((opt: string, optIdx: number) => {
                                const qId = quizQuestions[currentQuestionIndex].id;
                                const isSelected = selectedAnswers[qId] === optIdx;
                                return (
                                  <button
                                    key={optIdx}
                                    onClick={() => setSelectedAnswers({ ...selectedAnswers, [qId]: optIdx })}
                                    className={`w-full text-left p-4 md:p-5 rounded-2xl border-2 transition-all flex items-center gap-3.5 cursor-pointer ${
                                      isSelected 
                                        ? "bg-indigo-50 border-indigo-600 text-indigo-950 font-bold ring-2 ring-indigo-500/30 shadow-sm" 
                                        : "bg-white border-slate-300 hover:border-indigo-400 hover:bg-slate-50 text-slate-900"
                                    }`}
                                  >
                                    <span className={`w-9 h-9 md:w-10 md:h-10 rounded-xl font-mono font-black text-sm md:text-base flex items-center justify-center shrink-0 border-2 ${
                                      isSelected 
                                        ? 'bg-indigo-600 text-white border-indigo-700' 
                                        : 'bg-slate-100 text-slate-900 border-slate-300'
                                    }`}>
                                      {String.fromCharCode(65 + optIdx)}
                                    </span>
                                    <span className={`flex-1 text-slate-900 ${
                                      fontSizeScale === 'ultra' ? 'text-xl md:text-2xl font-bold' :
                                      fontSizeScale === 'xlarge' ? 'text-lg md:text-xl font-bold' :
                                      fontSizeScale === 'large' ? 'text-base md:text-lg font-semibold' : 'text-sm md:text-base font-medium'
                                    }`}>
                                      <FormattedQuestionText text={opt} className="inline-block text-slate-900" />
                                    </span>
                                    {isSelected && (
                                      <CheckCircle2 className="h-6 w-6 text-indigo-600 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* 50-Question Quick Jump Navigator Strip for Low Eyesight / High Accessibility */}
                        {quizQuestions.length > 1 && (
                          <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-3.5 space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-extrabold text-slate-800 uppercase tracking-wide text-[11px]">
                                Assessment Question Map ({Object.keys(selectedAnswers).length}/{quizQuestions.length} Answered)
                              </span>
                              <div className="flex items-center gap-3 text-[10px] font-bold">
                                <span className="flex items-center gap-1 text-indigo-900">
                                  <span className="h-2.5 w-2.5 rounded-full bg-indigo-600 inline-block" /> Current
                                </span>
                                <span className="flex items-center gap-1 text-emerald-800">
                                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 inline-block" /> Answered
                                </span>
                                <span className="flex items-center gap-1 text-slate-500">
                                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300 inline-block" /> Pending
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 scrollbar-thin">
                              {quizQuestions.map((q, qIndex) => {
                                const isCurrent = qIndex === currentQuestionIndex;
                                const isAnswered = selectedAnswers[q.id] !== undefined;
                                return (
                                  <button
                                    key={q.id || qIndex}
                                    onClick={() => setCurrentQuestionIndex(qIndex)}
                                    title={`Question ${qIndex + 1}: ${isAnswered ? 'Answered' : 'Unanswered'}`}
                                    className={`w-7 h-7 md:w-8 md:h-8 rounded-lg text-[11px] md:text-xs font-black transition-all cursor-pointer flex items-center justify-center border-2 ${
                                      isCurrent 
                                        ? 'bg-indigo-600 text-white border-indigo-700 ring-2 ring-indigo-300 scale-105 z-10' 
                                        : isAnswered 
                                        ? 'bg-emerald-100 text-emerald-900 border-emerald-400 hover:bg-emerald-200' 
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                    }`}
                                  >
                                    {qIndex + 1}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Pagination buttons with Clear Contrast */}
                        <div className="flex justify-between items-center pt-6 border-t-2 border-slate-200 shrink-0">
                          <button
                            disabled={currentQuestionIndex === 0}
                            onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                            className="bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-slate-900 border border-slate-300 text-xs md:text-sm px-4 py-2 rounded-xl font-bold transition-colors cursor-pointer"
                          >
                            Previous
                          </button>

                          <button
                            onClick={() => setShowEarlySubmitModal(true)}
                            className="text-xs md:text-sm text-amber-800 hover:text-amber-900 font-extrabold underline cursor-pointer"
                          >
                            Submit Early ({Object.keys(selectedAnswers).length}/{quizQuestions.length} Answered)
                          </button>
                          
                          {currentQuestionIndex < quizQuestions.length - 1 ? (
                            <button
                              onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs md:text-sm px-5 py-2 rounded-xl font-bold shadow-sm transition-colors cursor-pointer"
                            >
                              Next Question
                            </button>
                          ) : (
                            <button
                              onClick={() => submitQuiz(false)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs md:text-sm px-6 py-2 rounded-xl font-black shadow-md transition-colors cursor-pointer"
                            >
                              Submit Assessment
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Side: Secure Proctoring Sidebar - High Contrast Light Scheme */}
                  <div className="w-full md:w-80 bg-slate-50 !bg-slate-50 border-t-2 md:border-t-0 md:border-l-2 border-slate-200 p-5 flex flex-col shrink-0 text-slate-900 !text-slate-900">
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="font-black text-xs text-indigo-900 tracking-wider uppercase flex items-center gap-1.5">
                        <ShieldAlert className="h-4 w-4 text-indigo-600" />
                        Proctoring Center
                      </h5>
                      <span className="text-[9px] font-mono bg-indigo-100 text-indigo-900 border border-indigo-300 px-2 py-0.5 rounded font-extrabold">
                        ACTIVE
                      </span>
                    </div>

                    {/* Live Camera Feed */}
                    <div className="relative h-32 w-full bg-white border-2 border-slate-300 rounded-xl overflow-hidden flex items-center justify-center mb-3 shadow-xs">
                      <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        muted 
                        className="h-full w-full object-cover scale-x-[-1]" 
                      />
                      {!streamRef.current && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-2 space-y-1 text-indigo-600 bg-white/90 z-10">
                          <Camera className="h-5 w-5 mx-auto animate-pulse" />
                          <p className="text-[10px] uppercase font-bold tracking-wider">Live Proctor Stream</p>
                          <p className="text-[9px] text-slate-500">Video Hardware Active</p>
                        </div>
                      )}
                      
                      {streamRef.current && (
                        <FaceTrackerOverlay
                          videoRef={videoRef}
                          isExamActive={showQuizMode}
                          onViolation={(reason) => triggerStrike(reason)}
                          prohibitedObjects={visionAnalysis?.prohibitedObjects}
                          showHUD={true}
                        />
                      )}
                      
                      {/* Geometric Vision Tracking Overlay Badge */}
                      <div className="absolute top-1.5 left-1.5 bg-slate-900/90 backdrop-blur-xs px-2 py-0.5 rounded border border-slate-700 text-[8px] font-mono text-emerald-400 font-bold flex items-center gap-1 shadow-xs">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                        <span>VISION: {visionAnalysis?.faceDetected ? (visionAnalysis.hasProhibitedDevice ? 'PROHIBITED DEVICE' : visionAnalysis.isHeadTurned ? `TURNED (${visionAnalysis.headTurnDirection?.toUpperCase()})` : 'CENTERED') : 'NO FACE'}</span>
                      </div>

                      <div className="absolute bottom-1 right-1 text-[8px] font-mono text-slate-100 font-bold bg-slate-900/90 px-1.5 rounded border border-slate-700">
                        720P PROCTOR
                      </div>
                    </div>

                    {/* Prohibited Device Live Warning Banner */}
                    {visionAnalysis?.hasProhibitedDevice && (
                      <div className="p-2.5 bg-rose-50 border-2 border-rose-500 rounded-xl mb-3 text-xs text-rose-950 font-bold animate-pulse flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                        <div className="leading-tight">
                          <p className="font-black text-rose-900 uppercase text-[10px]">🚨 Prohibited Device Detected</p>
                          <p className="text-[11px] text-rose-800">{visionAnalysis.prohibitedDeviceReason} seen in view! Remove from desk immediately.</p>
                        </div>
                      </div>
                    )}

                    {/* Suspicious Movement Live Warning Banner */}
                    {visionAnalysis?.movementAnalysis?.isSuspiciousDownwardGaze && (
                      <div className="p-2 bg-amber-50 border border-amber-300 rounded-xl mb-3 text-[11px] text-amber-900 font-bold flex items-center gap-1.5">
                        <Eye className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        <span>Looking down off-screen. Please look directly at the examination.</span>
                      </div>
                    )}

                    {/* Audio Decibel dB Calibrated Sensor Meter */}
                    <div className="bg-white border-2 border-slate-200 p-3 rounded-xl space-y-1.5 mb-3 shadow-xs">
                      <div className="flex justify-between items-center text-[10px] font-bold">
                        <span className="text-slate-700 flex items-center gap-1">
                          <Mic className="h-3 w-3 text-indigo-600" /> Calibrated Room Audio:
                        </span>
                        <span className={`font-mono font-bold ${liveAudioDb > (calibratedAudioProfile?.calibratedVoiceThresholdDb || 65) ? 'text-rose-600 font-extrabold animate-pulse' : 'text-slate-900'}`}>
                          {liveAudioDb} dB {liveAudioDb > (calibratedAudioProfile?.calibratedVoiceThresholdDb || 65) ? '(VOICE/SPIKE)' : ''}
                        </span>
                      </div>
                      
                      {/* dB Meter Bar */}
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-300">
                        <div 
                          className={`h-full transition-all duration-300 ${
                            liveAudioDb > (calibratedAudioProfile?.calibratedVoiceThresholdDb || 65) ? 'bg-rose-600' : liveAudioDb > ((calibratedAudioProfile?.ambientBaselineDb || 35) + 8) ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(5, (liveAudioDb / 90) * 100))}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-500 font-mono pt-0.5">
                        <span>Room Floor: {calibratedAudioProfile?.ambientBaselineDb || 32} dB</span>
                        <span>Voice Gate: {calibratedAudioProfile?.calibratedVoiceThresholdDb || 50} dB</span>
                      </div>
                    </div>

                    {/* Hardware Device Audit Badges */}
                    <div className="grid grid-cols-2 gap-2 text-[10px] mb-3">
                      <div className="bg-white p-2 rounded-xl border-2 border-slate-200 text-center shadow-xs">
                        <span className="text-slate-500 block text-[9px] uppercase font-bold">Monitors</span>
                        <span className={`font-black ${hardwareAudit?.multiMonitorDetected ? 'text-rose-600' : 'text-emerald-700'}`}>
                          {hardwareAudit?.multiMonitorDetected ? 'Dual / Multi' : '1 Display'}
                        </span>
                      </div>
                      <div className="bg-white p-2 rounded-xl border-2 border-slate-200 text-center shadow-xs">
                        <span className="text-slate-500 block text-[9px] uppercase font-bold">Hardware GPU</span>
                        <span className={`font-black ${hardwareAudit?.virtualMachineDetected ? 'text-rose-600' : 'text-emerald-700'}`}>
                          {hardwareAudit?.virtualMachineDetected ? 'VM Flagged' : 'Bare-metal'}
                        </span>
                      </div>
                    </div>

                    {/* Strikes & cheating warning dashboard */}
                    <div className="flex-1 overflow-y-auto space-y-2.5">
                      <div className="bg-white border-2 border-slate-200 p-3 rounded-xl shadow-xs space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-800">Warning Strikes:</span>
                          <span className="font-black text-sm text-amber-700">{warnings.length}/3</span>
                        </div>
                        <div className="flex gap-1.5">
                          {[1, 2, 3].map((s) => (
                            <div 
                              key={s} 
                              className={`h-2 flex-1 rounded-full ${
                                s <= warnings.length ? 'bg-rose-600 animate-pulse' : 'bg-slate-200'
                              }`} 
                            />
                          ))}
                        </div>
                      </div>

                      {/* Active Logger */}
                      <div className="space-y-1">
                        <p className="text-[10px] uppercase tracking-wider text-slate-600 font-black">Live Incident Log</p>
                        <div className="bg-white border-2 border-slate-200 rounded-xl p-2.5 h-24 overflow-y-auto text-[10px] font-mono text-slate-800 space-y-1 shadow-xs scrollbar-thin">
                          {warnings.length === 0 ? (
                            <p className="text-emerald-700 font-bold text-center py-2">✓ Lockout active. No violations.</p>
                          ) : (
                            warnings.map((w, i) => (
                              <p key={i} className="text-rose-700 font-bold leading-tight">{w}</p>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* Early Submission Confirmation Modal */}
              <AnimatePresence>
                {showEarlySubmitModal && (
                  <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-[60] flex items-center justify-center p-4">
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4"
                    >
                      <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                        <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                        <div>
                          <h4 className="text-base font-bold text-white">Confirm Early Submission</h4>
                          <p className="text-xs text-slate-400">Psychometric Assessment Early Finish</p>
                        </div>
                      </div>

                      <div className="space-y-2 text-xs text-slate-300">
                        <p>
                          You have completed <strong className="text-emerald-400">{Object.keys(selectedAnswers).length}</strong> of <strong>{quizQuestions.length}</strong> questions.
                        </p>
                        <p className="text-slate-400">
                          Remaining Time: <strong>{Math.floor(quizTimeLeft / 60)} minutes {quizTimeLeft % 60} seconds</strong>.
                        </p>
                        <p className="text-[11px] text-amber-300/90 bg-amber-950/60 p-2.5 rounded-xl border border-amber-900/60">
                          💡 Once submitted, your answers will be finalized and evaluated against the minimum passing threshold set for this position.
                        </p>
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <button
                          onClick={() => setShowEarlySubmitModal(false)}
                          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Continue Test
                        </button>
                        <button
                          onClick={() => {
                            setShowEarlySubmitModal(false);
                            submitQuiz(false);
                          }}
                          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                        >
                          Confirm Early Submission
                        </button>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===================== SIMULATED WEBHOOK EXAM PORTAL ===================== */}
      <AnimatePresence>
        {activeExamSession && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl max-w-lg w-full shadow-2xl p-6 border border-slate-200"
            >
              <div className="flex items-center gap-2 mb-4 text-blue-600">
                <Cpu className="h-6 w-6" />
                <h4 className="font-extrabold text-lg text-slate-900">Partner Exam Portal (Redirect Simulation)</h4>
              </div>

              <div className="space-y-4">
                <p className="text-xs text-slate-600">
                  You have been redirected to the organization's host site <span className="font-mono text-blue-600 font-bold">{activeExamSession.job.examSiteUrl}</span>.
                  The HireLink Proctor component is listening in the background.
                </p>

                <div className="bg-slate-50 border border-slate-150 rounded-xl p-4">
                  <p className="text-xs font-semibold text-slate-700 mb-2 uppercase tracking-wide">Secure Session Metadata</p>
                  <p className="text-xs text-slate-500 font-mono">Session ID: {activeExamSession.session.id}</p>
                  <p className="text-xs text-slate-500 font-mono">Job ID: {activeExamSession.job.id}</p>
                  <p className="text-xs text-slate-500 font-mono">Candidate ID: {profile?.name}</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Simulate Final Exam Score (%)</label>
                  <input 
                    type="number" 
                    min="0" 
                    max="100" 
                    value={examScoreSim}
                    onChange={(e) => setExamScoreSim(e.target.value)}
                    className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Pass mark requirement: {activeExamSession.job.examPassScore || 70}%.
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setActiveExamSession(null)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel Session
                  </button>
                  <button 
                    onClick={handleSimulateExamCompletion}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Submit Webhook Results
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===================== APPEAL & RE-EXAM CLAIM FORM MODAL ===================== */}
      <AnimatePresence>
        {activeAppealApp && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-lg w-full shadow-2xl p-6 border border-slate-200 space-y-4 my-8"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-extrabold text-lg text-slate-900 flex items-center gap-1.5">
                    <ShieldAlert className="h-5 w-5 text-amber-500" />
                    Submit Appeal & Re-Exam Claim
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    This official claim form will be reviewed by both the Recruiter and Organization Director for re-examination authorization.
                  </p>
                </div>
                <button
                  onClick={() => setActiveAppealApp(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handlePostAppeal} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Claim Grounds / Primary Reason</label>
                  <select
                    value={appealCategory}
                    onChange={(e) => setAppealCategory(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-white"
                    required
                  >
                    <option value="Missed Exam Deadline (Power/Network/Emergency)">Missed Exam Deadline — Power Outage / Network Drop / Local Emergency</option>
                    <option value="Technical Device Crash during Exam">Technical Device Crash / Browser Failure during Active Session</option>
                    <option value="Medical or Personal Emergency">Medical or Severe Personal Emergency</option>
                    <option value="Proctoring Disqualification Error">Unfair Anti-Cheat Disqualification / False Proctor Flag</option>
                    <option value="Physical Exam Center Interruption">Physical Exam Center / Invigilator Interruption</option>
                    <option value="Other Legitimate Claim Grounds">Other Legitimate Claim Grounds</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Detailed Claim Statement & Narrative</label>
                  <textarea 
                    value={appealClaimDetails}
                    onChange={(e) => setAppealClaimDetails(e.target.value)}
                    rows={4}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                    placeholder="Provide full narrative details regarding what happened, why you missed or were disrupted, and what remedy you are requesting from the Director..."
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Incident Date & Approx Time</label>
                    <input 
                      type="text"
                      value={appealIncidentDate}
                      onChange={(e) => setAppealIncidentDate(e.target.value)}
                      placeholder="e.g. 2026-07-23 at 18:30"
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Supporting Evidence Link (Optional)</label>
                    <input 
                      type="url"
                      value={appealEvidenceUrl}
                      onChange={(e) => setAppealEvidenceUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-[11px]">
                  <p className="font-bold mb-0.5">⚠️ Official Review Procedure</p>
                  <p>
                    If your claim is found legitimate by either the Recruiter or Director, your application stage will be restored and you will be authorized for a re-examination.
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => setActiveAppealApp(null)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-sm"
                  >
                    Submit Appeal to Director
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===================== DIGITAL CONTRACT SIGNATURE MODAL ===================== */}
      <AnimatePresence>
        {activeOfferApp && (
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl max-w-xl w-full shadow-2xl p-6 border border-slate-200"
            >
              <h4 className="font-extrabold text-lg text-slate-900 mb-2 flex items-center gap-1.5">
                <FileCheck className="h-5 w-5 text-emerald-600" />
                Review & Sign Contract Offer
              </h4>
              <p className="text-xs text-slate-500 mb-4">
                Congratulations! Kigali Tech Innovations has issued your employment offer contract.
              </p>

              <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 h-48 overflow-y-auto text-xs text-slate-600 space-y-2 mb-4 scrollbar-thin font-serif leading-relaxed">
                <p className="font-bold text-center text-slate-850">LETTER OF EMPLOYMENT AGREEMENT</p>
                <p>This document constitutes an agreement between Kigali Tech Innovations ("the Employer") and the qualified Candidate ("the Employee") on this date.</p>
                <p><strong>1. Position:</strong> You are offered the position of Software Engineer / Operations Manager as specified in your HireLink candidate profile.</p>
                <p><strong>2. Compensation:</strong> Standard competitive compensation packages, health benefits, and performance bonuses will apply.</p>
                <p><strong>3. Conduct:</strong> Employee agrees to uphold all corporate safety, intellectual property protection, and security regulations.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Draw or Type Secure Electronic Signature (Full Name)
                  </label>
                  <input 
                    type="text" 
                    value={signatureText}
                    onChange={(e) => setSignatureText(e.target.value)}
                    className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl font-serif italic tracking-wide text-indigo-700 text-lg"
                    placeholder="E.g., Eric Gakwaya"
                    required
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Your digital key: HL-BLOCK-{calculateSimpleHash(signatureText).toUpperCase()}
                  </p>
                </div>

                <div className="flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setActiveOfferApp(null)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                  <button 
                    onClick={handleSignContract}
                    disabled={!signatureText}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      signatureText 
                        ? "bg-emerald-600 text-white hover:bg-emerald-700" 
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    Complete Electronic Sign
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {actionLoading && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] z-[9999] flex flex-col items-center justify-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent bg-white/10 p-1"></div>
          <p className="text-white font-extrabold text-xs font-mono bg-slate-900/90 border border-slate-700/50 px-4 py-2 rounded-xl animate-pulse shadow-2xl">
            Processing collection updates... Please wait...
          </p>
        </div>
      )}

    </div>
  );
}
