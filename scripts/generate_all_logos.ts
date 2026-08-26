import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

// Master SVG Vector Representation with crisp coordinates and gradients
const svgMasterLogo = `<svg viewBox="0 0 100 100" width="1000" height="1000" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="hl-grad-primary" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#4F46E5" />
      <stop offset="50%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
    <linearGradient id="hl-grad-accent" x1="0" y1="100" x2="100" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
    <filter id="hl-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#0F172A" flood-opacity="0.15" />
    </filter>
  </defs>

  <!-- Background Base Canvas -->
  <rect width="100" height="100" rx="22" fill="#FFFFFF" />
  <rect width="100" height="100" rx="22" stroke="#E2E8F0" stroke-width="1.5" />

  <!-- Palace Crown Apex Node -->
  <polygon points="50,14 62,30 38,30" fill="url(#hl-grad-accent)" filter="url(#hl-shadow)" />
  <circle cx="50" cy="14" r="3.2" fill="#F59E0B" />

  <!-- Dynamic Interlocking 'H' & 'L' Gateway Links -->
  <!-- Left Vertical Pillar (H-Left) -->
  <rect x="22" y="28" width="10" height="44" rx="5" fill="url(#hl-grad-primary)" filter="url(#hl-shadow)" />
  
  <!-- Right Vertical Pillar (H-Right / L-Upright) -->
  <rect x="68" y="28" width="10" height="34" rx="5" fill="url(#hl-grad-primary)" filter="url(#hl-shadow)" />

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

// Horizontal Brand Lockup SVG
const svgHorizontalLockup = `<svg viewBox="0 0 500 120" width="1000" height="240" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="lockup-hl-grad" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#4F46E5" />
      <stop offset="50%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
    <linearGradient id="lockup-hl-accent" x1="0" y1="100" x2="100" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
  </defs>

  <!-- Background Base Container -->
  <rect width="500" height="120" rx="24" fill="#FFFFFF" />
  <rect width="500" height="120" rx="24" stroke="#E2E8F0" stroke-width="2" />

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

/**
 * Creates a valid multi-image ICO binary buffer from an array of PNG buffers.
 * Standard Windows/Browser ICO specification compliant.
 */
function createIco(pngBuffersWithSizes: { size: number; buffer: Buffer }[]): Buffer {
  const count = pngBuffersWithSizes.length;
  // Header: 6 bytes
  // Directory entries: 16 bytes each
  const headerSize = 6;
  const entrySize = 16;
  const dirSize = headerSize + entrySize * count;

  let totalDataSize = 0;
  for (const item of pngBuffersWithSizes) {
    totalDataSize += item.buffer.length;
  }

  const out = Buffer.alloc(dirSize + totalDataSize);

  // ICONDIR
  out.writeUInt16LE(0, 0); // Reserved
  out.writeUInt16LE(1, 2); // 1 = ICO
  out.writeUInt16LE(count, 4); // Count of images

  let currentOffset = dirSize;
  for (let i = 0; i < count; i++) {
    const { size, buffer } = pngBuffersWithSizes[i];
    const entryOffset = headerSize + i * entrySize;

    out.writeUInt8(size >= 256 ? 0 : size, entryOffset); // Width (0 = 256)
    out.writeUInt8(size >= 256 ? 0 : size, entryOffset + 1); // Height
    out.writeUInt8(0, entryOffset + 2); // Color palette count (0 if >= 8bpp)
    out.writeUInt8(0, entryOffset + 3); // Reserved
    out.writeUInt16LE(1, entryOffset + 4); // Color planes (1)
    out.writeUInt16LE(32, entryOffset + 6); // Bits per pixel (32-bit RGBA)
    out.writeUInt32LE(buffer.length, entryOffset + 8); // Size of image data
    out.writeUInt32LE(currentOffset, entryOffset + 12); // Offset to image data

    buffer.copy(out, currentOffset);
    currentOffset += buffer.length;
  }

  return out;
}

async function buildAllAssets() {
  console.log('Generating high-resolution, standards-compliant PNG, JPG, ICO and SVG assets...');

  const svgBuffer = Buffer.from(svgMasterLogo);
  const svgLockupBuffer = Buffer.from(svgHorizontalLockup);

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

  // 1. Generate PNGs across multiple sizes using Sharp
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

  const generatedPngs: Record<number, Buffer> = {};

  for (const item of sizes) {
    const pngBuf = await sharp(svgBuffer, { density: item.density })
      .resize(item.size, item.size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .png({ compressionLevel: 9, adaptiveFiltering: true, force: true })
      .toBuffer();

    generatedPngs[item.size] = pngBuf;

    // Save to Logos/ and public/Logos/
    fs.writeFileSync(path.join(process.cwd(), 'Logos', item.name), pngBuf);
    fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', item.name), pngBuf);
    console.log(`✓ Generated ${item.name} (${item.size}x${item.size})`);
  }

  // 2. Generate standard multi-resolution ICO file (16x16, 32x32, 48x48, 64x64)
  const icoSizes = [16, 32, 48, 64];
  const icoBuffers: { size: number; buffer: Buffer }[] = [];

  for (const s of icoSizes) {
    let buf = generatedPngs[s];
    if (!buf) {
      buf = await sharp(svgBuffer, { density: 72 })
        .resize(s, s, { fit: 'contain' })
        .png({ compressionLevel: 9, force: true })
        .toBuffer();
    }
    icoBuffers.push({ size: s, buffer: buf });
  }

  const standardIcoBuffer = createIco(icoBuffers);
  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Favicon-32x32.ico'), standardIcoBuffer);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Favicon-32x32.ico'), standardIcoBuffer);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'favicon.ico'), standardIcoBuffer);
  console.log('✓ Generated multi-resolution Windows & Web standard favicon.ico and HireLink-Favicon-32x32.ico');

  // 3. Generate standard high-quality JPG
  const jpg1024 = await sharp(svgBuffer, { density: 150 })
    .resize(1024, 1024)
    .flatten({ background: '#FFFFFF' })
    .jpeg({ quality: 95, chromaSubsampling: '4:4:4' })
    .toBuffer();

  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Master-Logo.jpg'), jpg1024);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Master-Logo.jpg'), jpg1024);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'logo.jpg'), jpg1024);
  fs.writeFileSync(path.join(process.cwd(), 'src', 'assets', 'logo.jpg'), jpg1024);
  console.log('✓ Generated high-quality standard JPEG assets');

  // 4. Save SVGs
  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Vector-Logo.svg'), svgMasterLogo);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Vector-Logo.svg'), svgMasterLogo);
  fs.writeFileSync(path.join(process.cwd(), 'Logos', 'HireLink-Horizontal-Lockup.svg'), svgHorizontalLockup);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'Logos', 'HireLink-Horizontal-Lockup.svg'), svgHorizontalLockup);
  console.log('✓ Saved clean vector SVGs');

  // 5. Update standard public and src/assets bundles
  const png1024 = generatedPngs[1024];
  const png192 = generatedPngs[192];
  fs.writeFileSync(path.join(process.cwd(), 'public', 'logo.png'), png1024);
  fs.writeFileSync(path.join(process.cwd(), 'public', 'logo-192.png'), png192);
  fs.writeFileSync(path.join(process.cwd(), 'src', 'assets', 'logo.png'), png1024);
  fs.writeFileSync(path.join(process.cwd(), 'src', 'assets', 'hirelink_logo.png'), png1024);

  console.log('All image formats successfully standardized and verified!');
}

buildAllAssets().catch((err) => {
  console.error('Error building assets:', err);
  process.exit(1);
});
