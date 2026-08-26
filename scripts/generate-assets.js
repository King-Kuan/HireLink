import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const SVG_HIRELINK = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 100 100" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="hl-bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#1E1B4B" />
    </linearGradient>
    <linearGradient id="hl-grad-primary" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6366F1" />
      <stop offset="50%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
    <linearGradient id="hl-grad-accent" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
    <filter id="hl-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#4F46E5" flood-opacity="0.35"/>
    </filter>
  </defs>

  <!-- High-contrast rounded badge container -->
  <rect width="100" height="100" rx="22" fill="url(#hl-bg-grad)" stroke="#312E81" stroke-width="1.5" />

  <!-- Palace Crown Apex Node -->
  <polygon points="50,13 63,29 37,29" fill="url(#hl-grad-accent)" filter="url(#hl-glow)" />
  <circle cx="50" cy="13" r="3.5" fill="#F59E0B" />

  <!-- Left Vertical Pillar (H-Left) -->
  <rect x="22" y="27" width="10" height="46" rx="5" fill="url(#hl-grad-primary)" filter="url(#hl-glow)" />
  
  <!-- Right Vertical Pillar (H-Right / L-Upright) -->
  <rect x="68" y="27" width="10" height="35" rx="5" fill="url(#hl-grad-primary)" filter="url(#hl-glow)" />

  <!-- Horizontal Bridge / Infinite Dynamic Link -->
  <path 
    d="M 27 50 C 38 42, 62 58, 73 50" 
    stroke="url(#hl-grad-accent)" 
    stroke-width="7" 
    stroke-linecap="round" 
    fill="none" 
  />

  <!-- Base Foundation (L-Base Platform) -->
  <path 
    d="M 68 56 L 68 68 C 68 70.5, 70.5 73, 73 73 L 83 73" 
    stroke="url(#hl-grad-primary)" 
    stroke-width="8" 
    stroke-linecap="round" 
    fill="none" 
  />

  <!-- Grounding Base Architectural Bar -->
  <rect x="17" y="78" width="66" height="6" rx="3" fill="url(#hl-grad-primary)" opacity="0.95" />

  <!-- Precision Status Nodes -->
  <circle cx="27" cy="32" r="3.2" fill="#10B981" />
  <circle cx="73" cy="32" r="3.2" fill="#38BDF8" />
  <circle cx="50" cy="50" r="3.8" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5" />
</svg>`;

const SVG_HIRELINK_TRANSPARENT = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 100 100" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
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
  <polygon points="50,13 63,29 37,29" fill="url(#hl-t-accent)" />
  <circle cx="50" cy="13" r="3.5" fill="#F59E0B" />

  <!-- Left Vertical Pillar -->
  <rect x="22" y="27" width="10" height="46" rx="5" fill="url(#hl-t-primary)" />
  
  <!-- Right Vertical Pillar -->
  <rect x="68" y="27" width="10" height="35" rx="5" fill="url(#hl-t-primary)" />

  <!-- Horizontal Neural Bridge -->
  <path 
    d="M 27 50 C 38 42, 62 58, 73 50" 
    stroke="url(#hl-t-accent)" 
    stroke-width="7" 
    stroke-linecap="round" 
    fill="none" 
  />

  <!-- Base Foundation -->
  <path 
    d="M 68 56 L 68 68 C 68 70.5, 70.5 73, 73 73 L 83 73" 
    stroke="url(#hl-t-primary)" 
    stroke-width="8" 
    stroke-linecap="round" 
    fill="none" 
  />

  <!-- Grounding Base Bar -->
  <rect x="17" y="78" width="66" height="6" rx="3" fill="url(#hl-t-primary)" opacity="0.95" />

  <!-- Nodes -->
  <circle cx="27" cy="32" r="3.2" fill="#10B981" />
  <circle cx="73" cy="32" r="3.2" fill="#60A5FA" />
  <circle cx="50" cy="50" r="3.8" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5" />
</svg>`;

