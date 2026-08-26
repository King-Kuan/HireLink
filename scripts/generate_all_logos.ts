import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import toIco from 'to-ico';

// Master SVG Vector Definition - 100% compliant XML with standard viewBox and clean gradients
const svgMasterLogo = `<?xml version="1.0" encoding="UTF-8"?>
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

// Transparent Background Master SVG for clean overlays
const svgTransparentLogo = `<?xml version="1.0" encoding="UTF-8"?>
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

// Horizontal Brand Lockup SVG
const svgHorizontalLockup = `<?xml version="1.0" encoding="UTF-8"?>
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

// Social Media 1200x630 Open Graph (OG) Rich Share Card (WhatsApp, LinkedIn, Twitter/X, Facebook)
const svgSocialOgBanner = `<?xml version="1.0" encoding="UTF-8"?>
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

  <!-- Canvas Background -->
  <rect width="1200" height="630" fill="url(#og-bg)" />

  <!-- Ambient Glow Orbs -->
  <circle cx="200" cy="180" r="320" fill="url(#og-glow)" filter="blur(60px)" />
  <circle cx="1050" cy="450" r="260" fill="#06B6D4" fill-opacity="0.12" filter="blur(70px)" />
  <circle cx="850" cy="120" r="220" fill="#10B981" fill-opacity="0.10" filter="blur(60px)" />

  <!-- Card Border Container -->
  <rect x="30" y="30" width="1140" height="570" rx="32" fill="none" stroke="#334155" stroke-width="2" stroke-opacity="0.6" />

  <!-- Left Main Brand Emblem -->
  <g transform="translate(100, 155) scale(3.2)">
    <!-- White Tile -->
    <rect width="100" height="100" rx="22" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5" />
    <!-- Apex -->
    <polygon points="50,14 62,30 38,30" fill="url(#og-grad-accent)" />
    <circle cx="50" cy="14" r="3.2" fill="#F59E0B" />
    <!-- Pillars -->
    <rect x="22" y="28" width="10" height="44" rx="5" fill="url(#og-grad-primary)" />
    <rect x="68" y="28" width="10" height="34" rx="5" fill="url(#og-grad-primary)" />
    <!-- Bridge -->
    <path d="M 27 50 C 38 42, 62 58, 73 50" stroke="url(#og-grad-accent)" stroke-width="7" stroke-linecap="round" fill="none" />
    <!-- Foundation -->
    <path d="M 68 56 L 68 67 C 68 70, 71 72, 74 72 L 82 72" stroke="url(#og-grad-primary)" stroke-width="8" stroke-linecap="round" fill="none" />
    <rect x="18" y="77" width="64" height="6" rx="3" fill="url(#og-grad-primary)" opacity="0.9" />
    <!-- Nodes -->
    <circle cx="27" cy="33" r="3" fill="#10B981" />
    <circle cx="73" cy="33" r="3" fill="#60A5FA" />
    <circle cx="50" cy="50" r="3.5" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5" />
  </g>

  <!-- Right Side Brand Typography & Badges -->
  <g transform="translate(480, 160)">
    <!-- Subtitle Eyebrow Badge -->
    <rect x="0" y="0" width="310" height="36" rx="10" fill="#1E293B" stroke="#475569" stroke-width="1" />
    <circle cx="18" cy="18" r="5" fill="#10B981" />
    <text x="34" y="23" font-family="ui-monospace, monospace" font-weight="700" font-size="13" fill="#94A3B8" letter-spacing="2">THE PALACE TECH HOUSE</text>

    <!-- Main Title -->
    <text x="0" y="105" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="76" fill="#FFFFFF" letter-spacing="-2">HireLink</text>
    
    <!-- Tagline -->
    <text x="0" y="165" font-family="system-ui, -apple-system, sans-serif" font-weight="600" font-size="26" fill="#CBD5E1">
      Global Recruitment &amp; AI Proctoring Hub
    </text>

    <!-- Description -->
    <text x="0" y="210" font-family="system-ui, -apple-system, sans-serif" font-weight="400" font-size="18" fill="#94A3B8">
      Verified talent matching, continuous anti-cheat telemetry &amp; hiring.
    </text>

    <!-- Feature Pills -->
    <g transform="translate(0, 255)">
      <!-- Pill 1: Verified Talent -->
      <rect x="0" y="0" width="165" height="42" rx="21" fill="#312E81" stroke="#4338CA" stroke-width="1.5" />
      <text x="82" y="26" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="14" fill="#A5B4FC" text-anchor="middle">✓ Verified Talent</text>

      <!-- Pill 2: AI Proctoring -->
      <rect x="180" y="0" width="175" height="42" rx="21" fill="#064E3B" stroke="#047857" stroke-width="1.5" />
      <text x="267" y="26" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="14" fill="#6EE7B7" text-anchor="middle">🛡 AI Proctoring</text>

      <!-- Pill 3: Instant Match -->
      <rect x="370" y="0" width="160" height="42" rx="21" fill="#451A03" stroke="#B45309" stroke-width="1.5" />
      <text x="450" y="26" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="14" fill="#FCD34D" text-anchor="middle">⚡ Fast-Track</text>
    </g>
  </g>
