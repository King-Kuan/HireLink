import React, { useState } from 'react';
import masterLogoImg from '../assets/images/hirelink_master_logo_1787744666635.jpg';

interface HireLinkLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  textColor?: string;
  variant?: 'mark' | 'full' | 'dark' | 'light';
  useImage?: boolean;
}

export const HireLinkLogo: React.FC<HireLinkLogoProps> = ({ 
  className = 'h-11 w-11', 
  showText = false,
  textColor = 'text-slate-900 dark:text-white',
  variant = 'mark',
  useImage = true
}) => {
  const [imageError, setImageError] = useState(false);

  return (
    <div className={`flex items-center gap-2.5 ${showText ? '' : 'inline-flex'}`}>
      <div 
        className={`relative flex items-center justify-center shrink-0 rounded-2xl overflow-hidden shadow-sm transition-transform duration-200 hover:scale-105 ${
          variant === 'dark' 
            ? 'bg-slate-950 border border-slate-800' 
            : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800'
        } ${className}`}
      >
        {useImage && !imageError ? (
          <img 
            src={masterLogoImg} 
            alt="HireLink Master Logo" 
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <svg 
            viewBox="0 0 100 100" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg" 
            className="w-full h-full p-1"
          >
            <defs>
              {/* Master Gradients */}
              <linearGradient id="hl-logo-grad-primary" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                <stop stopColor="#4F46E5" />
                <stop offset="0.5" stopColor="#2563EB" />
                <stop offset="1" stopColor="#06B6D4" />
              </linearGradient>
              <linearGradient id="hl-logo-grad-accent" x1="0" y1="100" x2="100" y2="0" gradientUnits="userSpaceOnUse">
                <stop stopColor="#10B981" />
                <stop offset="1" stopColor="#F59E0B" />
              </linearGradient>
            </defs>

            {/* Palace Crown Apex Node */}
            <polygon points="50,14 62,30 38,30" fill="url(#hl-logo-grad-accent)" />
            <circle cx="50" cy="14" r="3.2" fill="#F59E0B" />

            {/* Left Vertical Pillar (H-Left) */}
            <rect x="22" y="28" width="10" height="44" rx="5" fill="url(#hl-logo-grad-primary)" />
            
            {/* Right Vertical Pillar (H-Right / L-Upright) */}
            <rect x="68" y="28" width="10" height="34" rx="5" fill="url(#hl-logo-grad-primary)" />

            {/* Horizontal Bridge / Dynamic Neural Link */}
            <path 
              d="M 27 50 C 38 42, 62 58, 73 50" 
              stroke="url(#hl-logo-grad-accent)" 
              strokeWidth="7" 
              strokeLinecap="round" 
              fill="none" 
            />

            {/* Base Foundation (L-Base Platform & Palace Steps) */}
            <path 
              d="M 68 56 L 68 67 C 68 70, 71 72, 74 72 L 82 72" 
              stroke="url(#hl-logo-grad-primary)" 
              strokeWidth="8" 
              strokeLinecap="round" 
              fill="none" 
            />

            {/* Grounding Base Architectural Bar */}
            <rect x="18" y="77" width="64" height="6" rx="3" fill="url(#hl-logo-grad-primary)" opacity="0.9" />

            {/* Verification Nodes */}
            <circle cx="27" cy="33" r="3" fill="#10B981" />
            <circle cx="73" cy="33" r="3" fill="#60A5FA" />
            <circle cx="50" cy="50" r="3.5" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="1.5" />
          </svg>
        )}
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