const SVG_HIRELINK_BANNER_1200X630 = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 1200 630" width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="hl-og-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="50%" stop-color="#1E1B4B" />
      <stop offset="100%" stop-color="#0F172A" />
    </linearGradient>
    <linearGradient id="hl-og-primary" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6366F1" />
      <stop offset="50%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
    <linearGradient id="hl-og-accent" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#hl-og-bg)" />
  <circle cx="240" cy="315" r="280" fill="#4F46E5" opacity="0.15" filter="blur(60px)" />
  <circle cx="960" cy="315" r="240" fill="#06B6D4" opacity="0.12" filter="blur(50px)" />

  <!-- Logo Mark on Left -->
  <g transform="translate(140, 155) scale(3.2)">
    <rect width="100" height="100" rx="22" fill="#1E293B" stroke="#475569" stroke-width="1.5" />
    <polygon points="50,13 63,29 37,29" fill="url(#hl-og-accent)" />
    <circle cx="50" cy="13" r="3.5" fill="#F59E0B" />
    <rect x="22" y="27" width="10" height="46" rx="5" fill="url(#hl-og-primary)" />
    <rect x="68" y="27" width="10" height="35" rx="5" fill="url(#hl-og-primary)" />
    <path d="M 27 50 C 38 42, 62 58, 73 50" stroke="url(#hl-og-accent)" stroke-width="7" stroke-linecap="round" fill="none" />
    <path d="M 68 56 L 68 68 C 68 70.5, 70.5 73, 73 73 L 83 73" stroke="url(#hl-og-primary)" stroke-width="8" stroke-linecap="round" fill="none" />
    <rect x="17" y="78" width="66" height="6" rx="3" fill="url(#hl-og-primary)" opacity="0.95" />
    <circle cx="27" cy="32" r="3.2" fill="#10B981" />
    <circle cx="73" cy="32" r="3.2" fill="#38BDF8" />
    <circle cx="50" cy="50" r="3.8" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5" />
  </g>

  <!-- Typography on Right -->
  <text x="530" y="245" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="78" font-weight="900" fill="#FFFFFF" letter-spacing="-1">HireLink</text>
  <text x="530" y="305" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="28" font-weight="800" fill="#818CF8" letter-spacing="1">SECURE RECRUITMENT &amp; AI PROCTORING</text>
  <text x="530" y="365" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="500" fill="#94A3B8">Verified Talent Marketplace • Anti-Cheat Examination Standard</text>
  <text x="530" y="440" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="18" font-weight="700" fill="#38BDF8">POWERED BY THE PALACE TECH HOUSE</text>
