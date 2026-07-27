import React from 'react';
import { motion } from 'motion/react';
import { 
  Code, 
  Terminal, 
  Cpu, 
  BarChart3, 
  Target, 
  TrendingUp, 
  Palette, 
  Sparkles, 
  ShieldCheck, 
  GraduationCap, 
  Award, 
  CheckCircle2,
  Briefcase
} from 'lucide-react';

interface JobCartoonProps {
  jobTitle: string;
  requiredCertificate?: string;
}

export function JobRoleCartoonGraphic({ jobTitle, requiredCertificate = '' }: JobCartoonProps) {
  const titleLower = (jobTitle + ' ' + requiredCertificate).toLowerCase();

  // 1. Tech & Engineering Category
  if (
    titleLower.includes('software') || 
    titleLower.includes('developer') || 
    titleLower.includes('engineer') || 
    titleLower.includes('tech') || 
    titleLower.includes('fullstack') || 
    titleLower.includes('frontend') || 
    titleLower.includes('backend') || 
    titleLower.includes('code') || 
    titleLower.includes('data') ||
    titleLower.includes('python') ||
    titleLower.includes('react')
  ) {
    return (
      <div className="relative w-full h-32 bg-slate-900/90 rounded-2xl p-3 overflow-hidden border border-slate-800 flex items-center justify-between group">
        {/* Animated background glow */}
        <motion.div 
          animate={{ scale: [1, 1.15, 1], opacity: [0.15, 0.3, 0.15] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-6 -bottom-6 w-32 h-32 bg-indigo-500/30 rounded-full blur-2xl pointer-events-none"
        />

        {/* Cartoon Character - Tech Developer Avatar */}
        <div className="relative z-10 flex items-center gap-3">
          <motion.div 
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="relative shrink-0"
          >
            {/* SVG Cartoon Head & Headphones */}
            <svg className="w-16 h-16 drop-shadow-md" viewBox="0 0 100 100" fill="none">
              {/* Hair/Head */}
              <circle cx="50" cy="45" r="28" fill="#3B82F6" />
              <path d="M 30 40 Q 50 15 70 40 Q 50 25 30 40 Z" fill="#1E293B" />
              {/* Face */}
              <circle cx="50" cy="48" r="20" fill="#FDE047" />
              {/* Glasses */}
              <rect x="36" y="42" width="12" height="8" rx="2" fill="#0F172A" />
              <rect x="52" y="42" width="12" height="8" rx="2" fill="#0F172A" />
              <line x1="48" y1="46" x2="52" y2="46" stroke="#0F172A" strokeWidth="2" />
              {/* Smile */}
              <path d="M 43 56 Q 50 62 57 56" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
              {/* Headphones */}
              <path d="M 24 45 A 28 28 0 0 1 76 45" stroke="#6366F1" strokeWidth="5" strokeLinecap="round" />
              <rect x="20" y="40" width="8" height="16" rx="4" fill="#6366F1" />
              <rect x="72" y="40" width="8" height="16" rx="4" fill="#6366F1" />
            </svg>
            {/* Blinking Status LED */}
            <motion.span 
              animate={{ scale: [1, 1.4, 1], opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-slate-900"
            />
          </motion.div>

          {/* Speech bubble or code label */}
          <div className="space-y-1">
            <motion.div 
              animate={{ x: [0, 2, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-950/80 border border-indigo-700/50 rounded-lg text-[10px] font-mono font-bold text-indigo-300"
            >
              <Terminal className="w-3 h-3 text-indigo-400" />
              <span>npm run build:success</span>
            </motion.div>
            <p className="text-[10px] text-slate-400 font-medium">Software Engineering Pool</p>
          </div>
        </div>

        {/* Moving Cartoon Code Floating Icons */}
        <div className="relative z-10 flex flex-col items-end gap-1.5 shrink-0">
          <motion.div 
            animate={{ y: [-2, 3, -2], rotate: [-2, 2, -2] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="p-1.5 bg-indigo-600/30 border border-indigo-400/40 rounded-xl text-indigo-300 flex items-center gap-1 text-[10px] font-bold shadow-sm"
          >
            <Code className="w-3.5 h-3.5" />
            <span>&lt;Dev /&gt;</span>
          </motion.div>
          <motion.div 
            animate={{ y: [2, -3, 2] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
            className="p-1 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-emerald-400 flex items-center gap-1 text-[9px] font-mono"
          >
            <Cpu className="w-3 h-3 text-emerald-400 animate-spin" />
            <span>AI Verified</span>
          </motion.div>
        </div>
      </div>
    );
  }

  // 2. Management / Operations / Leadership Category
  if (
    titleLower.includes('manager') || 
    titleLower.includes('director') || 
    titleLower.includes('lead') || 
    titleLower.includes('operations') || 
    titleLower.includes('executive') || 
    titleLower.includes('admin') ||
    titleLower.includes('coordinator') ||
    titleLower.includes('supervisor')
  ) {
    return (
      <div className="relative w-full h-32 bg-slate-900/90 rounded-2xl p-3 overflow-hidden border border-slate-800 flex items-center justify-between group">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.35, 0.15] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-6 -bottom-6 w-32 h-32 bg-emerald-500/30 rounded-full blur-2xl pointer-events-none"
        />

        {/* Cartoon Character - Manager Avatar */}
        <div className="relative z-10 flex items-center gap-3">
          <motion.div 
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="relative shrink-0"
          >
            <svg className="w-16 h-16 drop-shadow-md" viewBox="0 0 100 100" fill="none">
              {/* Hair */}
              <path d="M 25 45 Q 50 10 75 45 Q 50 30 25 45 Z" fill="#0F172A" />
              {/* Face */}
              <circle cx="50" cy="50" r="22" fill="#FED7AA" />
              {/* Eyes */}
              <circle cx="43" cy="48" r="2.5" fill="#1E293B" />
              <circle cx="57" cy="48" r="2.5" fill="#1E293B" />
              {/* Wink / Smile */}
              <path d="M 42 58 Q 50 64 58 58" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
              {/* Collar / Tie */}
              <path d="M 35 72 L 50 62 L 65 72 Z" fill="#38BDF8" />
              <polygon points="48,64 52,64 54,82 50,86 46,82" fill="#E11D48" />
            </svg>
            <motion.span 
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
              className="absolute -top-1 -right-1 text-xs"
            >
              ⭐
            </motion.span>
          </motion.div>

          <div className="space-y-1">
            <motion.div 
              animate={{ scale: [0.98, 1.02, 0.98] }}
              transition={{ duration: 2.2, repeat: Infinity }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-950/80 border border-emerald-700/50 rounded-lg text-[10px] font-bold text-emerald-300"
            >
              <Target className="w-3 h-3 text-emerald-400" />
              <span>Operations & Strategy</span>
            </motion.div>
            <p className="text-[10px] text-slate-400 font-medium">Leadership & Governance</p>
          </div>
        </div>

        {/* Floating Metrics Graphic */}
        <div className="relative z-10 flex flex-col items-end gap-1.5 shrink-0">
          <motion.div 
            animate={{ y: [-2, 3, -2] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="p-1.5 bg-emerald-600/30 border border-emerald-400/40 rounded-xl text-emerald-300 flex items-center gap-1 text-[10px] font-bold"
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
            <span>KPI Verified</span>
          </motion.div>
          <motion.span 
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="text-[9px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 font-mono"
          >
            ✓ Dossiers Ready
          </motion.span>
        </div>
      </div>
    );
  }

  // 3. Finance / Accounting / Analytics Category
  if (
    titleLower.includes('finance') || 
    titleLower.includes('account') || 
    titleLower.includes('audit') || 
    titleLower.includes('tax') || 
    titleLower.includes('bank') || 
    titleLower.includes('analyst') ||
    titleLower.includes('statistic')
  ) {
    return (
      <div className="relative w-full h-32 bg-slate-900/90 rounded-2xl p-3 overflow-hidden border border-slate-800 flex items-center justify-between group">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.35, 0.15] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-6 -bottom-6 w-32 h-32 bg-amber-500/30 rounded-full blur-2xl pointer-events-none"
        />

        {/* Cartoon Character - Finance Analyst Avatar */}
        <div className="relative z-10 flex items-center gap-3">
          <motion.div 
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 2.9, repeat: Infinity, ease: 'easeInOut' }}
            className="relative shrink-0"
          >
            <svg className="w-16 h-16 drop-shadow-md" viewBox="0 0 100 100" fill="none">
              <circle cx="50" cy="45" r="26" fill="#F59E0B" />
              <circle cx="50" cy="50" r="20" fill="#FDE68A" />
              {/* Monocle / Glasses */}
              <circle cx="42" cy="46" r="6" stroke="#B45309" strokeWidth="2" fill="none" />
              <circle cx="58" cy="46" r="6" stroke="#B45309" strokeWidth="2" fill="none" />
              <line x1="48" y1="46" x2="52" y2="46" stroke="#B45309" strokeWidth="2" />
              {/* Smile */}
              <path d="M 44 58 Q 50 63 56 58" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <motion.div 
              animate={{ y: [-2, 2, -2], rotate: [0, 10, 0] }}
              transition={{ duration: 2.2, repeat: Infinity }}
              className="absolute -bottom-1 -right-1 text-sm"
            >
              📊
            </motion.div>
          </motion.div>

          <div className="space-y-1">
            <motion.div 
              animate={{ x: [0, 2, 0] }}
              transition={{ duration: 2.5, repeat: Infinity }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-950/80 border border-amber-700/50 rounded-lg text-[10px] font-bold text-amber-300"
            >
              <TrendingUp className="w-3 h-3 text-amber-400" />
              <span>Financial Vetting</span>
            </motion.div>
            <p className="text-[10px] text-slate-400 font-medium">Certified Auditor Standard</p>
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-end gap-1.5 shrink-0">
          <motion.div 
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="p-1.5 bg-amber-500/20 border border-amber-500/30 rounded-xl text-amber-300 flex items-center gap-1 text-[10px] font-bold"
          >
            <span>💰 Fiscal Vetted</span>
          </motion.div>
        </div>
      </div>
    );
  }

  // 4. Creative / Design / Marketing Category
  if (
    titleLower.includes('design') || 
    titleLower.includes('ux') || 
    titleLower.includes('ui') || 
    titleLower.includes('creative') || 
    titleLower.includes('content') || 
    titleLower.includes('market') ||
    titleLower.includes('media')
  ) {
    return (
      <div className="relative w-full h-32 bg-slate-900/90 rounded-2xl p-3 overflow-hidden border border-slate-800 flex items-center justify-between group">
        <motion.div 
          animate={{ scale: [1, 1.25, 1], opacity: [0.15, 0.35, 0.15] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-6 -bottom-6 w-32 h-32 bg-pink-500/30 rounded-full blur-2xl pointer-events-none"
        />

        {/* Cartoon Character - Creative Designer Avatar */}
        <div className="relative z-10 flex items-center gap-3">
          <motion.div 
            animate={{ y: [0, -3, 0], rotate: [-1, 1, -1] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="relative shrink-0"
          >
            <svg className="w-16 h-16 drop-shadow-md" viewBox="0 0 100 100" fill="none">
              <path d="M 20 50 Q 50 10 80 50 Q 50 35 20 50 Z" fill="#EC4899" />
              <circle cx="50" cy="52" r="20" fill="#FBCFE8" />
              <circle cx="43" cy="50" r="2.5" fill="#831843" />
              <circle cx="57" cy="50" r="2.5" fill="#831843" />
              <path d="M 43 60 Q 50 66 57 60" stroke="#831843" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <motion.div 
              animate={{ rotate: [0, 20, 0] }}
              transition={{ duration: 2.5, repeat: Infinity }}
              className="absolute -top-1 -right-1 text-sm"
            >
              🎨
            </motion.div>
          </motion.div>

          <div className="space-y-1">
            <motion.div 
              animate={{ scale: [0.98, 1.02, 0.98] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-pink-950/80 border border-pink-700/50 rounded-lg text-[10px] font-bold text-pink-300"
            >
              <Palette className="w-3 h-3 text-pink-400" />
              <span>Creative Portfolio Pool</span>
            </motion.div>
            <p className="text-[10px] text-slate-400 font-medium">UI/UX & Product Design</p>
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-end gap-1.5 shrink-0">
          <motion.div 
            animate={{ rotate: [-3, 3, -3] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="p-1.5 bg-pink-500/20 border border-pink-500/30 rounded-xl text-pink-300 flex items-center gap-1 text-[10px] font-bold"
          >
            <Sparkles className="w-3.5 h-3.5 text-pink-400" />
            <span>Design Portfolio</span>
          </motion.div>
        </div>
      </div>
    );
  }

  // 5. Standard / General / Specialized Proctored Role
  return (
    <div className="relative w-full h-32 bg-slate-900/90 rounded-2xl p-3 overflow-hidden border border-slate-800 flex items-center justify-between group">
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.35, 0.15] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-6 -bottom-6 w-32 h-32 bg-sky-500/30 rounded-full blur-2xl pointer-events-none"
      />

      {/* Cartoon Character - Evaluator Avatar */}
      <div className="relative z-10 flex items-center gap-3">
        <motion.div 
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
          className="relative shrink-0"
        >
          <svg className="w-16 h-16 drop-shadow-md" viewBox="0 0 100 100" fill="none">
            {/* Graduation Cap */}
            <polygon points="50,20 82,34 50,48 18,34" fill="#0284C7" />
            <rect x="36" y="44" width="28" height="12" rx="4" fill="#0369A1" />
            <line x1="80" y1="35" x2="80" y2="55" stroke="#F59E0B" strokeWidth="2.5" />
            <circle cx="80" cy="57" r="3" fill="#F59E0B" />
            {/* Face */}
            <circle cx="50" cy="62" r="18" fill="#BAE6FD" />
            <circle cx="44" cy="60" r="2" fill="#0C4A6E" />
            <circle cx="56" cy="60" r="2" fill="#0C4A6E" />
            <path d="M 44 68 Q 50 72 56 68" stroke="#0C4A6E" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <motion.div 
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1.8, repeat: Infinity }}
            className="absolute -top-1 -right-1 text-xs"
          >
            📜
          </motion.div>
        </motion.div>

        <div className="space-y-1">
          <motion.div 
            animate={{ x: [0, 2, 0] }}
            transition={{ duration: 2.7, repeat: Infinity }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-sky-950/80 border border-sky-700/50 rounded-lg text-[10px] font-bold text-sky-300"
          >
            <ShieldCheck className="w-3 h-3 text-sky-400" />
            <span>Proctored Professional Role</span>
          </motion.div>
          <p className="text-[10px] text-slate-400 font-medium">Verified Certificate Standard</p>
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-end gap-1.5 shrink-0">
        <motion.div 
          animate={{ y: [-2, 2, -2] }}
          transition={{ duration: 2.5, repeat: Infinity }}
          className="p-1.5 bg-sky-500/20 border border-sky-500/30 rounded-xl text-sky-300 flex items-center gap-1 text-[10px] font-bold"
        >
          <Award className="w-3.5 h-3.5 text-sky-400" />
          <span>Skill Evaluated</span>
        </motion.div>
      </div>
    </div>
  );
}

{/* HERO CARTOON ANIMATED BANNER SCENE */}
export function HeroCartoonScene() {
  return (
    <div className="relative w-full max-w-sm lg:max-w-md h-64 bg-slate-900/80 rounded-3xl p-6 border border-indigo-500/30 shadow-2xl overflow-hidden flex flex-col justify-between hidden md:flex shrink-0">
      {/* Background radial spotlight */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 bg-gradient-to-tr from-indigo-600/30 via-sky-500/20 to-purple-600/30 blur-xl pointer-events-none"
      />

      {/* Top Banner Row: Floating Merit Badges */}
      <div className="relative z-10 flex items-center justify-between">
        <motion.div 
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="bg-indigo-950/90 border border-indigo-500/40 px-3 py-1.5 rounded-full text-[10px] font-black text-indigo-200 flex items-center gap-1.5 shadow-lg"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>AI Anti-Cheat Active</span>
        </motion.div>

        <motion.div 
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
          className="bg-emerald-950/90 border border-emerald-500/40 px-3 py-1.5 rounded-full text-[10px] font-black text-emerald-200 flex items-center gap-1.5 shadow-lg"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Verified Merit</span>
        </motion.div>
      </div>

      {/* Center Animated Scene: Candidate taking assessment */}
      <div className="relative z-10 flex items-center justify-center gap-4 py-2">
        {/* Animated Candidate Character */}
        <motion.div 
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="relative"
        >
          <svg className="w-20 h-20 drop-shadow-xl" viewBox="0 0 100 100" fill="none">
            {/* Body / Shirt */}
            <path d="M 25 80 Q 50 60 75 80 L 80 100 L 20 100 Z" fill="#4338CA" />
            {/* Head */}
            <circle cx="50" cy="42" r="22" fill="#FDE047" />
            {/* Hair */}
            <path d="M 28 36 Q 50 15 72 36 Q 50 25 28 36 Z" fill="#1E1B4B" />
            {/* Eyes */}
            <circle cx="43" cy="42" r="2.5" fill="#0F172A" />
            <circle cx="57" cy="42" r="2.5" fill="#0F172A" />
            {/* Smile */}
            <path d="M 43 52 Q 50 58 57 52" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
            {/* AI Camera Beam Pulse Ring */}
            <circle cx="50" cy="50" r="38" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.8" />
          </svg>
          
          {/* Scanning Beam */}
          <motion.div 
            animate={{ y: [-10, 20, -10], opacity: [0.3, 0.8, 0.3] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-sky-400 to-transparent blur-[1px]"
          />
        </motion.div>

        {/* Floating Diploma / Assessment Panel */}
        <motion.div 
          animate={{ y: [0, 4, 0], rotate: [-1, 2, -1] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
          className="bg-slate-950/90 border border-slate-700/80 p-3 rounded-2xl space-y-2 shadow-xl w-36"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="text-[9px] font-mono text-slate-400 uppercase">Exam Session</span>
            <span className="text-[9px] font-black text-emerald-400">98% Match</span>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <motion.div 
                animate={{ width: ['40%', '95%', '40%'] }}
                transition={{ duration: 6, repeat: Infinity }}
                className="h-full bg-emerald-400 rounded-full"
              />
            </div>
            <p className="text-[8px] font-bold text-slate-300">Live Proctor Scanner</p>
          </div>
        </motion.div>
      </div>

      {/* Bottom Row: Automated Dossier Archiving Indicator */}
      <div className="relative z-10 pt-2 border-t border-indigo-500/20 flex items-center justify-between text-[10px] text-slate-300 font-medium">
        <div className="flex items-center gap-1.5">
          <GraduationCap className="w-3.5 h-3.5 text-indigo-400" />
          <span>Automated Candidate Dossier</span>
        </div>
        <motion.span 
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-emerald-400 font-mono font-black"
        >
          ● Sealed ZIP
        </motion.span>
      </div>
    </div>
  );
}
