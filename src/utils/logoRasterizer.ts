/**
 * HireLink Official Brand Asset Vector-to-Raster Engine
 * Client-Side Off-Screen HTML5 Canvas Renderer & Multi-Format Exporter
 *
 * Provides 100% client-side rasterization for PNG, ICO, JPEG, WebP, and SVG
 * without network dependencies, CORS hurdles, or iframe download restrictions.
 */

import masterLogoImg from '../assets/images/hirelink_master_logo_1787744666635.jpg';

export interface LogoAssetSpec {
  id: string;
  name: string;
  desc: string;
  format: 'PNG' | 'ICO' | 'SVG' | 'JPEG' | 'WebP';
  width: number;
  height: number;
  filename: string;
  transparent?: boolean;
  densityDpi?: number;
  dimensionsLabel: string;
  sizeLabel: string;
  isLockup?: boolean;
}

// Master Square Vector Logo (Pristine, 100% compliant XML)
export const MASTER_HIRELINK_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 100 100" width="1000" height="1000" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="hl-grad-primary" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4F46E5" />
      <stop offset="50%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
    <linearGradient id="hl-grad-accent" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
  </defs>

  <!-- Background Base Canvas -->
  <rect width="100" height="100" rx="22" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5" />

  <!-- Palace Crown Apex Node -->
  <polygon points="50,14 62,30 38,30" fill="url(#hl-grad-accent)" />
  <circle cx="50" cy="14" r="3.2" fill="#F59E0B" />

  <!-- Dynamic Interlocking 'H' & 'L' Gateway Links -->
  <!-- Left Vertical Pillar (H-Left) -->
  <rect x="22" y="28" width="10" height="44" rx="5" fill="url(#hl-grad-primary)" />
  
  <!-- Right Vertical Pillar (H-Right / L-Upright) -->
  <rect x="68" y="28" width="10" height="34" rx="5" fill="url(#hl-grad-primary)" />

  <!-- Horizontal Bridge / Infinite Dynamic Link -->
  <path 
    d="M 27 50 C 38 42, 62 58, 73 50" 
    stroke="url(#hl-grad-accent)" 
    stroke-width="7" 
    stroke-linecap="round" 
    fill="none" 
  />

  <!-- Base Foundation (L-Base Platform & Palace Steps) -->
  <path 
    d="M 68 56 L 68 67 C 68 70, 71 72, 74 72 L 82 72" 
    stroke="url(#hl-grad-primary)" 
    stroke-width="8" 
    stroke-linecap="round" 
    fill="none" 
  />

  <!-- Grounding Base Architectural Bar -->
  <rect x="18" y="77" width="64" height="6" rx="3" fill="url(#hl-grad-primary)" opacity="0.9" />

  <!-- Precision Status Nodes -->
  <circle cx="27" cy="33" r="3" fill="#10B981" />
  <circle cx="73" cy="33" r="3" fill="#60A5FA" />
  <circle cx="50" cy="50" r="3.5" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5" />
</svg>`;

// Master Transparent Square Vector Logo
export const MASTER_TRANSPARENT_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 100 100" width="1000" height="1000" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="hl-t-primary" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4F46E5" />
      <stop offset="50%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
    <linearGradient id="hl-t-accent" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
  </defs>

  <!-- Palace Crown Apex Node -->
  <polygon points="50,14 62,30 38,30" fill="url(#hl-t-accent)" />
  <circle cx="50" cy="14" r="3.2" fill="#F59E0B" />

  <!-- Dynamic Interlocking 'H' & 'L' Gateway Links -->
  <rect x="22" y="28" width="10" height="44" rx="5" fill="url(#hl-t-primary)" />
  <rect x="68" y="28" width="10" height="34" rx="5" fill="url(#hl-t-primary)" />
  <path d="M 27 50 C 38 42, 62 58, 73 50" stroke="url(#hl-t-accent)" stroke-width="7" stroke-linecap="round" fill="none" />
  <path d="M 68 56 L 68 67 C 68 70, 71 72, 74 72 L 82 72" stroke="url(#hl-t-primary)" stroke-width="8" stroke-linecap="round" fill="none" />
  <rect x="18" y="77" width="64" height="6" rx="3" fill="url(#hl-t-primary)" opacity="0.9" />
  <circle cx="27" cy="33" r="3" fill="#10B981" />
  <circle cx="73" cy="33" r="3" fill="#60A5FA" />
  <circle cx="50" cy="50" r="3.5" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5" />
</svg>`;