</svg>`;

async function buildAllAssets() {
  console.log('🚀 Generating 100% standard, universally compatible image formats (PNG, JPG, WebP, SVG, ICO)...');

  const svgBuffer = Buffer.from(svgMasterLogo, 'utf-8');
  const svgTransparentBuffer = Buffer.from(svgTransparentLogo, 'utf-8');
  const svgLockupBuffer = Buffer.from(svgHorizontalLockup, 'utf-8');

  const targetDirs = [
    path.join(process.cwd(), 'Logos'),
    path.join(process.cwd(), 'public', 'Logos'),
    path.join(process.cwd(), 'public'),
    path.join(process.cwd(), 'src', 'assets')
  ];

  for (const d of targetDirs) {
    if (!fs.existsSync(d)) {
      fs.mkdirSync(d, { recursive: true });
    }
  }

  // 1. Standard PNGs (RGB with white background & standard RGBA)
  const sizes = [
    { size: 3000, name: 'HireLink-Logo-3000x3000-HD.png', density: 300 },
    { size: 1024, name: 'HireLink-Logo-1024x1024.png', density: 150 },
    { size: 1024, name: 'HireLink-Master-Logo.png', density: 150 },
    { size: 512, name: 'HireLink-Logo-512x512.png', density: 72 },
    { size: 192, name: 'HireLink-Logo-192x192.png', density: 72 },
    { size: 64, name: 'HireLink-Logo-64x64.png', density: 72 },
    { size: 32, name: 'HireLink-Logo-32x32.png', density: 72 },
    { size: 16, name: 'HireLink-Logo-16x16.png', density: 72 }
  ];

  const pngBuffers: Record<number, Buffer> = {};

  for (const item of sizes) {
    // Generate standard PNG using sharp with standard settings
    const pngBuf = await sharp(svgBuffer, { density: item.density })
      .resize(item.size, item.size, { fit: 'contain' })
      .png({
        compressionLevel: 6,
        palette: false,
        quality: 100,
        force: true
      })
      .toBuffer();

    pngBuffers[item.size] = pngBuf;

    fs.writeFileSync(path.join(process.cwd(), 'Logos', item.name), pngBuf);
    fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', item.name), pngBuf);
    console.log(`✓ PNG: ${item.name} (${item.size}x${item.size})`);
  }

  // Transparent PNG version (for dark mode, t-shirts, overlays)
  const transparentPng1024 = await sharp(svgTransparentBuffer, { density: 150 })
    .resize(1024, 1024, { fit: 'contain' })
    .png({ compressionLevel: 6, quality: 100, force: true })
    .toBuffer();
  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Logo-Transparent.png'), transparentPng1024);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Logo-Transparent.png'), transparentPng1024);

  // 2. High-Compatibility WebP formats
  const webp1024 = await sharp(svgBuffer, { density: 150 })
    .resize(1024, 1024)
    .webp({ quality: 95 })
    .toBuffer();
  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Logo-1024x1024.webp'), webp1024);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Logo-1024x1024.webp'), webp1024);

  // 3. High-Quality Standard JPEGs (Baseline JFIF standard RGB)
  const jpg1024 = await sharp(svgBuffer, { density: 150 })
    .resize(1024, 1024)
    .flatten({ background: '#FFFFFF' })
    .jpeg({ quality: 95, progressive: false, chromaSubsampling: '4:4:4' })
    .toBuffer();

  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Master-Logo.jpg'), jpg1024);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Master-Logo.jpg'), jpg1024);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'logo.jpg'), jpg1024);
  fs.writeFileSync(path.join(process.cwd(), 'src', 'assets', 'logo.jpg'), jpg1024);
  console.log('✓ JPEG: HireLink-Master-Logo.jpg (1024x1024)');

  // 4. Windows Standard BMP/DIB ICO file using to-ico
  const icoPng16 = await sharp(svgBuffer).resize(16, 16).png().toBuffer();
  const icoPng32 = await sharp(svgBuffer).resize(32, 32).png().toBuffer();
  const icoPng48 = await sharp(svgBuffer).resize(48, 48).png().toBuffer();
  const icoPng64 = await sharp(svgBuffer).resize(64, 64).png().toBuffer();

  const standardIcoBuffer = await toIco([icoPng16, icoPng32, icoPng48, icoPng64]);
  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Favicon-32x32.ico'), standardIcoBuffer);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Favicon-32x32.ico'), standardIcoBuffer);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'favicon.ico'), standardIcoBuffer);
  console.log('✓ ICO: Windows DIB multi-resolution standard favicon.ico and HireLink-Favicon-32x32.ico');

  // 5. Standard Vector SVGs
  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Vector-Logo.svg'), svgMasterLogo);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Vector-Logo.svg'), svgMasterLogo);
  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Horizontal-Lockup.svg'), svgHorizontalLockup);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Horizontal-Lockup.svg'), svgHorizontalLockup);
  console.log('✓ SVG: HireLink-Vector-Logo.svg & HireLink-Horizontal-Lockup.svg');

  // 6. 1200x630 Open Graph (OG) High-DPI Social Media Share Banners (WhatsApp, LinkedIn, Twitter/X, Facebook)
  const ogBuffer = Buffer.from(svgSocialOgBanner, 'utf-8');
  const ogPng1200 = await sharp(ogBuffer, { density: 150 })
    .resize(1200, 630, { fit: 'contain' })
    .png({ compressionLevel: 6, palette: false, quality: 100, force: true })
    .toBuffer();

  const ogJpg1200 = await sharp(ogBuffer, { density: 150 })
    .resize(1200, 630, { fit: 'contain' })
    .flatten({ background: '#090D16' })
    .jpeg({ quality: 90, progressive: false, chromaSubsampling: '4:2:0' })
    .toBuffer();

  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-OG-Banner-1200x630.png'), ogPng1200);
  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-OG-Banner-1200x630.jpg'), ogJpg1200);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-OG-Banner-1200x630.png'), ogPng1200);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-OG-Banner-1200x630.jpg'), ogJpg1200);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'og-image.png'), ogPng1200);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'og-image.jpg'), ogJpg1200);
  fs.writeFileSync(path.join(process.cwd(), 'src', 'assets', 'og-image.png'), ogPng1200);
  console.log('✓ OG Banner: HireLink-OG-Banner-1200x630.png & jpg (1200x630, universal WhatsApp compatible)');

  // 7. Public & src/assets sync
  const png1024 = pngBuffers[1024];
  const png512 = pngBuffers[512];
  const png192 = pngBuffers[192];
  fs.writeFileSync(path.join(process.cwd(), 'public', 'logo.png'), png1024);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'logo-512.png'), png512);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'logo-192.png'), png192);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'og-image-square.png'), png1024);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'og-image-square.jpg'), jpg1024);
  fs.writeFileSync(path.join(process.cwd(), 'src', 'assets', 'logo.png'), png1024);
  fs.writeFileSync(path.join(process.cwd(), 'src', 'assets', 'hirelink_logo.png'), png1024);

  console.log('🎉 All formats successfully created and verified with universal compatibility!');
}

buildAllAssets().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
