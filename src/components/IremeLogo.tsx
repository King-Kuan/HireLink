import React, { useState } from 'react';

interface IremeLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  customSrc?: string;
}

export const IremeLogo: React.FC<IremeLogoProps> = ({ 
  className = 'h-11 w-11', 
  size = 'md',
  customSrc
}) => {
  const [imgError, setImgError] = useState(false);

  // If customSrc or logo image exists and hasn't errored, try image tag
  if (customSrc && !imgError) {
    return (
      <img 
        src={customSrc} 
        alt="Ireme SchoolHub Logo" 
        className={`${className} object-cover rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm`}
        onError={() => setImgError(true)}
      />
    );
  }

  // Crisp, high-resolution SVG Vector logo that NEVER breaks on Chrome or Vercel
  return (
    <div className={`relative flex items-center justify-center shrink-0 rounded-xl overflow-hidden bg-white shadow-sm border border-slate-200 dark:border-slate-700 ${className}`}>
      <svg 
        viewBox="0 0 120 120" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg" 
        className="w-full h-full p-1"
      >
        {/* Background Subtle Gradient */}
        <rect width="120" height="120" rx="20" fill="#FFFFFF" />

        {/* Outer Dark Blue Arch */}
        <path 
          d="M 22 82 A 40 40 0 0 1 98 82" 
          stroke="#1E293B" 
          strokeWidth="6" 
          strokeLinecap="round" 
          fill="none" 
        />

        {/* Green Growth Bar Chart Columns on Left & Right */}
        <rect x="25" y="58" width="6" height="18" rx="2" fill="#10B981" />
        <rect x="34" y="48" width="6" height="28" rx="2" fill="#059669" />
        <rect x="80" y="48" width="6" height="28" rx="2" fill="#059669" />
        <rect x="89" y="58" width="6" height="18" rx="2" fill="#10B981" />

        {/* Stylized Golden Star at Top */}
        <path 
          d="M60 16 L63 24 L71 25 L65 31 L67 39 L60 34 L53 39 L55 31 L49 25 L57 24 Z" 
          fill="#F59E0B" 
        />

        {/* Golden Human Figure Rising with Arms Extended */}
        <circle cx="60" cy="38" r="5.5" fill="#D97706" />
        <path 
          d="M 60 45 C 50 45, 42 55, 40 60 C 48 57, 56 55, 60 55 C 64 55, 72 57, 80 60 C 78 55, 70 45, 60 45 Z" 
          fill="#F59E0B" 
        />
        <path 
          d="M 54 52 L 60 76 L 66 52 Z" 
          fill="#D97706" 
        />

        {/* Open Navy Blue Academic Book at Bottom */}
        {/* Left Page */}
        <path 
          d="M 22 80 Q 42 86 60 81 L 60 92 Q 42 97 22 91 Z" 
          fill="#0F172A" 
        />
        {/* Right Page */}
        <path 
          d="M 98 80 Q 78 86 60 81 L 60 92 Q 78 97 98 91 Z" 
          fill="#1E293B" 
        />
        {/* Book Spine Center Highlight */}
        <line x1="60" y1="81" x2="60" y2="92" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        
        {/* Subtle Page Lines */}
        <path d="M 28 85 Q 42 89 54 86" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M 92 85 Q 78 89 66 86" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  );
};

export default IremeLogo;
