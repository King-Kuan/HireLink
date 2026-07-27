import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  signOut
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc,
  query,
  collection,
  where,
  getDocs
} from 'firebase/firestore';
import { auth, db, hashPassword, comparePassword } from '../firebase';
import LegalPortal from './LegalPortal';
import PasswordResetModal from './PasswordResetModal';
import { 
  Fingerprint, 
  Building2, 
  User, 
  Mail, 
  Lock, 
  Phone, 
  ShieldCheck, 
  Sparkles, 
  Check, 
  X, 
  Building, 
  GraduationCap, 
  Clock,
  HelpCircle,
  ArrowLeft,
  KeyRound
} from 'lucide-react';

interface AuthPanelProps {
  onAuthSuccess: (user: any) => void;
  initialIsLogin?: boolean;
  onBackToHome?: () => void;
}

export default function AuthPanel({ onAuthSuccess, initialIsLogin = true, onBackToHome }: AuthPanelProps) {
  const [isLogin, setIsLogin] = useState(initialIsLogin);
  const [role, setRole] = useState<'candidate' | 'director'>('candidate');

  useEffect(() => {
    setIsLogin(initialIsLogin);
  }, [initialIsLogin]);
  
  // Basic Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Director Extra States
  const [institutionName, setInstitutionName] = useState('');
  const [institutionCategory, setInstitutionCategory] = useState('Bootcamp');
  const [phone, setPhone] = useState('');
  
  // Compliance & Terms States
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'faq' | 'terms' | 'privacy'>('faq');

  // Status feedback states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingApproval, setPendingApproval] = useState<any | null>(null);

  // Password Reset states
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [resetTokenFromUrl, setResetTokenFromUrl] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('resetToken');
      if (token) {
        setResetTokenFromUrl(token);
        setForgotModalOpen(true);
      }
    }
  }, []);

  // Core application capability list shown on secure portal
  const coreFeatures = [
    {
      title: "Verified Degree & Credentials",
      desc: "Automatic matching and verification of academic certificates, minimizing human bias."
    },
    {
      title: "Secure Proctor Environment",
      desc: "Comprehensive session monitoring, browser blur tracking, and custom HL-XXXX entry codes."
    },
    {
      title: "Standard Psychometrics",
      desc: "Structured exams in Cognitive Ability, Work Ethic, Stress Tolerance, and specialized tech."
    },
    {
      title: "Unified Administration",
      desc: "Direct administrative control over recruitment monitors, active vacancies, and subscription upgrades."
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isLogin && !agreeToTerms) {
      setError('Operational requirement: You must read and agree to the Terms of Service, Privacy Policy, and Proctoring Consent Agreement in order to register an account.');
      return;
    }

    setLoading(true);

    try {
      const emailLower = email.trim().toLowerCase();
      
      if (isLogin) {
        // --- CUSTOM FIRESTORE AUTH SIGN IN ---
        const authRef = doc(db, 'user_auth', emailLower);
        const authSnap = await getDoc(authRef);
        
        let authData: any = null;
        let uid = '';
        let isCorrect = false;

        if (!authSnap.exists()) {
          // Check if there is an unclaimed user in the global users collection with this email
          const q = query(
            collection(db, 'users'), 
            where('email', '==', emailLower),
            where('status', '==', 'unclaimed')
          );
          const qSnap = await getDocs(q);
          
          if (!qSnap.empty) {
            const unclaimedDoc = qSnap.docs[0];
            const uData = unclaimedDoc.data();
            const allowedRoles = ['recruiter', 'coordinator', 'registrar', 'examiner'];
            
            if (!allowedRoles.includes(uData.role)) {
              setError('Invalid email or password combination.');
              setLoading(false);
              return;
            }

            // Yes! This is a pre-created staff/recruiter claiming their account for the first time.
            if (password.length < 6) {
              setError(`Welcome ${uData.role.toUpperCase()}! Please set a secure password (at least 6 characters) to claim your HireLink account and sign in.`);
              setLoading(false);
              return;
            }
            
            uid = unclaimedDoc.id;
            
            // 1. Compute password hash
            const computedHash = await hashPassword(password);
            
            // 2. Create user_auth record
            await setDoc(doc(db, 'user_auth', emailLower), {
              uid,
              email: emailLower,
              passwordHash: computedHash,
              role: uData.role,
              createdAt: new Date().toISOString()
            });
            
            // 3. Update status in global users collection to 'approved'
            await setDoc(doc(db, 'users', uid), {
              status: 'approved'
            }, { merge: true });
            
            // 4. Update status in companies subcollection if companyId exists and they are recruiter
            if (uData.role === 'recruiter' && uData.companyId) {
              await setDoc(doc(db, 'companies', uData.companyId, 'users', uid), {
                status: 'approved'
              }, { merge: true });
            }
            
            isCorrect = true;
            authData = {
              uid,
              email: emailLower,
              passwordHash: computedHash,
              role: uData.role
            };
          } else {
            setError('Invalid email or password combination.');
            setLoading(false);
            return;
          }
        } else {
          authData = authSnap.data();
          uid = authData.uid;
          isCorrect = await comparePassword(password, authData.passwordHash);
          
          if (!isCorrect) {
            // Check for legacy SHA-256 hash format to prevent locking out existing accounts
            try {
              const msgBuffer = new TextEncoder().encode(password);
              const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
              const hashArray = Array.from(new Uint8Array(hashBuffer));
              const legacyHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
              if (authData.passwordHash === legacyHash || authData.passwordHash === password) {
                isCorrect = true;
                // Auto-upgrade legacy hash to high-security bcrypt
                const newBcryptHash = await hashPassword(password);
                await setDoc(authRef, { ...authData, passwordHash: newBcryptHash }, { merge: true });
              }
            } catch (e) {
              if (authData.passwordHash === password) {
                isCorrect = true;
              }
            }
          }
        }
        
        if (!isCorrect) {
          setError('Invalid email or password combination.');
          setLoading(false);
          return;
        }
        const isSuperAdmin = emailLower === 'fridomiamovement@gmail.com';
        
        // Fetch User profile from Firestore
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          
          if (userData.role === 'director' && userData.status === 'pending_approval') {
            setPendingApproval({
              name: userData.name,
              institutionName: userData.institutionName,
              email: userData.email,
              phone: userData.phone
            });
            setLoading(false);
            return;
          }
          
          const loggedInUser: any = { uid, ...userData };
          if (isSuperAdmin && loggedInUser.role !== 'admin') {
            loggedInUser.role = 'admin';
            loggedInUser.status = 'approved';
            await setDoc(doc(db, 'users', uid), { role: 'admin', status: 'approved' }, { merge: true });
          }
          localStorage.setItem('hirelink_user', JSON.stringify(loggedInUser));
          onAuthSuccess(loggedInUser);
        } else {
          // Fallback if auth exists but profile document missing
          const defaultUser = {
            uid,
            name: email.split('@')[0],
            email: emailLower,
            role: isSuperAdmin ? 'admin' : 'candidate',
            status: 'approved',
            createdAt: new Date().toISOString()
          };
          await setDoc(doc(db, 'users', uid), defaultUser);
          localStorage.setItem('hirelink_user', JSON.stringify(defaultUser));
          onAuthSuccess(defaultUser);
        }
      } else {
        // --- CUSTOM FIRESTORE AUTH SIGN UP ---
        const authRef = doc(db, 'user_auth', emailLower);
        const authSnap = await getDoc(authRef);
        
        if (authSnap.exists()) {
          setError('This email is already registered. Please sign in instead.');
          setLoading(false);
          return;
        }
        
        if (password.length < 6) {
          setError('Password must be at least 6 characters long.');
          setLoading(false);
          return;
        }
        
        // Generate a clean randomized unique ID
        const uid = `u_ep_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
        
        // Generate password hash
        const computedHash = await hashPassword(password);
        
        // Auto-detect Super Admin
        const isSuperAdmin = emailLower === 'fridomiamovement@gmail.com';
        const finalRole = isSuperAdmin ? 'admin' : role;
        const finalStatus = (isSuperAdmin || finalRole === 'candidate') ? 'approved' : 'pending_approval';

        // Write custom auth record
        await setDoc(authRef, {
          uid,
          email: emailLower,
          passwordHash: computedHash,
          role: finalRole,
          createdAt: new Date().toISOString()
        });

        const userProfile: any = {
          uid,
          name,
          email: emailLower,
          role: finalRole,
          status: finalStatus,
          createdAt: new Date().toISOString()
        };

        if (finalRole === 'director' && !isSuperAdmin) {
          userProfile.institutionName = institutionName;
          userProfile.institutionCategory = institutionCategory;
          userProfile.phone = phone;
        }

        // Save to global users collection
        await setDoc(doc(db, 'users', uid), userProfile);

        // If candidate, initialize a document in candidates collection
        if (finalRole === 'candidate' && !isSuperAdmin) {
          await setDoc(doc(db, 'candidates', uid), {
            id: uid,
            name,
            email: emailLower,
            phone: '',
            idCardUrl: '',
            certificateUrl: '',
            certificateName: '',
            cvUrl: '',
            profileComplete: false,
            createdAt: new Date().toISOString()
          });
        }

        // If director and pending approval
        if (finalRole === 'director' && !isSuperAdmin) {
          setPendingApproval({
            name: userProfile.name,
            institutionName: userProfile.institutionName,
            email: userProfile.email,
            phone: userProfile.phone
          });
        } else {
          localStorage.setItem('hirelink_user', JSON.stringify(userProfile));
          onAuthSuccess(userProfile);
        }
      }
    } catch (err: any) {
      console.error("Custom Authentication error:", err);
      setError(err.message || 'An unexpected authentication error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden transition-colors duration-300" id="auth_panel_container">
      
      {/* Visual background ambient grids */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-200/40 via-slate-50 to-slate-100 dark:from-blue-900/20 dark:via-slate-950 dark:to-slate-950 pointer-events-none z-0" />
      <div className="absolute -top-[40%] -left-[20%] w-[80%] h-[80%] bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-[40%] -right-[20%] w-[80%] h-[80%] bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Main card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.98, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl bg-white/95 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 z-10 transition-all duration-300"
      >
        
        {/* Left Side: Capabilities & Verification Guide (5 columns) */}
        <div className="lg:col-span-5 bg-slate-100/80 dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-6 flex flex-col justify-between transition-colors">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-xl flex items-center justify-center shadow-md shadow-blue-500/20">
                <Fingerprint className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 tracking-wider uppercase">RECRUITMENT SECURE ENGINE</p>
                <p className="text-sm font-black text-slate-900 dark:text-white">The Palace Tech House</p>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Proctored Talent Verification</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                We engineer security-authoritative testing pipelines connecting qualified technical talent with leading enterprise organizations.
              </p>
            </div>

            {/* Matrix Stack */}
            <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-1 scrollbar-thin">
              {coreFeatures.map((feature, idx) => (
                <div key={idx} className="bg-white dark:bg-slate-950/60 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 space-y-1.5 shadow-sm transition-all hover:border-indigo-400/50">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <h3 className="text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wide">{feature.title}</h3>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-normal">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center gap-3 text-slate-500 dark:text-slate-400 text-[10px]">
            <Clock className="h-4 w-4 text-indigo-500 shrink-0" />
            <p className="leading-normal font-medium">
              New director accounts undergo structural manual screening before workspace access is activated.
            </p>
          </div>
        </div>

        {/* Right Side: Animated Authentication Panel (7 columns) */}
        <div className="lg:col-span-7 p-6 md:p-10 flex flex-col justify-between relative bg-white dark:bg-slate-900/60 transition-colors">
          
          {/* Back button */}
          {onBackToHome && (
            <button
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-white transition-colors cursor-pointer mb-4"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Vacancies</span>
            </button>
          )}

          {/* Form wrapper */}
          <div className="max-w-md mx-auto w-full space-y-5 my-auto">
            
            {/* PENDING APPROVAL SCREEN */}
            {pendingApproval ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-amber-50 dark:bg-slate-950 border border-amber-300 dark:border-amber-500/30 rounded-2xl p-6 text-center space-y-4 shadow-sm"
              >
                <div className="h-12 w-12 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-2 border border-amber-500/20">
                  <Clock className="h-6 w-6 animate-pulse" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Workspace Pending Approval</h3>
                <div className="text-xs text-slate-700 dark:text-slate-400 space-y-2 text-left bg-white dark:bg-slate-900/50 p-4 rounded-xl border border-amber-200 dark:border-slate-800">
                  <p><strong>Institution:</strong> {pendingApproval.institutionName}</p>
                  <p><strong>Director:</strong> {pendingApproval.name}</p>
                  <p><strong>Email:</strong> {pendingApproval.email}</p>
                  <p><strong>Contact Phone:</strong> {pendingApproval.phone}</p>
                </div>
                <p className="text-xs text-amber-700 dark:text-amber-400/90 leading-relaxed px-2 font-medium">
                  An administrator from <strong>The Palace Tech House</strong> is reviewing your institution's registration. We will contact you at <strong>{pendingApproval.phone}</strong> regarding billing verification and activate your workspace.
                </p>
                <button 
                  onClick={() => setPendingApproval(null)}
                  className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold py-2.5 rounded-xl border border-slate-800 transition-colors cursor-pointer"
                >
                  Return to Login
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Error Banner */}
                {error && (
                  <motion.div 
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/30 rounded-xl text-rose-700 dark:text-rose-400 text-xs flex items-start gap-2 shadow-sm"
                  >
                    <X className="h-4.5 w-4.5 text-rose-600 dark:text-rose-500 shrink-0 mt-0.5" />
                    <span className="whitespace-pre-line leading-relaxed font-medium">{error}</span>
                  </motion.div>
                )}

                {/* Login/Signup Selector Switch */}
                <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-inner">
                  <button
                    type="button"
                    onClick={() => { setIsLogin(true); setError(null); }}
                    className={`py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      isLogin 
                        ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-white shadow-md' 
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsLogin(false); setError(null); }}
                    className={`py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      !isLogin 
                        ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-white shadow-md' 
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Register
                  </button>
                </div>

                {/* ANIMATED FORM CONTENT BODY */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={isLogin ? 'login-form' : 'register-form'}
                    initial={{ opacity: 0, x: isLogin ? -10 : 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: isLogin ? 10 : -10 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    {/* ROLE CHOOSER FOR REGISTRATION */}
                    {!isLogin && (
                      <div className="space-y-1.5 pb-1">
                        <label className="block text-[10px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Account Type</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setRole('candidate')}
                            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                              role === 'candidate' 
                                ? 'bg-blue-50 dark:bg-blue-600/15 border-blue-500 text-blue-700 dark:text-blue-300 shadow-sm' 
                                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100'
                            }`}
                          >
                            <User className="h-4 w-4" />
                            Candidate / Applicant
                          </button>
                          <button
                            type="button"
                            onClick={() => setRole('director')}
                            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                              role === 'director' 
                                ? 'bg-indigo-50 dark:bg-indigo-600/15 border-indigo-500 text-indigo-700 dark:text-indigo-300 shadow-sm' 
                                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100'
                            }`}
                          >
                            <Building2 className="h-4 w-4" />
                            Workspace Director
                          </button>
                        </div>
                      </div>
                    )}

                    {/* INPUT FIELDS STACK */}
                    <div className="space-y-3">
                      
                      {/* Name field (signup only) */}
                      {!isLogin && (
                        <div className="space-y-1">
                          <label className="block text-[10px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Full Name</label>
                          <div className="relative">
                            <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                            <input
                              type="text"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                              placeholder={role === 'candidate' ? 'Eric Gakwaya' : 'Jean Bosco Kabera'}
                              required
                            />
                          </div>
                        </div>
                      )}

                      {/* Email field */}
                      <div className="space-y-1">
                        <label className="block text-[10px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Email Address</label>
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            placeholder={role === 'candidate' ? 'eric@domain.rw' : 'director@institution.rw'}
                            required
                          />
                        </div>
                        {email.trim().toLowerCase() === 'fridomiamovement@gmail.com' && !isLogin && (
                          <p className="text-[10px] text-amber-600 dark:text-amber-500 font-bold flex items-center gap-1.5 mt-1">
                            <Sparkles className="h-3 w-3 text-amber-500" />
                            Super Admin detection active! You will receive full admin clearance.
                          </p>
                        )}
                      </div>

                      {/* Password field */}
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <label className="block text-[10px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Password</label>
                          {isLogin && (
                            <button
                              type="button"
                              onClick={() => setForgotModalOpen(true)}
                              className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <KeyRound className="h-3 w-3" />
                              <span>Forgot Password?</span>
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                          <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            placeholder="••••••••"
                            required
                          />
                        </div>
                      </div>

                      {/* DIRECTOR SPECIFIC EXTRA FIELDS */}
                      {!isLogin && role === 'director' && (
                        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                          
                          {/* Institution Name */}
                          <div className="space-y-1">
                            <label className="block text-[10px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Institution Name</label>
                            <div className="relative">
                              <Building className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                              <input
                                type="text"
                                value={institutionName}
                                onChange={(e) => setInstitutionName(e.target.value)}
                                className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                placeholder="E.g., Kigali Institute of Software"
                                required
                              />
                            </div>
                          </div>

                          {/* Contact Phone */}
                          <div className="space-y-1">
                            <label className="block text-[10px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider uppercase">Contact Phone Number</label>
                            <div className="relative">
                              <Phone className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                              <input
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                placeholder="+250 788 000 000"
                                required
                              />
                            </div>
                          </div>

                          {/* Informational consent */}
                          <div className="p-3 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl border border-indigo-200 dark:border-indigo-500/20 text-[10px] text-indigo-800 dark:text-indigo-300 leading-relaxed font-medium">
                            ⚠️ By submitting this form, you request a secure workspace. The Palace Tech House support team will evaluate your institution's profile and contact you regarding custom billing structures and activation.
                          </div>
                        </div>
                      )}

                    </div>

                    {/* Terms and Policies Checkbox Toggle */}
                    {!isLogin && (
                      <div className="flex items-start gap-2.5 bg-slate-50 dark:bg-slate-950/60 p-3.5 border border-slate-200 dark:border-slate-800 rounded-xl mt-2">
                        <input
                          type="checkbox"
                          id="agreeToTermsCheckbox"
                          checked={agreeToTerms}
                          onChange={(e) => setAgreeToTerms(e.target.checked)}
                          className="mt-0.5 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-800 rounded bg-white dark:bg-slate-950 cursor-pointer"
                        />
                        <label htmlFor="agreeToTermsCheckbox" className="text-[10px] text-slate-600 dark:text-slate-400 leading-normal select-none cursor-pointer font-medium">
                          I have thoroughly read, understood, and hereby consent to the{' '}
                          <button
                            type="button"
                            onClick={() => { setLegalTab('terms'); setLegalOpen(true); }}
                            className="text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline inline focus:outline-none"
                          >
                            Terms of Service
                          </button>
                          , the{' '}
                          <button
                            type="button"
                            onClick={() => { setLegalTab('privacy'); setLegalOpen(true); }}
                            className="text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline inline focus:outline-none"
                          >
                            Privacy & Proctoring Consent Agreement
                          </button>
                          , and the automated anti-cheat browser focus telemetry guidelines.
                        </label>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-extrabold py-3.5 px-4 rounded-xl text-xs transition-all shadow-lg shadow-indigo-600/20 active:scale-[0.99] flex items-center justify-center gap-1.5 cursor-pointer mt-3"
                >
                  {loading ? (
                    <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck className="h-4.5 w-4.5" />
                      <span>{isLogin ? 'Establish Secure Connection' : 'Generate Authorized Credentials'}</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* RELOCATED INTRODUCTORY WORDS: Placed below the form as requested */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.3 }}
              className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 text-center space-y-1.5"
            >
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/50 rounded-full text-[10px] font-extrabold text-indigo-700 dark:text-indigo-300">
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
                <span>HireLink Proctored Workspace</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed font-normal">
                {isLogin 
                  ? 'Access secure candidate test suites, live proctor telemetry metrics, and verified candidate dossier archives.' 
                  : 'Establish a candidate account or register an authorized institution workspace under The Palace Tech House.'
                }
              </p>
            </motion.div>

            {/* Footer level guidance */}
            <div className="pt-3 flex justify-between items-center text-[10px] text-slate-500 dark:text-slate-500 font-medium">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-500" />
                Authoritative Security Clearance
              </span>
              <span>
                The Palace Tech House System
              </span>
            </div>

          </div>
        </div>

      </motion.div>

      {/* RENDER COMPLIANCE PORTAL */}
      <LegalPortal 
        isOpen={legalOpen} 
        onClose={() => setLegalOpen(false)} 
        activeTab={legalTab} 
        setActiveTab={setLegalTab} 
      />

      {/* RENDER PASSWORD RESET MODAL */}
      <PasswordResetModal
        isOpen={forgotModalOpen}
        onClose={() => setForgotModalOpen(false)}
        initialToken={resetTokenFromUrl}
        prefilledEmail={email}
        onResetSuccess={(resetEmail) => {
          setEmail(resetEmail);
          setIsLogin(true);
        }}
      />

    </div>
  );
}