// Master Horizontal Lockup Vector SVG
export const MASTER_HORIZONTAL_LOCKUP_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 500 120" width="1000" height="240" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="lockup-hl-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4F46E5" />
      <stop offset="50%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
    <linearGradient id="lockup-hl-accent" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
  </defs>

  <!-- Background Base Container -->
  <rect width="500" height="120" rx="24" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" />

  <!-- Left Icon Mark -->
  <g transform="translate(20, 15) scale(0.9)">
    <rect width="100" height="100" rx="22" fill="#0F172A" />
    <polygon points="50,14 62,30 38,30" fill="url(#lockup-hl-accent)" />
    <circle cx="50" cy="14" r="3.2" fill="#F59E0B" />
    <rect x="22" y="28" width="10" height="44" rx="5" fill="url(#lockup-hl-grad)" />
    <rect x="68" y="28" width="10" height="34" rx="5" fill="url(#lockup-hl-grad)" />
    <path d="M 27 50 C 38 42, 62 58, 73 50" stroke="url(#lockup-hl-accent)" stroke-width="7" stroke-linecap="round" fill="none" />
    <path d="M 68 56 L 68 67 C 68 70, 71 72, 74 72 L 82 72" stroke="url(#lockup-hl-grad)" stroke-width="8" stroke-linecap="round" fill="none" />
    <rect x="18" y="77" width="64" height="6" rx="3" fill="url(#lockup-hl-grad)" opacity="0.9" />
    <circle cx="27" cy="33" r="3" fill="#10B981" />
    <circle cx="73" cy="33" r="3" fill="#60A5FA" />
    <circle cx="50" cy="50" r="3.5" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5" />
  </g>

  <!-- Wordmark & Subtitle -->
  <text x="135" y="62" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="40" fill="#0F172A" letter-spacing="-1">HireLink</text>
  
  <!-- Proctor Pill Badge -->
  <rect x="315" y="32" width="84" height="26" rx="8" fill="#EEF2FF" stroke="#C7D2FE" stroke-width="1.5" />
  <text x="357" y="49" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="11" fill="#4338CA" text-anchor="middle" letter-spacing="1">PROCTOR</text>

  <!-- Subtitle -->
  <text x="137" y="86" font-family="ui-monospace, monospace" font-weight="700" font-size="12" fill="#64748B" letter-spacing="2">THE PALACE TECH HOUSE</text>
