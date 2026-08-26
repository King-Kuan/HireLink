import React, { useState } from 'react';
import logoImg from '../assets/logo.png';

interface HireLinkLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  textColor?: string;
  variant?: 'full' | 'mark';
}

export const HireLinkLogo: React.FC<HireLinkLogoProps> = ({ 
  className = 'h-11 w-11', 
  size = 'md',
  showText = false,
  textColor = 'text-slate-900 dark:text-white',
  variant = 'mark'
}) => {
  const [imgError, setImgError] = useState(false);

  // If raster asset is valid, use image with crisp fallback to vector SVG
  if (!imgError && logoImg) {
    return (
      <div className={`flex items-center gap-2.5 ${showText ? '' : 'inline-flex'}`}>
        <div className={`relative flex items-center justify-center shrink-0 rounded-2xl overflow-hidden bg-white shadow-sm border border-slate-200 dark:border-slate-800 transition-transform duration-200 hover:scale-105 ${className}`}>
          <img 
            src={logoImg} 
            alt="HireLink Official Logo - The Palace Tech House" 
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
            referrerPolicy="no-referrer"
          />
        </div>
        {showText && (
          <div className="flex flex-col">
            <span className={`text-base font-black tracking-tight ${textColor} flex items-center gap-1.5`}>
              HireLink
              <span className="text-[9px] uppercase font-extrabold tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-1.5 py-0.5 rounded-md">
                PROCTOR
              </span>
            </span>
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              The Palace Tech House
            </span>
          </div>
        )}
      </div>
    );
  }

  // Master Artistic Vector SVG Logo (Fail-safe, infinite scalability for merchandise, prints & web)
  return (
    <div className={`flex items-center gap-2.5 ${showText ? '' : 'inline-flex'}`}>
      <div className={`relative flex items-center justify-center shrink-0 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 shadow-md border border-indigo-500/20 transition-transform duration-200 hover:scale-105 ${className}`}>
        <svg 
          viewBox="0 0 100 100" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg" 
          className="w-full h-full p-1.5"
        >
          <defs>
            <linearGradient id="hl-grad-primary" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
              <stop stopColor="#6366F1" />
              <stop offset="0.5" stopColor="#3B82F6" />
              <stop offset="1" stopColor="#06B6D4" />
            </linearGradient>
            <linearGradient id="hl-grad-accent" x1="0" y1="100" x2="100" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#10B981" />
              <stop offset="1" stopColor="#F59E0B" />
            </linearGradient>
            <filter id="hl-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Palace Crown Apex Node */}
          <polygon points="50,14 62,30 38,30" fill="url(#hl-grad-accent)" />
          <circle cx="50" cy="14" r="3" fill="#F59E0B" />

          {/* Dynamic Interlocking 'H' & 'L' Gateway Links */}
          {/* Left Vertical Pillar (H-Left) */}
          <rect x="22" y="28" width="10" height="44" rx="5" fill="url(#hl-grad-primary)" />
          
          {/* Right Vertical Pillar (H-Right / L-Upright) */}
          <rect x="68" y="28" width="10" height="34" rx="5" fill="url(#hl-grad-primary)" />

          {/* Horizontal Bridge / Infinite Dynamic Link */}
          <path 
            d="M 27 50 C 38 42, 62 58, 73 50" 
            stroke="url(#hl-grad-accent)" 
            strokeWidth="7" 
            strokeLinecap="round" 
            fill="none" 
          />

          {/* Base Foundation (L-Base Platform & Palace Steps) */}
          <path 
            d="M 68 56 L 68 67 C 68 70, 71 72, 74 72 L 82 72" 
            stroke="url(#hl-grad-primary)" 
            strokeWidth="8" 
            strokeLinecap="round" 
            fill="none" 
          />

          {/* Grounding Base Architectural Bar */}
          <rect x="18" y="77" width="64" height="6" rx="3" fill="url(#hl-grad-primary)" opacity="0.9" />

          {/* Status Nodes */}
          <circle cx="27" cy="33" r="3" fill="#10B981" />
          <circle cx="73" cy="33" r="3" fill="#60A5FA" />
          <circle cx="50" cy="50" r="3.5" fill="#FFFFFF" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className={`text-base font-black tracking-tight ${textColor} flex items-center gap-1.5`}>
            HireLink
            <span className="text-[9px] uppercase font-extrabold tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-1.5 py-0.5 rounded-md">
              PROCTOR
            </span>
          </span>
          <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            The Palace Tech House
          </span>
        </div>
      )}
    </div>
  );
};

export default HireLinkLogo;
