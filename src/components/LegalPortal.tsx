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
  BookOpen
} from 'lucide-react';

interface LegalPortalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'about' | 'faq' | 'terms' | 'privacy';
  setActiveTab: (tab: 'about' | 'faq' | 'terms' | 'privacy') => void;
}

export default function LegalPortal({ isOpen, onClose, activeTab, setActiveTab }: LegalPortalProps) {
  const [faqSearch, setFaqSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [openFaqId, setOpenFaqId] = useState<number | null>(1);

  if (!isOpen) return null;

  // Edge of design Operational FAQ database
  const faqCategories = [
    { id: 'all', label: 'All Topics' },
    { id: 'proctoring', label: 'Proctoring & Anti-Cheat' },
    { id: 'credentials', label: 'Credentials & Verification' },
    { id: 'workspace', label: 'Workspace & Directors' },
    { id: 'appeals', label: 'Appeals & Exports' },
  ];

  const faqs = [
    {
      id: 1,
      category: 'credentials',
      categoryLabel: 'Credentials & Verification',
      question: '1. How does the Ireme SchoolHub Proctoring Engine verify academic documents and certificates?',
      answer: 'Ireme SchoolHub operates a secure verification data ledger under The Palace Tech House. When a candidate uploads their degree index, transcript, or national certification, our engine parses document metadata and runs automated cross-matching. The system identifies potential duplicate uploads or altered certificate hashes, flagging anomalies for Registrars to review before an application advances to the testing phase.'
    },
    {
      id: 2,
      category: 'proctoring',
      categoryLabel: 'Proctoring & Anti-Cheat',
      question: '2. What are "HL Attending Codes" and how do in-person proctored stations function?',
      answer: 'HL Attending Codes are single-use, cryptographically generated sequence keys issued by verified recruiters. When candidates arrive at designated physical testing stations or live proctored sessions, recruiters issue an HL code that unlocks the psychometric assessment suite. This guarantees that the registered applicant is physically or digitally verified by an authorized examiner at test time.'
    },
    {
      id: 3,
      category: 'workspace',
      categoryLabel: 'Workspace & Directors',
      question: '3. Why is my newly created Director account marked as "Pending Approval"?',
      answer: 'To protect enterprise integrity and eliminate fraudulent corporate impersonation, all newly registered Workspace Director profiles undergo manual out-of-band verification by The Palace Tech House executive administration. Vetting occurs within 24 to 48 business hours. An administrative advisor contacts the designated phone number to confirm organizational credentials and activate custom billing tiers.'
    },
    {
      id: 4,
      category: 'proctoring',
      categoryLabel: 'Proctoring & Anti-Cheat',
      question: '4. How does real-time browser focus & telemetry window blur tracking operate?',
      answer: 'During proctored cognitive and technical assessments, the Ireme SchoolHub client interface continuously monitors window visibility and tab focus events. If a candidate leaves the test tab or attempts to open auxiliary windows, the system logs precise timestamps and duration metrics. High blur event frequency automatically calculates an elevated cheating risk score on the Recruiter & Admin telemetry dashboard.'
    },
    {
      id: 5,
      category: 'appeals',
      categoryLabel: 'Appeals & Exports',
      question: '5. Can candidates appeal a disqualified assessment or flag an anomalous event?',
      answer: 'Yes. Ireme SchoolHub provides an integrated Appeals module inside the Candidate Dashboard. If a test session was interrupted by network instability or technical anomalies, applicants can lodge a formal appeal, provide contextual documentation, and request an examiner audit. Recruiters and Coordinators review telemetry logs alongside applicant claims before issuing a binding decision.'
    },
    {
      id: 6,
      category: 'appeals',
      categoryLabel: 'Appeals & Exports',
      question: '6. How do Coordinators and Admins export zipped candidate dossiers and CSV summaries?',
      answer: 'Coordinators and Admins possess authorized dossier export consoles inside their workspace dashboards. They can filter applicants by vacancy, review verified document status, and download zipped archive bundles containing candidate CVs, certificates, and ID documents alongside structured CSV summaries for institutional record-keeping.'
    },
    {
      id: 7,
      category: 'workspace',
      categoryLabel: 'Workspace & Directors',
      question: '7. What happens when a vacancy deadline passes?',
      answer: 'Once a vacancy reaches its expiration date, it is automatically removed from the public homepage to keep job listings fresh and actionable for new site visitors. However, expired vacancies remain fully accessible inside the candidate dashboard for application tracking, and inside recruiter/coordinator panels for candidate dossier review and export.'
    },
    {
      id: 8,
      category: 'credentials',
      categoryLabel: 'Credentials & Verification',
      question: '8. How does the Levenshtein anti-duplication question algorithm assist examiners?',
      answer: 'When Examiners construct custom multiple-choice assessment items, Ireme SchoolHub runs real-time Levenshtein edit-distance string analysis across the global question pool. This prevents duplicate or near-identical questions from cluttering testing pools and alerts examiners if a similar question already exists in the system.'
    },
    {
      id: 9,
      category: 'workspace',
      categoryLabel: 'Workspace & Directors',
      question: '9. What role permissions exist within the Ireme SchoolHub ecosystem?',
      answer: 'Ireme SchoolHub enforces role-based access control across 7 distinct authorization tiers: Candidate (takes tests and tracks applications), Recruiter (manages live proctoring and issues station codes), Workspace Director (manages company recruiters and plan limits), Coordinator (oversees global question pools and candidate exports), Registrar (verifies certificate standards), Examiner (builds test questions), and Super Admin (full system access and clearance).'
    },
    {
      id: 10,
      category: 'proctoring',
      categoryLabel: 'Proctoring & Anti-Cheat',
      question: '10. How is candidate personal data protected under Rwanda Law No. 46/2021 and GDPR?',
      answer: 'Ireme SchoolHub enforces rigorous data privacy standards compliant with Rwanda Law No. 46/2021 relating to the protection of personal data and GDPR guidelines. All sensitive candidate assets, identity numbers, and assessment telemetry logs are encrypted in transit and at rest, restricted solely to authorized recruiters, and automatically anonymized after designated retention periods.'
    },
    {
      id: 11,
      category: 'credentials',
      categoryLabel: 'Credentials & Verification',
      question: '11. What security protocols safeguard candidate account passwords and recovery requests?',
      answer: 'Passwords are encrypted using robust, industry-standard Bcrypt salt hashing prior to database storage. Plaintext passwords are never stored or transmitted. Password recovery utilizes secure, single-use reset tokens with strict expiration timestamps generated via authorized email notification workflows.'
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
            <div className="h-10 w-10 bg-indigo-600/10 dark:bg-indigo-500/20 border border-indigo-500/30 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>Ireme SchoolHub Compliance & Policy Portal</span>
                <span className="hidden sm:inline-block px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-full text-[10px] font-extrabold uppercase border border-indigo-200 dark:border-indigo-800">
                  Authoritative Directory
                </span>
              </h2>
              <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-widest font-bold">
                The Palace Tech House Legal Workspace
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
            className={`flex-1 min-w-[180px] flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-extrabold rounded-2xl transition-all cursor-pointer ${
              activeTab === 'about' 
                ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-md border border-slate-200 dark:border-slate-700' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Fingerprint className="h-4 w-4 text-blue-500" />
            <span>About & Verification Engine</span>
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
        <div className="flex-1 overflow-y-auto p-5 md:p-8 space-y-6 text-slate-700 dark:text-slate-300 text-xs leading-relaxed scrollbar-thin">
          
          {/* ABOUT PAGE CONTENT - PROCTORED TALENT VERIFICATION */}
          {activeTab === 'about' && (
            <div className="space-y-6 animate-fade-in">
              {/* Banner Hero */}
              <div className="bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-purple-600/10 border border-indigo-200 dark:border-indigo-500/20 rounded-3xl p-6 shadow-sm space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-md shrink-0">
                    <Fingerprint className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
                      THE PALACE TECH HOUSE RECRUITMENT SECURE ENGINE
                    </span>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      Proctored Talent Verification & Ecosystem
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  Ireme SchoolHub is an authoritative, meritocratic recruitment and proctored testing platform engineered by <strong>The Palace Tech House</strong>. We connect verified candidate talent directly with top enterprise vacancy opportunities through skill-matched credential verification, live anti-cheat proctoring, and automated candidate dossier archiving.
                </p>
              </div>

              {/* Complete Core System Features Grid */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-500" />
                  <span>Proctored Talent Verification Capabilities</span>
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

              {/* Institutional Information & Contact */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h5 className="font-extrabold text-slate-900 dark:text-slate-100 text-xs">The Palace Tech House</h5>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Kigali, Rwanda & Global Enterprise Operations • Email: support@palacetechhouse.rw</p>
                </div>
                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-full text-[10px] font-extrabold uppercase">
                  Verified Active System
                </span>
              </div>
            </div>
          )}

          {/* FAQ CONTENT - EDGE OF THE DESIGN */}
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

              {/* Search & Filter Controls */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                
                {/* Search Bar */}
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={faqSearch}
                    onChange={(e) => setFaqSearch(e.target.value)}
                    placeholder="Search operational topics, telemetry, codes, exports..."
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-inner"
                  />
                  {faqSearch && (
                    <button 
                      onClick={() => setFaqSearch('')}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Category Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                  {faqCategories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

              </div>

              {/* FAQ Accordion Cards */}
              <div className="space-y-3">
                {filteredFaqs.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 space-y-2">
                    <HelpCircle className="h-8 w-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No operational questions matched your search criteria.</p>
                    <button 
                      onClick={() => { setFaqSearch(''); setSelectedCategory('all'); }}
                      className="text-xs text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline"
                    >
                      Reset Search Filters
                    </button>
                  </div>
                ) : (
                  filteredFaqs.map(faq => {
                    const isOpen = openFaqId === faq.id;
                    return (
                      <div 
                        key={faq.id}
                        className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                          isOpen 
                            ? 'bg-slate-50/80 dark:bg-slate-800/60 border-indigo-300 dark:border-indigo-500/40 shadow-md' 
                            : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <button
                          onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                          className="w-full text-left p-4 md:p-5 flex items-start justify-between gap-4 cursor-pointer focus:outline-none"
                        >
                          <div className="space-y-1">
                            <span className="inline-block px-2.5 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-md text-[10px] font-extrabold uppercase tracking-wide">
                              {faq.categoryLabel}
                            </span>
                            <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-xs md:text-sm leading-snug">
                              {faq.question}
                            </h3>
                          </div>
                          <div className={`p-1.5 rounded-xl border shrink-0 transition-transform ${
                            isOpen 
                              ? 'bg-indigo-600 text-white border-indigo-600 rotate-180' 
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                          }`}>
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
                  <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">Legally Binding Master Service Agreement</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    By accessing or establishing an account on the Ireme SchoolHub recruitment platform, you enter into a legally binding contract with The Palace Tech House. Please review these covenants thoroughly.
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
                    This Master Service Agreement governs all candidate applications, recruiter workflows, workspace director accounts, and proctored assessment sessions hosted across the Ireme SchoolHub network. By creating credentials, taking psychometric tests, or managing corporate job listings, you represent and warrant that you possess full legal capacity and agree to comply with all operational mandates established by The Palace Tech House.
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
                    All psychometric question pools, cognitive grading matrices, technical exam structures, and proctoring algorithms accessible within Ireme SchoolHub are the sole and exclusive intellectual property of The Palace Tech House. Users are strictly prohibited from copying, distributing, screenshotting, scraping, or reverse engineering any test items or scoring methodologies.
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
                    In no event shall The Palace Tech House, Ireme SchoolHub, or its officers be held liable for indirect, incidental, or consequential damages arising from recruitment decisions, candidate assessment outcomes, network latency during testing, or application rejections. All testing suites are provided on an "as-is" meritocratic evaluation basis.
                  </p>
                </div>

              </div>
            </div>
          )}

          {/* PRIVACY & PROCTORING POLICY - HIGHLY DESCRIPTIVE & QUALITATIVE */}
          {activeTab === 'privacy' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-5 flex gap-3.5 items-start shadow-sm">
                <Eye className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">Data Protection & Proctoring Privacy Policy</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Strict adherence to Rwanda Law No. 46/2021 on Personal Data Protection and international General Data Protection Regulation (GDPR) standards.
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
                    To maintain verified, meritocratic recruitment channels, Ireme SchoolHub collects specific identifiers: Full legal names, verified email addresses, telephone numbers, academic degree certificates, transcripts, national identity card numbers, and document hashes. During assessments, our proctoring engine collects session telemetry including focus timestamps, tab blur durations, and response timelines.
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
                    To prevent system gamification and preserve the legal and operational integrity of our testing pipelines, Ireme SchoolHub does not explicitly list or publish specific logical weightings, anomaly triggers, or anti-cheat metrics used by our security engine. Diagnostic proctoring summaries are designed solely for authorized human recruiters to review candidate integrity fairly.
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
                    Data Retention, Anonymization & Rights Under Rwanda Law No. 46/2021
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-8 font-normal">
                    Assessment telemetry logs and candidate dossiers are securely archived for 180 days following vacancy closure. Under Rwanda Law No. 46/2021, candidates retain the right to request access, correction, or permanent erasure of their personal profiles. Erasing an active account immediately withdraws pending applications from recruiter review pipelines.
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
            <span>Encrypted & Protected by The Palace Tech House Corporate Ledger.</span>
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
