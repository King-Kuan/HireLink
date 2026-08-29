export type UserRole = 'candidate' | 'recruiter' | 'director' | 'admin' | 'coordinator' | 'registrar' | 'examiner';

export interface MonthlyPaymentRecord {
  monthIndex: number; // 1 to 12
  monthLabel: string; // e.g. "Month 1 (Jan)", "Month 2 (Feb)"
  paid: boolean;
  paidAt?: string;
  amountRWF?: number;
}

export interface Company {
  id: string;
  name: string;
  plan: 'Free' | 'Growth' | 'Enterprise';
  billingStatus: 'Active' | 'Delinquent' | 'Cancelled';
  status?: 'active' | 'disabled' | 'pending_cancellation' | 'cancellation_approved';
  directorId: string;
  
  // Subscription & Monthly Payment Tracking (Growth Tier: 9,000 RWF/mo)
  monthlyPayments?: MonthlyPaymentRecord[];
  subscriptionStartDate?: string;
  subscriptionEndDate?: string;
  
  // Cancellation Request Workflow
  cancellationRequested?: boolean;
  cancellationReason?: string;
  cancellationRequestedAt?: string;
  cancellationApprovedByAdmin?: boolean;
  cancellationApprovedByCoordinator?: boolean;
  cancellationEffectiveDate?: string;
  coordinatorCancellationReason?: string;

  // Disabling/Suspension Details
  disableReason?: string;
  disabledAt?: string;
  disabledBy?: string;

  // Upgrade Request Workflow
  upgradeRequestedPlan?: 'Growth' | 'Enterprise' | null;
  upgradeRequestStatus?: 'pending' | 'approved' | 'rejected' | null;

  // Vacancy Posting Tracker
  vacancyCountThisYear?: number;
  lastVacancyResetYear?: number;

  // School / Institution Information Profile
  institutionType?: 'educational' | 'corporate' | 'healthcare' | 'government' | 'general';
  logoUrl?: string;
  subjects?: string; // Optional: e.g. Mathematics, Sciences, Tech, Humanities
  location?: string; // e.g., Kigali, Gasabo, Rwanda
  programs?: string[]; // e.g., ['International (IB)', 'Cambridge (CAIE)', 'Local Curriculum (REB)', 'Advanced Placement (AP)']
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  foundedYear?: string | number;
  description?: string;
}

export interface OrgUser {
  id: string;
  email: string;
  role: 'director' | 'recruiter' | 'examiner';
  name: string;
  recruiterId?: string;
  status?: string;
  companyId?: string;
}

export interface Job {
  id: string;
  companyId: string;
  title: string;
  description: string;
  slug: string;
  status: 'draft' | 'published' | 'closed' | 'deletion_requested' | 'deleted';
  requirements: string[];
  requiredCertificate: string;
  requiredCertificates?: string[];
  psychometricRequired: boolean;
  psychometricConfig: {
    distribution: 'balanced' | 'analytical' | 'intermediate' | 'contrast' | 'uniform';
    passScore: number;
    categories: string[];
  };
  examSiteUrl: string;
  examDurationMinutes: number;
  examPassScore: number;
  seoMeta: {
    title: string;
    description: string;
    keywords: string[];
  };
  deadline?: string;
  examDate?: string;
  examTime?: string;
  examEndDate?: string;
  examEndTime?: string;
  proposedExamEndDate?: string;
  proposedExamEndTime?: string;
  examScheduleConfirmed?: boolean;
  examVenue?: string;
  examInstructions?: string;
  cleaningPhaseComplete?: boolean;
  examinerId?: string;
  examinerName?: string;
  examinerEmail?: string;
  employmentType?: 'Under-Contract' | 'Substitute' | 'Longtime' | 'short-time';
  motivationLetterRecipient?: string;
  deletionRequested?: boolean;
  deletionReason?: string;
  deletionRequestedAt?: string;
  deletionRequestedBy?: string;
  deletionApprovedAt?: string;
  deletionApprovedBy?: string;
  deletionExpiresAt?: string;
  createdAt: any; // timestamp
  createdBy: string;
  companyName?: string;
}

export interface WorkExperience {
  id: string;
  company: string;
  role: string;
  duration: string;
  description: string;
}

export interface EducationBackground {
  id: string;
  institution: string;
  degree: string;
  year: string;
}

export interface CandidateCertificate {
  id: string;
  name: string;
  url: string;
  uploadedAt: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  contactPhone: string;
}

export interface CandidateReference {
  id: string;
  name: string;
  relationship: string;
  contactPhone: string;
  email?: string;
}

export interface PsychometricCategoryScore {
  category: string;
  earnedMarks: number;
  maxMarks: number;
  percentage: number;
  questionCount: number;
}

