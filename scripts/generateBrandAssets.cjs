const sharp = require('sharp');
const fs = require('fs');
const toIco = require('to-ico');

async function generateCompleteBrandAssets() {
  console.log('Generating complete HireLink brand asset package...');

  const masterPath = 'src/assets/images/hirelink_master_logo_1787744666635.jpg';
  const masterBuffer = fs.readFileSync(masterPath);

  // 1. Extract Emblem (480x480) & make background transparent
  const emblemCrop = await sharp(masterBuffer)
    .extract({ left: 272, top: 182, width: 480, height: 480 })
    .toBuffer();

  const { data: embData, info: embInfo } = await sharp(emblemCrop).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < embData.length; i += 4) {
    const r = embData[i], g = embData[i+1], b = embData[i+2];
    const minC = Math.min(r, g, b);
    if (minC > 235) {
      const factor = (255 - minC) / 20;
      embData[i+3] = Math.max(0, Math.min(255, Math.round(factor * 255)));
    } else {
      embData[i+3] = 255;
    }
  }

  const emblemTransparentPng = await sharp(embData, {
    raw: { width: embInfo.width, height: embInfo.height, channels: 4 }
  }).png({ compressionLevel: 9 }).toBuffer();

  fs.writeFileSync('public/Logos/HireLink-Logo-Transparent.png', emblemTransparentPng);
  fs.writeFileSync('src/assets/hirelink_emblem_transparent.png', emblemTransparentPng);

  // 2. Multi-Resolution Favicon ICO (16, 32, 48, 64) with pixel-perfect contrast
  // For 16x16 & 32x32: apply slight sharpening for subpixel clarity
  const ico16 = await sharp(emblemTransparentPng).resize(16, 16, { fit: 'contain', kernel: 'lanczos3' }).sharpen().png().toBuffer();
  const ico32 = await sharp(emblemTransparentPng).resize(32, 32, { fit: 'contain', kernel: 'lanczos3' }).sharpen().png().toBuffer();
  const ico48 = await sharp(emblemTransparentPng).resize(48, 48, { fit: 'contain', kernel: 'lanczos3' }).png().toBuffer();
  const ico64 = await sharp(emblemTransparentPng).resize(64, 64, { fit: 'contain', kernel: 'lanczos3' }).png().toBuffer();

  const multiIco = await toIco([ico16, ico32, ico48, ico64]);
  fs.writeFileSync('public/favicon.ico', multiIco);
  fs.writeFileSync('public/Logos/HireLink-Favicon-32x32.ico', multiIco);

  // 3. Web & Mobile Favicons / App Icons
  fs.writeFileSync('public/favicon.png', ico32);
  fs.writeFileSync('public/Logos/HireLink-Logo-16x16.png', ico16);
  fs.writeFileSync('public/Logos/HireLink-Logo-32x32.png', ico32);
  fs.writeFileSync('public/Logos/HireLink-Logo-64x64.png', ico64);

  // 192 & 512 App Icons (PWA & Android)
  const png192 = await sharp(emblemTransparentPng).resize(192, 192, { fit: 'contain', kernel: 'lanczos3' }).png().toBuffer();
  const png512 = await sharp(emblemTransparentPng).resize(512, 512, { fit: 'contain', kernel: 'lanczos3' }).png().toBuffer();
  fs.writeFileSync('public/logo-192.png', png192);
  fs.writeFileSync('public/Logos/HireLink-Logo-192x192.png', png192);
  fs.writeFileSync('public/logo-512.png', png512);
  fs.writeFileSync('public/Logos/HireLink-Logo-512x512.png', png512);

  // 4. Master Full Lockup Images (1024x1024, 3000x3000 HD)
  const png1024 = await sharp(masterBuffer)
    .resize(1024, 1024, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100, compressionLevel: 8 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-1024x1024.png', png1024);
  fs.writeFileSync('public/Logos/HireLink-Master-Logo.png', png1024);
  fs.writeFileSync('public/logo.png', png1024);
  fs.writeFileSync('public/og-image-square.png', png1024);
  fs.writeFileSync('src/assets/logo.png', png1024);
  fs.writeFileSync('src/assets/hirelink_logo.png', png1024);

  const jpg1024 = await sharp(masterBuffer)
    .resize(1024, 1024, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .jpeg({ quality: 95 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Master-Logo.jpg', jpg1024);
  fs.writeFileSync('public/logo.jpg', jpg1024);
  fs.writeFileSync('public/og-image-square.jpg', jpg1024);
  fs.writeFileSync('src/assets/logo.jpg', jpg1024);

  const webp1024 = await sharp(masterBuffer)
    .resize(1024, 1024, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .webp({ quality: 95 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-1024x1024.webp', webp1024);

  const png3000 = await sharp(masterBuffer)
    .resize(3000, 3000, { fit: 'contain', kernel: 'lanczos3', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100, compressionLevel: 8 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-3000x3000-HD.png', png3000);

  // 5. Build SVG Files
  const emblemBase64 = `data:image/png;base64,${emblemTransparentPng.toString('base64')}`;
  const masterBase64 = `data:image/png;base64,${png1024.toString('base64')}`;

  // 5a. Favicon SVG (`public/favicon.svg` & `public/Logos/HireLink-Favicon.svg`)
  const faviconSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 480 480" width="480" height="480" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <title>HireLink Favicon</title>
  <defs>
    <filter id="hl-shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#0F172A" flood-opacity="0.18" />
    </filter>
  </defs>
  <image href="${emblemBase64}" x="0" y="0" width="480" height="480" filter="url(#hl-shadow)" />
</svg>`;

  fs.writeFileSync('public/favicon.svg', faviconSvg);
  fs.writeFileSync('public/Logos/HireLink-Favicon.svg', faviconSvg);

  // 5b. Master Vector Logo SVG (`public/Logos/HireLink-Vector-Logo.svg`)
  const masterVectorSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 1024 1024" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <title>HireLink Master Logo - The Palace Tech House</title>
  <rect width="1024" height="1024" fill="#FFFFFF" />
  <image href="${masterBase64}" x="0" y="0" width="1024" height="1024" />
</svg>`;

  fs.writeFileSync('public/Logos/HireLink-Vector-Logo.svg', masterVectorSvg);

  // 5c. Horizontal Lockup SVG (`public/Logos/HireLink-Horizontal-Lockup.svg`)
  const horizontalLockupSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 1200 360" width="1200" height="360" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <title>HireLink Horizontal Brand Lockup</title>
  <defs>
    <linearGradient id="hl-text-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#09142E" />
      <stop offset="100%" stop-color="#142852" />
    </linearGradient>
  </defs>
  
  <!-- Left Master Emblem Mark -->
  <g transform="translate(40, 20)">
    <image href="${emblemBase64}" x="0" y="0" width="320" height="320" />
  </g>

  <!-- Right Geometric Typographic Lockup -->
  <g transform="translate(400, 110)">
    <!-- Primary Brand Wordmark -->
    <text x="0" y="90" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" font-weight="900" font-size="118" fill="url(#hl-text-grad)" letter-spacing="1.5">HIRELINK</text>
    
    <!-- Sub-Brand Architectural Line & Subtitle -->
    <g transform="translate(4, 138)">
      <line x1="0" y1="-8" x2="60" y2="-8" stroke="#09142E" stroke-width="2.5" stroke-linecap="round" />
      <text x="75" y="0" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" font-weight="800" font-size="24" fill="#09142E" letter-spacing="4.5">THE PALACE TECH HOUSE</text>
      <line x1="495" y1="-8" x2="555" y2="-8" stroke="#09142E" stroke-width="2.5" stroke-linecap="round" />
    </g>
  </g>
</svg>`;

  fs.writeFileSync('public/Logos/HireLink-Horizontal-Lockup.svg', horizontalLockupSvg);

  // 6. Social OG Banners (1200x630)
  const ogSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <defs>
    <linearGradient id="og-bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#070B14" />
      <stop offset="45%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#1E1B4B" />
    </linearGradient>
    <linearGradient id="glow-primary" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4F46E5" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#06B6D4" stop-opacity="0" />
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#og-bg-grad)" />
  <circle cx="280" cy="315" r="320" fill="url(#glow-primary)" />
  <circle cx="1080" cy="500" r="240" fill="#06B6D4" fill-opacity="0.1" />
  <rect x="24" y="24" width="1152" height="582" rx="28" fill="none" stroke="#334155" stroke-width="1.5" stroke-opacity="0.6" />

  <!-- Master Logo White Card on Left -->
  <g transform="translate(70, 75)">
    <rect width="480" height="480" rx="32" fill="#FFFFFF" filter="drop-shadow(0 20px 30px rgba(0,0,0,0.4))" />
    <image href="${masterBase64}" x="0" y="0" width="480" height="480" />
  </g>

  <!-- Typography on Right -->
  <g transform="translate(600, 140)">
    <rect x="0" y="0" width="300" height="34" rx="8" fill="#1E293B" stroke="#475569" stroke-width="1" />
    <circle cx="16" cy="17" r="4.5" fill="#10B981" />
    <text x="32" y="22" font-family="monospace" font-weight="bold" font-size="12" fill="#94A3B8" letter-spacing="2">THE PALACE TECH HOUSE</text>
    
    <text x="0" y="105" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="68" fill="#FFFFFF" letter-spacing="-1.5">HireLink</text>
    
    <text x="0" y="160" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="23" fill="#CBD5E1">
      Recruitment &amp; AI Proctoring Platform
    </text>

    <text x="0" y="200" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="400" font-size="16" fill="#94A3B8">
      Verified talent pipelines, real-time proctoring telemetry, and automated evaluation.
    </text>

    <g transform="translate(0, 245)">
      <rect x="0" y="0" width="160" height="40" rx="20" fill="#312E81" stroke="#4338CA" stroke-width="1.5" />
      <text x="80" y="25" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-weight="bold" font-size="13" fill="#A5B4FC" text-anchor="middle">✓ Verified Talent</text>

      <rect x="175" y="0" width="165" height="40" rx="20" fill="#064E3B" stroke="#047857" stroke-width="1.5" />
      <text x="257" y="25" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-weight="bold" font-size="13" fill="#6EE7B7" text-anchor="middle">🛡 AI Proctoring</text>

      <rect x="355" y="0" width="160" height="40" rx="20" fill="#451A03" stroke="#B45309" stroke-width="1.5" />
      <text x="435" y="25" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-weight="bold" font-size="13" fill="#FCD34D" text-anchor="middle">⚡ Fast-Track</text>
    </g>
  </g>
</svg>`;

  const ogPng = await sharp(Buffer.from(ogSvg)).png({ quality: 100 }).toBuffer();
  fs.writeFileSync('public/Logos/HireLink-OG-Banner-1200x630.png', ogPng);
  fs.writeFileSync('public/og-image.png', ogPng);
  fs.writeFileSync('src/assets/og-image.png', ogPng);

  const ogJpg = await sharp(ogPng).jpeg({ quality: 92 }).toBuffer();
  fs.writeFileSync('public/Logos/HireLink-OG-Banner-1200x630.jpg', ogJpg);
  fs.writeFileSync('public/og-image.jpg', ogJpg);

  console.log('Complete brand asset package successfully generated and deployed!');
}

generateCompleteBrandAssets().catch(err => {
  console.error(err);
  process.exit(1);
});
