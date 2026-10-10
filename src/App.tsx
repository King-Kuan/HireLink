import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db, seedDatabaseIfEmpty } from './firebase';
import { UserRole } from './types';
import CandidatePanel from './components/CandidatePanel';
import RecruiterPanel from './components/RecruiterPanel';
import DirectorPanel from './components/DirectorPanel';
import AdminPanel from './components/AdminPanel';
import CoordinatorPanel from './components/CoordinatorPanel';
import RegistrarPanel from './components/RegistrarPanel';
import ExaminerPanel from './components/ExaminerPanel';
import AuthPanel from './components/AuthPanel';
import HomePanel from './components/HomePanel';
import LegalPortal from './components/LegalPortal';
import ShareModal from './components/ShareModal';
import HireLinkLogo from './components/HireLinkLogo';
import { 
  Briefcase, 
  Users, 
  Award, 
  ShieldCheck, 
  Sparkles, 
  Fingerprint, 
  Heart,
  Globe,
  Radio,
  ExternalLink,
  Info,
  LogOut,
  User,
  Building2,
  Lock,
  Sun,
  Moon,
  Compass,
  Menu,
  X,
  ChevronDown,
  Share2
} from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole>('candidate');
  const [seeding, setSeeding] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);

  // Home Page View States
  const [currentView, setCurrentView] = useState<'home' | 'dashboard' | 'auth'>('home');
  const [authInitialIsLogin, setAuthInitialIsLogin] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  // Share & Legal Modal States
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'faq' | 'terms' | 'privacy'>('faq');

  // Dynamic Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('hirelink-theme') as 'light' | 'dark') || 'light';
  });

  // Apply and persist active theme
  useEffect(() => {
    localStorage.setItem('hirelink-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // 1. Run automatic database seeding on boot
  useEffect(() => {
    const initializeDatabase = async () => {
      try {
        document.title = "HireLink - Secure Global Recruitment & AI Proctoring Hub | The Palace Tech House";
        
        // Dynamically ensure the favicon in the browser tab is updated to HireLink
        const existingFavicon = document.querySelector("link[rel*='icon']") as HTMLLinkElement | null;
        if (existingFavicon) {
          existingFavicon.href = "/favicon.svg?v=2";
        }
        
        await seedDatabaseIfEmpty();
        setSeeding(false);
      } catch (e) {
        console.error("Database seeding failed:", e);
        setSeeding(false);
      }
    };
    initializeDatabase();

    // Global listener to prevent unhandled MetaMask connection errors from disrupting the app
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reasonStr = String(event.reason?.message || event.reason || '');
      if (reasonStr.toLowerCase().includes('metamask') || reasonStr.toLowerCase().includes('ethereum')) {
        console.warn("Gracefully handled MetaMask connection event:", event.reason);
        event.preventDefault();
      }
    };

    const handleError = (event: ErrorEvent) => {
      const msg = String(event.message || '');
      if (msg.toLowerCase().includes('metamask') || msg.toLowerCase().includes('ethereum')) {
        console.warn("Gracefully handled window MetaMask event:", event.message);
        event.preventDefault();
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  // 2. Setup custom authentication persistence and Firebase Auth state listener
  useEffect(() => {
    let hasVacancyDeepLink = false;
    // Check if user is opening a password reset link or vacancy deep link
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('resetToken')) {
        setCurrentView('auth');
      } else if (params.get('vacancy') || params.get('job') || params.get('v') || params.get('id') || params.get('jobId')) {
        hasVacancyDeepLink = true;
        setCurrentView('home');
      }
    }

    // Check for custom session persistence first
    const savedUserStr = localStorage.getItem('hirelink_user');
    if (savedUserStr) {
      try {
        const savedUser = JSON.parse(savedUserStr);
        if (savedUser && savedUser.uid) {
          const isSuperAdmin = savedUser.email?.trim().toLowerCase() === 'fridomiamovement@gmail.com';
          if (isSuperAdmin && savedUser.role !== 'admin') {
            savedUser.role = 'admin';
            savedUser.status = 'approved';
            localStorage.setItem('hirelink_user', JSON.stringify(savedUser));
          }
          setCurrentUser(savedUser);
          setActiveRole(savedUser.role as UserRole);
          if (!hasVacancyDeepLink) {
            setCurrentView('dashboard');
          }
          setAuthLoading(false);
          return;
        }
      } catch (err) {
        console.error("Failed to parse persisted user:", err);
        localStorage.removeItem('hirelink_user');
      }
    }

    // Fallback to Firebase Google Auth state listener
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const userSnap = await getDoc(userRef);
          
          let profile: any = null;
          const isSuperAdmin = firebaseUser.email?.trim().toLowerCase() === 'fridomiamovement@gmail.com';
          if (userSnap.exists()) {
            const userData = userSnap.data();
            profile = { uid: firebaseUser.uid, ...userData };
            if (isSuperAdmin && profile.role !== 'admin') {
              profile.role = 'admin';
              profile.status = 'approved';
              await setDoc(userRef, { role: 'admin', status: 'approved' }, { merge: true });
            }
          } else {
            profile = {
              uid: firebaseUser.uid,
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Authenticated User',
              email: firebaseUser.email,
              role: isSuperAdmin ? 'admin' : 'candidate',
              status: 'approved',
              createdAt: new Date().toISOString()
            };
            await setDoc(userRef, profile);
          }
          
          setCurrentUser(profile);
          setActiveRole(profile.role as UserRole);
          localStorage.setItem('hirelink_user', JSON.stringify(profile));
          if (!hasVacancyDeepLink) {
            setCurrentView('dashboard');
          }
        } catch (err) {
          console.error("Error loading user profile:", err);
        }
      } else {
        // Only clear if we do not have a custom local user session
        if (!localStorage.getItem('hirelink_user')) {
          setCurrentUser(null);
        }
      }
      setAuthLoading(false);
    });

    return () => unsubAuth();
  }, []);

  const handleLogout = async () => {
    try {
      localStorage.removeItem('hirelink_user');
      await signOut(auth);
      setCurrentUser(null);
      setCurrentView('home');
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  // Determine dynamic companyId context based on the authenticated user
  const resolveCompanyId = () => {
    if (!currentUser) return 'comp_kigali_tech';
    
    if (currentUser.uid === 'director_kigali' || currentUser.email === 'director@kigalitech.rw') {
      return 'comp_kigali_tech';
    }
    
    if (currentUser.role === 'director') {
      return `comp_${currentUser.uid}`;
    }
    
    if (currentUser.role === 'recruiter') {
      return currentUser.companyId || 'comp_kigali_tech';
    }
    
    return 'comp_kigali_tech';
  };

  // Open Auth panel with specific login/register mode
  const handleNavigateToAuth = (mode: 'login' | 'register') => {
    setAuthInitialIsLogin(mode === 'login');
    setCurrentView('auth');
    setMobileMenuOpen(false);
  };

  // While checking authentication state, render a professional splash loader
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <HireLinkLogo className="h-16 w-16 animate-pulse" />
        <p className="text-xs font-mono text-slate-400 tracking-widest uppercase">Initializing HireLink...</p>
      </div>
    );
  }

  const companyIdContext = resolveCompanyId();

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-300 ${
      theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`} id="app_root_container">
      
      {/* SEEDING & SYNCHRONIZING BANNER */}
      {seeding && (
        <div className="bg-blue-600 text-white text-xs text-center py-2 font-mono flex items-center justify-center gap-2 z-50 shrink-0">
          <span className="h-2 w-2 rounded-full bg-white animate-ping" />
          <span>Synchronizing HireLink database blueprints and pre-loading test pools...</span>
        </div>
      )}

      {/* AUTHORITATIVE SECURITY CONTEXT BAR */}
      <div className="bg-slate-950 text-slate-300 border-b border-slate-900 px-4 py-2 z-40 shadow-md shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-mono font-bold text-slate-300">
              HireLink • Secure Recruitment & Exam Proctoring Ecosystem | The Palace Tech House
            </span>
          </div>

          {/* User profile details (if logged in) */}
          {currentUser && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-900 px-3 py-1 rounded-xl border border-slate-800">
                <User className="h-3.5 w-3.5 text-indigo-400 font-bold" />
                <span className="text-slate-200 font-bold truncate max-w-[150px]">{currentUser.name}</span>
                <span className="text-[9px] bg-indigo-500/15 text-indigo-400 font-black uppercase px-1.5 py-0.5 rounded border border-indigo-500/25">
                  {currentUser.role}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CORE APPLICATION HEADER */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 py-3.5 px-6 shadow-sm sticky top-0 z-30 transition-all shrink-0">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Logo Brand */}
          <button 
            onClick={() => setCurrentView('home')}
            className="flex items-center gap-3 text-left focus:outline-none cursor-pointer group"
          >
            <HireLinkLogo className="h-11 w-11 group-hover:scale-105 transition-transform" />
            <div>
              <h1 className="text-base md:text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                HireLink
                <span className="text-[9px] uppercase font-bold tracking-wider bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-150 dark:border-indigo-900 px-1.5 py-0.5 rounded">
                  PROCTOR
                </span>
              </h1>
              <p className="text-[9px] text-slate-500 font-bold tracking-wider uppercase flex items-center gap-0.5">
                <Globe className="h-2.5 w-2.5 text-slate-400" /> The Palace, Inc. • The Palace Tech House
              </p>
            </div>
          </button>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-5">
            
            <button
              onClick={() => setCurrentView('home')}
              className={`text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer py-1.5 px-3 rounded-lg ${
                currentView === 'home' 
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/20' 
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>Available Vacancies</span>
            </button>

            {/* If logged out, show Login & Register */}
            {!currentUser ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleNavigateToAuth('login')}
                  className="text-xs font-black text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 py-2 px-3 rounded-xl transition-colors cursor-pointer"
                >
                  Login
                </button>
                <button
                  onClick={() => handleNavigateToAuth('register')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black py-2.5 px-4 rounded-xl transition-all shadow-sm cursor-pointer"
                >
                  Register
                </button>
              </div>
            ) : (
              // If logged in, provide an executive aim-based user dropdown menu
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(prev => !prev)}
                  className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 py-1.5 px-3 rounded-xl transition-all cursor-pointer shadow-xs"
                >
                  <div className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-[10px] font-black uppercase">
                    {currentUser.name ? currentUser.name.charAt(0) : 'U'}
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight truncate max-w-[120px]">
                      {currentUser.name || 'Account'}
                    </p>
                    <p className="text-[9px] font-extrabold uppercase text-indigo-600 dark:text-indigo-400">
                      {currentUser.role}
                    </p>
                  </div>
                  <ChevronDown className={`h-3.5 w-3.5 text-slate-450 transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div 
                    className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400">Signed In As</p>
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{currentUser.email}</p>
                      <span className="inline-block mt-1 text-[9px] uppercase font-black px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        Role: {currentUser.role}
                      </span>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentView('dashboard');
                          setUserDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 transition-colors cursor-pointer text-xs font-bold ${
                          currentView === 'dashboard'
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Briefcase className="h-4 w-4 text-indigo-500" />
                        <div>
                          <p className="leading-tight">🎯 Aim: Workspace Dashboard</p>
                          <p className="text-[10px] text-slate-400 font-normal">Access your active recruitment workflows</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCurrentView('home');
                          setUserDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 transition-colors cursor-pointer text-xs font-bold ${
                          currentView === 'home'
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Compass className="h-4 w-4 text-emerald-500" />
                        <div>
                          <p className="leading-tight">🔍 Aim: Browse Public Vacancies</p>
                          <p className="text-[10px] text-slate-400 font-normal">Explore verified jobs published across Rwanda</p>
                        </div>
                      </button>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800 pt-1 mt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          handleLogout();
                        }}
                        className="w-full text-left px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Sign Out of HireLink</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <span className="h-5 w-px bg-slate-200 dark:bg-slate-800" />

            {/* Share HireLink Button */}
            <button
              onClick={() => setShareModalOpen(true)}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-800 text-indigo-600 dark:text-indigo-400 transition-all cursor-pointer shadow-sm flex items-center gap-1.5 text-xs font-black"
              title="Share HireLink on WhatsApp & Social Media"
            >
              <Share2 className="h-4 w-4" />
              <span className="hidden lg:inline">Share</span>
            </button>

            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 transition-all cursor-pointer shadow-sm"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5 text-amber-500 animate-spin-slow" /> : <Moon className="h-4.5 w-4.5 text-indigo-600" />}
            </button>

          </div>

          {/* Mobile Menu Action Row */}
          <div className="flex items-center gap-2 md:hidden">
            {/* Share button on mobile header */}
            <button
              onClick={() => setShareModalOpen(true)}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-indigo-600 dark:text-indigo-400 transition-all cursor-pointer"
              title="Share HireLink"
            >
              <Share2 className="h-4 w-4" />
            </button>

            {/* Theme Toggle on mobile header */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>

            {/* Burger toggle */}
            <button
              onClick={() => setMobileMenuOpen(prev => !prev)}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-950 border border-slate-100 dark:border-slate-850 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden pt-4 pb-3 px-2 border-t border-slate-100 dark:border-slate-800 mt-3 space-y-3 animate-slide-down">
            <button
              onClick={() => {
                setCurrentView('home');
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left text-xs font-bold py-2.5 px-3 rounded-xl flex items-center gap-2 ${
                currentView === 'home'
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/20'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>Available Vacancies</span>
            </button>

            {!currentUser ? (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleNavigateToAuth('login')}
                  className="text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-950 border border-slate-200 dark:border-slate-800 py-2 px-3 rounded-xl text-center cursor-pointer"
                >
                  Login
                </button>
                <button
                  onClick={() => handleNavigateToAuth('register')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 px-3 rounded-xl text-center cursor-pointer"
                >
                  Register
                </button>
              </div>
            ) : (
              <div className="space-y-2 pt-1">
                <button
                  onClick={() => {
                    setCurrentView('dashboard');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left text-xs font-bold py-2.5 px-3 rounded-xl flex items-center gap-2 ${
                    currentView === 'dashboard'
                      ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Briefcase className="h-4 w-4" />
                  <span>Go to Dashboard</span>
                </button>

                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left text-rose-500 font-bold text-xs py-2.5 px-3 rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* MAIN APPLICATION VIEW PORTAL */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8">
        
        {/* Render View: Public Vacancies Directory */}
        {currentView === 'home' && (
          <HomePanel 
            currentUser={currentUser}
            onNavigateToAuth={handleNavigateToAuth}
            onNavigateToDashboard={() => setCurrentView('dashboard')}
            theme={theme}
          />
        )}

        {/* Render View: Interactive Auth Workspace */}
        {currentView === 'auth' && (
          <AuthPanel 
            onAuthSuccess={(user) => {
              setCurrentUser(user);
              setActiveRole(user.role as UserRole);
              setCurrentView('dashboard');
            }}
            initialIsLogin={authInitialIsLogin}
            onBackToHome={() => setCurrentView('home')}
          />
        )}

        {/* Render View: Active User Dashboard */}
        {currentView === 'dashboard' && currentUser && (
          <div className="space-y-8 animate-fade-in">
            
            {/* Dynamic Panel Header context depending on user role */}
            <div className="bg-indigo-950 text-indigo-200 rounded-2xl p-6 border border-indigo-900 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-white flex items-center gap-1.5">
                  <Sparkles className="h-5 w-5 text-indigo-300" />
                  {activeRole === 'candidate' && "Applicant Portal - Take Proctored Tests"}
                  {activeRole === 'recruiter' && "Recruiter Portal - Verify ID & Monitor Live Exam"}
                  {activeRole === 'director' && "Director Control - Staff & Active Plan"}
                  {activeRole === 'coordinator' && "HireLink Coordinator - Question pools & Institutional Support"}
                  {activeRole === 'registrar' && "HireLink Registrar - Certification & Standards Desk"}
                  {activeRole === 'examiner' && "Examiner Control - Build Proctored Technical Exams"}
                  {activeRole === 'admin' && "HireLink Super Admin Hub"}
                </h2>
                <p className="text-xs text-indigo-300 max-w-2xl">
                  {activeRole === 'candidate' && "Upload credential indices, review vacancy requirements, verify matching certificates, and complete securely proctored psychometric assessments."}
                  {activeRole === 'recruiter' && "Monitor real-time anti-cheat browser window blur metrics, issue secure attending codes to vetted in-person sitters, and process appeal decisions."}
                  {activeRole === 'director' && "Onboard your recruiters, upgrade institution plan limits, review diagnostic analytics, and manage active jobs."}
                  {activeRole === 'coordinator' && "Design global psychometric testing Pools, run Levenshtein anti-duplication scans, review incoming Director applications, and manage institutional support Outreach."}
                  {activeRole === 'registrar' && "Register accepted certificate standards, cross-reference and verify applicant uploaded credentials, and deprecate outdated certification systems."}
                  {activeRole === 'examiner' && "Build custom specialized multiple choice exam questions, set marking schemes, and audit test pools inside HireLink secure environment."}
                  {activeRole === 'admin' && "Full access monitoring reports, manage workspaces, register workers, manage questions overrides, and test Levenshtein duplication checks."}
                </p>
              </div>
              <div className="bg-indigo-900/60 border border-indigo-800 px-4 py-2.5 rounded-xl shrink-0 text-right">
                <p className="text-[9px] uppercase font-bold tracking-wider text-indigo-300 font-mono">Role Access</p>
                <p className="text-sm font-extrabold text-white capitalize">{activeRole} Workspace</p>
              </div>
            </div>

            {/* Render role-specific control panel */}
            <div>
              {activeRole === 'candidate' && (
                <CandidatePanel candidateId={currentUser.uid} />
              )}

              {activeRole === 'recruiter' && (
                <RecruiterPanel companyId={companyIdContext} />
              )}

              {activeRole === 'director' && (
                <DirectorPanel companyId={companyIdContext} />
              )}

              {activeRole === 'coordinator' && (
                <CoordinatorPanel />
              )}

              {activeRole === 'registrar' && (
                <RegistrarPanel />
              )}

              {activeRole === 'examiner' && (
                <ExaminerPanel />
              )}

              {activeRole === 'admin' && (
                <AdminPanel />
              )}
            </div>

          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 py-6 px-6 text-xs text-slate-400 shrink-0 transition-all">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1.5 text-center md:text-left">
            <p className="font-medium text-slate-600 dark:text-slate-300">© 2026 HireLink. Global & Rwandan Secure Recruitment Ecosystem.</p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3.5 text-[11px] text-indigo-500 font-bold">
              <button 
                onClick={() => { setLegalTab('about'); setLegalOpen(true); }}
                className="hover:text-indigo-600 transition-colors cursor-pointer focus:outline-none font-extrabold"
              >
                About System & Security
              </button>
              <span className="text-slate-300 dark:text-slate-800">•</span>
              <button 
                onClick={() => { setLegalTab('faq'); setLegalOpen(true); }}
                className="hover:text-indigo-600 transition-colors cursor-pointer focus:outline-none"
              >
                Operational FAQ
              </button>
              <span className="text-slate-300 dark:text-slate-800">•</span>
              <button 
                onClick={() => { setLegalTab('terms'); setLegalOpen(true); }}
                className="hover:text-indigo-600 transition-colors cursor-pointer focus:outline-none"
              >
                Terms of Service
              </button>
              <span className="text-slate-300 dark:text-slate-800">•</span>
              <button 
                onClick={() => { setLegalTab('privacy'); setLegalOpen(true); }}
                className="hover:text-indigo-600 transition-colors cursor-pointer focus:outline-none"
              >
                Privacy & Proctoring Policy
              </button>
              <span className="text-slate-300 dark:text-slate-800">•</span>
              <button 
                onClick={() => setShareModalOpen(true)}
                className="hover:text-indigo-600 transition-colors cursor-pointer focus:outline-none text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-black"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share Platform</span>
              </button>
            </div>
          </div>
          <div className="text-center md:text-right space-y-1">
            <p className="font-semibold text-slate-600 dark:text-slate-300">
              Developed & Owned by The Palace, Inc. - The Palace Tech House
            </p>
            <p className="text-[10px] text-slate-400">
              HireLink Institutional & Recruitment Ecosystem
            </p>
          </div>
        </div>
      </footer>

      {/* SOCIAL SHARING MODAL WITH WHATSAPP CARD PREVIEW */}
      <ShareModal 
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
      />

      {/* COMPLIANCE & LEGAL PORTAL */}
      <LegalPortal 
        isOpen={legalOpen} 
        onClose={() => setLegalOpen(false)} 
        activeTab={legalTab} 
        setActiveTab={setLegalTab} 
        userRole={currentUser?.role || activeRole}
      />

    </div>
  );
}