export interface Application {
  id: string;
  jobId: string;
  jobTitle?: string;
  companyId: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string;
  candidateIdCardNumber?: string;
  stage: 'applied' | 'screening' | 'psychometric' | 'exam' | 'shortlisted' | 'waiting_list' | 'interview' | 'offer' | 'onboarding' | 'rejected';
  stageHistory: {
    stage: string;
    timestamp: any;
    note: string;
  }[];
  certificateMatch: boolean;
  psychometricScore?: number;
  psychometricPassed?: boolean;
  psychometricCategoryScores?: PsychometricCategoryScore[];
  psychometricCompletedAt?: string;
  motivationLetterText?: string;
  motivationLetterUrl?: string;
  motivationLetterSubmittedAt?: string;
  motivationLetterRecipient?: string;
  examScore?: number;
  examPassed?: boolean;
  interviewFeedback?: string;
  offerLetterUrl?: string;
  offerSignedAt?: any;
  cvUrl?: string;
  idCardUrl?: string;
  idCardNumber?: string;
  certificateUrl?: string;
  passportPhotoUrl?: string;
  certificates?: CandidateCertificate[];
  idVerified?: boolean;
  idVerifiedBy?: string;
  idVerifiedAt?: any;
  screenedAt?: string;
  isScreenedOut?: boolean;
  appliedAt: any;
  // Personal details snapshot on application
  gender?: string;
  dob?: string;
  age?: number;
  maritalStatus?: string;
  hobbies?: string;
  parentsInfo?: string;
  familyMembers?: FamilyMember[];
  references?: CandidateReference[];
  bio?: string;
  experiences?: WorkExperience[];
  educations?: EducationBackground[];
  banned?: boolean;
  banReason?: string;
  isFlagged?: boolean;
  flagReason?: string;
  flaggedAt?: string;
  flaggedBy?: string;
  flagStatus?: 'flagged' | 'cleared';
  flagApprovalStatus?: 'pending_appeal' | 'appeal_submitted' | 'approved' | 'denied';
  appealApproved?: boolean;
  appealSubmitted?: boolean;
  appealId?: string;
  appealStatus?: 'pending' | 'approved' | 'rejected' | 'closed';
  appealSubmittedAt?: string;
  lastApprovedAt?: string;
  lastApprovedBy?: string;
  isStopped?: boolean;
  stoppedReason?: string | null;
  incidentData?: AppealIncidentData;
  latestTestAttempt?: AppealIncidentData;
}

export interface ExamQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number; // 0-indexed correct option
  marks: number;
  subjectCategory?: 'Physics' | 'Mathematics' | 'Chemistry' | 'Biology' | 'Language' | 'General';
}

export interface Exam {
  id: string; // exam_jobId
  jobId: string;
  questions: ExamQuestion[];
  createdAt: string;
  createdBy: string;
  
  // Dual Review & Approval Workflow
  status?: 'draft' | 'submitted_for_review' | 'approved' | 'rejected';
  submittedAt?: string;
  submittedBy?: string;
  
  recruiterApproved?: boolean;
  recruiterApprovedAt?: string;
  recruiterApprovedBy?: string;
  recruiterApprovalComment?: string;
  recruiterRejectionReason?: string;
  
  directorApproved?: boolean;
  directorApprovedAt?: string;
  directorApprovedBy?: string;
  directorApprovalComment?: string;
  directorRejectionReason?: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  idCardUrl: string;
  idCardNumber?: string;
  idCardApproved?: boolean;
  idCardApprovedAt?: string;
  certificateUrl: string;
  certificateName: string;
  cvUrl: string;
  passportPhotoUrl?: string;
  profileComplete: boolean;
  createdAt: any;
  gender?: string;
  dob?: string;
  age?: number;
  maritalStatus?: string;
  hobbies?: string;
  parentsInfo?: string;
  familyMembers?: FamilyMember[];
  references?: CandidateReference[];
  bio?: string;
  experiences?: WorkExperience[];
  educations?: EducationBackground[];
  certificates?: CandidateCertificate[];
  languages?: string[];
  banned?: boolean;
  banReason?: string;
}

export interface PsychometricQuestion {
  id: string;
  category: string;
  difficulty: 1 | 2 | 3;
  question: string;
  options: string[];
  correctAnswer: number;
  marks: number;
  scoringType?: 'cognitive' | 'likert_standard' | 'likert_reverse' | 'weighted';
  isReverseScored?: boolean;
  optionScores?: number[];
}

export interface PsychometricTest {
  id: string;
  name: string;
  description: string;
  jobId: string;
  distribution: string;
  passScore: number;
  categories: string[];
  questions: PsychometricQuestion[];
  createdAt: any;
  createdBy: string;
}

export interface PsychometricAttempt {
  id: string;
  applicationId: string;
  candidateId: string;
  testId: string;
  answers: {
    questionId: string;
    selectedOption: number;
    isCorrect: boolean;
    marks: number;
  }[];
  score: number;
  passed: boolean;
  terminated: boolean;
  terminationReason?: string;
  startedAt: any;
  submittedAt?: any;
  internetDropped?: boolean;
  restartedWithNewQuestions?: boolean;
}

