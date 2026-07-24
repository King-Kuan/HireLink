import React, { useState, useEffect } from 'react';
import { 
  KeyRound, 
  Mail, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  ArrowRight, 
  ShieldCheck, 
  Sparkles, 
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';
import { 
  requestPasswordReset, 
  validatePasswordResetToken, 
  executePasswordReset 
} from '../utils/passwordResetService';

interface PasswordResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialToken?: string;
  prefilledEmail?: string;
  onResetSuccess?: (email: string) => void;
}

export default function PasswordResetModal({
  isOpen,
  onClose,
  initialToken = '',
  prefilledEmail = '',
  onResetSuccess
}: PasswordResetModalProps) {
  const [step, setStep] = useState<'request' | 'sent' | 'reset' | 'success'>('request');
  const [email, setEmail] = useState(prefilledEmail);
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    token?: string;
    resetLink?: string;
    sentViaResend?: boolean;
    message?: string;
  } | null>(null);

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialToken && initialToken.trim()) {
      setToken(initialToken.trim());
      setStep('reset');
    } else if (prefilledEmail) {
      setEmail(prefilledEmail);
    }
  }, [initialToken, prefilledEmail, isOpen]);

  if (!isOpen) return null;

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await requestPasswordReset(email);
      setSuccessInfo(res);
      setToken(res.token || '');
      setStep('sent');
    } catch (err: any) {
      setError(err?.message || 'Failed to request password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);

    try {
      await executePasswordReset(token, newPassword);
      setStep('success');
      if (onResetSuccess && email) {
        onResetSuccess(email);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to update password. Please check your token.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full shadow-2xl p-6 text-slate-100 relative overflow-hidden space-y-5">
        
        {/* Header decoration */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1.5 rounded-lg transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Title Block */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-indigo-600/20 border border-indigo-500/30 rounded-xl flex items-center justify-center text-indigo-400 shrink-0">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">HireLink Password Reset</h3>
            <p className="text-xs text-slate-400">High-Security Bcrypt Auth Encryption</p>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {/* STEP 1: REQUEST EMAIL */}
        {step === 'request' && (
          <form onSubmit={handleRequestReset} className="space-y-4 text-xs">
            <p className="text-slate-300 leading-relaxed">
              Enter the email address registered with your HireLink candidate or workspace account. We will send you an official password reset link and token via Resend.
            </p>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">Your Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. user@domain.rw"
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-indigo-900/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  <span>Send Reset Email via Resend</span>
                </>
              )}
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setStep('reset')}
                className="text-[11px] text-indigo-400 hover:underline font-semibold cursor-pointer"
              >
                Already have a Reset Token? Click here to set a new password
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: DISPATCHED / SENT CONFIRMATION */}
        {step === 'sent' && (
          <div className="space-y-4 text-xs">
            <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-indigo-400 font-bold">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                <span>Password Reset Email Dispatched</span>
              </div>
              <p className="text-slate-300 leading-relaxed text-[11px]">
                {successInfo?.message || 'Instructions have been dispatched to your email address.'}
              </p>
            </div>

            {/* Token & Direct Link Box */}
            {token && (
              <div className="bg-slate-950 p-3.5 border border-slate-800 rounded-xl space-y-2.5">
                <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  <span>Your Reset Token:</span>
                  <button
                    onClick={() => copyToClipboard(token)}
                    className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Token'}</span>
                  </button>
                </div>
                <div className="bg-slate-900 px-3 py-2 rounded-lg font-mono text-indigo-300 font-bold text-center text-sm border border-indigo-900/50 break-all">
                  {token}
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep('reset')}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl transition-colors cursor-pointer text-xs flex items-center justify-center gap-1.5"
              >
                <span>Proceed to Enter New Password</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: RESET EXECUTION FORM */}
        {step === 'reset' && (
          <form onSubmit={handleExecuteReset} className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">Reset Token</label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="rst_..."
                className="w-full text-xs font-mono bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-indigo-300 focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
            </div>

            <div className="p-3 bg-indigo-950/30 border border-indigo-900/50 rounded-xl text-[10px] text-indigo-300 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-400 shrink-0" />
              <span>Your password will be encrypted using standard Bcrypt password salt rounds.</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="h-4.5 w-4.5" />
                  <span>Update Password & Secure Account</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 4: SUCCESS */}
        {step === 'success' && (
          <div className="text-center space-y-4 py-2 text-xs">
            <div className="h-12 w-12 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-7 w-7" />
            </div>

            <h4 className="text-base font-bold text-white">Password Updated Successfully!</h4>

            <p className="text-slate-300 text-xs leading-relaxed">
              Your password has been securely updated using high-security Bcrypt technology. You can now log in to your HireLink account with your new password.
            </p>

            <button
              onClick={onClose}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition-colors cursor-pointer text-xs"
            >
              Back to Sign In
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