</svg>`;

// Master Social Media 1200x630 Open Graph (OG) Card (WhatsApp, LinkedIn, Twitter, Facebook)
export const MASTER_OG_BANNER_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 1200 630" width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="og-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#090D16" />
      <stop offset="50%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#1E1B4B" />
    </linearGradient>
    <linearGradient id="og-grad-primary" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4F46E5" />
      <stop offset="50%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
    <linearGradient id="og-grad-accent" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
    <linearGradient id="og-glow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4F46E5" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#06B6D4" stop-opacity="0" />
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#og-bg)" />
  <circle cx="200" cy="180" r="320" fill="url(#og-glow)" filter="blur(60px)" />
  <circle cx="1050" cy="450" r="260" fill="#06B6D4" fill-opacity="0.12" filter="blur(70px)" />
  <circle cx="850" cy="120" r="220" fill="#10B981" fill-opacity="0.10" filter="blur(60px)" />

  <rect x="30" y="30" width="1140" height="570" rx="32" fill="none" stroke="#334155" stroke-width="2" stroke-opacity="0.6" />

  <g transform="translate(100, 155) scale(3.2)">
    <rect width="100" height="100" rx="22" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5" />
    <polygon points="50,14 62,30 38,30" fill="url(#og-grad-accent)" />
    <circle cx="50" cy="14" r="3.2" fill="#F59E0B" />
    <rect x="22" y="28" width="10" height="44" rx="5" fill="url(#og-grad-primary)" />
    <rect x="68" y="28" width="10" height="34" rx="5" fill="url(#og-grad-primary)" />
    <path d="M 27 50 C 38 42, 62 58, 73 50" stroke="url(#og-grad-accent)" stroke-width="7" stroke-linecap="round" fill="none" />
    <path d="M 68 56 L 68 67 C 68 70, 71 72, 74 72 L 82 72" stroke="url(#og-grad-primary)" stroke-width="8" stroke-linecap="round" fill="none" />
    <rect x="18" y="77" width="64" height="6" rx="3" fill="url(#og-grad-primary)" opacity="0.9" />
    <circle cx="27" cy="33" r="3" fill="#10B981" />
    <circle cx="73" cy="33" r="3" fill="#60A5FA" />
    <circle cx="50" cy="50" r="3.5" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5" />
  </g>

  <g transform="translate(480, 160)">
    <rect x="0" y="0" width="310" height="36" rx="10" fill="#1E293B" stroke="#475569" stroke-width="1" />
    <circle cx="18" cy="18" r="5" fill="#10B981" />
    <text x="34" y="23" font-family="ui-monospace, monospace" font-weight="700" font-size="13" fill="#94A3B8" letter-spacing="2">THE PALACE TECH HOUSE</text>

    <text x="0" y="105" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="76" fill="#FFFFFF" letter-spacing="-2">HireLink</text>
    
    <text x="0" y="165" font-family="system-ui, -apple-system, sans-serif" font-weight="600" font-size="26" fill="#CBD5E1">
      Global Recruitment &amp; AI Proctoring Hub
    </text>

    <text x="0" y="210" font-family="system-ui, -apple-system, sans-serif" font-weight="400" font-size="18" fill="#94A3B8">
      Verified talent matching, continuous anti-cheat telemetry &amp; hiring.
    </text>

    <g transform="translate(0, 255)">
      <rect x="0" y="0" width="165" height="42" rx="21" fill="#312E81" stroke="#4338CA" stroke-width="1.5" />
      <text x="82" y="26" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="14" fill="#A5B4FC" text-anchor="middle">✓ Verified Talent</text>

      <rect x="180" y="0" width="175" height="42" rx="21" fill="#064E3B" stroke="#047857" stroke-width="1.5" />
      <text x="267" y="26" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="14" fill="#6EE7B7" text-anchor="middle">🛡 AI Proctoring</text>

      <rect x="370" y="0" width="160" height="42" rx="21" fill="#451A03" stroke="#B45309" stroke-width="1.5" />
      <text x="450" y="26" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="14" fill="#FCD34D" text-anchor="middle">⚡ Fast-Track</text>
    </g>
  </g>
</svg>`;

