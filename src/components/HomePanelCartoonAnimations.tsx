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
  Briefcase,
  FileCheck2,
  Lock,
  Activity,
  UserCheck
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
      <div className="relative w-full py-2.5 px-3.5 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between overflow-hidden shadow-xs">
        <div className="flex items-center gap-2.5 z-10">
          <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400">
            <Code className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-200">Software & Engineering</span>
              <span className="text-[10px] bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded font-mono font-bold border border-indigo-800/50">
                PROCTORED
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Algorithmic & System Design Vetting</p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono font-bold z-10">
          <Activity className="w-3 h-3 animate-pulse" />
          <span>Verified</span>
        </div>
      </div>
    );
  }

  // 2. Management / Operations / Leadership Category
  if (
    titleLower.includes('manager') || 
    titleLower.includes('lead') || 
    titleLower.includes('director') || 
    titleLower.includes('head') || 
    titleLower.includes('executive') || 
    titleLower.includes('coordinator') || 
    titleLower.includes('operations') ||
    titleLower.includes('product')
  ) {
    return (
      <div className="relative w-full py-2.5 px-3.5 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between overflow-hidden shadow-xs">
        <div className="flex items-center gap-2.5 z-10">
          <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg text-blue-400">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-200">Executive Leadership</span>
              <span className="text-[10px] bg-blue-950 text-blue-300 px-2 py-0.5 rounded font-mono font-bold border border-blue-800/50">
                VERIFIED
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Strategic Competency Assessment</p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-blue-400 font-mono font-bold z-10">
          <ShieldCheck className="w-3 h-3" />
          <span>Vetted</span>
        </div>
      </div>
    );
  }

  // 3. Finance & Accounting
  if (
    titleLower.includes('finance') || 
    titleLower.includes('accounting') || 
    titleLower.includes('auditor') || 
    titleLower.includes('bank') || 
    titleLower.includes('economist')
  ) {
    return (
      <div className="relative w-full py-2.5 px-3.5 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between overflow-hidden shadow-xs">
        <div className="flex items-center gap-2.5 z-10">
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-200">Financial Compliance</span>
              <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded font-mono font-bold border border-emerald-800/50">
                AUDITED
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Financial Analytics & Governance</p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono font-bold z-10">
          <CheckCircle2 className="w-3 h-3" />
          <span>Compliant</span>
        </div>
      </div>
    );
  }

  // Default Professional Role Badge Header
  return (
    <div className="relative w-full py-2.5 px-3.5 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between overflow-hidden shadow-xs">
      <div className="flex items-center gap-2.5 z-10">
        <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400">
          <Briefcase className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-200">Professional Vacancy</span>
            <span className="text-[10px] bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded font-mono font-bold border border-indigo-800/50">
              MERIT
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium">Skill & Credential Evaluation Required</p>
        </div>
      </div>
      <div className="flex items-center gap-1 text-[10px] text-indigo-400 font-mono font-bold z-10">
        <ShieldCheck className="w-3 h-3" />
        <span>Ireme SchoolHub Vetted</span>
      </div>
    </div>
  );
}

{/* EXECUTIVE SYSTEM TELEMETRY CARD FOR HERO SECTION */}
export function HeroCartoonScene() {
  return (
    <div className="relative w-full max-w-sm lg:max-w-md bg-slate-900/90 rounded-2xl p-5 border border-indigo-500/30 shadow-2xl overflow-hidden flex flex-col justify-between hidden md:flex shrink-0 space-y-4">
      {/* Background ambient glow */}
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Telemetry Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 z-10">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wide">Merit Verification Engine</span>
        </div>
        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/60 font-bold">
          LIVE
        </span>
      </div>

      {/* Center Key Performance Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 z-10">
        <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1">
          <div className="flex items-center gap-1.5 text-indigo-400 text-[10px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Proctor Surveillance</span>
          </div>
          <p className="text-base font-black text-white font-mono">100% Anti-Cheat</p>
          <p className="text-[9px] text-slate-400">Biometric & Tab Telemetry</p>
        </div>

        <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-400 text-[10px] font-bold">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Diploma Verification</span>
          </div>
          <p className="text-base font-black text-white font-mono">Verified</p>
          <p className="text-[9px] text-slate-400">Institutional Registry Cross-Check</p>
        </div>
      </div>

      {/* Bottom Status Summary */}
      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] z-10">
        <div className="flex items-center gap-1.5 text-slate-300">
          <FileCheck2 className="w-3.5 h-3.5 text-amber-400" />
          <span className="font-medium">Candidate Dossier Package:</span>
        </div>
        <span className="text-emerald-400 font-mono font-bold text-[10px]">SEALED .ZIP</span>
      </div>
    </div>
  );
}