export interface GlobalQuestion {
  id: string;
  category: string;
  difficulty: 1 | 2 | 3;
  question: string;
  options: string[];
  correctAnswer: number;
  marks: number;
  duplicateCheckHash: string;
  createdAt: any;
  createdBy: string;
  timesUsed?: number;
  scoringType?: 'cognitive' | 'likert_standard' | 'likert_reverse' | 'weighted';
  isReverseScored?: boolean;
  optionScores?: number[];
}

export interface AttendingCode {
  id: string;
  examId: string;
  applicationId: string;
  code: string;
  generatedBy: string;
  deliveredInPerson: boolean;
  deliveredAt: any;
  used: boolean;
  usedAt?: any;
  expiresAt: any;
}

export interface ExamSession {
  id: string;
  attendingCodeId: string;
  applicationId: string;
  candidateId: string;
  examId: string;
  startedAt: any;
  submittedAt?: any;
  score?: number;
  passed?: boolean;
  terminated: boolean;
  terminationReason?: string;
  internetDropped?: boolean;
  restartedWithNewQuestions?: boolean;
}

export interface ProctoringEvent {
  id: string;
  sessionId: string;
  candidateId?: string;
  candidateName?: string;
  candidateEmail?: string;
  jobId?: string;
  jobTitle?: string;
  companyId?: string;
  type: 'minor' | 'major';
  category: string;
  timestamp: any;
  warningCount?: number;
  snapshotUrl?: string;
  videoClipUrl?: string;
  mediaType?: 'image' | 'video' | 'both';
  autoDeleteAt?: string;
  examEnvironmentMode?: 'psychometric_remote' | 'technical_hall';
  note: string;
  details?: string;
}

export interface QuestionResultRecord {
  questionId: string;
  questionText: string;
  category?: string;
  options?: string[];
  selectedOption?: number | string;
  selectedOptionText?: string;
  selectedAnswer?: string;
  correctAnswer?: number | string;
  correctAnswerText?: string;
  isCorrect: boolean;
  marksEarned?: number;
  marksPossible?: number;
  maxMarks?: number;
  scoreRatio?: number;
  scoreTierLabel?: string;
}

export interface ProctorIncidentSignal {
  id?: string;
  timestamp?: string;
  category?: string;
  warningNote?: string;
  type?: string;
  signalType?: 'tab_switch' | 'face_missing' | 'multi_face' | 'audio_spike' | 'copy_paste' | 'window_blur' | 'fullscreen_exit' | 'hardware_tamper' | 'general' | string;
  severity?: 'warning' | 'strike' | 'critical' | string;
  warningCount?: number;
  message?: string;
  evidenceSnapshotUrl?: string;
  snapshotUrl?: string;
  details?: string;
}

export interface AppealIncidentData {
  testType?: 'screening' | 'psychometric' | 'exam' | string;
  score?: number;
  passScoreRequired?: number;
  passed?: boolean;
  disqualified?: boolean;
  disqualificationReason?: string;
  totalMarksEarned?: number;
  totalMarksPossible?: number;
  questionsTotal?: number;
  questionsCorrect?: number;
  questionsWrong?: number;
  questionsBreakdown?: QuestionResultRecord[];
  signalsTriggered?: ProctorIncidentSignal[];
  warningsCount?: number;
  terminated?: boolean;
  terminationReason?: string;
  screenedOutReason?: string;
  timestamp?: string;
}

export interface Appeal {
  id: string;
  applicationId: string;
  candidateId: string;
  candidateName?: string;
  candidateEmail?: string;
  jobId?: string;
  jobTitle?: string;
  companyId?: string;
  companyName?: string;
  relatedTestType: 'screening' | 'psychometric' | 'exam';
  claimCategory?: string;
  claimReason?: string;
  evidenceUrl?: string;
  incidentDate?: string;
  submittedAt: any;
  appealDeadline: any;
  status: 'pending' | 'approved' | 'rejected' | 'closed';
  reason: string;
  adminNotes?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  incidentData?: AppealIncidentData;
}

export interface UpgradeRequest {
  id: string;
  companyId: string;
  companyName: string;
  currentPlan: 'Free' | 'Growth' | 'Enterprise';
  targetPlan: 'Free' | 'Growth' | 'Enterprise';
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  directorId: string;
  directorName: string;
  directorEmail: string;
  contactPhone: string;
  notes?: string;
  resolvedAt?: string;
}

export interface AllowedCertificate {
  id: string;
  name: string;
  category: 'Academic' | 'Professional' | 'Technical' | 'Other';
  issuer: string;
  status: 'active' | 'deprecated';
  description: string;
  createdAt: string;
}