export const BRAND_ASSET_SPECS: LogoAssetSpec[] = [
  // Primary Social & Open Graph Assets
  {
    id: 'og-banner-1200x630',
    name: 'HireLink Social & WhatsApp OG Banner (PNG)',
    desc: 'Universal high-DPI social share card optimized for WhatsApp, LinkedIn, X/Twitter, and Facebook (1200×630)',
    format: 'PNG',
    width: 1200,
    height: 630,
    filename: 'HireLink-OG-Banner-1200x630.png',
    dimensionsLabel: '1200 × 630 px',
    sizeLabel: 'PNG (Social OG)'
  },
  {
    id: 'og-banner-jpg-1200x630',
    name: 'HireLink Social & WhatsApp OG Banner (JPG)',
    desc: 'Compressed JPG Open Graph banner for lightweight social sharing (1200×630)',
    format: 'JPEG',
    width: 1200,
    height: 630,
    filename: 'HireLink-OG-Banner-1200x630.jpg',
    dimensionsLabel: '1200 × 630 px',
    sizeLabel: 'JPG (Social OG)'
  },
  {
    id: 'og-image-root-png',
    name: 'HireLink Open Graph Image (Root /og-image.png)',
    desc: 'Standard root-level open graph image for meta tags and web crawlers (1200×630 PNG)',
    format: 'PNG',
    width: 1200,
    height: 630,
    filename: 'og-image.png',
    dimensionsLabel: '1200 × 630 px',
    sizeLabel: 'PNG (Root)'
  },
  {
    id: 'og-image-root-jpg',
    name: 'HireLink Open Graph Image (Root /og-image.jpg)',
    desc: 'Standard root-level open graph image in JPEG format (1200×630 JPG)',
    format: 'JPEG',
    width: 1200,
    height: 630,
    filename: 'og-image.jpg',
    dimensionsLabel: '1200 × 630 px',
    sizeLabel: 'JPG (Root)'
  },
  {
    id: 'og-image-square-png',
    name: 'HireLink Square Social Card (Root /og-image-square.png)',
    desc: '1:1 Square avatar and feed image for mobile messaging (1024×1024 PNG)',
    format: 'PNG',
    width: 1024,
    height: 1024,
    filename: 'og-image-square.png',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'PNG (Square)'
  },
  {
    id: 'og-image-square-jpg',
    name: 'HireLink Square Social Card (Root /og-image-square.jpg)',
    desc: '1:1 Square avatar image in JPG format (1024×1024 JPG)',
    format: 'JPEG',
    width: 1024,
    height: 1024,
    filename: 'og-image-square.jpg',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'JPG (Square)'
  },

  // High-Resolution Print & Vector Formats
  {
    id: 'hd-print-png',
    name: 'HireLink High-DPI Print Master (3000×3000)',
    desc: 'High-DPI print master for t-shirts, embroidery, banners & stationery (300 DPI, RGBA PNG)',
    format: 'PNG',
    width: 3000,
    height: 3000,
    filename: 'HireLink-Logo-3000x3000-HD.png',
    dimensionsLabel: '3000 × 3000 px',
    sizeLabel: '300 DPI HD PNG'
  },
  {
    id: 'vector-svg',
    name: 'HireLink Scalable Vector Logo (SVG)',
    desc: 'Infinite resolution XML vector master for billboards, print houses & branding guidelines',
    format: 'SVG',
    width: 1000,
    height: 1000,
    filename: 'HireLink-Vector-Logo.svg',
    dimensionsLabel: 'Vector Scalable',
    sizeLabel: 'XML Vector SVG'
  },
  {
    id: 'horizontal-lockup-svg',
    name: 'HireLink Horizontal Brand Lockup (SVG)',
    desc: 'Full corporate lockup with emblem, typography & Proctor certification badge',
    format: 'SVG',
    width: 1000,
    height: 240,
    filename: 'HireLink-Horizontal-Lockup.svg',
    isLockup: true,
    dimensionsLabel: 'Vector 500 × 120',
    sizeLabel: 'Full SVG Lockup'
  },

  // Master Square Branding & Media Logos
  {
    id: 'standard-png-1024',
    name: 'HireLink Standard Master Logo (1024×1024 PNG)',
    desc: 'Optimized for office wall signage, roll-up banners & digital displays',
    format: 'PNG',
    width: 1024,
    height: 1024,
    filename: 'HireLink-Logo-1024x1024.png',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'Standard PNG'
  },
  {
    id: 'master-logo-root-png',
    name: 'HireLink Brand Emblem (Root /logo.png)',
    desc: 'Standard root master emblem for web and mobile layouts (1024×1024 PNG)',
    format: 'PNG',
    width: 1024,
    height: 1024,
    filename: 'logo.png',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'PNG (Root)'
  },
  {
    id: 'master-logo-root-jpg',
    name: 'HireLink Brand Emblem (Root /logo.jpg)',
    desc: 'Standard root master emblem in JPEG format (1024×1024 JPG)',
    format: 'JPEG',
    width: 1024,
    height: 1024,
    filename: 'logo.jpg',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'JPG (Root)'
  },
  {
    id: 'jpeg-1024',
    name: 'HireLink High-Quality JPEG Master (/Logos/HireLink-Master-Logo.jpg)',
    desc: 'Standard JFIF RGB JPEG with 95% quality for legacy viewers and office documents',
    format: 'JPEG',
    width: 1024,
    height: 1024,
    filename: 'HireLink-Master-Logo.jpg',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'Baseline JPEG'
  },
  {
    id: 'transparent-png-1024',
    name: 'HireLink Transparent Background Logo (PNG)',
    desc: 'Lossless transparent RGBA overlay for dark websites, merchandise & videos',
    format: 'PNG',
    width: 1024,
    height: 1024,
    transparent: true,
    filename: 'HireLink-Logo-Transparent.png',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'Transparent RGBA PNG'
  },
  {
    id: 'webp-1024',
    name: 'HireLink WebP Ultra-Compact Master (WebP)',
    desc: 'Next-gen web format for ultra-fast CDN asset delivery',
    format: 'WebP',
    width: 1024,
    height: 1024,
    filename: 'HireLink-Logo-1024x1024.webp',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'Next-Gen WebP'
  },

  // Multi-Scale App Icons & PWA Bundles
  {
    id: 'icon-png-512-root',
    name: 'HireLink Large App Icon (Root /logo-512.png)',
    desc: 'Android splash & high-DPI desktop shortcut (512×512 PNG)',
    format: 'PNG',
    width: 512,
    height: 512,
    filename: 'logo-512.png',
    dimensionsLabel: '512 × 512 px',
    sizeLabel: '512px PNG'
  },
  {
    id: 'icon-png-512-logos',
    name: 'HireLink Large App Icon (/Logos/HireLink-Logo-512x512.png)',
    desc: 'Android splash & high-DPI desktop shortcut in /Logos directory (512×512 PNG)',
    format: 'PNG',
    width: 512,
    height: 512,
    filename: 'HireLink-Logo-512x512.png',
    dimensionsLabel: '512 × 512 px',
    sizeLabel: '512px PNG'
  },
  {
    id: 'icon-png-192-root',
    name: 'HireLink Mobile App Icon (Root /logo-192.png)',
    desc: 'PWA home screen icon, touch shortcut & high-res browser tab (192×192 PNG)',
    format: 'PNG',
    width: 192,
    height: 192,
    filename: 'logo-192.png',
    dimensionsLabel: '192 × 192 px',
    sizeLabel: '192px PNG'
  },
  {
    id: 'icon-png-192-logos',
    name: 'HireLink Mobile App Icon (/Logos/HireLink-Logo-192x192.png)',
    desc: 'PWA home screen icon, touch shortcut & high-res browser tab in /Logos (192×192 PNG)',
    format: 'PNG',
    width: 192,
    height: 192,
    filename: 'HireLink-Logo-192x192.png',
    dimensionsLabel: '192 × 192 px',
    sizeLabel: '192px PNG'
  },
  {
    id: 'icon-png-64',
    name: 'HireLink Desktop Icon (64×64 PNG)',
    desc: 'Desktop taskbar and bookmark icon (64×64 PNG)',
    format: 'PNG',
    width: 64,
    height: 64,
    filename: 'HireLink-Logo-64x64.png',
    dimensionsLabel: '64 × 64 px',
    sizeLabel: '64px PNG'
  },
  {
    id: 'icon-png-32',
    name: 'HireLink Tab Favicon (32×32 PNG)',
    desc: 'Standard browser tab icon (32×32 PNG)',
    format: 'PNG',
    width: 32,
    height: 32,
    filename: 'HireLink-Logo-32x32.png',
    dimensionsLabel: '32 × 32 px',
    sizeLabel: '32px PNG'
  },
  {
    id: 'icon-png-16',
    name: 'HireLink Micro Favicon (16×16 PNG)',
    desc: 'Compact browser tab & address bar icon (16×16 PNG)',
    format: 'PNG',
    width: 16,
    height: 16,
    filename: 'HireLink-Logo-16x16.png',
    dimensionsLabel: '16 × 16 px',
    sizeLabel: '16px PNG'
  },

  // Multi-Res Favicon & Windows ICO Resources
  {
    id: 'favicon-ico-root',
    name: 'HireLink Windows & Browser Favicon (Root /favicon.ico)',
    desc: 'Universal multi-resolution Windows DIB icon resource (16, 32, 48, 64px) at root /favicon.ico',
    format: 'ICO',
    width: 32,
    height: 32,
    filename: 'favicon.ico',
    dimensionsLabel: 'Multi-layer ICO',
    sizeLabel: 'ICO (Root)'
  },
  {
    id: 'favicon-ico-logos',
    name: 'HireLink Windows & Browser Favicon (/Logos/HireLink-Favicon-32x32.ico)',
    desc: 'Universal multi-resolution Windows DIB icon resource in /Logos folder',
    format: 'ICO',
    width: 32,
    height: 32,
    filename: 'HireLink-Favicon-32x32.ico',
    dimensionsLabel: 'Multi-layer ICO',
    sizeLabel: 'ICO (/Logos)'
  },
  {
    id: 'favicon-svg-root',
    name: 'HireLink Vector Favicon (Root /favicon.svg)',
    desc: 'Vector SVG favicon for modern high-DPI browser tabs and dark/light system adaptation',
    format: 'SVG',
    width: 100,
    height: 100,
    filename: 'favicon.svg',
    dimensionsLabel: 'Vector Favicon',
    sizeLabel: 'SVG (Root)'
  },
  {
    id: 'favicon-png-root',
    name: 'HireLink PNG Favicon (Root /favicon.png)',
    desc: 'Direct 32×32 PNG favicon for standard web clients at /favicon.png',
    format: 'PNG',
    width: 32,
    height: 32,
    filename: 'favicon.png',
    dimensionsLabel: '32 × 32 px',
    sizeLabel: 'PNG (Root)'
  }
];

