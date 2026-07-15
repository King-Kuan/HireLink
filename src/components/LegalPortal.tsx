import React from 'react';
import { ShieldCheck, HelpCircle, FileText, Lock, X, AlertTriangle, Scale, Eye } from 'lucide-react';

interface LegalPortalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'faq' | 'terms' | 'privacy';
  setActiveTab: (tab: 'faq' | 'terms' | 'privacy') => void;
}

export default function LegalPortal({ isOpen, onClose, activeTab, setActiveTab }: LegalPortalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in" id="legal_portal_modal">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-indigo-600/10 border border-indigo-500/20 rounded-xl flex items-center justify-center">
              <Scale className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-base font-black text-white tracking-tight">HireLink Compliance & Policy Portal</h2>
              <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Authoritative Corporate Legal Workspace</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
            id="close_legal_portal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-900/60 p-2 gap-1 shrink-0">
          <button
            onClick={() => setActiveTab('faq')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'faq' 
                ? 'bg-slate-800 text-indigo-400 border border-slate-700' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            <span>Operational FAQ</span>
          </button>
          
          <button
            onClick={() => setActiveTab('terms')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'terms' 
                ? 'bg-slate-800 text-indigo-400 border border-slate-700' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Terms of Service</span>
          </button>

          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'privacy' 
                ? 'bg-slate-800 text-indigo-400 border border-slate-700' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="h-4 w-4" />
            <span>Privacy & Proctoring Policy</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 text-slate-300 text-xs leading-relaxed scrollbar-thin">
          
          {/* FAQ CONTENT */}
          {activeTab === 'faq' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-indigo-600/5 border border-indigo-500/10 rounded-2xl p-4 flex gap-3 items-start">
                <HelpCircle className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-200 text-xs">Help & Operational Directory</h4>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Find quick answers regarding HireLink's proctored assessment workflows, candidate credentials index, manual screening phases, and institutional integrations.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="border-b border-slate-800 pb-4 space-y-1.5">
                  <h3 className="font-extrabold text-slate-100 text-sm">1. How does the HireLink Proctoring Engine verify academic documents?</h3>
                  <p className="text-slate-400">
                    HireLink operates a secure data ledger under the mother company, The Palace Tech House. Candidates must upload genuine academic indices or certificates. The system automatically cross-references submitted digital credentials, utilizing advanced duplicate-matching algorithms to detect and reject fraudulent or plagiarized submissions.
                  </p>
                </div>

                <div className="border-b border-slate-800 pb-4 space-y-1.5">
                  <h3 className="font-extrabold text-slate-100 text-sm">2. What are "HL Attending Codes" and how do I receive one?</h3>
                  <p className="text-slate-400">
                    HL Attending Codes are secure, single-use numeric or alphanumeric sequences generated by registered enterprise recruiters. These codes are issued exclusively to verified in-person sitters immediately prior to the start of a cognitive or psychometric assessment. This ensures that the individual attempting the exam is physically present and pre-verified at an approved testing station.
                  </p>
                </div>

                <div className="border-b border-slate-800 pb-4 space-y-1.5">
                  <h3 className="font-extrabold text-slate-100 text-sm">3. Why is my Director profile marked as "Pending Approval"?</h3>
                  <p className="text-slate-400">
                    To prevent corporate impersonation and maintain the high authority of our recruitment pipeline, all newly created Workspace Director accounts must undergo manual, out-of-band vetting by The Palace Tech House admin staff. Vetting occurs within 24 to 48 hours. A billing advisor will contact you directly via your registered phone number to finalize your institutional subscription plan.
                  </p>
                </div>

                <div className="border-b border-slate-800 pb-4 space-y-1.5">
                  <h3 className="font-extrabold text-slate-100 text-sm">4. How is candidate anti-cheat browser activity tracked?</h3>
                  <p className="text-slate-400">
                    During a proctored session, the HireLink application interface listens for environmental window focus and blur events. If a candidate leaves the active assessment window (e.g., to look up answers on another tab or desktop window), a persistent telemetry log event is securely captured. Frequent violations trigger warning flags on the Recruiter dashboard, which can lead to automatic application disqualification.
                  </p>
                </div>

                <div className="border-b border-slate-800 pb-4 space-y-1.5">
                  <h3 className="font-extrabold text-slate-100 text-sm">5. Can candidates appeal a disqualified or failed status?</h3>
                  <p className="text-slate-400">
                    Yes. Candidates have the right to request a formal review. Within the candidate workspace, an active Appeals module allows applicants to submit context, attach secondary verification documents, and lodge an explanation for anomalous proctor events. Recruiters and corporate administrators evaluate appeals on a case-by-case basis.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TERMS OF SERVICE */}
          {activeTab === 'terms' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-4 flex gap-3 items-start">
                <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-200 text-xs">Legally Binding Covenants</h4>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Please read these Terms of Service carefully before establishing your credentials. By registering on HireLink, you enter into a legally binding contract with The Palace Tech House.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">1. Acceptance of Terms</h3>
                  <p className="text-slate-400">
                    By accessing or using the HireLink secure recruitment platform, you agree to comply with and be bound by these Terms of Service, including all auxiliary guidelines, operational mandates, and proctoring consent agreements. If you do not agree to these terms, you must immediately cease all access to this platform.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">2. Absolute Non-Cheating Covenant & Proctoring Mandate</h3>
                  <p className="text-slate-400">
                    As a Candidate, you solemnly declare that all psychometric, cognitive, and technical assessments will be completed solely by you, without external human assistance, artificial intelligence assistance, or unauthorized resource consulting. You explicitly agree to the capture of browser telemetry, focus/blur metrics, and environmental session activity logs during testing. Any attempt to bypass, disable, spoof, or modify HireLink's proctoring window tracking mechanisms constitutes a material breach and will result in permanent account termination and communication to partner enterprise directories.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">3. Intellectual Property Preservation</h3>
                  <p className="text-slate-400">
                    All psychometric assessment templates, cognitive questions, testing layouts, and proprietary grading structures compiled inside the HireLink portal are the exclusive intellectual property of The Palace Tech House. Any copying, extraction, distribution, or decompilation of testing materials is strictly prohibited by law and is subject to immediate prosecution.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">4. Workspace Director & Billing Vetting</h3>
                  <p className="text-slate-400">
                    Workspace Directors are responsible for managing recruiter accounts and establishing valid payment channels under their designated tier. The Palace Tech House reserves the absolute right to suspend, terminate, or deny activation to any corporate workspace that fails to complete manual phone verification or breaches institutional credit structures.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">5. Limitation of Liability</h3>
                  <p className="text-slate-400">
                    In no event shall HireLink Inc., The Palace Tech House, or its executive board be held liable for any indirect, punitive, incidental, or consequential damages resulting from platform downtime, candidate assessment results, recruiter hiring decisions, or manual application rejections. All assessments are provided "as-is" for enterprise talent vetting.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* PRIVACY & PROCTORING POLICY */}
          {activeTab === 'privacy' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-amber-500/5 border border-amber-500/10 rounded-2xl p-4 flex gap-3 items-start">
                <Eye className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-200 text-xs">Global Data Protection & Privacy Standard</h4>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Compliance with Rwanda Law No. 46/2021 relating to the protection of personal data, as well as the General Data Protection Regulation (GDPR).
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">1. Information We Collect</h3>
                  <p className="text-slate-400">
                    To maintain secure, trusted, and verified recruitment pipelines, HireLink collects specific identifiers: Name, email address, corporate telephone numbers, academic certificates, national registration cards, and custom credential indices. During assessments, our system securely captures ambient browser proctoring metadata, including tab focus switches, blur time stamps, and session action durations.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">2. Non-Disclosure of Proprietary Security Algorithms</h3>
                  <p className="text-slate-400">
                    To prevent system gamification and preserve the legal and operational integrity of our testing pipelines, HireLink does not explicitly list, detail, or document the specific logical thresholds, event weights, or anti-cheat metrics utilized by our security rating engine. Our diagnostic proctor reports are intended solely for registered human recruiters to evaluate candidate integrity.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">3. Data Sharing & Security Restrictions</h3>
                  <p className="text-slate-400">
                    Your personal information is never sold, traded, or shared with third parties for marketing purposes. Access to candidate files, academic scores, and telemetry records is strictly confined to the authorized recruiters of the specific institution to which you applied, and system administrators at The Palace Tech House. All credentials and passwords are encrypted using robust bcrypt hashes, preventing unauthorized read access.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">4. Telemetry Log Retention & Rights of Deletion</h3>
                  <p className="text-slate-400">
                    All proctor telemetry event logs and exam session recordings are securely archived and automatically anonymized after 180 calendar days. Under Rwanda Law No. 46/2021, candidates may request the permanent deletion of their profile and uploaded assets by submitting an official deletion inquiry. Please note that such deletion will immediately withdraw all active applications from partner recruiter databases.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="font-extrabold text-slate-100 text-sm">5. Consent to Automated Verification</h3>
                  <p className="text-slate-400">
                    By submitting your certificate documents and launching an assessment, you explicitly consent to automated algorithmic checking for document duplicates, credential verification, and proctoring logs. You acknowledge that these mechanisms are necessary to guarantee a fair, secure, and equal opportunity environment for all applicants.
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-850 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5 text-slate-500 text-[10px]">
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            <span>Encrypted using robust, industry-standard Bcrypt cryptography.</span>
          </div>
          <button
            onClick={onClose}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-4 rounded-xl transition-all cursor-pointer"
          >
            I Acknowledge
          </button>
        </div>

      </div>
    </div>
  );
}
