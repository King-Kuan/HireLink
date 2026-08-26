import React, { useState, useEffect } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  Share2, 
  MessageCircle, 
  Linkedin, 
  Twitter, 
  Facebook, 
  Send, 
  ExternalLink,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { motion } from 'motion/react';
import { getRasterizedDataUrl } from '../utils/logoRasterizer';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  url?: string;
  description?: string;
}

export default function ShareModal({
  isOpen,
  onClose,
  title = "HireLink — Global Recruitment, Verification & Exam Proctoring",
  url,
  description = "Join HireLink to apply for verified institutional vacancies with meritocratic AI proctoring and verified credential standards."
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [rasterBannerUrl, setRasterBannerUrl] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    getRasterizedDataUrl('og-banner', 1200, 630, 'image/png')
      .then((dataUrl) => {
        if (isMounted) {
          setRasterBannerUrl(dataUrl);
        }
      })
      .catch((err) => {
        console.warn('Canvas rasterizer fallback:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!isOpen) return null;

  const targetUrl = url || (typeof window !== 'undefined' ? window.location.origin : 'https://hirelink.thepalace.app');
  const encodedUrl = encodeURIComponent(targetUrl);
  const encodedText = encodeURIComponent(`${title}\n\n${description}\n\n`);

  const shareOptions = [
    {
      name: 'WhatsApp',
      icon: MessageCircle,
      color: 'bg-emerald-500 hover:bg-emerald-600 text-white',
      badge: 'Popular',
      url: `https://api.whatsapp.com/send?text=${encodedText}${encodedUrl}`
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      color: 'bg-blue-600 hover:bg-blue-700 text-white',
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`
    },
    {
      name: 'X (Twitter)',
      icon: Twitter,
      color: 'bg-slate-900 hover:bg-black text-white dark:bg-slate-800 dark:hover:bg-slate-700',
      url: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`
    },
    {
      name: 'Telegram',
      icon: Send,
      color: 'bg-sky-500 hover:bg-sky-600 text-white',
      url: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`
    },
    {
      name: 'Facebook',
      icon: Facebook,
      color: 'bg-indigo-600 hover:bg-indigo-700 text-white',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`
    }
  ];

  const handleCopyLink = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(targetUrl);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = targetUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error("Failed to copy link:", err);
    }
  };

  const handleNativeShare = async () => {
    if (navigator?.share) {
      try {
        await navigator.share({
          title,
          text: description,
          url: targetUrl
        });
      } catch (e) {
        // User dismissed share sheet
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl space-y-0"
      >
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Share HireLink</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Social link with rich logo preview</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Social Card Preview */}
        <div className="p-5 space-y-4">
          <div className="bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-inner">
            <div className="aspect-[1200/630] w-full bg-slate-900 flex items-center justify-center relative overflow-hidden">
              <img 
                src={rasterBannerUrl || "/Logos/HireLink-OG-Banner-1200x630.jpg"} 
                alt="HireLink Open Graph Preview" 
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/og-image.jpg';
                }}
              />
              <div className="absolute top-2 right-2 px-2 py-0.5 bg-slate-950/80 backdrop-blur-md rounded-md text-[9px] font-mono font-bold text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <ShieldCheck className="h-2.5 w-2.5" />
                <span>WhatsApp Card Ready</span>
              </div>
            </div>
            <div className="p-3.5 space-y-1 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800">
              <p className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 font-bold uppercase truncate">
                {targetUrl}
              </p>
              <h4 className="text-xs font-black text-slate-900 dark:text-white leading-tight">
                {title}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                {description}
              </p>
            </div>
          </div>

          {/* 1-Click Social Sharing Buttons */}
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Share directly to:</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {shareOptions.map((opt) => {
                const IconComponent = opt.icon;
                return (
                  <a
                    key={opt.name}
                    href={opt.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`p-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95 cursor-pointer ${opt.color}`}
                  >
                    <IconComponent className="h-4 w-4 shrink-0" />
                    <span>{opt.name}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Copy Link Input Bar */}
          <div className="space-y-1.5 pt-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Or copy direct link:</p>
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <input
                type="text"
                readOnly
                value={targetUrl}
                className="bg-transparent text-xs font-mono text-slate-700 dark:text-slate-300 px-2.5 flex-1 focus:outline-none truncate"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                  copied 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            <span>Open Graph 1200×630 metadata active</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="font-bold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
          >
            Done
          </button>
        </div>
      </motion.div>
    </div>
  );
}
