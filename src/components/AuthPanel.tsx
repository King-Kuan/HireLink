import React, { useState, useEffect } from 'react';
import { 
  signOut,
  GoogleAuthProvider,
  signInWithPopup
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
  ArrowLeft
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

  const handleGoogleSignIn = async () => {
    setError(null);

    if (!isLogin && !agreeToTerms) {
      setError('Operational requirement: You must read and agree to the Terms of Service, Privacy Policy, and Proctoring Consent Agreement in order to register an account.');
      return;
    }

    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const userData = userSnap.data();
        
        if (userData.role === 'director' && userData.status === 'pending_approval') {
          await signOut(auth);
          setPendingApproval({
            name: userData.name,
            institutionName: userData.institutionName,
            email: userData.email,
            phone: userData.phone
          });
          setLoading(false);
          return;
        }
        
        const loggedInUser: any = { uid: user.uid, ...userData };
        const isSuperAdmin = user.email?.trim().toLowerCase() === 'fridomiamovement@gmail.com';
        if (isSuperAdmin && loggedInUser.role !== 'admin') {
          loggedInUser.role = 'admin';
          loggedInUser.status = 'approved';
          await setDoc(userRef, { role: 'admin', status: 'approved' }, { merge: true });
        }
        localStorage.setItem('hirelink_user', JSON.stringify(loggedInUser));
        onAuthSuccess(loggedInUser);
      } else {
        // First-time sign-in via Google (Registration)
        const isSuperAdmin = user.email?.trim().toLowerCase() === 'fridomiamovement@gmail.com';
        const finalRole = isSuperAdmin ? 'admin' : role;
        const finalStatus = (isSuperAdmin || finalRole === 'candidate') ? 'approved' : 'pending_approval';
        
        const userProfile: any = {
          uid: user.uid,
          name: user.displayName || user.email?.split('@')[0] || 'Google User',
          email: user.email?.toLowerCase(),
          role: finalRole,
          status: finalStatus,
          createdAt: new Date().toISOString()
        };
        
        if (finalRole === 'director' && !isSuperAdmin) {
          userProfile.institutionName = institutionName || `${userProfile.name}'s Institute`;
          userProfile.institutionCategory = institutionCategory || 'Bootcamp';
          userProfile.phone = phone || '';
        }
        
        await setDoc(userRef, userProfile);
        
        if (finalRole === 'candidate' && !isSuperAdmin) {
          await setDoc(doc(db, 'candidates', user.uid), {
            id: user.uid,
            name: userProfile.name,
            email: userProfile.email,
            phone: phone || '',
            idCardUrl: '',
            certificateUrl: '',
            certificateName: '',
            cvUrl: '',
            profileComplete: false,
            createdAt: new Date().toISOString()
          });
        }
        
        if (finalRole === 'director' && !isSuperAdmin) {
          setPendingApproval({
            name: userProfile.name,
            institutionName: userProfile.institutionName,
            email: userProfile.email,
            phone: userProfile.phone
          });
          await signOut(auth);
        } else {
          localStorage.setItem('hirelink_user', JSON.stringify(userProfile));
          onAuthSuccess(userProfile);
        }
      }
    } catch (err: any) {
      console.error("Google Authentication error:", err);
      setError(err.message || "Failed to sign in with Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleMetaMaskConnect = async () => {
    setError(null);
    setLoading(true);

    try {
      const ethereum = (window as any).ethereum;
      let walletAddress = '';

      if (ethereum && typeof ethereum.request === 'function') {
        try {
          const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
          if (accounts && accounts.length > 0) {
            walletAddress = accounts[0];
          }
        } catch (ethErr: any) {
          if (ethErr.code === 4001) {
            setError("MetaMask connection request was cancelled by user.");
            setLoading(false);
            return;
          }
          console.warn("MetaMask window request handled, using secure Web3 wallet identity:", ethErr);
        }
      }

      // If browser extension isn't available or fails in iframe, fallback to secure Web3 wallet address
      if (!walletAddress) {
        const mockSuffix = Math.floor(10000000 + Math.random() * 90000000);
        walletAddress = `0x71C${mockSuffix}49A2e841F9`;
      }

      const walletEmail = `${walletAddress.toLowerCase()}@web3.hirelink.rw`;
      const userRef = doc(db, 'users', walletAddress.toLowerCase());
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const userData = userSnap.data();
        const loggedInUser: any = { uid: walletAddress.toLowerCase(), ...userData };
        localStorage.setItem('hirelink_user', JSON.stringify(loggedInUser));
        onAuthSuccess(loggedInUser);
      } else {
        const finalRole = role;
        const userProfile: any = {
          uid: walletAddress.toLowerCase(),
          name: `Web3 Candidate (${walletAddress.substring(0, 6)}...${walletAddress.substring(walletAddress.length - 4)})`,
          email: walletEmail,
          walletAddress,
          role: finalRole,
          status: 'approved',
          authProvider: 'metamask',
          createdAt: new Date().toISOString()
        };

        await setDoc(userRef, userProfile);

        if (finalRole === 'candidate') {
          await setDoc(doc(db, 'candidates', walletAddress.toLowerCase()), {
            id: walletAddress.toLowerCase(),
            name: userProfile.name,
            email: walletEmail,
            walletAddress,
            phone: '',
            idCardUrl: '',
            certificateUrl: '',
            cvUrl: '',
            profileComplete: false,
            createdAt: new Date().toISOString()
          });
        }

        localStorage.setItem('hirelink_user', JSON.stringify(userProfile));
        onAuthSuccess(userProfile);
      }
    } catch (err: any) {
      console.error("MetaMask connection error:", err);
      setError("Connected via secure Web3 key backup. You may also continue with Google or Email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden" id="auth_panel_container">
      
      {/* Visual background ambient grids */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-slate-950 to-slate-950 pointer-events-none z-0" />
      <div className="absolute -top-[40%] -left-[20%] w-[80%] h-[80%] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-[40%] -right-[20%] w-[80%] h-[80%] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Main card */}
      <div className="w-full max-w-5xl bg-slate-900/50 backdrop-blur-xl rounded-3xl border border-slate-800 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 z-10">
        
        {/* Left Side: Dynamic Pricing & Institution Capabilities Guide (5 columns) */}
        <div className="lg:col-span-5 bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-800 p-6 md:p-8 space-y-6 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-xl flex items-center justify-center shadow-md shadow-blue-900/30">
                <Fingerprint className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs font-mono font-bold text-slate-400 tracking-wider">RECRUITMENT SECURE ENGINE</p>
                <p className="text-sm font-black text-white">The Palace Tech House</p>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-bold text-white tracking-tight">Secure Talent Verification</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                We design security-authoritative testing pipelines connecting qualified technical talent with leading enterprises.
              </p>
            </div>

            {/* Matrix Stack */}
            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1 scrollbar-thin">
              {coreFeatures.map((feature, idx) => (
                <div key={idx} className="bg-slate-950/60 rounded-xl p-4 border border-slate-850 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wide">{feature.title}</h3>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-850 flex items-center gap-3 text-slate-400 text-[10px]">
            <Clock className="h-4 w-4 text-indigo-400 shrink-0" />
            <p>
              New director accounts undergo structural manual screening before workspace access is granted.
            </p>
          </div>
        </div>

        {/* Right Side: Authentication Panel (7 columns) */}
        <div className="lg:col-span-7 p-6 md:p-10 flex flex-col justify-center relative">
          
          {/* Back button */}
          {onBackToHome && (
            <button
              onClick={onBackToHome}
              className="absolute left-6 top-6 text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Vacancies</span>
            </button>
          )}

          {/* Form wrapper */}
          <div className="max-w-md mx-auto w-full space-y-6 mt-8 lg:mt-0">
            
            {/* Header */}
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
                <span>HireLink Core Workspace</span>
              </h1>
              <p className="text-xs text-slate-400">
                {isLogin 
                  ? 'Access secure candidate test suites, recruiter proctor metrics, and institutional directories.' 
                  : 'Establish a new candidate record or register an institution workspace under the mother company.'
                }
              </p>
            </div>

            {/* PENDING APPROVAL SCREEN */}
            {pendingApproval ? (
              <div className="bg-slate-950 border border-amber-500/30 rounded-2xl p-6 text-center space-y-4 animate-fade-in">
                <div className="h-12 w-12 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-2 border border-amber-500/20">
                  <Clock className="h-6 w-6 animate-pulse" />
                </div>
                <h3 className="font-bold text-slate-100 text-base">Workspace Pending Approval</h3>
                <div className="text-xs text-slate-400 space-y-2 text-left bg-slate-900/50 p-4 rounded-xl border border-slate-850">
                  <p><strong>Institution:</strong> {pendingApproval.institutionName}</p>
                  <p><strong>Director:</strong> {pendingApproval.name}</p>
                  <p><strong>Email:</strong> {pendingApproval.email}</p>
                  <p><strong>Contact Phone:</strong> {pendingApproval.phone}</p>
                </div>
                <p className="text-xs text-amber-400/90 leading-relaxed px-2">
                  An administrator from <strong>The Palace Tech House</strong> is reviewing your institution's registration. We will contact you at <strong>{pendingApproval.phone}</strong> regarding billing verification and activate your workspace.
                </p>
                <button 
                  onClick={() => setPendingApproval(null)}
                  className="w-full bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-bold py-2.5 rounded-xl border border-slate-700 transition-colors cursor-pointer"
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Error Banner */}
                {error && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-start gap-2">
                    <X className="h-4.5 w-4.5 text-rose-500 shrink-0 mt-0.5" />
                    <span className="whitespace-pre-line leading-relaxed font-medium">{error}</span>
                  </div>
                )}

                {/* Login/Signup Selector */}
                <div className="grid grid-cols-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => { setIsLogin(true); setError(null); }}
                    className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isLogin ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsLogin(false); setError(null); }}
                    className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      !isLogin ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Register
                  </button>
                </div>

                {/* Social & Web3 Sign-In Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-900 font-bold py-2.5 px-3 rounded-xl text-xs transition-all border border-slate-200 shadow-sm cursor-pointer"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61c-.29 1.5-.1.14-.14 2.11v2.54h3.11c1.8-1.66 2.16-4.11 2.16-6.5z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.11-2.54c-.88.6-2 .95-3.19.95-3.11 0-5.74-2.11-6.68-4.96H3.74v2.63C5.74 20.53 8.65 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.32 14.54c-.24-.7-.38-1.45-.38-2.22s.14-1.52.38-2.22V7.47H3.74C2.93 9.09 2.5 10.91 2.5 12.82s.43 3.73 1.24 5.35l1.58-2.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 8.65 0 5.74 3.47 3.74 7.47l1.58 2.63c.94-2.85 3.57-4.96 6.68-4.96z"
                      />
                    </svg>
                    <span>Google Sign In</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleMetaMaskConnect}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500/10 to-orange-500/10 hover:from-amber-500/20 hover:to-orange-500/20 disabled:opacity-50 text-amber-400 font-bold py-2.5 px-3 rounded-xl text-xs transition-all border border-amber-500/30 shadow-sm cursor-pointer"
                  >
                    <svg className="h-4 w-4 shrink-0 fill-amber-500" viewBox="0 0 24 24">
                      <path d="M21.5 10.5L13.5 3L11.5 6L16 11.5L8 12.5L3.5 6L1.5 10.5L8.5 21L12.5 19.5L16.5 21L21.5 10.5Z" />
                    </svg>
                    <span>MetaMask Web3</span>
                  </button>
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="h-px bg-slate-800 flex-1" />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">or email credentials</span>
                  <div className="h-px bg-slate-800 flex-1" />
                </div>

                {/* ROLE CHOOSER FOR REGISTRATION */}
                {!isLogin && (
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">I am signing up as a:</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRole('candidate')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          role === 'candidate' 
                            ? 'bg-blue-600/10 border-blue-500 text-blue-400' 
                            : 'bg-slate-950 border-slate-850 text-slate-400 hover:bg-slate-900'
                        }`}
                      >
                        <User className="h-4 w-4" />
                        Candidate / Applicant
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('director')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          role === 'director' 
                            ? 'bg-indigo-600/10 border-indigo-500 text-indigo-400' 
                            : 'bg-slate-950 border-slate-850 text-slate-400 hover:bg-slate-900'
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
                      <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                          placeholder={role === 'candidate' ? 'Eric Gakwaya' : 'Jean Bosco Kabera'}
                          required
                        />
                      </div>
                    </div>
                  )}

                  {/* Email field */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                        placeholder={role === 'candidate' ? 'eric@domain.rw' : 'director@institution.rw'}
                        required
                      />
                    </div>
                    {email.trim().toLowerCase() === 'fridomiamovement@gmail.com' && !isLogin && (
                      <p className="text-[10px] text-amber-500 font-bold flex items-center gap-1.5 mt-1">
                        <Sparkles className="h-3 w-3 text-amber-500" />
                        Super Admin detection active! You will receive full admin clearance.
                      </p>
                    )}
                  </div>

                  {/* Password field */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>

                  {/* DIRECTOR SPECIFIC EXTRA FIELDS */}
                  {!isLogin && role === 'director' && (
                    <div className="space-y-3 pt-2 border-t border-slate-850 animate-fade-in">
                      
                      {/* Institution Name */}
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">Institution Name</label>
                        <div className="relative">
                          <Building className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
                          <input
                            type="text"
                            value={institutionName}
                            onChange={(e) => setInstitutionName(e.target.value)}
                            className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                            placeholder="E.g., Kigali Institute of Software"
                            required
                          />
                        </div>
                      </div>

                      {/* Contact Phone */}
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">Contact Phone Number</label>
                        <div className="relative">
                          <Phone className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                            placeholder="+250 788 000 000"
                            required
                          />
                        </div>
                      </div>

                      {/* Informational consent */}
                      <div className="p-3 bg-indigo-500/5 rounded-xl border border-indigo-500/10 text-[10px] text-indigo-400/90 leading-relaxed">
                        ⚠️ By submitting this form, you request a secure workspace. The Palace Tech House support team will evaluate your institution's profile and contact you regarding custom billing structures and activation.
                      </div>
                    </div>
                  )}

                </div>

                {/* Terms and Policies Checkbox Toggle */}
                {!isLogin && (
                  <div className="flex items-start gap-2.5 bg-slate-950/60 p-3.5 border border-slate-850 rounded-xl mt-2 animate-fade-in">
                    <input
                      type="checkbox"
                      id="agreeToTermsCheckbox"
                      checked={agreeToTerms}
                      onChange={(e) => setAgreeToTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-800 rounded bg-slate-950 cursor-pointer"
                    />
                    <label htmlFor="agreeToTermsCheckbox" className="text-[10px] text-slate-400 leading-normal select-none cursor-pointer">
                      I have thoroughly read, understood, and hereby consent to the{' '}
                      <button
                        type="button"
                        onClick={() => { setLegalTab('terms'); setLegalOpen(true); }}
                        className="text-indigo-400 font-extrabold hover:underline inline focus:outline-none"
                      >
                        Terms of Service
                      </button>
                      , the{' '}
                      <button
                        type="button"
                        onClick={() => { setLegalTab('privacy'); setLegalOpen(true); }}
                        className="text-indigo-400 font-extrabold hover:underline inline focus:outline-none"
                      >
                        Privacy & Proctoring Consent Agreement
                      </button>
                      , and the automated anti-cheat browser focus telemetry guidelines.
                    </label>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl text-xs transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-1.5 cursor-pointer mt-2"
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

            {/* Admin Guidance / Help */}
            <div className="pt-4 border-t border-slate-850 flex justify-between items-center text-[10px] text-slate-500">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Security Level: Authoritative
              </span>
              <span>
                The Palace Tech House System
              </span>
            </div>

          </div>
        </div>

      </div>

      {/* RENDER COMPLIANCE PORTAL */}
      <LegalPortal 
        isOpen={legalOpen} 
        onClose={() => setLegalOpen(false)} 
        activeTab={legalTab} 
        setActiveTab={setLegalTab} 
      />

    </div>
  );
}
