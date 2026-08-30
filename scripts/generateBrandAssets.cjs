const sharp = require('sharp');
const fs = require('fs');
const toIco = require('to-ico');

async function buildAssets() {
  const masterPath = 'src/assets/images/hirelink_master_logo_1787744666635.jpg';
  const masterBuffer = fs.readFileSync(masterPath);
  console.log('Read master logo:', masterBuffer.length, 'bytes');

  // Ensure directories exist
  if (!fs.existsSync('public/Logos')) fs.mkdirSync('public/Logos', { recursive: true });
  if (!fs.existsSync('src/assets')) fs.mkdirSync('src/assets', { recursive: true });

  // 1. 1024x1024 Master PNG
  const png1024 = await sharp(masterBuffer)
    .resize(1024, 1024, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100, compressionLevel: 8 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-1024x1024.png', png1024);
  fs.writeFileSync('public/Logos/HireLink-Master-Logo.png', png1024);
  fs.writeFileSync('public/Logos/HireLink-Logo-Transparent.png', png1024);
  fs.writeFileSync('public/logo.png', png1024);
  fs.writeFileSync('public/og-image-square.png', png1024);
  fs.writeFileSync('src/assets/logo.png', png1024);
  fs.writeFileSync('src/assets/hirelink_logo.png', png1024);

  // 2. 1024x1024 Master JPG
  const jpg1024 = await sharp(masterBuffer)
    .resize(1024, 1024, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .jpeg({ quality: 95 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Master-Logo.jpg', jpg1024);
  fs.writeFileSync('public/logo.jpg', jpg1024);
  fs.writeFileSync('public/og-image-square.jpg', jpg1024);
  fs.writeFileSync('src/assets/logo.jpg', jpg1024);

  // 3. 1024x1024 WebP
  const webp1024 = await sharp(masterBuffer)
    .resize(1024, 1024, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .webp({ quality: 95 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-1024x1024.webp', webp1024);

  // 4. 3000x3000 HD Print Master PNG
  const png3000 = await sharp(masterBuffer)
    .resize(3000, 3000, { fit: 'contain', kernel: 'lanczos3', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100, compressionLevel: 8 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-3000x3000-HD.png', png3000);

  // 5. 512x512 PNG
  const png512 = await sharp(masterBuffer)
    .resize(512, 512, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-512x512.png', png512);
  fs.writeFileSync('public/logo-512.png', png512);

  // 6. 192x192 PNG
  const png192 = await sharp(masterBuffer)
    .resize(192, 192, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-192x192.png', png192);
  fs.writeFileSync('public/logo-192.png', png192);

  // 7. 64x64 PNG
  const png64 = await sharp(masterBuffer)
    .resize(64, 64, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-64x64.png', png64);

  // 8. 32x32 PNG
  const png32 = await sharp(masterBuffer)
    .resize(32, 32, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-32x32.png', png32);
  fs.writeFileSync('public/favicon.png', png32);

  // 9. 16x16 PNG
  const png16 = await sharp(masterBuffer)
    .resize(16, 16, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100 })
    .toBuffer();
  fs.writeFileSync('public/Logos/HireLink-Logo-16x16.png', png16);

  // 10. Multi-layer ICO (16, 32, 48, 64)
  const png48 = await sharp(masterBuffer).resize(48, 48).png().toBuffer();
  const icoBuffer = await toIco([png16, png32, png48, png64]);
  fs.writeFileSync('public/Logos/HireLink-Favicon-32x32.ico', icoBuffer);
  fs.writeFileSync('public/favicon.ico', icoBuffer);

  // 11. 1200x630 Social OG Banner (PNG & JPG)
  const masterLogoResized = await sharp(masterBuffer)
    .resize(480, 480, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png()
    .toBuffer();

  const ogSvgOverlay = `
  <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="og-bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#080C14" />
        <stop offset="50%" stop-color="#0F172A" />
        <stop offset="100%" stop-color="#1E1B4B" />
      </linearGradient>
      <linearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#4F46E5" stop-opacity="0.4" />
        <stop offset="100%" stop-color="#06B6D4" stop-opacity="0" />
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#og-bg-grad)" />
    <circle cx="200" cy="150" r="350" fill="url(#glow)" />
    <circle cx="1050" cy="480" r="280" fill="#06B6D4" fill-opacity="0.15" />
    <rect x="30" y="30" width="1140" height="570" rx="32" fill="none" stroke="#334155" stroke-width="2" stroke-opacity="0.7" />
    
    <g transform="translate(570, 140)">
      <rect x="0" y="0" width="320" height="36" rx="10" fill="#1E293B" stroke="#475569" stroke-width="1" />
      <circle cx="18" cy="18" r="5" fill="#10B981" />
      <text x="34" y="23" font-family="monospace" font-weight="bold" font-size="13" fill="#94A3B8" letter-spacing="2">THE PALACE TECH HOUSE</text>
      
      <text x="0" y="105" font-family="sans-serif" font-weight="900" font-size="72" fill="#FFFFFF" letter-spacing="-2">HireLink</text>
      
      <text x="0" y="160" font-family="sans-serif" font-weight="700" font-size="24" fill="#CBD5E1">
        Recruitment &amp; AI Proctoring Ecosystem
      </text>

      <text x="0" y="205" font-family="sans-serif" font-weight="400" font-size="16" fill="#94A3B8">
        Verified talent matching, continuous anti-cheat telemetry &amp; hiring.
      </text>

      <g transform="translate(0, 255)">
        <rect x="0" y="0" width="170" height="42" rx="21" fill="#312E81" stroke="#4338CA" stroke-width="1.5" />
        <text x="85" y="26" font-family="sans-serif" font-weight="bold" font-size="13" fill="#A5B4FC" text-anchor="middle">✓ Verified Talent</text>

        <rect x="185" y="0" width="175" height="42" rx="21" fill="#064E3B" stroke="#047857" stroke-width="1.5" />
        <text x="272" y="26" font-family="sans-serif" font-weight="bold" font-size="13" fill="#6EE7B7" text-anchor="middle">🛡 AI Proctoring</text>

        <rect x="375" y="0" width="170" height="42" rx="21" fill="#451A03" stroke="#B45309" stroke-width="1.5" />
        <text x="460" y="26" font-family="sans-serif" font-weight="bold" font-size="13" fill="#FCD34D" text-anchor="middle">⚡ Fast-Track</text>
      </g>
    </g>
  </svg>
  `;

  const ogPng = await sharp(Buffer.from(ogSvgOverlay))
    .composite([{
      input: masterLogoResized,
      top: 75,
      left: 65
    }])
    .png({ quality: 100 })
    .toBuffer();

  fs.writeFileSync('public/Logos/HireLink-OG-Banner-1200x630.png', ogPng);
  fs.writeFileSync('public/og-image.png', ogPng);
  fs.writeFileSync('src/assets/og-image.png', ogPng);

  const ogJpg = await sharp(ogPng).jpeg({ quality: 92 }).toBuffer();
  fs.writeFileSync('public/Logos/HireLink-OG-Banner-1200x630.jpg', ogJpg);
  fs.writeFileSync('public/og-image.jpg', ogJpg);

  console.log('All brand assets successfully generated from Master Logo!');
}

buildAssets().catch(err => {
  console.error(err);
  process.exit(1);
});
