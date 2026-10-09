import React, { useState, useEffect } from 'react';
import SchoolInfoSection from './SchoolInfoSection';
import HireLinkLogo from './HireLinkLogo';
import { 
  collection, 
  getDocs, 
  doc, 
  getDoc, 
  setDoc, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../firebase';
import { Job, Application, Candidate } from '../types';
import SearchableCertificateSelect from './SearchableCertificateSelect';
import ShareModal from './ShareModal';
import { buildVacancyShareUrl, parseVacancyDeepLink } from '../utils/shareUtils';
import { validateCandidateProfile } from '../utils/candidateProfileValidation';
import { 
  Briefcase, 
  Search, 
  Filter, 
  Award, 
  ShieldCheck, 
  CheckCircle, 
  AlertTriangle, 
  ArrowRight, 
  Building2, 
  Clock, 
  Sparkles, 
  FileText, 
  Lock, 
  X,
  HelpCircle,
  GraduationCap,
  ListRestart,
  Share2,
  Check,
  Eye,
  ExternalLink,
  Copy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { JobRoleCartoonGraphic, HeroCartoonScene } from './HomePanelCartoonAnimations';

function fallbackCopyText(text: string) {
  try {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.top = "-9999px";
    textArea.style.left = "-9999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
  } catch (e) {
    console.error("Fallback clipboard copy failed:", e);
  }
}

interface HomePanelProps {
  currentUser: any | null;
  onNavigateToAuth: (mode: 'login' | 'register') => void;
  onNavigateToDashboard: () => void;
  theme: 'light' | 'dark';
}

function DeadlineCountdown({ deadlineStr }: { deadlineStr: string }) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    expired: boolean;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: false });

  useEffect(() => {
    const calculateTime = () => {
      const difference = +new Date(deadlineStr) - +new Date();
      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
        return;
      }

      setTimeLeft({
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
        expired: false
      });
    };

    calculateTime();
    const timer = setInterval(calculateTime, 1000);
    return () => clearInterval(timer);
  }, [deadlineStr]);

  if (timeLeft.expired) {
    return <span className="text-rose-600 font-extrabold text-[10px]">EXPIRED ({new Date(deadlineStr).toLocaleDateString()})</span>;
  }

  return (
    <div className="flex flex-col space-y-0.5">
      <span className="text-slate-700 dark:text-slate-300 font-bold">{new Date(deadlineStr).toLocaleDateString()}</span>
      <span className="text-rose-500 font-bold font-mono text-[9px] uppercase tracking-wider animate-pulse flex items-center gap-1">
        <Clock className="h-3 w-3 shrink-0" />
        <span>{timeLeft.days}d {timeLeft.hours}h {timeLeft.minutes}m {timeLeft.seconds}s left</span>
      </span>
    </div>
  );
}