</svg>`;

async function run() {
  const publicDir = path.join(process.cwd(), 'public');
  const logosDir = path.join(publicDir, 'Logos');
  if (!fs.existsSync(logosDir)) fs.mkdirSync(logosDir, { recursive: true });

  const svgBuffer = Buffer.from(SVG_HIRELINK);
  const svgTransBuffer = Buffer.from(SVG_HIRELINK_TRANSPARENT);
  const svgBannerBuffer = Buffer.from(SVG_HIRELINK_BANNER_1200X630);

  // Write SVGs
  fs.writeFileSync(path.join(publicDir, 'favicon.svg'), SVG_HIRELINK);
  fs.writeFileSync(path.join(logosDir, 'HireLink-Vector-Logo.svg'), SVG_HIRELINK);
  fs.writeFileSync(path.join(logosDir, 'HireLink-Favicon.svg'), SVG_HIRELINK);

  // 16x16 PNG
  await sharp(svgBuffer).resize(16, 16).png().toFile(path.join(logosDir, 'HireLink-Logo-16x16.png'));
  // 32x32 PNG
  const p32 = await sharp(svgBuffer).resize(32, 32).png().toBuffer();
  fs.writeFileSync(path.join(logosDir, 'HireLink-Logo-32x32.png'), p32);
  fs.writeFileSync(path.join(publicDir, 'favicon.png'), p32);

  // 64x64 PNG
  await sharp(svgBuffer).resize(64, 64).png().toFile(path.join(logosDir, 'HireLink-Logo-64x64.png'));
  // 192x192 PNG
  const p192 = await sharp(svgBuffer).resize(192, 192).png().toBuffer();
  fs.writeFileSync(path.join(logosDir, 'HireLink-Logo-192x192.png'), p192);
  fs.writeFileSync(path.join(publicDir, 'logo-192.png'), p192);

  // 512x512 PNG
  const p512 = await sharp(svgBuffer).resize(512, 512).png().toBuffer();
  fs.writeFileSync(path.join(logosDir, 'HireLink-Logo-512x512.png'), p512);
  fs.writeFileSync(path.join(publicDir, 'logo-512.png'), p512);

  // 1024x1024 PNG & JPG & WebP
  const p1024 = await sharp(svgBuffer).resize(1024, 1024).png().toBuffer();
  fs.writeFileSync(path.join(logosDir, 'HireLink-Logo-1024x1024.png'), p1024);
  fs.writeFileSync(path.join(logosDir, 'HireLink-Master-Logo.png'), p1024);
  fs.writeFileSync(path.join(publicDir, 'logo.png'), p1024);
  fs.writeFileSync(path.join(publicDir, 'og-image-square.png'), p1024);

  const j1024 = await sharp(svgBuffer).resize(1024, 1024).jpeg({ quality: 95 }).toBuffer();
  fs.writeFileSync(path.join(logosDir, 'HireLink-Master-Logo.jpg'), j1024);
  fs.writeFileSync(path.join(publicDir, 'logo.jpg'), j1024);
  fs.writeFileSync(path.join(publicDir, 'og-image-square.jpg'), j1024);

  await sharp(svgBuffer).resize(1024, 1024).webp({ quality: 95 }).toFile(path.join(logosDir, 'HireLink-Logo-1024x1024.webp'));

  // Transparent
  await sharp(svgTransBuffer).resize(1024, 1024).png().toFile(path.join(logosDir, 'HireLink-Logo-Transparent.png'));

  // 1200x630 Banners
  const bannerPng = await sharp(svgBannerBuffer).resize(1200, 630).png().toBuffer();
  fs.writeFileSync(path.join(logosDir, 'HireLink-OG-Banner-1200x630.png'), bannerPng);
  fs.writeFileSync(path.join(publicDir, 'og-image.png'), bannerPng);

  const bannerJpg = await sharp(svgBannerBuffer).resize(1200, 630).jpeg({ quality: 95 }).toBuffer();
  fs.writeFileSync(path.join(logosDir, 'HireLink-OG-Banner-1200x630.jpg'), bannerJpg);
  fs.writeFileSync(path.join(publicDir, 'og-image.jpg'), bannerJpg);

  // Generate valid multi-layer ICO for favicon.ico (16x16, 32x32, 48x48)
  const b16 = await sharp(svgBuffer).resize(16, 16).png().toBuffer();
  const b32 = await sharp(svgBuffer).resize(32, 32).png().toBuffer();
  const b48 = await sharp(svgBuffer).resize(48, 48).png().toBuffer();

  function buildIco(buffers) {
    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0); // reserved
    header.writeUInt16LE(1, 2); // type 1 = icon
    header.writeUInt16LE(buffers.length, 4); // count

    let offset = 6 + buffers.length * 16;
    const dirEntries = [];
    const imageBodies = [];

    const sizes = [16, 32, 48];
    for (let i = 0; i < buffers.length; i++) {
      const buf = buffers[i];
      const sz = sizes[i];
      const entry = Buffer.alloc(16);
      entry.writeUInt8(sz >= 256 ? 0 : sz, 0); // width
      entry.writeUInt8(sz >= 256 ? 0 : sz, 1); // height
      entry.writeUInt8(0, 2); // colors
      entry.writeUInt8(0, 3); // reserved
      entry.writeUInt16LE(1, 4); // color planes
      entry.writeUInt16LE(32, 6); // bpp
      entry.writeUInt32LE(buf.length, 8); // size
      entry.writeUInt32LE(offset, 12); // offset
      dirEntries.push(entry);
      imageBodies.push(buf);
      offset += buf.length;
    }

    return Buffer.concat([header, ...dirEntries, ...imageBodies]);
  }

  const icoBuffer = buildIco([b16, b32, b48]);
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
  fs.writeFileSync(path.join(logosDir, 'HireLink-Favicon-32x32.ico'), icoBuffer);

  console.log('✅ Successfully generated all pristine HireLink vector and raster favicon/logo assets!');
}

run().catch(console.error);
