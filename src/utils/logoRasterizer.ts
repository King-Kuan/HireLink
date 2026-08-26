/**
 * HireLink Official Brand Asset Vector-to-Raster Engine
 * Client-Side Off-Screen HTML5 Canvas Renderer & Multi-Format Exporter
 *
 * Provides 100% client-side rasterization for PNG, ICO, JPEG, WebP, and SVG
 * without network dependencies, CORS hurdles, or iframe download restrictions.
 */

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

export const BRAND_ASSET_SPECS: LogoAssetSpec[] = [
  {
    id: 'hd-print-png',
    name: 'HireLink High-DPI Print Master (3000×3000)',
    desc: 'High-DPI print master for t-shirts, embroidery, polo shirts & caps (300 DPI, RGBA PNG)',
    format: 'PNG',
    width: 3000,
    height: 3000,
    filename: 'HireLink-Logo-3000x3000-HD.png',
    dimensionsLabel: '3000 × 3000 px',
    sizeLabel: '300 DPI HD'
  },
  {
    id: 'vector-svg',
    name: 'HireLink Scalable Vector Logo',
    desc: 'Infinite resolution XML vector master for billboards, print houses & branding guidelines',
    format: 'SVG',
    width: 1000,
    height: 1000,
    filename: 'HireLink-Vector-Logo.svg',
    dimensionsLabel: 'Vector Scalable',
    sizeLabel: 'XML Vector'
  },
  {
    id: 'horizontal-lockup-svg',
    name: 'HireLink Horizontal Brand Lockup',
    desc: 'Full corporate lockup with emblem, typography & Proctor certification badge',
    format: 'SVG',
    width: 1000,
    height: 240,
    filename: 'HireLink-Horizontal-Lockup.svg',
    isLockup: true,
    dimensionsLabel: 'Vector 500 × 120',
    sizeLabel: 'Full Lockup'
  },
  {
    id: 'standard-png-1024',
    name: 'HireLink Standard Master Logo (1024×1024)',
    desc: 'Optimized for office wall signage, roll-up banners & digital displays',
    format: 'PNG',
    width: 1024,
    height: 1024,
    filename: 'HireLink-Logo-1024x1024.png',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'Standard PNG'
  },
  {
    id: 'transparent-png-1024',
    name: 'HireLink Transparent Background Logo',
    desc: 'Lossless transparent RGBA overlay for dark websites, merchandise & videos',
    format: 'PNG',
    width: 1024,
    height: 1024,
    transparent: true,
    filename: 'HireLink-Logo-Transparent.png',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'Transparent RGBA'
  },
  {
    id: 'webp-1024',
    name: 'HireLink WebP Ultra-Compact Master',
    desc: 'Next-gen web format for ultra-fast CDN asset delivery',
    format: 'WebP',
    width: 1024,
    height: 1024,
    filename: 'HireLink-Logo-1024x1024.webp',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'Next-Gen WebP'
  },
  {
    id: 'jpeg-1024',
    name: 'HireLink High-Quality JPEG Master',
    desc: 'Standard JFIF RGB JPEG with 95% quality for legacy viewers and office docs',
    format: 'JPEG',
    width: 1024,
    height: 1024,
    filename: 'HireLink-Master-Logo.jpg',
    dimensionsLabel: '1024 × 1024 px',
    sizeLabel: 'Baseline JPEG'
  },
  {
    id: 'icon-png-192',
    name: 'HireLink Mobile & Web App Icon (192×192)',
    desc: 'PWA home screen icon, touch shortcut & high-res browser tab',
    format: 'PNG',
    width: 192,
    height: 192,
    filename: 'HireLink-Logo-192x192.png',
    dimensionsLabel: '192 × 192 px',
    sizeLabel: 'PWA Icon'
  },
  {
    id: 'favicon-ico',
    name: 'HireLink Multi-Res Windows & Web Favicon',
    desc: 'Universal multi-resolution Windows DIB icon resource (16, 32, 48, 64px)',
    format: 'ICO',
    width: 32,
    height: 32,
    filename: 'HireLink-Favicon-32x32.ico',
    dimensionsLabel: 'Multi-layer ICO',
    sizeLabel: 'Windows & Web ICO'
  }
];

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
 * Extracts a high-quality Blob for any format (PNG, JPEG, WebP)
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
 * Client-Side Binary Multi-Resolution Windows ICO Generator
 * Packs 16x16, 32x32, 48x48 PNG frames into a standardized Windows ICONDIR resource Blob
 */
export async function generateIcoBlobFromSvg(svgString: string): Promise<Blob> {
  const sizes = [16, 32, 48, 64];
  const pngBuffers: { size: number; bytes: Uint8Array }[] = [];

  for (const s of sizes) {
    const blob = await rasterizeSvgToBlob(svgString, s, s, 'image/png');
    const arrayBuffer = await blob.arrayBuffer();
    pngBuffers.push({ size: s, bytes: new Uint8Array(arrayBuffer) });
  }

  // Calculate ICO Header & Directory Size
  // ICONDIR = 6 bytes (idReserved: 2, idType: 2, idCount: 2)
  // ICONDIRENTRY = 16 bytes each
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
  const svgSource = spec.isLockup 
    ? MASTER_HORIZONTAL_LOCKUP_SVG 
    : spec.transparent 
      ? MASTER_TRANSPARENT_SVG 
      : MASTER_HIRELINK_SVG;

  switch (spec.format) {
    case 'SVG': {
      const blob = new Blob([svgSource], { type: 'image/svg+xml;charset=utf-8' });
      triggerClientDownload(blob, spec.filename);
      break;
    }

    case 'ICO': {
      const icoBlob = await generateIcoBlobFromSvg(svgSource);
      triggerClientDownload(icoBlob, spec.filename);
      break;
    }

    case 'JPEG': {
      const jpegBlob = await rasterizeSvgToBlob(svgSource, spec.width, spec.height, 'image/jpeg', 0.95, '#FFFFFF');
      triggerClientDownload(jpegBlob, spec.filename);
      break;
    }

    case 'WebP': {
      const webpBlob = await rasterizeSvgToBlob(svgSource, spec.width, spec.height, 'image/webp', 0.95);
      triggerClientDownload(webpBlob, spec.filename);
      break;
    }

    case 'PNG':
    default: {
      const pngBlob = await rasterizeSvgToBlob(svgSource, spec.width, spec.height, 'image/png');
      triggerClientDownload(pngBlob, spec.filename);
      break;
    }
  }
}

/**
 * Generates an instant high-resolution Data URL preview for the live inspector
 */
export async function getLiveAssetPreviewDataUrl(spec: LogoAssetSpec): Promise<string> {
  const svgSource = spec.isLockup 
    ? MASTER_HORIZONTAL_LOCKUP_SVG 
    : spec.transparent 
      ? MASTER_TRANSPARENT_SVG 
      : MASTER_HIRELINK_SVG;

  if (spec.format === 'SVG') {
    const blob = new Blob([svgSource], { type: 'image/svg+xml;charset=utf-8' });
    return URL.createObjectURL(blob);
  }

  // Generate a responsive preview canvas (capped at 1024 for fluid memory)
  const previewDim = Math.min(Math.max(spec.width, 300), 1024);
  const ratio = spec.height / spec.width;
  const targetH = Math.round(previewDim * ratio);

  return rasterizeSvgToPngDataUrl(svgSource, previewDim, targetH);
}
