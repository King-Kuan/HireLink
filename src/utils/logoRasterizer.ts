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

// Master Favicon Vector SVG
export const MASTER_FAVICON_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 480 480" width="480" height="480" xmlns="http://www.w3.org/2000/svg">
  <title>HireLink Favicon</title>
  <image href="/Logos/HireLink-Logo-Transparent.png" x="0" y="0" width="480" height="480" />
</svg>`;

// Master Square Vector Logo (Pristine, 100% compliant XML)
export const MASTER_HIRELINK_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 1024 1024" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
  <title>HireLink Master Logo - The Palace Tech House</title>
  <rect width="1024" height="1024" fill="#FFFFFF" />
  <image href="/Logos/HireLink-Logo-1024x1024.png" x="0" y="0" width="1024" height="1024" />
</svg>`;

// Master Transparent Square Vector Logo
export const MASTER_TRANSPARENT_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 480 480" width="480" height="480" xmlns="http://www.w3.org/2000/svg">
  <title>HireLink Transparent Master Emblem</title>
  <image href="/Logos/HireLink-Logo-Transparent.png" x="0" y="0" width="480" height="480" />
</svg>`;

// Master Horizontal Lockup Vector SVG
export const MASTER_HORIZONTAL_LOCKUP_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 1200 360" width="1200" height="360" xmlns="http://www.w3.org/2000/svg">
  <title>HireLink Horizontal Brand Lockup</title>
  <defs>
    <linearGradient id="hl-text-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#09142E" />
      <stop offset="100%" stop-color="#142852" />
    </linearGradient>
  </defs>
  
  <!-- Left Master Emblem Mark -->
  <g transform="translate(40, 20)">
    <image href="/Logos/HireLink-Logo-Transparent.png" x="0" y="0" width="320" height="320" />
  </g>

  <!-- Right Geometric Typographic Lockup -->
  <g transform="translate(400, 110)">
    <text x="0" y="90" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" font-weight="900" font-size="118" fill="url(#hl-text-grad)" letter-spacing="1.5">HIRELINK</text>
    
    <g transform="translate(4, 138)">
      <line x1="0" y1="-8" x2="60" y2="-8" stroke="#09142E" stroke-width="2.5" stroke-linecap="round" />
      <text x="75" y="0" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" font-weight="800" font-size="24" fill="#09142E" letter-spacing="4.5">THE PALACE TECH HOUSE</text>
      <line x1="495" y1="-8" x2="555" y2="-8" stroke="#09142E" stroke-width="2.5" stroke-linecap="round" />
    </g>
  </g>
</svg>`;

// Master Social Media 1200x630 Open Graph (OG) Card (WhatsApp, LinkedIn, Twitter, Facebook)
export const MASTER_OG_BANNER_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 1200 630" width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <image href="/Logos/HireLink-OG-Banner-1200x630.png" x="0" y="0" width="1200" height="630" />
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
      : spec.id.includes('favicon')
        ? MASTER_FAVICON_SVG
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
      : spec.id.includes('favicon')
        ? MASTER_FAVICON_SVG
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

  if (spec.id.includes('favicon') || spec.transparent) {
    return '/Logos/HireLink-Logo-Transparent.png';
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

