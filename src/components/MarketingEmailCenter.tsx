import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Sparkles, 
  Smartphone, 
  Monitor, 
  ShieldCheck, 
  ShieldAlert,
  ChevronDown,
  RefreshCw, 
  ExternalLink, 
  Copy, 
  Check, 
  Users, 
  Briefcase, 
  Building2, 
  Sliders, 
  Layers, 
  HelpCircle,
  FileText,
  X,
  Play,
  Ban
} from 'lucide-react';
import { collection, onSnapshot, query, orderBy, limit as firestoreLimit } from 'firebase/firestore';
import { db } from '../firebase';
import { 
  generateApplicantMarketingEmailHtml, 
  generateRecruiterMarketingEmailHtml, 
  generateDirectorMarketingEmailHtml,
  MarketingVacancySummary
} from '../utils/emailTemplate';

interface MarketingEmailCenterProps {
  currentUser: any;
  userRole?: string;
  theme?: 'light' | 'dark';
}

export default function MarketingEmailCenter({
  currentUser,
  userRole = 'director',
  theme = 'light'
}: MarketingEmailCenterProps) {
  // Navigation & Preview State
  const [activeAudience, setActiveAudience] = useState<'applicant' | 'recruiter' | 'director'>('applicant');
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  
  // Test Email Dispatcher State
  const [testEmailAddress, setTestEmailAddress] = useState<string>(currentUser?.email || '');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testSendResult, setTestSendResult] = useState<{ success: boolean; message: string } | null>(null);

  // Batch Campaign Trigger State
  const [batchAudience, setBatchAudience] = useState<'all' | 'applicants' | 'recruiters' | 'directors'>('all');
  const [batchLimit, setBatchLimit] = useState<number>(35);
  const [isDryRun, setIsDryRun] = useState(false);
  const [isForceSend, setIsForceSend] = useState(false);
  const [isRunningCampaign, setIsRunningCampaign] = useState(false);
  const [showBatchConfirmModal, setShowBatchConfirmModal] = useState(false);
  const [campaignResult, setCampaignResult] = useState<any | null>(null);
  const [campaignError, setCampaignError] = useState<string | null>(null);
  const [showResultDetails, setShowResultDetails] = useState(false);

  // Styled Toast Feedback
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'warning'; title: string; message: string } | null>(null);
  const showToast = (type: 'success' | 'error' | 'warning', title: string, message: string) => {
    setToast({ type, title, message });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  // System Stats & Real-time Logs
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [isRefreshingStats, setIsRefreshingStats] = useState(false);
  const [stats, setStats] = useState<{
    publishedVacanciesCount: number;
    expiredVacanciesExcludedCount: number;
    resendConfigured: boolean;
    cronSecretConfigured: boolean;
    fromEmail: string;
  }>({
    publishedVacanciesCount: 0,
    expiredVacanciesExcludedCount: 0,
    resendConfigured: false,
    cronSecretConfigured: false,
    fromEmail: ''
  });

  const [copiedSecret, setCopiedSecret] = useState<string | null>(null);

  const loadMarketingStats = React.useCallback(async () => {
    setIsRefreshingStats(true);
    try {
      const res = await fetch('/api/marketing-stats');
      const text = await res.text();
      if (!text) return;
      let data: any = null;
      try {
        data = JSON.parse(text);
      } catch {
        console.warn("Non-JSON marketing-stats response:", text);
        return;
      }
      if (data && data.status === 'ok') {
        setStats({
          publishedVacanciesCount: Number(data.publishedVacanciesCount) || 0,
          expiredVacanciesExcludedCount: Number(data.expiredVacanciesExcludedCount) || 0,
          resendConfigured: Boolean(data.resendConfigured),
          cronSecretConfigured: Boolean(data.cronSecretConfigured),
          fromEmail: typeof data.fromEmail === 'string' ? data.fromEmail : ''
        });
      }
    } catch (err) {
      console.warn("Could not load marketing stats:", err);
    } finally {
      setIsRefreshingStats(false);
    }
  }, []);

  // 1. Fetch live marketing stats from server with resilient JSON response handling
  useEffect(() => {
    loadMarketingStats();
  }, [loadMarketingStats]);

  // Escape key closes confirmation modal
  useEffect(() => {
    if (!showBatchConfirmModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRunningCampaign) {
        setShowBatchConfirmModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBatchConfirmModal, isRunningCampaign]);

  // 2. Listen to real-time marketing email logs in Firestore
  useEffect(() => {
    try {
      const q = query(
        collection(db, 'marketing_email_logs'),
        orderBy('sentAt', 'desc'),
        firestoreLimit(20)
      );
      const unsub = onSnapshot(q, (snapshot) => {
        const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRecentLogs(logs);
      }, (err) => {
        console.warn("Marketing logs listener error:", err);
      });
      return () => unsub();
    } catch (e) {
      console.warn("Could not subscribe to marketing logs:", e);
    }
  }, []);

  // Detect current client domain (Vercel domain or custom domain)
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://ndangira.rw';

  // Sample vacancies for the live email previewer
  const sampleVacancies: MarketingVacancySummary[] = [
    {
      id: 'demo_1',
      title: 'Senior Mathematics & Physics Instructor',
      companyName: 'Kigali International Leadership Academy',
      requiredCertificate: 'Bachelor of Science in Education (A0)',
      employmentType: 'Permanent Position',
      deadline: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(),
      shareUrl: `${currentOrigin}/?vacancy=senior-instructor&id=demo_1`
    },
    {
      id: 'demo_2',
      title: 'Institutional Financial Analyst & Accountant',
      companyName: 'Rwanda Technical Polytechnic Institute',
      requiredCertificate: 'Bachelor in Accounting / Finance (A0)',
      employmentType: 'Contract Position',
      deadline: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
      shareUrl: `${currentOrigin}/?vacancy=financial-analyst&id=demo_2`
    },
    {
      id: 'demo_3',
      title: 'Administrative Logistics Coordinator',
      companyName: 'East Africa Educational Alliance',
      requiredCertificate: 'Open Qualification (No Degree Required)',
      employmentType: 'Contract Position',
      deadline: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000).toISOString(),
      shareUrl: `${currentOrigin}/?vacancy=logistics-coordinator&id=demo_3`
    }
  ];

  // Generate rendered HTML for the active template
  const previewHtml = React.useMemo(() => {
    if (activeAudience === 'applicant') {
      return generateApplicantMarketingEmailHtml({
        recipientEmail: testEmailAddress || 'candidate@example.rw',
        recipientName: currentUser?.name || 'Jane Uwase',
        vacancies: sampleVacancies,
        appUrl: currentOrigin,
        profileComplete: true
      });
    } else if (activeAudience === 'recruiter') {
      return generateRecruiterMarketingEmailHtml({
        recipientEmail: testEmailAddress || 'recruiter@example.rw',
        recipientName: currentUser?.name || 'Recruitment Officer',
        companyName: currentUser?.institutionName || 'Kigali Leadership Academy',
        activeVacanciesCount: 3,
        totalCandidatePool: 780,
        appUrl: currentOrigin,
        supportEmail: 'support@ndangira.rw'
      });
    } else {
      return generateDirectorMarketingEmailHtml({
        recipientEmail: testEmailAddress || 'director@example.rw',
        directorName: currentUser?.name || 'Dr. Emmanuel Mugabo',
        institutionName: currentUser?.institutionName || 'Rwanda Polytechnic Institute',
        activeVacanciesCount: 3,
        appUrl: currentOrigin,
        supportEmail: 'support@ndangira.rw'
      });
    }
  }, [activeAudience, testEmailAddress, currentUser, currentOrigin]);

  // Parse API response safely and preserve diagnostic details when server returns HTML or non-JSON
  const parseApiResponse = async (response: Response) => {
    const responseText = await response.text();
    let data: any = null;
    if (responseText && responseText.trim().length > 0) {
      try {
        data = JSON.parse(responseText);
      } catch {
        data = null;
      }
    }
    const nonJsonSnippet = !data && responseText
      ? responseText.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180)
      : '';
    return { data, nonJsonSnippet };
  };

  // Handle Send Immediate Test Email
  const handleSendTestEmail = async () => {
    const cleanEmail = testEmailAddress.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const msg = 'Please enter a valid recipient email address (e.g., name@domain.com).';
      setTestSendResult({ success: false, message: msg });
      showToast('warning', 'Invalid Email Address', msg);
      return;
    }

    setIsSendingTest(true);
    setTestSendResult(null);

    try {
      const response = await fetch('/api/send-marketing-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: cleanEmail,
          templateType: activeAudience,
          appUrl: window.location.origin
        })
      });

      const { data, nonJsonSnippet } = await parseApiResponse(response);

      if (response.ok && data?.success) {
        const msg = data.message || `Test email dispatched to ${cleanEmail}!`;
        setTestSendResult({ success: true, message: msg });
        showToast(data.simulated ? 'warning' : 'success', data.simulated ? 'Test Preview Simulated' : 'Test Email Sent', msg);
      } else {
        const detailedError =
          data?.error ||
          data?.message ||
          (nonJsonSnippet
            ? `Server returned HTTP ${response.status}: ${nonJsonSnippet}`
            : `Server returned HTTP ${response.status} (${response.statusText || 'Unknown Error'}). Check server logs and RESEND_API_KEY configuration.`);
        setTestSendResult({ success: false, message: detailedError });
        showToast('error', 'Test Email Failed', detailedError);
      }
    } catch (err: any) {
      const msg = err?.message || 'Network error while reaching /api/send-marketing-preview.';
      setTestSendResult({ success: false, message: msg });
      showToast('error', 'Network Error', msg);
    } finally {
      setIsSendingTest(false);
    }
  };

  // Open styled confirmation modal before launching campaign runner
  const handleRequestBatchCampaign = () => {
    setCampaignError(null);
    setShowBatchConfirmModal(true);
  };

  // Handle Trigger Batch Campaign via API (no native confirm/alert popups)
  const executeBatchCampaign = async () => {
    const safeLimit = Math.min(100, Math.max(1, Number(batchLimit) || 35));
    setIsRunningCampaign(true);
    setCampaignResult(null);
    setCampaignError(null);
    setShowResultDetails(false);

    try {
      const response = await fetch('/api/send-periodical-emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-source': 'coordinator_dashboard'
        },
        body: JSON.stringify({
          audience: batchAudience,
          batchLimit: safeLimit,
          dryRun: isDryRun,
          force: isForceSend,
          runner: 'manual_dashboard',
          appUrl: window.location.origin
        })
      });

      const { data, nonJsonSnippet } = await parseApiResponse(response);

      if (response.ok && data?.summary) {
        setCampaignResult(data.summary);
        setShowBatchConfirmModal(false);
        loadMarketingStats();

        const { sentCount = 0, simulatedCount = 0, failedCount = 0, skippedCooldownCount = 0 } = data.summary;
        if (failedCount > 0 && sentCount === 0 && simulatedCount === 0) {
          const firstErr = data.summary.results?.find((r: any) => r.error)?.error;
          const errMsg = firstErr || data.message || `All ${failedCount} dispatches failed.`;
          setCampaignError(errMsg);
          setShowResultDetails(true);
          showToast('error', 'Batch Completed With Errors', errMsg);
        } else if (failedCount > 0) {
          setShowResultDetails(true);
          showToast(
            'warning',
            'Batch Completed Partially',
            `Sent: ${sentCount} • Simulated: ${simulatedCount} • Skipped: ${skippedCooldownCount} • Failed: ${failedCount}`
          );
        } else {
          showToast(
            'success',
            isDryRun ? 'Dry-Run Simulation Complete' : 'Campaign Runner Completed',
            `Sent: ${sentCount} • Simulated: ${simulatedCount} • Cooldown Skipped: ${skippedCooldownCount}`
          );
        }
      } else if (response.ok && data?.success) {
        setCampaignResult({
          sentCount: 0,
          simulatedCount: 0,
          skippedCooldownCount: 0,
          failedCount: 0,
          results: []
        });
        setShowBatchConfirmModal(false);
        showToast('success', 'Campaign Finished', data.message || 'Campaign cycle completed.');
      } else {
        const detailedError =
          data?.error ||
          data?.details ||
          data?.message ||
          (nonJsonSnippet
            ? `Server returned HTTP ${response.status}: ${nonJsonSnippet}`
            : `Server returned HTTP ${response.status} (${response.statusText || 'Failed to start campaign runner'}).`);
        setCampaignError(detailedError);
        setShowBatchConfirmModal(false);
        showToast('error', 'Campaign Runner Failed', detailedError);
      }
    } catch (err: any) {
      const msg = err?.message || 'Network error starting campaign runner.';
      setCampaignError(msg);
      setShowBatchConfirmModal(false);
      showToast('error', 'Network Error', msg);
    } finally {
      setIsRunningCampaign(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSecret(key);
    showToast('success', 'Copied to Clipboard', `${text}`);
    setTimeout(() => setCopiedSecret(null), 3000);
  };

  // STRICT SECURITY GATE: Directors are clients of partner institutions and NOT employees/workers of The Palace Tech House.
  // Under enterprise privacy governance, directors are strictly prohibited from accessing marketing email campaigns or dispatch logs.
  const isDirector = userRole === 'director' || currentUser?.role === 'director';
  if (isDirector) {
    return (
      <div className="bg-white dark:bg-slate-900 border-2 border-rose-200 dark:border-rose-900/60 rounded-3xl p-8 max-w-2xl mx-auto text-center space-y-4 shadow-xl">
        <div className="h-16 w-16 mx-auto bg-rose-100 dark:bg-rose-950/60 text-rose-600 rounded-3xl flex items-center justify-center shadow-inner">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="space-y-1">
          <h3 className="text-xl font-black text-slate-900 dark:text-white">
            Access Restricted: The Palace Tech House Confidential Engine
          </h3>
          <p className="text-xs font-bold text-rose-600 uppercase tracking-widest font-mono">
            Enterprise Governance Policy • Internal Access Only
          </p>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Institutional Directors are external organizational partners and are not employees of <strong>The Palace Tech House</strong>. Platform marketing dispatch controls, periodic email triggers, and campaign registries are restricted exclusively to Central Coordinators and System Administrators.
        </p>
        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-[11px] text-slate-500 font-mono">
          If you need customized vacancy promotion or dedicated recruiter outreach, please contact The Palace Tech House coordinator team at <span className="font-bold text-indigo-600">coordinator@ndangira.rw</span>.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* 1. Header Banner & Marketing Manager Strategy Card */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-950 border border-indigo-900/60 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-black uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              <span>Marketing & Re-Engagement Engine</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              Periodical Email Automation & Vacancy Promotion
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Designed to the institutional standards of <strong>LinkedIn Recruiter</strong> and <strong>Indeed</strong>. Periodical emails keep applicants revisiting active job openings, encourage recruiters and directors to publish new vacancies, and offer dedicated institutional support.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="p-3.5 bg-slate-800/80 border border-slate-700 rounded-2xl text-xs space-y-1.5 min-w-[260px]">
              <div className="flex items-center justify-between gap-4 text-slate-400 font-semibold">
                <span>Resend Status:</span>
                <span className={`font-mono font-bold ${stats.resendConfigured ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {stats.resendConfigured ? '✓ Configured' : 'Simulated Mode'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 text-slate-400 font-semibold">
                <span>Active Open Jobs:</span>
                <span className="text-emerald-300 font-mono font-bold">
                  {stats.publishedVacanciesCount} Eligible
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 text-slate-400 font-semibold">
                <span>Expired Jobs Excluded:</span>
                <span className="text-indigo-300 font-mono font-bold">
                  {stats.expiredVacanciesExcludedCount} Filtered Out
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 text-slate-400 font-semibold pt-1 border-t border-slate-700/80">
                <span>Trigger Runner:</span>
                <div className="flex items-center gap-2">
                  <span className="text-indigo-300 font-mono font-bold">GitHub / Dashboard</span>
                  <button
                    type="button"
                    onClick={loadMarketingStats}
                    disabled={isRefreshingStats}
                    title="Refresh live email statistics"
                    className="p-1 rounded-lg bg-slate-700/70 hover:bg-slate-600 text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${isRefreshingStats ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Template Previewer & Audience Switcher */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-6">
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1">
            <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Mail className="h-5 w-5 text-indigo-600" />
              Marketing Email Templates & Live Preview
            </h3>
            <p className="text-xs text-slate-500">
              Select an audience group to inspect the high-conversion email design and content structure.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Aim-Based Audience Selector Dropdown */}
            <div className="relative">
              <label htmlFor="audience-template-select" className="sr-only">Target Audience Strategy</label>
              <div className="relative inline-flex items-center">
                <select
                  id="audience-template-select"
                  value={activeAudience}
                  onChange={(e) => setActiveAudience(e.target.value as any)}
                  className="appearance-none pl-9 pr-9 py-2 bg-slate-100 hover:bg-slate-200/80 border border-slate-300 rounded-xl text-xs font-black text-slate-800 cursor-pointer transition-all shadow-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="applicant">🎯 Aim: Applicants Re-Engagement & Vacancy Digest</option>
                  <option value="recruiter">💼 Aim: Recruiters Talent Sourcing & Openings Call</option>
                  <option value="director">🏛️ Aim: Institutional Directors Executive Briefing</option>
                </select>
                <div className="absolute left-3 pointer-events-none text-indigo-600">
                  {activeAudience === 'applicant' ? (
                    <Users className="h-4 w-4" />
                  ) : activeAudience === 'recruiter' ? (
                    <Briefcase className="h-4 w-4" />
                  ) : (
                    <Building2 className="h-4 w-4" />
                  )}
                </div>
                <div className="absolute right-3 pointer-events-none text-slate-500">
                  <ChevronDown className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>

            {/* Viewport Switcher */}
            <div className="flex items-center p-1 bg-slate-100 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewportMode('desktop')}
                title="Desktop View (600px)"
                className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                  viewportMode === 'desktop' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Monitor className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewportMode('mobile')}
                title="Mobile View (380px)"
                className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                  viewportMode === 'mobile' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Smartphone className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 2-Column Grid: Left Column Live Preview, Right Column Action & Test Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Email Preview Frame */}
          <div className="lg:col-span-7 flex flex-col items-center justify-start bg-slate-100/80 p-4 md:p-6 rounded-2xl border border-slate-200">
            <div className="w-full flex items-center justify-between text-xs text-slate-500 mb-3 px-1">
              <span className="font-mono text-[11px] font-bold">
                Subject: {activeAudience === 'applicant' 
                  ? 'HireLink Career Digest • Fresh Opportunities & Assessment Status' 
                  : activeAudience === 'recruiter' 
                  ? 'HireLink Recruiter Update • Accelerate Hiring with Pre-Vetted Talent' 
                  : 'HireLink Directorate • Executive Staffing Briefing'}
              </span>
              <span className="bg-white border border-slate-200 px-2 py-0.5 rounded font-mono text-[10px]">
                {viewportMode === 'desktop' ? 'Desktop View' : 'Mobile (380px)'}
              </span>
            </div>

            <div 
              className={`bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-300 transition-all duration-300 ${
                viewportMode === 'desktop' ? 'w-full max-w-[620px]' : 'w-[380px] max-w-full'
              }`}
            >
              <iframe
                title="Email Template Preview"
                srcDoc={previewHtml}
                className="w-full h-[620px] border-0"
                sandbox="allow-same-origin"
              />
            </div>
          </div>

          {/* Right Column: Actions, Test Dispatcher & Campaign Hub */}
          <div className="lg:col-span-5 space-y-5">
            
            {/* Box A: 1-Click Test Email Dispatcher */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5">
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4 text-indigo-600" />
                <h4 className="font-extrabold text-sm text-slate-900">Send Live Test to Your Inbox</h4>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Test how the <strong>{activeAudience.toUpperCase()}</strong> email renders in real email clients (Gmail, Apple Mail, Outlook). Dispatched via Resend.
              </p>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 block">Recipient Email Address:</label>
                <input
                  type="email"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isSendingTest) {
                      handleSendTestEmail();
                    }
                  }}
                  placeholder="your.email@domain.com"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[10px] text-slate-500 leading-snug">
                  Tip: If your custom domain is not yet verified in Resend, test emails can only be delivered to your verified Resend account email.
                </p>
              </div>

              {testSendResult && (
                <div className={`p-3 rounded-xl text-xs font-semibold flex items-start justify-between gap-2 ${
                  testSendResult.success ? 'bg-emerald-50 text-emerald-900 border border-emerald-300' : 'bg-rose-50 text-rose-900 border border-rose-300'
                }`}>
                  <div className="flex items-start gap-2 min-w-0">
                    {testSendResult.success ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" /> : <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />}
                    <span className="break-words">{testSendResult.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTestSendResult(null)}
                    className="p-0.5 rounded-md hover:bg-black/5 shrink-0 cursor-pointer"
                    aria-label="Dismiss message"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleSendTestEmail}
                disabled={isSendingTest}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSendingTest ? (
                  <>
                    <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Sending via Resend...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Test {activeAudience.toUpperCase()} Email Now</span>
                  </>
                )}
              </button>
            </div>

            {/* Box B: On-Demand Periodical Campaign Runner */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-indigo-600" />
                <h4 className="font-extrabold text-sm text-slate-900">Trigger Campaign Batch</h4>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Manually trigger a periodical cycle directly from the web dashboard.
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Target Audience:</label>
                  <select
                    value={batchAudience}
                    onChange={(e) => setBatchAudience(e.target.value as any)}
                    className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800"
                  >
                    <option value="all">All Groups</option>
                    <option value="applicants">Applicants Only</option>
                    <option value="recruiters">Recruiters Only</option>
                    <option value="directors">Directors Only</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Batch Limit (Max {batchLimit}):</label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={batchLimit}
                    onChange={(e) => setBatchLimit(parseInt(e.target.value, 10) || 35)}
                    className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDryRun}
                    onChange={(e) => setIsDryRun(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-[11px] font-bold text-slate-700">Dry-Run Mode (Preview only)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isForceSend}
                    onChange={(e) => setIsForceSend(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-[11px] font-bold text-slate-700">Ignore 7-day cooldown</span>
                </label>
              </div>

              {campaignError && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-900 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-extrabold">Campaign Runner Error</p>
                      <p className="text-[11px] break-words">{campaignError}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCampaignError(null)}
                    className="p-0.5 rounded-md hover:bg-rose-100 shrink-0 cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {campaignResult && (
                <div className={`p-3.5 rounded-xl text-xs space-y-2 border ${
                  campaignResult.failedCount > 0 && campaignResult.sentCount === 0 && campaignResult.simulatedCount === 0
                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                    : campaignResult.failedCount > 0
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                }`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold flex items-center gap-1.5">
                      {campaignResult.failedCount > 0 && campaignResult.sentCount === 0 && campaignResult.simulatedCount === 0 ? (
                        <AlertTriangle className="h-4 w-4 text-rose-600" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                      <span>{isDryRun ? 'Dry-Run Completed' : 'Campaign Cycle Completed'}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setCampaignResult(null)}
                      className="p-0.5 rounded-md hover:bg-black/5 cursor-pointer"
                      aria-label="Dismiss summary"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <div className="bg-white/70 rounded-lg px-2 py-1 flex items-center justify-between">
                      <span>Sent</span>
                      <strong className="font-mono">{campaignResult.sentCount ?? 0}</strong>
                    </div>
                    <div className="bg-white/70 rounded-lg px-2 py-1 flex items-center justify-between">
                      <span>Simulated</span>
                      <strong className="font-mono">{campaignResult.simulatedCount ?? 0}</strong>
                    </div>
                    <div className="bg-white/70 rounded-lg px-2 py-1 flex items-center justify-between">
                      <span>Cooldown</span>
                      <strong className="font-mono">{campaignResult.skippedCooldownCount ?? 0}</strong>
                    </div>
                    <div className="bg-white/70 rounded-lg px-2 py-1 flex items-center justify-between">
                      <span>Failed</span>
                      <strong className={`font-mono ${campaignResult.failedCount > 0 ? 'text-rose-700' : ''}`}>
                        {campaignResult.failedCount ?? 0}
                      </strong>
                    </div>
                  </div>

                  {(campaignResult.expiredVacanciesExcludedCount ?? 0) > 0 && (
                    <p className="text-[10px] font-semibold opacity-80">
                      ✓ Automatically excluded {campaignResult.expiredVacanciesExcludedCount} expired job{campaignResult.expiredVacanciesExcludedCount === 1 ? '' : 's'} from this run.
                    </p>
                  )}

                  {Array.isArray(campaignResult.results) && campaignResult.results.length > 0 && (
                    <div className="pt-1 border-t border-black/10">
                      <button
                        type="button"
                        onClick={() => setShowResultDetails((v) => !v)}
                        className="text-[11px] font-bold underline underline-offset-2 cursor-pointer"
                      >
                        {showResultDetails ? 'Hide recipient details' : `View ${campaignResult.results.length} recipient result${campaignResult.results.length === 1 ? '' : 's'}`}
                      </button>
                      {showResultDetails && (
                        <div className="mt-2 max-h-40 overflow-y-auto space-y-1.5 pr-1">
                          {campaignResult.results.map((item: any, idx: number) => (
                            <div key={`${item.email}-${idx}`} className="p-2 rounded-lg bg-white/85 border border-black/10 text-[10px] space-y-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold truncate">{item.email}</span>
                                <span className={`px-1.5 py-0.5 rounded font-black uppercase shrink-0 ${
                                  item.status === 'sent' ? 'bg-emerald-100 text-emerald-800' :
                                  item.status === 'simulated' ? 'bg-indigo-100 text-indigo-800' :
                                  item.status === 'skipped_cooldown' ? 'bg-slate-200 text-slate-700' :
                                  'bg-rose-100 text-rose-800'
                                }`}>
                                  {item.status.replace('_', ' ')}
                                </span>
                              </div>
                              {item.error && (
                                <p className="text-rose-700 break-words">{item.error}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleRequestBatchCampaign}
                disabled={isRunningCampaign}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isRunningCampaign ? (
                  <>
                    <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Running Campaign Dispatch...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Run Periodical Campaign Batch Now</span>
                  </>
                )}
              </button>
            </div>

            {/* Box C: Free Tier Budget & Safety Invariants */}
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-extrabold text-indigo-950">
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                <span>Deliverability & Safety Guardrails</span>
              </div>
              <ul className="text-[11px] text-indigo-900 space-y-1 pl-4 list-disc leading-relaxed">
                <li><strong>Expired Jobs Excluded:</strong> Past-deadline, closed, and deletion-requested jobs are never included in emails.</li>
                <li><strong>600ms Throttle:</strong> Automatically spaces emails so Resend's 2 req/sec limit is never breached.</li>
                <li><strong>7-Day Cooldown:</strong> Protects users from duplicate emails within 7 days.</li>
                <li><strong>Domain Fallback:</strong> Automatically routes through verified domain or Resend sandbox.</li>
              </ul>
            </div>

          </div>
        </div>
      </div>

      {/* 3. GitHub Actions Runner Automation Hub */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-slate-900">GitHub Actions Scheduled Runner</h3>
              <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black px-2 py-0.5 rounded-md uppercase">
                Active Setup
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              To avoid Vercel cron limits and execution timeouts, periodical emails run independently via GitHub Actions.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl font-bold text-slate-700">
            <Clock className="h-3.5 w-3.5 text-indigo-600" />
            <span>Schedule: 0 9 * * 1,4 (Mondays & Thursdays 09:00 UTC)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-slate-900">1. Workflow File</span>
              <button 
                onClick={() => copyToClipboard('.github/workflows/periodical-emails.yml', 'wf')} 
                className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedSecret === 'wf' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedSecret === 'wf' ? 'Copied' : 'Copy Path'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-600">
              Placed in <code className="bg-white px-1 py-0.5 rounded border border-slate-300 font-mono">.github/workflows/periodical-emails.yml</code>. Runs on Ubuntu runner with Node 20.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-slate-900">2. Secrets in GitHub Actions</span>
              <button 
                onClick={() => copyToClipboard('RESEND_API_KEY', 'sec1')} 
                className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedSecret === 'sec1' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedSecret === 'sec1' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-600">
              In GitHub → Settings → Secrets and variables → Actions → <strong>Secrets</strong>, add <strong>RESEND_API_KEY</strong> and <strong>CRON_SECRET</strong>.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-slate-900">3. APP URL in GitHub Variables</span>
              <button 
                onClick={() => copyToClipboard(typeof window !== 'undefined' ? window.location.origin : 'https://hirelink.rw', 'cmd')} 
                className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedSecret === 'cmd' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedSecret === 'cmd' ? 'Copied' : 'Copy Domain'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-600">
              In GitHub → Settings → Secrets and variables → Actions → <strong>Variables</strong>, add <strong>APP_URL</strong> set to your Vercel domain (e.g. <code className="bg-white px-1 py-0.5 rounded border border-slate-300 font-mono">{typeof window !== 'undefined' ? window.location.origin : 'https://your-app.vercel.app'}</code>). All email CTA buttons automatically load this Vercel domain!
            </p>
          </div>
        </div>
      </div>

      {/* 4. Telemetry & Recent Dispatch Logs */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-600" />
            <h3 className="text-base font-black text-slate-900">Recent Marketing Email Dispatch Telemetry</h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {recentLogs.length} Records Logged
          </span>
        </div>

        {recentLogs.length === 0 ? (
          <div className="p-8 text-center text-slate-400 space-y-1">
            <FileText className="h-8 w-8 mx-auto text-slate-300" />
            <p className="text-xs font-bold text-slate-600">No marketing email logs recorded yet.</p>
            <p className="text-[11px] text-slate-400">Logs will populate automatically as scheduled cycles execute or test emails are sent.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] font-mono tracking-wider">
                  <th className="pb-2.5 font-bold">Recipient</th>
                  <th className="pb-2.5 font-bold">Audience</th>
                  <th className="pb-2.5 font-bold">Status</th>
                  <th className="pb-2.5 font-bold">Runner</th>
                  <th className="pb-2.5 font-bold">Dispatched At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {recentLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 font-bold text-slate-900">
                      <div>{log.recipientEmail}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{log.subject}</div>
                    </td>
                    <td className="py-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        log.audience === 'applicant' ? 'bg-blue-100 text-blue-800' :
                        log.audience === 'recruiter' ? 'bg-cyan-100 text-cyan-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {log.audience}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        log.status === 'sent' ? 'bg-emerald-100 text-emerald-800' :
                        log.status === 'simulated' ? 'bg-indigo-100 text-indigo-800' :
                        log.status === 'skipped_cooldown' ? 'bg-slate-100 text-slate-600' :
                        'bg-rose-100 text-rose-800'
                      }`}>
                        {log.status === 'sent' ? '✓ Sent via Resend' :
                         log.status === 'simulated' ? 'Simulated' :
                         log.status === 'skipped_cooldown' ? 'Cooldown Skipped' :
                         'Failed'}
                      </span>
                    </td>
                    <td className="py-2.5 font-mono text-[10px] text-slate-500">
                      {log.runner || 'runner'}
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-slate-500">
                      {log.sentAt ? new Date(log.sentAt).toLocaleString() : 'Just now'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Styled Batch Campaign Confirmation Modal */}
      {showBatchConfirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          onClick={() => !isRunningCampaign && setShowBatchConfirmModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="batch-confirm-title"
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-900 px-6 py-5 text-white flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  isDryRun
                    ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/30'
                    : 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/30'
                }`}>
                  {isDryRun ? <ShieldCheck className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  <span>{isDryRun ? 'Dry-Run Simulation' : 'Live Campaign Dispatch'}</span>
                </span>
                <h3 id="batch-confirm-title" className="text-lg font-black tracking-tight">
                  Start Periodical Email Runner?
                </h3>
              </div>
              <button
                type="button"
                disabled={isRunningCampaign}
                onClick={() => setShowBatchConfirmModal(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer disabled:opacity-50"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Confirm the configuration below before starting the batch runner. Only active, non-expired published vacancies will be featured in outbound digests.
              </p>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Audience</p>
                  <p className="font-black text-slate-900 mt-0.5 uppercase">{batchAudience}</p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Batch Limit</p>
                  <p className="font-black text-slate-900 mt-0.5 font-mono">{Math.min(100, Math.max(1, Number(batchLimit) || 35))} users</p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Execution Mode</p>
                  <p className={`font-black mt-0.5 ${isDryRun ? 'text-indigo-600' : 'text-emerald-700'}`}>
                    {isDryRun ? 'Preview Only' : 'Live Send'}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <p className="text-[10px] font-bold uppercase text-slate-400">7-Day Cooldown</p>
                  <p className={`font-black mt-0.5 ${isForceSend ? 'text-amber-600' : 'text-slate-900'}`}>
                    {isForceSend ? 'Overridden' : 'Enforced'}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-900 flex items-center gap-2">
                <Ban className="h-4 w-4 text-indigo-600 shrink-0" />
                <span>
                  <strong>{stats.publishedVacanciesCount}</strong> active open job{stats.publishedVacanciesCount === 1 ? '' : 's'} eligible
                  {stats.expiredVacanciesExcludedCount > 0 && ` • ${stats.expiredVacanciesExcludedCount} expired excluded`}.
                </span>
              </div>

              {!isDryRun && isForceSend && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-[11px] text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>Cooldown override is active — recipients emailed within the last 7 days may receive another message.</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isRunningCampaign}
                  onClick={() => setShowBatchConfirmModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isRunningCampaign}
                  onClick={executeBatchCampaign}
                  className={`px-5 py-2.5 rounded-xl text-white text-xs font-black shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60 ${
                    isDryRun ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  {isRunningCampaign ? (
                    <>
                      <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Starting Runner...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>{isDryRun ? 'Run Dry-Run Simulation' : 'Start Campaign Runner'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Styled Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)]">
          <div className={`rounded-2xl shadow-2xl border p-4 flex items-start gap-3 ${
            toast.type === 'success'
              ? 'bg-emerald-950 border-emerald-700 text-emerald-50'
              : toast.type === 'warning'
              ? 'bg-amber-950 border-amber-700 text-amber-50'
              : 'bg-rose-950 border-rose-700 text-rose-50'
          }`}>
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className={`h-5 w-5 shrink-0 mt-0.5 ${toast.type === 'warning' ? 'text-amber-400' : 'text-rose-400'}`} />
            )}
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-xs font-black">{toast.title}</p>
              <p className="text-[11px] opacity-90 break-words leading-snug">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 rounded-lg hover:bg-white/10 shrink-0 cursor-pointer"
              aria-label="Close notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