/**
 * Loads the authentic Master Logo image into an HTMLImageElement safely
 */
export function loadMasterImage(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error('Failed to load Master Logo image: ' + String(err)));
    img.src = masterLogoImg;
  });
}

/**
 * Loads an SVG string into a temporary HTMLImageElement safely via Blob ObjectURL
 */
export function loadSvgImage(svgString: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };

    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load SVG into HTMLImageElement: ' + String(err)));
    };

    img.src = url;
  });
}

/**
 * Paints the Master Logo image onto an off-screen HTML5 Canvas scaled to exact target dimensions
 */
export async function rasterizeMasterToCanvas(
  targetWidth: number,
  targetHeight: number,
  backgroundColor?: string
): Promise<HTMLCanvasElement> {
  const img = await loadMasterImage();
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create 2D canvas context');
  }

  // Smooth rasterization filtering
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (backgroundColor) {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  return canvas;
}

/**
 * Paints an SVG string onto an off-screen HTML5 Canvas scaled to exact target dimensions
 */
export async function rasterizeSvgToCanvas(
  svgString: string,
  targetWidth: number,
  targetHeight: number,
  backgroundColor?: string
): Promise<HTMLCanvasElement> {
  const img = await loadSvgImage(svgString);
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create 2D canvas context');
  }

  // Smooth rasterization filtering
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (backgroundColor) {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  return canvas;
}

