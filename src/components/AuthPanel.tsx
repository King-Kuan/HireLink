import React, { useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut 
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc 
} from 'firebase/firestore';
import { auth, db } from '../firebase';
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
  
  // Status feedback states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingApproval, setPendingApproval] = useState<any | null>(null);

  // Institution Tiers and Capabilities Definition
  const pricingTiers = [
    {
      name: 'Academic Institute',
      category: 'Higher Education',
      desc: 'Tailored for universities and colleges verifying degree-holders.',
      can: [
        'Post standard job listings',
        'Filter applications by degree criteria',
        'Verify basic candidate physical ID on site',
        'View candidate profile & resume archives'
      ],
      cannot: [
        'Real-time anti-cheat browser tab tracking',
        'MediaPipe facial & spatial proctor monitoring',
        'Global question bank upload permissions',
        '90%+ Levenshtein duplicate screening algorithm',
        'Add custom recruiting/proctoring staff'
      ]
    },
    {
      name: 'Professional Bootcamp',
      category: 'Coding Bootcamps & HR Firms',
      desc: 'Ideal for technical bootcamps and recruiting agencies evaluating mid-level staff.',
      can: [
        'Everything in Academic Tier',
        'Issue HL attending codes (HL-XXXX-XXXX)',
        'Post up to 10 concurrent active listings',
        'Run custom psychometric tests with configurable passing marks',
        'Authorize retake attempts for approved appeals'
      ],
      cannot: [
        'Live anti-cheat surveillance dashboard',
        'MediaPipe continuous camera video recording',
        'Automated central question duplicate rejection',
        'Sovereign multi-tenant corporate manager access'
      ]
    },
    {
      name: 'Sovereign Enterprise',
      category: 'Government & Corporations',
      desc: 'The ultimate security-first recruitment system for massive hiring drives.',
      can: [
        'Unlimited active vacancies & recruiter staff onboarding',
        'Full MediaPipe eye & head vector tracking proctoring',
        'Browser tab focus-loss prevention and automatic session lockout',
        'Sound level decibel tracking and audio proctor stream',
        'Full 90%+ Levenshtein duplication check to block copied questions',
        'Sovereign sub-collection workspace mapping',
        '24/7 dedicated support team from The Palace Tech House'
      ],
      cannot: []
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        // Handle Unified Sign In
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const uid = userCredential.user.uid;
        
        // Fetch User profile from Firestore
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          
          if (userData.role === 'director' && userData.status === 'pending_approval') {
            // For pending directors, sign out and show warning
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
          
          onAuthSuccess({ uid, ...userData });
        } else {
          // Fallback if auth exists but firestore profile missing (e.g. legacy or seed discrepancy)
          // Automatically register as candidate
          const defaultUser = {
            uid,
            name: userCredential.user.displayName || email.split('@')[0],
            email,
            role: email === 'fridomiamovement@gmail.com' ? 'admin' : 'candidate',
            status: 'approved'
          };
          await setDoc(doc(db, 'users', uid), defaultUser);
          onAuthSuccess(defaultUser);
        }
      } else {
        // Handle Unified Sign Up
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const uid = userCredential.user.uid;

        // Auto-detect Super Admin
        const isSuperAdmin = email.trim().toLowerCase() === 'fridomiamovement@gmail.com';
        const finalRole = isSuperAdmin ? 'admin' : role;
        const finalStatus = (isSuperAdmin || role === 'candidate') ? 'approved' : 'pending_approval';

        const userProfile: any = {
          uid,
          name,
          email: email.trim().toLowerCase(),
          role: finalRole,
          status: finalStatus,
          createdAt: new Date().toISOString()
        };

        if (role === 'director' && !isSuperAdmin) {
          userProfile.institutionName = institutionName;
          userProfile.institutionCategory = institutionCategory;
          userProfile.phone = phone;
        }

        // Save to global users collection
        await setDoc(doc(db, 'users', uid), userProfile);

        // If candidate, initialize a document in candidates collection
        if (role === 'candidate' && !isSuperAdmin) {
          await setDoc(doc(db, 'candidates', uid), {
            id: uid,
            name,
            email: email.trim().toLowerCase(),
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
        if (role === 'director' && !isSuperAdmin) {
          setPendingApproval({
            name,
            institutionName,
            email,
            phone
          });
          await signOut(auth);
        } else {
          onAuthSuccess(userProfile);
        }
      }
    } catch (err: any) {
      console.error("Authentication error:", err);
      if (err.code === 'auth/email-already-in-use') {
        setError('This email is already registered. Please sign in instead.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password must be at least 6 characters long.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Please provide a valid email address.');
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        setError('Invalid email or password combination.');
      } else {
        setError(err.message || 'An unexpected authentication error occurred.');
      }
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
              <h2 className="text-lg font-bold text-white tracking-tight">Institution Tier Capabilities</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                We design security-authoritative testing pipelines for Rwandan and global institutes. Tiers are defined by strict functional capabilities. Pricing is custom configured based on active test sits.
              </p>
            </div>

            {/* Matrix Stack */}
            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1 scrollbar-thin">
              {pricingTiers.map((tier, idx) => (
                <div key={idx} className="bg-slate-950/60 rounded-xl p-4 border border-slate-850 space-y-2">
                  <div className="flex justify-between items-start">
                    <h3 className="text-xs font-bold text-blue-400 uppercase tracking-wide">{tier.name}</h3>
                    <span className="text-[9px] bg-slate-800 text-slate-300 font-bold px-1.5 py-0.5 rounded uppercase">
                      {tier.category}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 italic leading-snug">{tier.desc}</p>
                  
                  {/* Capabilities Can/Cannot lists */}
                  <div className="space-y-1.5 pt-1.5 border-t border-slate-900 text-[10px]">
                    {tier.can.map((item, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-300">
                        <Check className="h-3 w-3 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                    {tier.cannot.map((item, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-500">
                        <X className="h-3 w-3 text-rose-500 shrink-0 mt-0.5" />
                        <span className="line-through">{item}</span>
                      </div>
                    ))}
                  </div>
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
                  <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center gap-2">
                    <X className="h-4.5 w-4.5 text-rose-500 shrink-0" />
                    <span>{error}</span>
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

                      {/* Institution Category dropdown */}
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-400 tracking-wider uppercase">Institution Category</label>
                        <select
                          value={institutionCategory}
                          onChange={(e) => setInstitutionCategory(e.target.value)}
                          className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3.5 text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
                        >
                          <option value="Academic">Higher Education Institute</option>
                          <option value="Bootcamp">Coding Bootcamp / Training Center</option>
                          <option value="Corporate">Enterprise Corporation</option>
                          <option value="Government">Government / Sovereign Agency</option>
                        </select>
                      </div>

                      {/* Informational consent */}
                      <div className="p-3 bg-indigo-500/5 rounded-xl border border-indigo-500/10 text-[10px] text-indigo-400/90 leading-relaxed">
                        ⚠️ By submitting this form, you request a secure workspace. The Palace Tech House support team will evaluate your institution's profile and contact you regarding custom billing structures and activation.
                      </div>
                    </div>
                  )}

                </div>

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
    </div>
  );
}