export default function HomePanel({ 
  currentUser, 
  onNavigateToAuth, 
  onNavigateToDashboard,
  theme 
}: HomePanelProps) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filtering & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCertificate, setSelectedCertificate] = useState('all');
  const [proctorRequiredFilter, setProctorRequiredFilter] = useState('all');
  const [institutionCategoryFilter, setInstitutionCategoryFilter] = useState('all');

  // Application Modal States
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [sharingJob, setSharingJob] = useState<Job | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<Candidate | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applicationSuccess, setApplicationSuccess] = useState(false);
  const [hasAlreadyApplied, setHasAlreadyApplied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);

  // Direct share link handler that copies the link to the clipboard with clean short URL displaying the vacancy name
  const handleCopyJobLink = (job: Job, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const shareUrl = buildVacancyShareUrl(job);

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        setCopiedJobId(job.id);
        setTimeout(() => setCopiedJobId(null), 3000);
      }).catch(() => {
        fallbackCopyText(shareUrl);
        setCopiedJobId(job.id);
        setTimeout(() => setCopiedJobId(null), 3000);
      });
    } else {
      fallbackCopyText(shareUrl);
      setCopiedJobId(job.id);
      setTimeout(() => setCopiedJobId(null), 3000);
    }
  };

  // 1. Fetch public jobs
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const companiesSnap = await getDocs(collection(db, 'companies'));
        const allJobs: Job[] = [];
        
        for (const compDoc of companiesSnap.docs) {
          const compData = compDoc.data();

          // Rule: If an institution is canceled or disabled, all of its vacancies/data are hidden from public view
          if (compData.status === 'disabled' || compData.status === 'cancelled' || compData.billingStatus === 'Cancelled') {
            continue;
          }

          const jobsSnap = await getDocs(collection(db, 'companies', compDoc.id, 'jobs'));
          
          jobsSnap.docs.forEach(jDoc => {
            const jData = jDoc.data() as Job;
            // Only list published jobs
            if (jData.status === 'published') {
              jData.id = jDoc.id;
              jData.companyId = compDoc.id;
              jData.companyName = compData.name;
              // Add custom billing tier category for filtering
              (jData as any).companyCategory = compData.plan || 'Free';
              (jData as any).companyInfo = {
                id: compDoc.id,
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
              allJobs.push(jData);
            }
          });
        }
        setJobs(allJobs);
      } catch (err) {
        console.error("Error fetching jobs for public directory:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  // 2. Deep-linking support: When a shared link is opened, automatically open the See More details view
  useEffect(() => {
    if (typeof window !== 'undefined' && jobs.length > 0) {
      const { jobId, slug } = parseVacancyDeepLink(window.location.search);
      if (jobId) {
        const matched = jobs.find(j => j.id === jobId);
        if (matched) {
          handleOpenVacancyDetails(matched);
        }
      } else if (slug) {
        const normalizedSlug = slug.toLowerCase().replace(/[-_]+/g, ' ').trim();
        const matched = jobs.find(j => j.title.toLowerCase().includes(normalizedSlug) || normalizedSlug.includes(j.title.toLowerCase()));
        if (matched) {
          handleOpenVacancyDetails(matched);
        }
      }
    }
  }, [jobs]);

  // 3. Open vacancy details modal (See More)
  const handleOpenVacancyDetails = async (job: Job) => {
    setSelectedJob(job);
    setApplicationSuccess(false);
    setErrorMessage('');
    setHasAlreadyApplied(false);

    if (!currentUser) {
      return;
    }

    if (currentUser.role !== 'candidate') {
      return;
    }

    setLoadingProfile(true);
    try {
      // Fetch Candidate profile
      const candDoc = await getDoc(doc(db, 'candidates', currentUser.uid));
      if (candDoc.exists()) {
        const candData = candDoc.data() as Candidate;
        setCandidateProfile(candData);
      }

      // Check if already applied
      const appRef = doc(db, 'companies', job.companyId, 'jobs', job.id, 'applications', `app_${currentUser.uid}`);
      const appSnap = await getDoc(appRef);
      
      // Also query by candidateId as fallback
      const appsCol = collection(db, 'companies', job.companyId, 'jobs', job.id, 'applications');
      const q = query(appsCol, where('candidateId', '==', currentUser.uid));
      const qSnap = await getDocs(q);

      if (appSnap.exists() || !qSnap.empty) {
        setHasAlreadyApplied(true);
      }
    } catch (err) {
      console.error("Error checking profile or application state:", err);
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleConfirmApply = async () => {
    if (!currentUser || !selectedJob) return;
    if (selectedJob.deadline && new Date() > new Date(selectedJob.deadline)) {
      setErrorMessage('The application deadline has passed for this vacancy. Applications are closed.');
      return;
    }

    // Strict Institutional Verification: Profile MUST be 100% complete before applying!
    const profileValidation = validateCandidateProfile(candidateProfile);
    if (!profileValidation.isComplete) {
      setErrorMessage(`Application Blocked: Your profile is incomplete (${profileValidation.missingCount} mandatory items missing). Complete your profile first.`);
      return;
    }

    setApplying(true);
    setErrorMessage('');

    try {
      const docId = `app_${Date.now()}`;
      const candidateCert = candidateProfile?.certificateName || '';
      
      // Qualification logic supporting multiple accepted certificates
      const reqList = selectedJob.requiredCertificates && selectedJob.requiredCertificates.length > 0
        ? selectedJob.requiredCertificates
        : (selectedJob.requiredCertificate ? selectedJob.requiredCertificate.split(', ') : []);

      const validReqs = reqList.filter(r => r && r !== "None / No Certificate Required" && r !== "None");
      const hasMatch = validReqs.length === 0 || validReqs.some(r => r.toLowerCase().trim() === candidateCert.toLowerCase().trim());
      
      const newApp: Application = {
        id: docId,
        jobId: selectedJob.id,
        jobTitle: selectedJob.title,
        companyId: selectedJob.companyId,
        candidateId: currentUser.uid,
        candidateName: currentUser.name || candidateProfile?.name || '',
        candidateEmail: currentUser.email || candidateProfile?.email || '',
        candidatePhone: candidateProfile?.phone || '',
        candidateIdCardNumber: candidateProfile?.idCardNumber || '',
        idCardNumber: candidateProfile?.idCardNumber || '',
        stage: 'psychometric', // Mandatory: No application is submitted to recruiters before completing psychometric test!
        stageHistory: [
          {
            stage: 'applied',
            timestamp: new Date().toISOString(),
            note: "Application initiated via HireLink public directory. Candidate must complete mandatory psychometric test."
          },
          {
            stage: 'psychometric',
            timestamp: new Date().toISOString(),
            note: "Placed in psychometric assessment stage. Application will only be delivered to recruiter after passing test."
          }
        ],
        certificateMatch: hasMatch,
        cvUrl: candidateProfile?.cvUrl || '',
        idCardUrl: candidateProfile?.idCardUrl || '',
        passportPhotoUrl: candidateProfile?.passportPhotoUrl || '',
        certificateUrl: candidateProfile?.certificateUrl || '',
        certificates: candidateProfile?.certificates || [],
        gender: candidateProfile?.gender,
        dob: candidateProfile?.dob,
        age: candidateProfile?.age,
        maritalStatus: candidateProfile?.maritalStatus,
        hobbies: candidateProfile?.hobbies,
        parentsInfo: candidateProfile?.parentsInfo,
        familyMembers: candidateProfile?.familyMembers || [],
        references: candidateProfile?.references || [],
        bio: candidateProfile?.bio,
        experiences: candidateProfile?.experiences || [],
        educations: candidateProfile?.educations || [],
        appliedAt: new Date().toISOString()
      };

      // Save application in psychometric stage (invisible to recruiter/director until passed)
      await setDoc(doc(db, 'companies', selectedJob.companyId, 'jobs', selectedJob.id, 'applications', docId), newApp);
      setApplicationSuccess(true);
    } catch (err: any) {
      console.error("Error submitting application:", err);
      setErrorMessage(err.message || "Failed to submit application. Please try again.");
    } finally {
      setApplying(false);
    }
  };

  // Filter logic - Expired vacancies are filtered out from the public homepage, but remain in the candidate's dashboard for application tracking
  const filteredJobs = jobs.filter(job => {
    // 0. Exclude expired vacancies from public homepage directory
    if (job.deadline && new Date() > new Date(job.deadline)) {
      return false;
    }

    const matchesSearch = 
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (job.companyName && job.companyName.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCertificate = 
      selectedCertificate === 'all' || 
      job.requiredCertificate.toLowerCase().includes(selectedCertificate.toLowerCase()) ||
      (job.requiredCertificates && job.requiredCertificates.some(c => c.toLowerCase() === selectedCertificate.toLowerCase()));

    const matchesProctor = 
      proctorRequiredFilter === 'all' || 
      (proctorRequiredFilter === 'required' && job.psychometricRequired) ||
      (proctorRequiredFilter === 'not_required' && !job.psychometricRequired);

    const matchesCategory =
      institutionCategoryFilter === 'all' ||
      (job as any).companyCategory === institutionCategoryFilter;

    return matchesSearch && matchesCertificate && matchesProctor && matchesCategory;
  });

  // Unique certificates for filter dropdown
  const uniqueCertificates: string[] = Array.from(new Set(jobs.map(j => j.requiredCertificate).filter((c): c is string => Boolean(c))));

  return (
    <div className="space-y-8" id="public_home_panel">
      
      {/* HERO HEADER WITH CARTOON ANIMATED SCENE */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 rounded-3xl p-6 sm:p-8 md:p-10 border border-indigo-500/20 shadow-2xl text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,_var(--tw-gradient-stops))] from-indigo-500/15 via-transparent to-transparent pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 relative z-10">
          
          {/* Left Text Block */}
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-indigo-500/15 border border-indigo-400/30 rounded-full text-[11px] font-black text-indigo-300 uppercase tracking-widest shadow-sm">
              <Sparkles className="h-3.5 w-3.5 animate-pulse text-indigo-400" />
              <span>Meritocratic AI & Proctored Evaluation</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight">
              Transparent, Proctored Hiring Built for Pure Merit
            </h1>
            
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
              HireLink connects top talent directly with verified vacancy opportunities. Our platform enforces skill-matched credential verification, live AI anti-cheat proctoring, and instant candidate dossier archiving — ensuring fair, transparent, and fraud-free recruitment for every candidate and organization.
            </p>

            {/* System Highlights Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
              <span className="bg-slate-800/80 border border-slate-700/80 px-2.5 py-1 rounded-lg font-semibold text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                <span>AI Anti-Cheat Telemetry</span>
              </span>
              <span className="bg-slate-800/80 border border-slate-700/80 px-2.5 py-1 rounded-lg font-semibold text-slate-200 flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>Verified Diplomas</span>
              </span>
              <span className="bg-slate-800/80 border border-slate-700/80 px-2.5 py-1 rounded-lg font-semibold text-slate-200 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span>Sealed ZIP Dossiers</span>
              </span>
            </div>

            {!currentUser && (
              <div className="pt-3 flex flex-wrap gap-3">
                <button
                  onClick={() => onNavigateToAuth('register')}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs px-5 py-3 rounded-xl transition-all shadow-lg shadow-indigo-950/40 hover:-translate-y-0.5 cursor-pointer"
                >
                  Create Candidate Account
                </button>
                <button
                  onClick={() => onNavigateToAuth('login')}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs px-5 py-3 rounded-xl transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  Sign In to Apply
                </button>
              </div>
            )}
          </div>

          {/* Right Cartoon Animated Hero Graphic */}
          <HeroCartoonScene />

        </div>
      </div>

      {/* FILTER & SEARCH PANEL */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 p-5 shadow-sm space-y-4 transition-all">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          
          {/* Text Search */}
          <div className="relative w-full lg:max-w-md">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by role, company, or tech stack..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 pl-10 pr-4 py-3 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 transition-all"
            />
          </div>

          {/* Controls dropdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full lg:w-auto">
            
            {/* Certificate filter */}
            <div className="w-full sm:w-64">
              <SearchableCertificateSelect
                options={uniqueCertificates}
                value={selectedCertificate}
                onChange={(val) => setSelectedCertificate(val)}
                allowAll={true}
                allLabel="All Certificates"
                placeholder="Filter by Certificate..."
                darkTheme={true}
              />
            </div>

            {/* Proctor required filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-850">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              <select
                value={proctorRequiredFilter}
                onChange={(e) => setProctorRequiredFilter(e.target.value)}
                className="bg-transparent border-0 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none py-1 w-full cursor-pointer"
              >
                <option value="all">All Evaluators</option>
                <option value="required">Psychometrics Required</option>
                <option value="not_required">No Psychometrics</option>
              </select>
            </div>

            {/* Institutional category filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-850">
              <Building2 className="h-4 w-4 text-blue-500 shrink-0" />
              <select
                value={institutionCategoryFilter}
                onChange={(e) => setInstitutionCategoryFilter(e.target.value)}
                className="bg-transparent border-0 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none py-1 w-full cursor-pointer"
              >
                <option value="all">All Tier Tiers</option>
                <option value="Free">Free Workspaces</option>
                <option value="Growth">Growth Institutions</option>
                <option value="Enterprise">Sovereign Enterprises</option>
              </select>
            </div>

          </div>

        </div>

        {/* Filters Summary */}
        {(searchQuery || selectedCertificate !== 'all' || proctorRequiredFilter !== 'all' || institutionCategoryFilter !== 'all') && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between text-[11px] text-slate-500">
            <span>Found <span className="font-bold text-indigo-600">{filteredJobs.length}</span> active vacancies matching filters</span>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCertificate('all');
                setProctorRequiredFilter('all');
                setInstitutionCategoryFilter('all');
              }}
              className="text-indigo-600 font-bold hover:underline cursor-pointer flex items-center gap-1"
            >
              <ListRestart className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}
      </div>

      {/* VACANCY CARDS GRID */}
      {loading ? (
        <div className="py-20 text-center space-y-4">
          <div className="h-8 w-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Loading available vacancies...</p>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-850 rounded-2xl space-y-3">
          <Briefcase className="h-10 w-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">No active vacancies found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">Try adjusting your filters or search terms to find matching active roles.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredJobs.map((job) => (
            <motion.div
              layout
              key={job.id}
              className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl p-5 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              {/* Header block */}
              <div className="space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-[9px] bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded font-black uppercase border border-slate-200 dark:border-slate-800">
                      <Building2 className="h-2.5 w-2.5 text-slate-400" />
                      {job.companyName || "Verified Partner"}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">{job.title}</h3>
                  </div>
                  
                  {/* Employment type badge */}
                  <span className="text-[9px] font-black uppercase px-2.5 py-1 rounded-lg shrink-0 border bg-indigo-50/70 text-indigo-700 border-indigo-200/50 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/50 flex items-center gap-1">
                    <Briefcase className="h-2.5 w-2.5 text-indigo-500" />
                    <span>{job.employmentType || 'Contract'}</span>
                  </span>
                </div>

                {/* Role-Specific Cartoon Illustration Banner */}
                <JobRoleCartoonGraphic jobTitle={job.title} requiredCertificate={job.requiredCertificate} />
              </div>

              {/* Minimal Bottom block: Deadline, Evaluation format & Primary CTA */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-850 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col justify-between">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Evaluation Format</p>
                    <p className="font-bold text-slate-700 dark:text-slate-200 mt-0.5 flex items-center gap-1 text-[10px]">
                      {job.psychometricRequired ? (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          <span>Proctored Psychometrics</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                          <span>Standard Examination</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col justify-between">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Application Deadline</p>
                    <div className="mt-0.5">
                      {job.deadline ? (
                        <DeadlineCountdown deadlineStr={job.deadline} />
                      ) : (
                        <span className="font-bold text-slate-400 text-[10px]">Open</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenVacancyDetails(job)}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm hover:shadow"
                  >
                    <span>See More</span>
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  
                  <button
                    onClick={(e) => handleCopyJobLink(job, e)}
                    className={`px-3.5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm border ${
                      copiedJobId === job.id
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 dark:hover:text-indigo-400 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                    title={`Copy share link for ${job.title}`}
                  >
                    {copiedJobId === job.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Share</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* VACANCY SPECIFIC SHARE MODAL */}
      {sharingJob && (
        <ShareModal
          isOpen={Boolean(sharingJob)}
          onClose={() => setSharingJob(null)}
          title={`${sharingJob.title} at ${sharingJob.companyName || 'HireLink Partner'}`}
          description={`Apply for ${sharingJob.title} requiring ${sharingJob.requiredCertificate}. Secure proctoring, transparent verification, and anti-cheat merit standard.`}
          url={buildVacancyShareUrl(sharingJob)}
        />
      )}

      {/* DETAILED CAPABILITIES & PRICING ARCHITECTURE (Non-intrusive collapsible section) */}
      <div className="bg-indigo-50 dark:bg-slate-900/40 rounded-2xl p-6 border border-indigo-100 dark:border-slate-800 space-y-4 transition-all">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-indigo-600" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">Understanding Institution Tiers & Capabilities</h4>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Sovereign hiring partners are grouped into categories governing proctoring parameters, proctor staff seats, and continuous automated facial anti-cheat indices. Active business owners can access individual pricing and billing upgrade structures from their central management panels.
        </p>
      </div>

      {/* VACANCY DETAILS & APPLICATION MODAL (SEE MORE) */}
      <AnimatePresence>
        {selectedJob && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 max-w-2xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header with System Logo & Direct Share */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <HireLinkLogo className="h-9 w-9" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">HireLink System Portal</h4>
                      <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-extrabold px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">Verified Vacancy</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Official Institutional Recruitment Portal</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => handleCopyJobLink(selectedJob, e)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
                      copiedJobId === selectedJob.id 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' 
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                    }`}
                    title="Copy Vacancy Share Link"
                  >
                    {copiedJobId === selectedJob.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setSelectedJob(null)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Vacancy Core Information (Always Visible to All Users) */}
              <div className="space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 px-2.5 py-1 rounded-lg font-black uppercase border border-slate-200 dark:border-slate-800 mb-2">
                    <Building2 className="h-3 w-3 text-indigo-500" />
                    {selectedJob.companyName || "Verified Institution"}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {selectedJob.title}
                  </h2>
                </div>

                {/* Institution Profile Section */}
                <SchoolInfoSection
                  company={(selectedJob as any).companyInfo || { name: selectedJob.companyName }}
                  darkTheme={true}
                />

                {/* Duration & Key Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-150 dark:border-slate-850">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Duration / Contract</p>
                    <p className="font-extrabold text-xs text-rose-700 dark:text-rose-400 mt-1 flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 shrink-0" />
                      <span>{selectedJob.employmentType || 'Under-Contract'}</span>
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-150 dark:border-slate-850">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Application Deadline</p>
                    <div className="mt-1">
                      {selectedJob.deadline ? (
                        <DeadlineCountdown deadlineStr={selectedJob.deadline} />
                      ) : (
                        <span className="font-bold text-xs text-slate-400">Open</span>
                      )}
                    </div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-150 dark:border-slate-850">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Evaluation Standard</p>
                    <p className="font-bold text-xs text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>{selectedJob.psychometricRequired ? 'Proctored + Exam' : 'Proctored Exam'}</span>
                    </p>
                  </div>
                </div>

                {/* Position Full Description */}
                <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-2">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Position Overview & Responsibilities:</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {selectedJob.description}
                  </p>
                </div>

                {/* Academic & Examination Criteria */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Required Certificate / Degree:</p>
                    <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 shrink-0" />
                      <span>{selectedJob.requiredCertificate}</span>
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Exam & Proctoring Standard:</p>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-emerald-500 shrink-0" />
                      <span>Exam Pass Mark: {selectedJob.examPassScore || 70}%</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Gated Action & Application Section */}
              {!currentUser ? (
                // 1. Not signed in: Prompt to Sign In or Register to apply and see further info
                <div className="p-5 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 space-y-3 text-center">
                  <div className="h-10 w-10 bg-white dark:bg-slate-850 rounded-full flex items-center justify-center mx-auto border border-indigo-200 dark:border-indigo-800 shadow-xs">
                    <Lock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Sign in for Further Information & To Apply</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                      You can review all public vacancy details above. Sign in or register as a candidate to verify your credentials and submit your application.
                    </p>
                  </div>
                  <div className="flex gap-3 justify-center pt-2">
                    <button
                      onClick={() => {
                        setSelectedJob(null);
                        onNavigateToAuth('login');
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs px-6 py-2.5 rounded-xl cursor-pointer shadow-sm transition-all"
                    >
                      Sign In to Apply
                    </button>
                    <button
                      onClick={() => {
                        setSelectedJob(null);
                        onNavigateToAuth('register');
                      }}
                      className="bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-all"
                    >
                      Register as Candidate
                    </button>
                  </div>
                </div>
              ) : currentUser.role !== 'candidate' ? (
                // 2. Logged in as Staff/Business
                <div className="p-4 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl flex items-start gap-3 text-xs">
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-amber-900 dark:text-amber-300">Staff Account Notice</p>
                    <p className="text-amber-800 dark:text-amber-400 leading-relaxed">
                      You are signed in under an institutional <span className="font-black uppercase">{currentUser.role}</span> account. Only candidate accounts can submit job applications.
                    </p>
                  </div>
                </div>
              ) : hasAlreadyApplied ? (
                // 3. Logged in candidate has already applied
                <div className="p-5 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl space-y-3 text-center">
                  <div className="h-10 w-10 bg-emerald-100 dark:bg-emerald-900/50 rounded-full flex items-center justify-center mx-auto border border-emerald-300">
                    <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">Already Applied</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      You have already submitted an active application for <span className="font-bold text-slate-800 dark:text-slate-100">{selectedJob.title}</span>.
                    </p>
                  </div>
                  <div className="flex gap-2 justify-center pt-1">
                    <button
                      onClick={() => {
                        setSelectedJob(null);
                        onNavigateToDashboard();
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-black py-2.5 px-6 rounded-xl text-xs cursor-pointer shadow-sm"
                    >
                      Open Candidate Portal
                    </button>
                    <button
                      onClick={() => setSelectedJob(null)}
                      className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 font-bold py-2.5 px-4 rounded-xl text-xs cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : applicationSuccess ? (
                // 4. Submission Success - Inform candidate that psychometric test is required before recruiter receives it
                <div className="p-5 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl space-y-3 text-center">
                  <div className="h-10 w-10 bg-emerald-100 dark:bg-emerald-900/50 rounded-full flex items-center justify-center mx-auto border border-emerald-300">
                    <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400 animate-bounce" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-black text-slate-900 dark:text-white">Application Initiated — Complete Psychometric Test!</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Your application for <span className="font-bold text-slate-900 dark:text-white">{selectedJob.title}</span> has been created.
                    </p>
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl text-[11px] text-amber-800 dark:text-amber-300 text-left space-y-1">
                      <p className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        <span>Mandatory Psychometric Evaluation Requirement:</span>
                      </p>
                      <p className="leading-relaxed">
                        Under HireLink merit regulations, your application is held in the psychometric assessment stage and will <strong>only be delivered to the institution's hiring director and recruiter after you successfully complete your proctored psychometric assessment</strong>.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedJob(null);
                      onNavigateToDashboard();
                    }}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-2.5 px-4 rounded-xl text-xs transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Candidate Dashboard & Take Test</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                // 5. Candidate Apply Form with strict profile verification
                <div className="space-y-4 border-t border-slate-150 dark:border-slate-850 pt-4">
                  {loadingProfile ? (
                    <div className="py-6 text-center space-y-2">
                      <div className="h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                      <p className="text-[10px] text-slate-400 font-mono uppercase">Retrieving credential & profile indices...</p>
                    </div>
                  ) : (() => {
                    const profileValidation = validateCandidateProfile(candidateProfile);
                    const isProfileComplete = profileValidation.isComplete;

                    return (
                      <div className="space-y-4">
                        {/* Profile Completeness Status */}
                        {!isProfileComplete ? (
                          <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-800/80 rounded-2xl space-y-3">
                            <div className="flex items-start gap-2.5">
                              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                              <div className="space-y-1">
                                <h4 className="text-xs font-black text-amber-950 dark:text-amber-200 uppercase tracking-wider">
                                  Profile Incomplete — Application Disabled
                                </h4>
                                <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                                  Institutional hiring policy strictly requires all applicants to fully complete their profile before applying or taking psychometric assessments. No application can be sent before completing your profile.
                                </p>
                              </div>
                            </div>

                            {/* Missing items checklist */}
                            <div className="bg-white/80 dark:bg-slate-900/80 p-3 rounded-xl border border-amber-200 dark:border-amber-900/50 space-y-1.5 text-[11px]">
                              <p className="font-bold text-slate-700 dark:text-slate-300 text-[10px] uppercase tracking-wider">
                                Missing Required Information ({profileValidation.missingCount} items):
                              </p>
                              <ul className="space-y-1 text-rose-600 dark:text-rose-400 font-semibold list-disc list-inside">
                                {profileValidation.missingFields.slice(0, 5).map((field, fIdx) => (
                                  <li key={fIdx} className="line-clamp-1">{field}</li>
                                ))}
                                {profileValidation.missingFields.length > 5 && (
                                  <li className="text-slate-500 italic list-none">
                                    +{profileValidation.missingFields.length - 5} more profile item(s) needed...
                                  </li>
                                )}
                              </ul>
                            </div>

                            {/* Action to complete profile */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedJob(null);
                                onNavigateToDashboard();
                              }}
                              className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
                            >
                              <span>Complete Your Profile Now (Go to Candidate Portal)</span>
                              <ArrowRight className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800/60 space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                <CheckCircle className="h-4 w-4 text-emerald-600" />
                                <span>Verified Candidate Profile Complete (100%)</span>
                              </span>
                              <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 font-extrabold px-2 py-0.5 rounded">
                                Ready for Assessment
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between pt-1 border-t border-emerald-200/50 dark:border-emerald-800/30">
                              <span>Candidate: <strong>{currentUser.name}</strong></span>
                              <span className="font-mono text-[10px]">{candidateProfile?.idCardNumber ? `ID: ${candidateProfile.idCardNumber}` : ''}</span>
                            </div>
                          </div>
                        )}

                        {/* Vacancy Qualifications Verification */}
                        <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-150 dark:border-slate-850 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Degree / Qualification Fit:</span>
                            {(() => {
                              const reqs = selectedJob.requiredCertificates && selectedJob.requiredCertificates.length > 0
                                ? selectedJob.requiredCertificates
                                : (selectedJob.requiredCertificate ? selectedJob.requiredCertificate.split(', ') : []);
                              const validReqs = reqs.filter(r => r && r !== "None / No Certificate Required" && r !== "None");
                              const candCert = candidateProfile?.certificateName || '';
                              const isMatch = validReqs.length === 0 || validReqs.some(r => r.toLowerCase().trim() === candCert.toLowerCase().trim());
                              return isMatch ? (
                                <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 font-black px-2 py-0.5 rounded uppercase">
                                  {validReqs.length === 0 ? 'No Specific Degree Required' : 'Verified Match'}
                                </span>
                              ) : (
                                <span className="text-[10px] bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50 font-black px-2 py-0.5 rounded uppercase">
                                  Credentials Mismatch
                                </span>
                              );
                            })()}
                          </div>

                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed border-t border-slate-150 dark:border-slate-850 pt-2">
                            🛡️ <strong>Merit Examination Process:</strong> Submitting will initiate your candidate application in the proctored psychometric assessment stage. The application will not be sent to or received by the hiring director or recruiter until your psychometric test is completed and passed.
                          </p>
                        </div>

                        {selectedJob.deadline && new Date() > new Date(selectedJob.deadline) && (
                          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-bold flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                            <span>This vacancy's application deadline has been reached. Applications are closed.</span>
                          </div>
                        )}

                        {errorMessage && (
                          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-bold flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                            <span>{errorMessage}</span>
                          </div>
                        )}

                        <div className="flex gap-2 pt-2">
                          <button
                            onClick={handleConfirmApply}
                            disabled={!isProfileComplete || applying || loadingProfile || (selectedJob.deadline ? new Date() > new Date(selectedJob.deadline) : false)}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed text-white font-black py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-indigo-900/15"
                            title={!isProfileComplete ? "Application button disabled: You must complete your profile first." : "Submit application"}
                          >
                            {applying ? (
                              <>
                                <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>Initiating Application...</span>
                              </>
                            ) : !isProfileComplete ? (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                <span>Apply Button Disabled (Profile Incomplete)</span>
                              </>
                            ) : (
                              <span>Confirm & Proceed to Psychometric Test</span>
                            )}
                          </button>
                          <button
                            onClick={() => setSelectedJob(null)}
                            disabled={applying}
                            className="w-full bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