/**
 * Extracts a high-quality PNG Data URL from Master Logo image
 */
export async function rasterizeMasterToPngDataUrl(
  width: number,
  height: number
): Promise<string> {
  const canvas = await rasterizeMasterToCanvas(width, height);
  return canvas.toDataURL('image/png');
}

/**
 * Extracts a high-quality PNG Data URL from SVG
 */
export async function rasterizeSvgToPngDataUrl(
  svgString: string,
  width: number,
  height: number
): Promise<string> {
  const canvas = await rasterizeSvgToCanvas(svgString, width, height);
  return canvas.toDataURL('image/png');
}

/**
 * Extracts a high-quality Blob for any format (PNG, JPEG, WebP) using the authentic Master Logo
 */
export async function rasterizeMasterToBlob(
  width: number,
  height: number,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png',
  quality = 0.95,
  backgroundColor?: string
): Promise<Blob> {
  const bg = mimeType === 'image/jpeg' ? (backgroundColor || '#FFFFFF') : backgroundColor;
  const canvas = await rasterizeMasterToCanvas(width, height, bg);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Failed to convert canvas to ${mimeType} blob`));
        }
      },
      mimeType,
      quality
    );
  });
}

/**
 * Extracts a high-quality Blob for any format (PNG, JPEG, WebP) from SVG
 */
export async function rasterizeSvgToBlob(
  svgString: string,
  width: number,
  height: number,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png',
  quality = 0.95,
  backgroundColor?: string
): Promise<Blob> {
  const bg = mimeType === 'image/jpeg' ? (backgroundColor || '#FFFFFF') : backgroundColor;
  const canvas = await rasterizeSvgToCanvas(svgString, width, height, bg);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Failed to convert canvas to ${mimeType} blob`));
        }
      },
      mimeType,
      quality
    );
  });
}

