import React, { useState } from 'react';
import { 
  ShieldCheck, 
  HelpCircle, 
  FileText, 
  Lock, 
  X, 
  Scale, 
  Eye, 
  Search, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles,
  Download,
  Fingerprint,
  Building2,
  Users,
  Award,
  BookOpen,
  Check,
  ExternalLink,
  Layers,
  FileCheck
} from 'lucide-react';
import HireLinkLogo from './HireLinkLogo';
import { 
  BRAND_ASSET_SPECS, 
  LogoAssetSpec, 
  exportBrandAsset, 
  getLiveAssetPreviewDataUrl 
} from '../utils/logoRasterizer';

interface LegalPortalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'about' | 'faq' | 'terms' | 'privacy';
  setActiveTab: (tab: 'about' | 'faq' | 'terms' | 'privacy') => void;
  userRole?: string | null;
}

const AUTHORIZED_BRAND_ROLES = ['admin', 'coordinator', 'registrar', 'director'];

export default function LegalPortal({ isOpen, onClose, activeTab, setActiveTab, userRole }: LegalPortalProps) {
  const [faqSearch, setFaqSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [openFaqId, setOpenFaqId] = useState<number | null>(1);
  const [copiedAsset, setCopiedAsset] = useState<string | null>(null);
  const [downloadingAssetId, setDownloadingAssetId] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<LogoAssetSpec | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewBg, setPreviewBg] = useState<'light' | 'dark' | 'checker'>('light');
  const [previewZoom, setPreviewZoom] = useState<number>(100);
  const [isRasterizingPreview, setIsRasterizingPreview] = useState<boolean>(false);

  // Determine if the current active session is authorized to view and download brand media assets
  const effectiveRole = userRole || (typeof window !== 'undefined' ? (() => {
    try {
      const savedUserStr = localStorage.getItem('hirelink_user');
      if (savedUserStr) {
        const parsed = JSON.parse(savedUserStr);
        return parsed?.role || null;
      }
    } catch {
      return null;
    }
    return null;
  })() : null);

  const canAccessBrandAssets = Boolean(
    effectiveRole && AUTHORIZED_BRAND_ROLES.includes(String(effectiveRole).trim().toLowerCase())
  );

  if (!isOpen) return null;

  const getAssetPublicPath = (filename: string) => {
    // Root files like logo.png, og-image.png, favicon.ico vs /Logos/...
    const rootFiles = ['logo.png', 'logo.jpg', 'logo-192.png', 'logo-512.png', 'og-image.png', 'og-image.jpg', 'og-image-square.png', 'og-image-square.jpg', 'favicon.ico', 'favicon.svg', 'favicon.png'];
    return rootFiles.includes(filename) ? `/${filename}` : `/Logos/${filename}`;
  };

  const handleCopyPath = (filename: string, label: string) => {
    const path = getAssetPublicPath(filename);
    navigator.clipboard.writeText(window.location.origin + path);
    setCopiedAsset(label);
    setTimeout(() => setCopiedAsset(null), 2500);
  };

  const handleOpenPreview = async (spec: LogoAssetSpec) => {
    setPreviewAsset(spec);
    setPreviewZoom(100);
    setIsRasterizingPreview(true);
    try {
      const dataUrl = await getLiveAssetPreviewDataUrl(spec);
      setPreviewDataUrl(dataUrl);
    } catch (err) {
      console.error('Preview rasterization error:', err);
      // Fallback to static path
      setPreviewDataUrl(getAssetPublicPath(spec.filename));
    } finally {
      setIsRasterizingPreview(false);
    }
  };

  const handleDownloadAsset = async (spec: LogoAssetSpec) => {
    setDownloadingAssetId(spec.id);
    try {
      await exportBrandAsset(spec);
    } catch (err) {
      console.error('Download rasterization failed, falling back to direct stream:', err);
      // Fallback
      const a = document.createElement('a');
      a.href = getAssetPublicPath(spec.filename);
      a.download = spec.filename;
      a.click();
    } finally {
      setTimeout(() => setDownloadingAssetId(null), 800);
    }
  };

  // Operational FAQ database
  const faqCategories = [
    { id: 'all', label: 'All Topics' },
    { id: 'proctoring', label: 'Proctoring & Anti-Cheat' },
    { id: 'credentials', label: 'Credentials & Verification' },
    { id: 'workspace', label: 'Workspace & Directors' },
    { id: 'appeals', label: 'Appeals & Dossiers' },
  ];

  const faqs = [
    {
      id: 1,
      category: 'credentials',
      categoryLabel: 'Credentials & Verification',
      question: '1. How does the HireLink Verification Ledger authenticate academic and professional credentials?',
      answer: 'HireLink operates a secure verification data ledger engineered by The Palace Tech House. When a candidate uploads their degree index, transcripts, or professional certifications, the engine performs metadata parsing, document hash verification, and automated cross-checking against vacancy criteria. The system flags potential duplicate submissions, altered document hashes, or unaccredited degrees for Registrars to review before an application advances to the testing phase.'
    },
    {
      id: 2,
      category: 'proctoring',
      categoryLabel: 'Proctoring & Anti-Cheat',
      question: '2. What are "HL Attending Codes" and how do physical or remote exam stations function?',
      answer: 'HL Attending Codes are single-use, cryptographically verified sequence keys generated by authorized recruiters. When candidates sit for proctored psychometric or technical assessment sessions at designated exam stations, an examiner or recruiter issues an HL code that unlocks the exam suite. This ensures the applicant is verified in real-time at the exact time of testing.'
    },
    {
      id: 3,
      category: 'workspace',
      categoryLabel: 'Workspace & Directors',
      question: '3. Why do new Workspace Director registrations undergo out-of-band vetting?',
      answer: 'To protect enterprise integrity and eliminate fraudulent corporate impersonation, all newly registered Workspace Director accounts undergo out-of-band verification by The Palace Tech House executive administration within 24 to 48 business hours. An administrative officer contacts the designated organizational telephone number to confirm credentials, corporate legitimacy, and billing structures before enabling full vacancy publication.'
    },
    {
      id: 4,
      category: 'proctoring',
      categoryLabel: 'Proctoring & Anti-Cheat',
      question: '4. How does real-time browser focus & telemetry tracking operate during tests?',
      answer: 'During proctored cognitive and technical assessments, the client engine monitors window visibility, tab focus events, and response pacing. If a candidate attempts to switch tabs or open auxiliary windows, the system logs precise timestamps and duration metrics. High blur event frequency automatically alerts examiners and calculates an elevated integrity risk score on recruiter telemetry consoles.'
    },
    {
      id: 5,
      category: 'appeals',
      categoryLabel: 'Appeals & Dossiers',
      question: '5. Can candidates appeal a disqualified assessment or report a technical anomaly?',
      answer: 'Yes. HireLink provides an integrated Appeals module inside the Candidate Portal. If an assessment session was interrupted by network drops or unforeseen technical disruptions, applicants can submit an appeal with contextual notes. Recruiters and Coordinators review telemetry logs alongside the appeal before issuing an authoritative resolution.'
    },
    {
      id: 6,
      category: 'appeals',
      categoryLabel: 'Appeals & Dossiers',
      question: '6. How do Coordinators and Recruiters export sealed candidate dossiers and summaries?',
      answer: 'Authorized staff can access the Dossier Manager to filter applicants by vacancy, review verified documents, and download cryptographically sealed ZIP archives containing candidate CVs, certificates, and ID records alongside structured CSV summary matrices for compliance and board reporting.'
    },
    {
      id: 7,
      category: 'workspace',
      categoryLabel: 'Workspace & Directors',
      question: '7. What happens when a vacancy reaches its application deadline?',
      answer: 'Once a vacancy passes its deadline timestamp, it is automatically archived from the public home directory to keep active listings fresh. However, the job remains fully accessible inside the Candidate Dashboard for ongoing tracking and inside Recruiter/Coordinator panels for evaluation and dossier archiving.'
    },
    {
      id: 8,
      category: 'credentials',
      categoryLabel: 'Credentials & Verification',
      question: '8. How does the Levenshtein anti-duplication question algorithm assist examiners?',
      answer: 'When Examiners create custom assessment questions, HireLink calculates real-time Levenshtein edit-distance string similarity across the global question pool. This prevents duplicate or near-identical questions from cluttering testing pools and ensures rigorous diversity across assessment categories.'
    },
    {
      id: 9,
      category: 'workspace',
      categoryLabel: 'Workspace & Directors',
      question: '9. What role permissions exist within the HireLink multi-tenant ecosystem?',
      answer: 'HireLink enforces role-based access control across isolated authorization tiers: Candidate (takes assessments & tracks applications), Recruiter (manages vacancies, proctors tests & issues HL codes), Workspace Director (manages company staff & billing), Coordinator (oversees global question pools & candidate exports), Registrar (audits certificate standards), Examiner (authors test items), and Super Admin (system-wide infrastructure governance).'
    },
    {
      id: 10,
      category: 'proctoring',
      categoryLabel: 'Proctoring & Anti-Cheat',
      question: '10. How is candidate personal data protected under Rwandan Law No. 058/2021 and GDPR?',
      answer: 'HireLink strictly complies with Rwandan Law No. 058/2021 relating to the protection of personal data and privacy, as well as international GDPR principles. All identity assets, transcripts, and telemetry logs are encrypted in transit and at rest, restricted exclusively to authorized recruiters of the applied institution, and never monetized or shared with third-party advertisers.'
    },
    {
      id: 11,
      category: 'credentials',
      categoryLabel: 'Credentials & Verification',
      question: '11. What security protocols protect user account credentials and password recovery?',
      answer: 'Passwords are encrypted using robust, industry-standard Bcrypt cryptography prior to database storage. Plaintext credentials are never stored or transmitted. Password recovery utilizes time-bound, single-use cryptographically signed reset tokens dispatched via authenticated notification pipelines.'
    },
    {
      id: 12,
      category: 'proctoring',
      categoryLabel: 'Proctoring & Anti-Cheat',
      question: '12. How do recruiters customize psychometric pass thresholds and examination timers?',
      answer: 'Recruiters and Directors can configure custom passing cutoffs (e.g., 75% minimum score) and test timers (e.g., 20 to 60 minutes) per job vacancy. The testing engine automatically enforces timer auto-submission and calculates normalized percentile scores upon assessment completion.'
    }
  ];

  const filteredFaqs = faqs.filter(faq => {
    const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
    const matchesQuery = faq.question.toLowerCase().includes(faqSearch.toLowerCase()) || 
                         faq.answer.toLowerCase().includes(faqSearch.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-slate-950/80 backdrop-blur-md animate-fade-in" id="legal_portal_modal">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl text-slate-900 dark:text-slate-100 transition-colors duration-300">
        
        {/* Header */}
        <div className="p-5 md:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-3">
            <HireLinkLogo className="h-10 w-10" />
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>HireLink Governance & Legal Portal</span>
                <span className="hidden sm:inline-block px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-full text-[10px] font-extrabold uppercase border border-indigo-200 dark:border-indigo-800">
                  Official Record
                </span>
              </h2>
              <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-widest font-bold">
                The Palace, Inc. • The Palace Tech House
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-all cursor-pointer"
            id="close_legal_portal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80 p-2 gap-1.5 shrink-0 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('about')}
            className={`flex-1 min-w-[150px] flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-extrabold rounded-2xl transition-all cursor-pointer ${
              activeTab === 'about' 
                ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-md border border-slate-200 dark:border-slate-700' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Fingerprint className="h-4 w-4 text-blue-500" />
            <span>{canAccessBrandAssets ? 'About & Brand Kit' : 'About HireLink'}</span>
          </button>

          <button
            onClick={() => setActiveTab('faq')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-extrabold rounded-2xl transition-all cursor-pointer ${
              activeTab === 'faq' 
                ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-md border border-slate-200 dark:border-slate-700' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <HelpCircle className="h-4 w-4 text-indigo-500" />
            <span>Operational FAQ</span>
            <span className="ml-1 px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-full text-[10px]">
              12
            </span>
          </button>
          
          <button
            onClick={() => setActiveTab('terms')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-extrabold rounded-2xl transition-all cursor-pointer ${
              activeTab === 'terms' 
                ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-md border border-slate-200 dark:border-slate-700' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="h-4 w-4 text-emerald-500" />
            <span>Terms of Service</span>
          </button>

          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 min-w-[180px] flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-extrabold rounded-2xl transition-all cursor-pointer ${
              activeTab === 'privacy' 
                ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-md border border-slate-200 dark:border-slate-700' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Lock className="h-4 w-4 text-amber-500" />
            <span>Privacy & Proctoring Policy</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-5 md:p-8 space-y-8 text-slate-700 dark:text-slate-300 text-xs leading-relaxed scrollbar-thin">
          
          {/* ABOUT PAGE CONTENT - PROCTORED TALENT VERIFICATION & BRAND ASSETS */}
          {activeTab === 'about' && (
            <div className="space-y-8 animate-fade-in">
              
              {/* Banner Hero */}
              <div className="bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-purple-600/10 border border-indigo-200 dark:border-indigo-500/20 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 bg-gradient-to-tr from-indigo-600 to-blue-600 text-white rounded-2xl flex items-center justify-center shadow-md shrink-0">
                    <Fingerprint className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
                      THE PALACE TECH HOUSE RECRUITMENT & EXAM ENGINE
                    </span>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      About HireLink • Meritocratic Talent Verification & Proctoring
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  <strong>HireLink</strong> is an enterprise-grade recruitment verification, credential ledger, and AI-proctored examination ecosystem designed and owned by <strong>The Palace, Inc. – The Palace Tech House</strong>. We connect verified candidate talent directly with leading organizations through automated academic cross-checking, live anti-cheat telemetry monitoring, and immutable candidate dossier archiving.
                </p>
              </div>

              {/* Core System Values */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-500" />
                  <span>Our Foundational System Values</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                      <Scale className="h-4 w-4" />
                      <span>Uncompromising Meritocracy</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                      Every candidate is evaluated purely on validated competencies, verified degrees, and live proctored scores, eliminating nepotism and fraudulent credential submission.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Zero-Tolerance Integrity</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                      Anti-cheat focus telemetry, single-use HL station codes, and out-of-band corporate director vetting safeguard assessment fairness at scale.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
                      <Lock className="h-4 w-4" />
                      <span>Data Sovereignty & Privacy</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                      Strict compliance with Rwandan Law No. 058/2021 and GDPR standards. Sensitive documents and telemetry logs are encrypted and never monetized.
                    </p>
                  </div>
                </div>
              </div>

              {/* Complete Core System Features Grid */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-500" />
                  <span>Key Architectural Capabilities</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  <div className="bg-white dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                      <Eye className="h-4 w-4" />
                      <span>AI Anti-Cheat & Telemetry Tracking</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                      Monitors real-time window visibility, tab focus events, and time-per-question metrics during proctored cognitive and technical assessments. Calculates an overall cheating risk score for recruiter review without invasive video recording.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                      <Award className="h-4 w-4" />
                      <span>Academic Diploma & Credential Verification</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                      Automated cross-checking of uploaded degree certificates, university transcripts, and national identity cards against vacancy requirements to prevent document forgery and guarantee meritocratic candidate qualification.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
                      <Lock className="h-4 w-4" />
                      <span>HL Single-Use Attending Codes</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                      Station-level examiner authorization codes issued by recruiters at physical testing centers or verified remote sessions to unlock time-bound assessment suites.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs">
                      <Download className="h-4 w-4" />
                      <span>Sealed ZIP Dossiers & CSV Analytics</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                      Recruiters and Coordinators can export candidate CVs, certificate documents, ID scans, and test telemetry into cryptographically sealed ZIP archives alongside CSV performance summaries.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-xs">
                      <Building2 className="h-4 w-4" />
                      <span>Out-of-Band Workspace Director Vetting</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                      All corporate Director profiles undergo manual executive phone screening by The Palace Tech House within 24–48 hours to prevent organizational impersonation and ensure corporate legitimacy.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-xs">
                      <BookOpen className="h-4 w-4" />
                      <span>Levenshtein Anti-Duplication Question Pool</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                      Algorithmic string edit-distance analysis across global question pools prevents near-duplicate items, maintaining high assessment quality across all testing categories.
                    </p>
                  </div>

                </div>
              </div>

              {/* BRAND ASSETS & LOGO MEDIA KIT (Direct Downloads & Live Visual Inspector) - Restricted to Admin, Coordinator, Registrar, Director */}
              {canAccessBrandAssets && (
                <>
                  <div className="space-y-4 pt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                        <Download className="h-4 w-4 text-indigo-500" />
                        <span>Official Brand Assets & Logo Media Kit</span>
                      </h4>
                      <span className="text-[10px] font-mono text-slate-500 font-bold">
                        Folder: /Logos & /public/Logos
                      </span>
                    </div>

                    {/* Important Technical Note on Image Formats */}
                    <div className="bg-indigo-50/80 dark:bg-indigo-950/40 p-4 rounded-2xl border border-indigo-200 dark:border-indigo-800 flex items-start gap-3">
                      <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                          Viewer & File Format Compatibility Guide
                        </p>
                        <p className="text-[11px] text-indigo-700 dark:text-indigo-300/90 leading-relaxed font-normal">
                          <strong>• Code Editors (Monaco/AI Studio):</strong> Code editors are text viewers and will display <em>&ldquo;unsupported format / binary file&rdquo;</em> when opening binary raster files (<code>.png</code>, <code>.jpg</code>, <code>.ico</code>). This is standard behavior for code editors.<br />
                          <strong>• In-App Viewing:</strong> Click <strong>&ldquo;Preview&rdquo;</strong> on any card below to open the interactive visual inspector with zoom, dark/light canvas switching, and direct rendering.<br />
                          <strong>• Graphic Software & Browsers:</strong> All assets are standardized in 100% compliant W3C PNG/SVG/JPEG/WebP and Windows DIB multi-layer ICO formats.
                        </p>
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-950/80 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        Select any format below to preview, download, or copy direct CDN URL:
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {BRAND_ASSET_SPECS.map((item) => (
                          <div key={item.id} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3 shadow-sm hover:border-indigo-400 dark:hover:border-indigo-600 transition-all">
                            
                            {/* Thumbnail Banner */}
                            <div 
                              onClick={() => handleOpenPreview(item)}
                              className="h-28 w-full bg-slate-100 dark:bg-slate-950/80 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center p-3 cursor-pointer group relative overflow-hidden"
                            >
                              <img 
                                src={getAssetPublicPath(item.filename)} 
                                alt={item.name}
                                className="max-h-full max-w-full object-contain transition-transform duration-200 group-hover:scale-105"
                                onError={(e) => {
                                  // If static server has not refreshed, generate live preview data
                                  getLiveAssetPreviewDataUrl(item).then(url => {
                                    (e.target as HTMLImageElement).src = url;
                                  }).catch(() => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  });
                                }}
                              />
                              <div className="absolute inset-0 bg-indigo-950/40 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                                <span className="bg-white text-indigo-900 text-[10px] font-black px-2.5 py-1 rounded-lg shadow flex items-center gap-1">
                                  <Eye className="h-3 w-3" /> Quick View
                                </span>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono text-[9px] font-bold rounded">
                                  {item.format} • {item.sizeLabel}
                                </span>
                                <span className="text-[9px] font-mono text-slate-400">
                                  {item.dimensionsLabel}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                                {item.name}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                {item.desc}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => handleOpenPreview(item)}
                                className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-[10px] py-1.5 px-2.5 rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer"
                              >
                                <Eye className="h-3 w-3 text-indigo-500" />
                                <span>Preview</span>
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => handleDownloadAsset(item)}
                                disabled={downloadingAssetId === item.id}
                                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-75 text-white font-bold text-[10px] py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
                              >
                                {downloadingAssetId === item.id ? (
                                  <>
                                    <Sparkles className="h-3 w-3 animate-spin text-indigo-200" />
                                    <span>Exporting...</span>
                                  </>
                                ) : (
                                  <>
                                    <Download className="h-3 w-3" />
                                    <span>Download</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleCopyPath(item.filename, item.name)}
                                title="Copy asset URL"
                                className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-[10px] transition-all cursor-pointer"
                              >
                                {copiedAsset === item.name ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <ExternalLink className="h-3.5 w-3.5" />}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* LIVE VISUAL ASSET INSPECTOR MODAL */}
                  {previewAsset && (
                    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
                        
                        {/* Preview Modal Header */}
                        <div className="p-4 md:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
                          <div>
                            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                              <span>{previewAsset.name}</span>
                              <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-md text-[10px] font-mono font-bold">
                                {previewAsset.format}
                              </span>
                            </h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {previewAsset.desc} • {previewAsset.dimensionsLabel} ({previewAsset.sizeLabel})
                            </p>
                          </div>
                          <button 
                            onClick={() => {
                              setPreviewAsset(null);
                              setPreviewDataUrl(null);
                            }}
                            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-all cursor-pointer"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>

                        {/* Canvas Controls Toolbar */}
                        <div className="px-4 py-2 bg-slate-100 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                          {/* Background Mode Toggles */}
                          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            <span>Canvas:</span>
                            <button
                              onClick={() => setPreviewBg('light')}
                              className={`px-2 py-1 rounded-md text-[10px] cursor-pointer transition-all ${
                                previewBg === 'light' ? 'bg-white text-slate-900 shadow-sm border border-slate-300 font-black' : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                              }`}
                            >
                              Light
                            </button>
                            <button
                              onClick={() => setPreviewBg('dark')}
                              className={`px-2 py-1 rounded-md text-[10px] cursor-pointer transition-all ${
                                previewBg === 'dark' ? 'bg-slate-800 text-white shadow-sm border border-slate-700 font-black' : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                              }`}
                            >
                              Dark Slate
                            </button>
                            <button
                              onClick={() => setPreviewBg('checker')}
                              className={`px-2 py-1 rounded-md text-[10px] cursor-pointer transition-all ${
                                previewBg === 'checker' ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 shadow-sm border border-indigo-300 font-black' : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                              }`}
                            >
                              Checkerboard
                            </button>
                          </div>

                          {/* Zoom Controls */}
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            <span>Zoom:</span>
                            {[50, 100, 150, 200].map((z) => (
                              <button
                                key={z}
                                onClick={() => setPreviewZoom(z)}
                                className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer transition-all ${
                                  previewZoom === z ? 'bg-indigo-600 text-white font-black' : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
                                }`}
                              >
                                {z}%
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Live Image Stage */}
                        <div 
                          className={`p-8 flex items-center justify-center min-h-[300px] overflow-auto flex-1 transition-colors duration-200 ${
                            previewBg === 'light' ? 'bg-slate-50' :
                            previewBg === 'dark' ? 'bg-slate-950' :
                            'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-slate-100 dark:bg-slate-900'
                          }`}
                        >
                          <div 
                            style={{ transform: `scale(${previewZoom / 100})`, transformOrigin: 'center center' }}
                            className="transition-transform duration-200 flex items-center justify-center p-4 max-w-full"
                          >
                            {isRasterizingPreview ? (
                              <div className="flex flex-col items-center gap-2 text-slate-500">
                                <Sparkles className="h-6 w-6 text-indigo-500 animate-spin" />
                                <span className="text-xs font-mono">Rasterizing in-memory preview...</span>
                              </div>
                            ) : (
                              <img 
                                src={previewDataUrl || `/Logos/${previewAsset.filename}`} 
                                alt={previewAsset.name}
                                className="max-h-[320px] max-w-full object-contain drop-shadow-md rounded-lg"
                              />
                            )}
                          </div>
                        </div>

                        {/* Preview Modal Footer */}
                        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-3">
                          <div className="text-[11px] font-mono text-slate-500">
                            Path: /Logos/{previewAsset.filename}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyPath(`/Logos/${previewAsset.filename}`, previewAsset.name)}
                              className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs py-2 px-3 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                            >
                              {copiedAsset === previewAsset.name ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <ExternalLink className="h-3.5 w-3.5" />}
                              <span>{copiedAsset === previewAsset.name ? 'Copied URL!' : 'Copy CDN URL'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDownloadAsset(previewAsset)}
                              disabled={downloadingAssetId === previewAsset.id}
                              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-75 text-white font-bold text-xs py-2 px-4 rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                            >
                              {downloadingAssetId === previewAsset.id ? (
                                <>
                                  <Sparkles className="h-3.5 w-3.5 animate-spin" />
                                  <span>Generating...</span>
                                </>
                              ) : (
                                <>
                                  <Download className="h-3.5 w-3.5" />
                                  <span>Download {previewAsset.format}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Institutional Information & Contact */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h5 className="font-extrabold text-slate-900 dark:text-slate-100 text-xs">The Palace, Inc. • The Palace Tech House</h5>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Kigali, Rwanda & Global Enterprise Operations • Email: support@palacetechhouse.rw</p>
                </div>
                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-full text-[10px] font-extrabold uppercase">
                  Verified Active System
                </span>
              </div>
            </div>
          )}

          {/* FAQ CONTENT */}
          {activeTab === 'faq' && (
            <div className="space-y-6 animate-fade-in">
              
              {/* Top Banner */}
              <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-blue-500/10 border border-indigo-200 dark:border-indigo-500/20 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shrink-0">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">Interactive Operational Knowledge Base</h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      Comprehensive guidance regarding proctored exam suites, HL attending codes, automated dossier exports, and corporate verification workflows.
                    </p>
                  </div>
                </div>
              </div>

              {/* Search & Category Filter Bar */}
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text"
                    placeholder="Search operational topics, proctoring rules, or dossier export guidance..."
                    value={faqSearch}
                    onChange={(e) => setFaqSearch(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                  {faqSearch && (
                    <button 
                      onClick={() => setFaqSearch('')}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                  {faqCategories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* FAQ Accordion List */}
              <div className="space-y-3">
                {filteredFaqs.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <HelpCircle className="h-8 w-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">No operational answers match your search term.</p>
                    <p className="text-[11px] text-slate-500">Try searching for keywords like &quot;proctoring&quot;, &quot;attending code&quot;, &quot;dossier&quot;, or &quot;director&quot;.</p>
                  </div>
                ) : (
                  filteredFaqs.map((faq) => {
                    const isOpen = openFaqId === faq.id;
                    return (
                      <div 
                        key={faq.id}
                        className={`border rounded-2xl transition-all duration-200 overflow-hidden ${
                          isOpen 
                            ? 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-500/30 shadow-md ring-1 ring-indigo-500/10' 
                            : 'bg-slate-50/50 dark:bg-slate-950/40 border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <button
                          onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                          className="w-full p-4 md:p-5 flex items-start justify-between gap-4 text-left cursor-pointer"
                        >
                          <div className="space-y-1">
                            <span className="text-[9px] font-mono font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
                              {faq.categoryLabel}
                            </span>
                            <h5 className="font-extrabold text-slate-900 dark:text-white text-xs leading-snug">
                              {faq.question}
                            </h5>
                          </div>
                          <div className={`p-1.5 rounded-xl transition-all shrink-0 mt-0.5 ${isOpen ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rotate-180' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                            <ChevronDown className="h-4 w-4" />
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-5 md:px-5 md:pb-5 pt-1 text-slate-600 dark:text-slate-300 text-xs leading-relaxed border-t border-slate-200/60 dark:border-slate-800/60 animate-fade-in font-normal">
                            <p>{faq.answer}</p>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

            </div>
          )}

          {/* TERMS OF SERVICE - HIGHLY DESCRIPTIVE & QUALITATIVE */}
          {activeTab === 'terms' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-5 flex gap-3.5 items-start shadow-sm">
                <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">Master Service Agreement & Operational Mandates</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    By accessing or establishing an account on the HireLink recruitment network, you enter into a legally binding contract with <strong>The Palace, Inc. — The Palace Tech House</strong>. Please review these covenants thoroughly.
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                
                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">1</span>
                    Acceptance of Terms & System Governance
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    This Master Service Agreement governs all candidate applications, recruiter workflows, workspace director accounts, and proctored assessment sessions hosted across the HireLink network. By creating credentials, taking psychometric tests, or managing corporate job listings, you represent and warrant that you possess full legal capacity and agree to comply with all operational mandates established by The Palace Tech House.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">2</span>
                    Absolute Non-Cheating Covenant & Proctoring Mandate
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    As an applicant, you solemnly covenant that all psychometric, cognitive, and specialized technical assessments will be completed exclusively by you without secondary human assistance, generative AI tools, search engines, or unauthorized reference materials. You explicitly consent to automated browser focus telemetry logging, tab switch monitoring, and session duration recording. Bypassing, spoofing, or disabling proctoring mechanisms constitutes a material breach resulting in immediate account disqualification and notification to partner enterprise recruiters.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">3</span>
                    Intellectual Property Preservation & Question Pools
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    All psychometric question pools, cognitive grading matrices, technical exam structures, and proctoring algorithms accessible within HireLink are the sole and exclusive intellectual property of The Palace Tech House. Users are strictly prohibited from copying, distributing, screenshotting, scraping, or reverse engineering any test items or scoring methodologies.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">4</span>
                    Workspace Director Obligations & Manual Vetting
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    Workspace Directors are responsible for maintaining corporate integrity, managing authorized recruiter accounts, and establishing valid subscription billing arrangements. The Palace Tech House reserves the absolute right to delay, suspend, or reject any corporate workspace registration that fails out-of-band verification or violates institutional credit structures.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">5</span>
                    Station Examination Rules & HL Attending Codes
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    In-person or remotely proctored test sitters must present valid identification and obtain an official HL Attending Code from an authorized recruiter prior to launching test suites. Sharing, selling, or reusing attending codes is strictly forbidden and invalidates all resulting assessment scores.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">6</span>
                    Limitation of Liability & System Disclaimers
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    In no event shall The Palace Tech House, HireLink, or its officers be held liable for indirect, incidental, or consequential damages arising from recruitment decisions, candidate assessment outcomes, network latency during testing, or application rejections. All testing suites are provided on an &quot;as-is&quot; meritocratic evaluation basis.
                  </p>
                </div>

              </div>
            </div>
          )}

          {/* PRIVACY & PROCTORING POLICY */}
          {activeTab === 'privacy' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-5 flex gap-3.5 items-start shadow-sm">
                <Eye className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">Data Protection & Proctoring Privacy Policy</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Strict adherence to Rwandan Law No. 058/2021 relating to the protection of personal data and privacy, Law No. 46/2021, and international General Data Protection Regulation (GDPR) standards.
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                
                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center text-xs font-bold">1</span>
                    Scope of Personal Data & Credential Processing
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    To maintain verified, meritocratic recruitment channels, HireLink collects specific identifiers: Full legal names, verified email addresses, telephone numbers, academic degree certificates, transcripts, national identity card numbers, and document hashes. During assessments, our proctoring engine collects session telemetry including focus timestamps, tab blur durations, and response timelines.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center text-xs font-bold">2</span>
                    Automated Anti-Cheat Telemetry Logging
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    Proctoring data is processed strictly to determine assessment authenticity. Window visibility states are recorded during active exam timers. Telemetry logs are synthesized into a overall integrity index displayed exclusively to authorized enterprise recruiters and system administrators.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center text-xs font-bold">3</span>
                    Non-Disclosure of Proprietary Proctoring Security Algorithms
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    To prevent system gamification and preserve the legal and operational integrity of our testing pipelines, HireLink does not explicitly list or publish specific logical weightings, anomaly triggers, or anti-cheat metrics used by our security engine. Diagnostic proctoring summaries are designed solely for authorized human recruiters to review candidate integrity fairly.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center text-xs font-bold">4</span>
                    Multi-Tenant Data Isolation & Non-Sale Guarantee
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    Your personal information, candidate dossiers, and test results are never sold, traded, or shared with third-party advertisers. Access to applicant files is strictly segregated and confined to the recruiters of the specific institution to which you submitted an application, alongside authorized system administrators at The Palace Tech House.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center text-xs font-bold">5</span>
                    Data Retention, Anonymization & Rights Under Rwandan Law No. 058/2021
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    Assessment telemetry logs and candidate dossiers are securely archived for 180 days following vacancy closure. Under Rwandan Law No. 058/2021 and Law No. 46/2021, candidates retain the right to request access, correction, or permanent erasure of their personal profiles. Erasing an active account immediately withdraws pending applications from recruiter review pipelines.
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center text-xs font-bold">6</span>
                    Candidate Consent & Cryptographic Security
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    By submitting your certificate documents and launching an assessment, you explicitly consent to automated algorithmic checking for document duplicates, credential verification, and proctoring logs. All account passwords are encrypted using robust, industry-standard Bcrypt cryptography prior to storage.
                  </p>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Encrypted & Protected by The Palace, Inc. — The Palace Tech House.</span>
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs py-2.5 px-6 rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
          >
            I Acknowledge & Accept
          </button>
        </div>

      </div>
    </div>
  );
}
