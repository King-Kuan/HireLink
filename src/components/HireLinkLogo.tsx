import React, { useState } from 'react';
import masterLogoImg from '../assets/images/hirelink_master_logo_1787744666635.jpg';
import emblemImg from '../assets/hirelink_emblem_transparent.png';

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

  const imgSrc = variant === 'full' ? masterLogoImg : emblemImg;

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
            src={imgSrc} 
            alt="HireLink Brand Logo" 
            className={`w-full h-full ${variant === 'full' ? 'object-cover' : 'object-contain p-1.5'}`}
            onError={() => setImageError(true)}
          />
        ) : (
          <img 
            src="/favicon.svg" 
            alt="HireLink Master Logo" 
            className="w-full h-full object-contain p-1"
          />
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