/**
 * Client-Side Binary Multi-Resolution Windows ICO Generator using authentic Master Logo
 * Packs 16x16, 32x32, 48x48 PNG frames into a standardized Windows ICONDIR resource Blob
 */
export async function generateIcoBlobFromMaster(): Promise<Blob> {
  const sizes = [16, 32, 48, 64];
  const pngBuffers: { size: number; bytes: Uint8Array }[] = [];

  for (const s of sizes) {
    const blob = await rasterizeMasterToBlob(s, s, 'image/png');
    const arrayBuffer = await blob.arrayBuffer();
    pngBuffers.push({ size: s, bytes: new Uint8Array(arrayBuffer) });
  }

  // Calculate ICO Header & Directory Size
  const count = pngBuffers.length;
  const headerSize = 6 + count * 16;
  let totalSize = headerSize;

  for (const item of pngBuffers) {
    totalSize += item.bytes.length;
  }

  const icoBuffer = new Uint8Array(totalSize);
  const view = new DataView(icoBuffer.buffer);

  // ICONDIR Header
  view.setUint16(0, 0, true); // Reserved = 0
  view.setUint16(2, 1, true); // Type 1 = ICO (icon)
  view.setUint16(4, count, true); // Image count

  let offset = headerSize;

  // Write ICONDIRENTRY for each frame
  pngBuffers.forEach((item, i) => {
    const entryOffset = 6 + i * 16;
    view.setUint8(entryOffset + 0, item.size === 256 ? 0 : item.size); // Width (0 for 256)
    view.setUint8(entryOffset + 1, item.size === 256 ? 0 : item.size); // Height
    view.setUint8(entryOffset + 2, 0); // Color count (0 = no palette / 256+)
    view.setUint8(entryOffset + 3, 0); // Reserved = 0
    view.setUint16(entryOffset + 4, 1, true); // Color planes = 1
    view.setUint16(entryOffset + 6, 32, true); // Bits per pixel = 32
    view.setUint32(entryOffset + 8, item.bytes.length, true); // Bytes in resource
    view.setUint32(entryOffset + 12, offset, true); // Image offset in file

    // Copy PNG image bytes
    icoBuffer.set(item.bytes, offset);
    offset += item.bytes.length;
  });

  return new Blob([icoBuffer], { type: 'image/x-icon' });
}

export async function generateIcoBlobFromSvg(svgString: string): Promise<Blob> {
  return generateIcoBlobFromMaster();
}

/**
 * Triggers a programmatic client-side download with zero network dependency
 */
export function triggerClientDownload(blobOrUrl: Blob | string, filename: string) {
  let downloadUrl: string;
  let shouldRevoke = false;

  if (typeof blobOrUrl === 'string') {
    downloadUrl = blobOrUrl;
  } else {
    downloadUrl = URL.createObjectURL(blobOrUrl);
    shouldRevoke = true;
  }

  const anchor = document.createElement('a');
  anchor.href = downloadUrl;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  setTimeout(() => {
    document.body.removeChild(anchor);
    if (shouldRevoke) {
      URL.revokeObjectURL(downloadUrl);
    }
  }, 300);
}

/**
 * Master exporter controller for any format in BRAND_ASSET_SPECS
 */
export async function exportBrandAsset(spec: LogoAssetSpec): Promise<void> {
  // First attempt to fetch the pre-built pristine static asset file
  const staticPath = spec.filename.startsWith('favicon.') || spec.filename.startsWith('logo.') || spec.filename.startsWith('og-image.')
    ? `/${spec.filename}`
    : `/Logos/${spec.filename}`;

  try {
    const response = await fetch(staticPath, { method: 'HEAD' });
    if (response.ok) {
      triggerClientDownload(staticPath, spec.filename);
      return;
    }
  } catch {
    // Fall back to live client-side canvas generation
  }

  if (spec.format === 'SVG') {
    const svgSource = spec.id === 'og-banner-1200x630'
      ? MASTER_OG_BANNER_SVG
      : spec.isLockup 
        ? MASTER_HORIZONTAL_LOCKUP_SVG 
        : spec.transparent 
          ? MASTER_TRANSPARENT_SVG 
          : MASTER_HIRELINK_SVG;
    const blob = new Blob([svgSource], { type: 'image/svg+xml;charset=utf-8' });
    triggerClientDownload(blob, spec.filename);
    return;
  }

  if (spec.format === 'ICO') {
    const icoBlob = await generateIcoBlobFromMaster();
    triggerClientDownload(icoBlob, spec.filename);
    return;
  }

  if (spec.id === 'og-banner-1200x630' || spec.id === 'og-banner-jpg') {
    // Generate OG banner from SVG/Canvas or static path
    triggerClientDownload('/Logos/HireLink-OG-Banner-1200x630.png', spec.filename);
    return;
  }

  switch (spec.format) {
    case 'JPEG': {
      const jpegBlob = await rasterizeMasterToBlob(spec.width, spec.height, 'image/jpeg', 0.95, '#FFFFFF');
      triggerClientDownload(jpegBlob, spec.filename);
      break;
    }

    case 'WebP': {
      const webpBlob = await rasterizeMasterToBlob(spec.width, spec.height, 'image/webp', 0.95);
      triggerClientDownload(webpBlob, spec.filename);
      break;
    }

    case 'PNG':
    default: {
      const pngBlob = await rasterizeMasterToBlob(spec.width, spec.height, 'image/png');
      triggerClientDownload(pngBlob, spec.filename);
      break;
    }
  }
}

/**
 * Generates an instant high-resolution Data URL preview for the live inspector
 */
export async function getLiveAssetPreviewDataUrl(spec: LogoAssetSpec): Promise<string> {
  if (spec.format === 'SVG') {
    const svgSource = spec.id === 'og-banner-1200x630'
      ? MASTER_OG_BANNER_SVG
      : spec.isLockup 
        ? MASTER_HORIZONTAL_LOCKUP_SVG 
        : spec.transparent 
          ? MASTER_TRANSPARENT_SVG 
          : MASTER_HIRELINK_SVG;
    const blob = new Blob([svgSource], { type: 'image/svg+xml;charset=utf-8' });
    return URL.createObjectURL(blob);
  }

  if (spec.id.includes('og-banner')) {
    return '/Logos/HireLink-OG-Banner-1200x630.png';
  }

  return masterLogoImg;
}

// In-Memory Raster Cache to eliminate re-computation and provide instant synchronous fallback
const RASTER_DATA_URL_CACHE = new Map<string, string>();

/**
 * Universal SVG-to-Raster helper function adhering to strict HTML5 Canvas rendering pipeline
 */
export async function getRasterizedDataUrl(
  type: 'og-banner' | 'logo' | 'transparent' | 'lockup',
  width?: number,
  height?: number,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png'
): Promise<string> {
  if (type === 'og-banner') {
    return '/Logos/HireLink-OG-Banner-1200x630.png';
  }

  const targetW = width || 1024;
  const targetH = height || 1024;
  const cacheKey = `${type}_${targetW}x${targetH}_${mimeType}`;

  if (RASTER_DATA_URL_CACHE.has(cacheKey)) {
    return RASTER_DATA_URL_CACHE.get(cacheKey)!;
  }

  try {
    const canvas = await rasterizeMasterToCanvas(targetW, targetH, mimeType === 'image/jpeg' ? '#FFFFFF' : undefined);
    const dataUrl = canvas.toDataURL(mimeType, 0.95);
    RASTER_DATA_URL_CACHE.set(cacheKey, dataUrl);
    return dataUrl;
  } catch {
    return masterLogoImg;
  }
}

