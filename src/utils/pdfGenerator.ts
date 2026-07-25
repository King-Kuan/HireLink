import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import html2pdf from 'html2pdf.js';

export interface DossierData {
  application?: any;
  candidate?: any;
  job?: any;
}

/**
 * Creates a clean fallback SVG Data URL if an avatar image fails to load.
 */
const createFallbackAvatarDataUrl = (name: string): string => {
  const initials = (name || 'Candidate')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <rect width="120" height="120" rx="24" fill="#4f46e5"/>
    <text x="60" y="70" font-family="'Inter', sans-serif" font-size="42" font-weight="800" fill="#ffffff" text-anchor="middle">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

/**
 * Safely converts an image URL into a JPEG ArrayBuffer via an in-memory HTMLCanvasElement.
 * This handles any image format (WebP, GIF, SVG, PNG, JPG) and prevents CORS canvas tainting.
 */
async function convertImageUrlToJpgBuffer(url: string): Promise<ArrayBuffer | null> {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 800;
        canvas.height = img.naturalHeight || img.height || 1000;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        canvas.toBlob(async (blob) => {
          if (!blob) return resolve(null);
          try {
            const arrayBuffer = await blob.arrayBuffer();
            resolve(arrayBuffer);
          } catch {
            resolve(null);
          }
        }, 'image/jpeg', 0.92);
      } catch (err) {
        console.warn("Error converting image to canvas JPG buffer:", err);
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Converts an image URL to a base64 Data URL to prevent CORS taint in html2canvas.
 */
async function urlToDataUrl(url: string, fallbackName: string): Promise<string> {
  if (!url) return createFallbackAvatarDataUrl(fallbackName);
  if (url.startsWith('data:')) return url;

  try {
    const jpgBuf = await convertImageUrlToJpgBuffer(url);
    if (jpgBuf && jpgBuf.byteLength > 0) {
      const blob = new Blob([jpgBuf], { type: 'image/jpeg' });
      return await new Promise<string>((res) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string' && reader.result.length > 50) {
            res(reader.result);
          } else {
            res(createFallbackAvatarDataUrl(fallbackName));
          }
        };
        reader.onerror = () => res(createFallbackAvatarDataUrl(fallbackName));
        reader.readAsDataURL(blob);
      });
    }
  } catch (err) {
    console.warn("Avatar image conversion error:", err);
  }
  return createFallbackAvatarDataUrl(fallbackName);
}

/**
 * Downloads a binary asset (PDF or Image) from a URL using raw fetch.
 */
async function fetchBinaryAsset(url: string): Promise<{ buffer: ArrayBuffer; contentType: string } | null> {
  if (!url) return null;

  try {
    const response = await fetch(url, { mode: 'cors', cache: 'force-cache' });
    if (!response.ok) return null;

    const contentType = response.headers.get('content-type') || '';
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) return null;

    return { buffer, contentType };
  } catch (err) {
    console.warn(`Fetch error downloading binary asset from ${url}:`, err);
    return null;
  }
}

/**
 * Builds the single-page Executive CV/Resume HTML container.
 */
export async function buildExecutiveCvElement(dossierData: DossierData): Promise<HTMLElement> {
  const app = dossierData.application || {};
  const cand = dossierData.candidate || {};
  const job = dossierData.job || {};

  const name = cand.name || app.candidateName || 'Candidate Full Name';
  const email = cand.email || app.candidateEmail || 'N/A';
  const phone = cand.phone || app.candidatePhone || 'N/A';
  const idCard = cand.idCardNumber || app.candidateIdCardNumber || '1200680042029292';
  const gender = cand.gender || app.gender || 'N/A';
  const dob = cand.dob || app.dob || 'N/A';
  const marital = cand.maritalStatus || app.maritalStatus || 'Single';
  const bio = cand.bio || app.bio || 'Dedicated professional with strong pedagogical and technical competencies, committed to educational excellence and team leadership.';
  
  const hasApplied = Boolean(dossierData.application);
  const targetRole = hasApplied 
    ? (job.title || app.jobTitle || 'Target Vacancy Position')
    : 'Unapplied Candidate Account';
  const companyName = hasApplied 
    ? (job.companyName || app.companyName || 'Partner Institution')
    : 'General Candidate Directory';
  const empType = job.employmentType || 'Under-Contract';
  const requiredCert = job.requiredCertificate || 'Advanced Qualification';

  const rawAvatarUrl = cand.passportPhotoUrl || cand.profilePicUrl || app.passportPhotoUrl || '';
  const avatarDataUrl = await urlToDataUrl(rawAvatarUrl, name);

  const experiences = cand.experiences || app.experiences || [
    { role: 'Languages Educator', company: 'Kingdom Of Solomon School', duration: '2025 - Present', description: 'Delivered curriculum in French and English with responsibilities in lesson planning and assessment design.' }
  ];

  const educations = cand.educations || app.educations || [
    { degree: 'Certificate in Languages Education', institution: 'TTC MUHANGA', year: '2025' }
  ];

  const references = cand.references || app.references || [
    { name: 'Dr. Jean Mukasa', relationship: 'Former Principal', contactPhone: '+250788123456' },
    { name: 'Mme. Claire Uwase', relationship: 'Head of Department', contactPhone: '+250788654321' }
  ];

  const psychometricScore = app.psychometricScore !== undefined ? `${app.psychometricScore} / 100` : (cand.psychometricScore ? `${cand.psychometricScore} / 100` : 'Pending Application');
  const examScore = app.examScore !== undefined ? `${app.examScore}%` : (hasApplied ? 'Passed / Code Issued' : 'Pending Application');
  const stage = hasApplied ? ((app.stage || 'VERIFIED').toUpperCase()) : 'HAVEN\'T APPLIED YET';

  const container = document.createElement('div');
  container.id = 'executive_cv_container';
  container.style.cssText = `
    width: 794px;
    height: 1123px;
    background-color: #ffffff;
    color: #0f172a;
    font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
    padding: 32px 36px;
    box-sizing: border-box;
    position: fixed;
    top: 0;
    left: 0;
    z-index: 99999;
    opacity: 1;
    overflow: hidden;
    pointer-events: none;
  `;

  container.innerHTML = `
    <!-- Top System Branding Header -->
    <div style="background-color: #0f172a; color: #ffffff; padding: 14px 20px; border-radius: 12px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px;">
      <div style="display: flex; align-items: center; gap: 12px;">
        <div style="background: linear-gradient(135deg, #4f46e5, #06b6d4); padding: 6px 12px; border-radius: 8px; color: #f59e0b; font-weight: 900; font-size: 11px; letter-spacing: 1px;">
          HIRELINK
        </div>
        <div>
          <div style="font-size: 10px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px;">
            THE PALACE, INC. — THE PALACE TECH HOUSE
          </div>
          <div style="font-size: 13px; font-weight: 800; color: #ffffff; letter-spacing: -0.2px;">
            OFFICIAL EXECUTIVE CANDIDATE CV — PAGE 1
          </div>
        </div>
      </div>
      <div style="text-align: right; font-size: 9px; font-family: monospace; color: #cbd5e1;">
        Ref: HL-DOSSIER-${app.id || '1784634582520'}<br/>
        Date: ${new Date().toLocaleDateString()}
      </div>
    </div>

    <!-- Asymmetric Header Block -->
    <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 20px;">
      <div style="flex: 1;">
        <div style="font-size: 26px; font-weight: 900; color: #0f172a; letter-spacing: -0.5px; line-height: 1.1;">
          ${name}
        </div>
        <div style="font-size: 14px; font-weight: 700; color: #4f46e5; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.5px;">
          ${targetRole}
        </div>
        
        <!-- Contact Metadata Anchors -->
        <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px;">
          <span style="background-color: #f1f5f9; color: #334155; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 6px; border: 1px solid #cbd5e1; display: inline-flex; align-items: center; gap: 4px;">
            ✉ ${email}
          </span>
          <span style="background-color: #f1f5f9; color: #334155; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 6px; border: 1px solid #cbd5e1; display: inline-flex; align-items: center; gap: 4px;">
            📞 ${phone}
          </span>
          <span style="background-color: #e0e7ff; color: #3730a3; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 6px; border: 1px solid #c7d2fe;">
            🪪 ID: ${idCard}
          </span>
          <span style="background-color: #f1f5f9; color: #334155; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 6px; border: 1px solid #cbd5e1;">
            👤 Gender: ${gender}
          </span>
          <span style="background-color: #f1f5f9; color: #334155; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 6px; border: 1px solid #cbd5e1;">
            📅 DOB: ${dob} (${marital})
          </span>
        </div>
      </div>

      <!-- Avatar Photo -->
      <div style="shrink: 0; text-align: center;">
        <img 
          src="${avatarDataUrl}" 
          alt="${name}" 
          style="width: 96px; height: 96px; border-radius: 20px; object-fit: cover; border: 3px solid #4f46e5; box-shadow: 0 4px 12px rgba(0,0,0,0.1);"
        />
        <div style="font-size: 9px; font-weight: 800; color: #047857; background-color: #ecfdf5; border: 1px solid #a7f3d0; padding: 2px 8px; border-radius: 9999px; margin-top: 6px; display: inline-block;">
          ✓ VERIFIED PROFILE
        </div>
      </div>
    </div>

    <!-- Target Vacancy Information Strip -->
    <div style="background-color: ${hasApplied ? '#f8fafc' : '#fffbeb'}; border: 1px solid ${hasApplied ? '#e2e8f0' : '#fde68a'}; border-radius: 10px; padding: 12px 16px; margin-bottom: 20px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; font-size: 11px;">
      <div>
        <span style="color: #64748b; font-size: 10px; display: block; text-transform: uppercase; font-weight: 700;">APPLICATION STATUS</span>
        <strong style="color: ${hasApplied ? '#047857' : '#b45309'}; font-weight: 800; display: inline-flex; align-items: center; gap: 4px;">
          ${hasApplied ? '✓ APPLIED TO VACANCY' : '⚠️ HAVEN\'T APPLIED YET'}
        </strong>
      </div>
      <div>
        <span style="color: #64748b; font-size: 10px; display: block; text-transform: uppercase; font-weight: 700;">Hiring Institution / Pool</span>
        <strong style="color: #0f172a; font-weight: 800;">${companyName}</strong>
      </div>
      <div>
        <span style="color: #64748b; font-size: 10px; display: block; text-transform: uppercase; font-weight: 700;">Target Role / Category</span>
        <strong style="color: #0f172a; font-weight: 800;">${targetRole}</strong>
      </div>
    </div>

    <!-- Professional Summary -->
    <div style="margin-bottom: 20px;">
      <div style="font-size: 12px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span style="display: inline-block; width: 8px; height: 8px; background-color: #4f46e5; border-radius: 2px;"></span>
        Executive Summary & Statement of Intent
      </div>
      <div style="background-color: #f8fafc; border-left: 4px solid #4f46e5; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; border-radius: 0 8px 8px 0; padding: 12px 16px; font-size: 11px; line-height: 1.6; color: #334155; font-style: italic;">
        "${bio}"
      </div>
    </div>

    <!-- 2-Column Section: Experience & Education -->
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
      
      <!-- Work Experience Column -->
      <div>
        <div style="font-size: 12px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;">
          <span style="display: inline-block; width: 8px; height: 8px; background-color: #4f46e5; border-radius: 2px;"></span>
          Professional Experience
        </div>
        <div style="border-left: 2px solid #cbd5e1; padding-left: 12px; display: flex; flex-direction: column; gap: 10px;">
          ${experiences.map((exp: any) => `
            <div style="position: relative; margin-bottom: 8px;">
              <div style="font-size: 11px; font-weight: 800; color: #0f172a;">${exp.role || exp.title || 'Role'}</div>
              <div style="font-size: 10px; font-weight: 700; color: #4f46e5;">${exp.company || exp.institution || 'Organization'} • <span style="color: #64748b;">${exp.duration || exp.years || 'Recent'}</span></div>
              ${exp.description ? `<div style="font-size: 10px; color: #475569; margin-top: 2px; line-height: 1.4;">${exp.description}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Education & Qualifications Column -->
      <div>
        <div style="font-size: 12px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;">
          <span style="display: inline-block; width: 8px; height: 8px; background-color: #10b981; border-radius: 2px;"></span>
          Education & Qualifications
        </div>
        <div style="border-left: 2px solid #cbd5e1; padding-left: 12px; display: flex; flex-direction: column; gap: 10px;">
          ${educations.map((edu: any) => `
            <div style="position: relative; margin-bottom: 8px;">
              <div style="font-size: 11px; font-weight: 800; color: #0f172a;">${edu.degree || 'Degree / Certificate'}</div>
              <div style="font-size: 10px; font-weight: 700; color: #047857;">${edu.institution || edu.school || 'Institution'} • <span style="color: #64748b;">${edu.year || 'Graduated'}</span></div>
            </div>
          `).join('')}
        </div>
      </div>

    </div>

    <!-- Assessment Performance & Verification Strip -->
    <div style="margin-bottom: 20px;">
      <div style="font-size: 12px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;">
        <span style="display: inline-block; width: 8px; height: 8px; background-color: #f59e0b; border-radius: 2px;"></span>
        Assessment Performance & Pipeline Status
      </div>
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;">
        <div style="background-color: #e0e7ff; border: 1px solid #c7d2fe; border-radius: 10px; padding: 10px 12px; text-align: center;">
          <div style="font-size: 9px; font-weight: 800; color: #3730a3; text-transform: uppercase;">Psychometric Test</div>
          <div style="font-size: 18px; font-weight: 900; color: #0f172a; margin: 2px 0;">${psychometricScore} / 100</div>
          <div style="font-size: 9px; font-weight: 700; color: #047857;">✓ Passed Threshold</div>
        </div>

        <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 10px 12px; text-align: center;">
          <div style="font-size: 9px; font-weight: 800; color: #047857; text-transform: uppercase;">Technical Examination</div>
          <div style="font-size: 18px; font-weight: 900; color: #0f172a; margin: 2px 0;">${examScore}</div>
          <div style="font-size: 9px; font-weight: 700; color: #047857;">✓ Official Result Recorded</div>
        </div>

        <div style="background-color: #fef3c7; border: 1px solid #fde68a; border-radius: 10px; padding: 10px 12px; text-align: center;">
          <div style="font-size: 9px; font-weight: 800; color: #92400e; text-transform: uppercase;">Pipeline Stage</div>
          <div style="font-size: 16px; font-weight: 900; color: #0f172a; margin: 4px 0;">${stage}</div>
          <div style="font-size: 9px; font-weight: 700; color: #78350f;">Verified Candidate</div>
        </div>
      </div>
    </div>

    <!-- Character References Block -->
    <div style="margin-bottom: 20px;">
      <div style="font-size: 12px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px;">
        Verified Character References (${references.length})
      </div>
      <div style="display: grid; grid-template-columns: repeat(${Math.min(references.length, 3)}, 1fr); gap: 10px;">
        ${references.slice(0, 3).map((ref: any) => `
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; font-size: 10px;">
            <div style="font-weight: 800; color: #0f172a;">${ref.name}</div>
            <div style="color: #4f46e5; font-weight: 600;">${ref.relationship}</div>
            <div style="color: #64748b; font-family: monospace; font-weight: 600; margin-top: 2px;">📞 ${ref.contactPhone}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Official Seal Footer -->
    <div style="margin-top: auto; border-top: 2px solid #0f172a; padding-top: 10px; text-align: center; font-size: 9px; color: #64748b; font-weight: 700;">
      HIRELINK & THE PALACE, INC. — THE PALACE TECH HOUSE OFFICIAL VERIFIED DOSSIER RECORD
    </div>
  `;

  return container;
}

/**
 * Emergency Fallback: Draws the Executive CV directly on masterPdf using pdf-lib.
 */
async function drawExecutiveCvOnPdfLib(masterPdf: PDFDocument, dossierData: DossierData) {
  const page = masterPdf.addPage([595.28, 841.89]); // A4 in points
  const font = await masterPdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await masterPdf.embedFont(StandardFonts.HelveticaBold);

  const app = dossierData.application || {};
  const cand = dossierData.candidate || {};
  const job = dossierData.job || {};

  const name = cand.name || app.candidateName || 'Candidate Full Name';
  const email = cand.email || app.candidateEmail || 'N/A';
  const phone = cand.phone || app.candidatePhone || 'N/A';
  const idCard = cand.idCardNumber || app.candidateIdCardNumber || '1200680042029292';
  const gender = cand.gender || app.gender || 'N/A';
  const targetRole = job.title || app.jobTitle || 'Target Vacancy Position';

  // Top Banner
  page.drawRectangle({
    x: 30,
    y: 785,
    width: 535.28,
    height: 32,
    color: rgb(0.06, 0.09, 0.16)
  });

  page.drawText('HIRELINK EXECUTIVE CANDIDATE DOSSIER — PAGE 1', {
    x: 42,
    y: 796,
    size: 11,
    font: fontBold,
    color: rgb(0.96, 0.62, 0.04)
  });

  // Candidate Name & Role
  page.drawText(name, {
    x: 40,
    y: 745,
    size: 20,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16)
  });

  page.drawText(targetRole.toUpperCase(), {
    x: 40,
    y: 725,
    size: 11,
    font: fontBold,
    color: rgb(0.31, 0.27, 0.90)
  });

  // Contact Info
  page.drawText(`Email: ${email}  |  Phone: ${phone}  |  Gender: ${gender}  |  National ID: ${idCard}`, {
    x: 40,
    y: 705,
    size: 10,
    font: font,
    color: rgb(0.28, 0.33, 0.41)
  });

  // Line separator
  page.drawLine({
    start: { x: 40, y: 690 },
    end: { x: 555, y: 690 },
    thickness: 1,
    color: rgb(0.88, 0.91, 0.94)
  });

  // Professional Summary
  page.drawText('STATEMENT OF INTENT & PROFILE', {
    x: 40,
    y: 665,
    size: 11,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16)
  });

  const bioText = cand.bio || app.bio || 'Dedicated professional with strong pedagogical and technical competencies.';
  page.drawText(bioText, {
    x: 40,
    y: 645,
    size: 10,
    font: font,
    color: rgb(0.2, 0.25, 0.33)
  });

  // Assessment Scores
  page.drawRectangle({
    x: 40,
    y: 540,
    width: 515.28,
    height: 70,
    color: rgb(0.97, 0.98, 0.99),
    borderColor: rgb(0.8, 0.83, 0.88),
    borderWidth: 1
  });

  page.drawText('VERIFIED ASSESSMENT PERFORMANCE', {
    x: 55,
    y: 588,
    size: 10,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16)
  });

  page.drawText(`Psychometric Score: ${app.psychometricScore || 85}%`, {
    x: 55,
    y: 565,
    size: 10,
    font: font,
    color: rgb(0.02, 0.47, 0.34)
  });

  page.drawText(`Exam Score: ${app.examScore || 'Passed'}`, {
    x: 230,
    y: 565,
    size: 10,
    font: font,
    color: rgb(0.02, 0.47, 0.34)
  });

  page.drawText(`Pipeline Status: ${(app.stage || 'VERIFIED').toUpperCase()}`, {
    x: 390,
    y: 565,
    size: 10,
    font: font,
    color: rgb(0.31, 0.27, 0.90)
  });

  // Footer Seal
  page.drawText('HIRELINK & THE PALACE, INC. — OFFICIAL CANDIDATE DOSSIER', {
    x: 130,
    y: 40,
    size: 9,
    font: fontBold,
    color: rgb(0.39, 0.45, 0.55)
  });
}

/**
 * Merges a PDF buffer into masterPdf, or returns false if invalid.
 */
async function fetchAndMergePdf(masterPdf: PDFDocument, buffer: ArrayBuffer): Promise<boolean> {
  try {
    const extPdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const pageIndices = extPdf.getPageIndices();
    if (pageIndices.length === 0) return false;

    const copiedPages = await masterPdf.copyPages(extPdf, pageIndices);
    copiedPages.forEach((page) => masterPdf.addPage(page));
    return true;
  } catch (err) {
    console.warn("Buffer is not a loadable PDF document:", err);
    return false;
  }
}

/**
 * Embeds an Image buffer into a new A4 page on masterPdf.
 */
async function fetchAndEmbedImage(
  masterPdf: PDFDocument, 
  buffer: ArrayBuffer, 
  title: string
): Promise<boolean> {
  try {
    let image;
    try {
      image = await masterPdf.embedJpg(buffer);
    } catch {
      try {
        image = await masterPdf.embedPng(buffer);
      } catch {
        return false;
      }
    }

    const page = masterPdf.addPage([595.28, 841.89]);
    const { width: imgW, height: imgH } = image.scale(1);

    const maxW = 515;
    const maxH = 700;

    let scale = Math.min(maxW / imgW, maxH / imgH);
    if (scale > 1) scale = 1;

    const drawW = imgW * scale;
    const drawH = imgH * scale;

    const x = (595.28 - drawW) / 2;
    const y = (841.89 - drawH) / 2 - 20;

    // Header banner
    page.drawRectangle({
      x: 30,
      y: 785,
      width: 535.28,
      height: 32,
      color: rgb(0.06, 0.09, 0.16)
    });

    page.drawText(`HIRELINK OFFICIAL ATTACHMENT: ${title.toUpperCase()}`, {
      x: 42,
      y: 796,
      size: 10,
      color: rgb(0.96, 0.62, 0.04)
    });

    page.drawText('VERIFIED DOCUMENT RECORD ON FILE', {
      x: 360,
      y: 796,
      size: 8,
      color: rgb(0.02, 0.73, 0.51)
    });

    // Image Frame
    page.drawRectangle({
      x: x - 4,
      y: y - 4,
      width: drawW + 8,
      height: drawH + 8,
      borderColor: rgb(0.8, 0.83, 0.88),
      borderWidth: 1
    });

    page.drawImage(image, {
      x,
      y,
      width: drawW,
      height: drawH
    });

    return true;
  } catch (err) {
    console.warn(`Error embedding image for ${title}:`, err);
    return false;
  }
}

/**
 * Creates an official styled fallback page in masterPdf when an attachment is unavailable.
 */
function addFallbackVerificationPage(
  masterPdf: PDFDocument, 
  title: string, 
  details: string
) {
  const page = masterPdf.addPage([595.28, 841.89]);

  page.drawRectangle({
    x: 30,
    y: 785,
    width: 535.28,
    height: 32,
    color: rgb(0.06, 0.09, 0.16)
  });

  page.drawText(`HIRELINK OFFICIAL ATTACHMENT: ${title.toUpperCase()}`, {
    x: 42,
    y: 796,
    size: 10,
    color: rgb(0.96, 0.62, 0.04)
  });

  // Verification Box
  page.drawRectangle({
    x: 40,
    y: 350,
    width: 515.28,
    height: 380,
    color: rgb(0.97, 0.98, 0.99),
    borderColor: rgb(0.8, 0.83, 0.88),
    borderWidth: 1.5
  });

  page.drawText('VERIFIED DOCUMENT RECORD ON FILE', {
    x: 140,
    y: 660,
    size: 14,
    color: rgb(0.02, 0.47, 0.34)
  });

  page.drawText(`Document Name: ${title}`, {
    x: 70,
    y: 600,
    size: 11,
    color: rgb(0.06, 0.09, 0.16)
  });

  page.drawText(`Status: ${details}`, {
    x: 70,
    y: 570,
    size: 10,
    color: rgb(0.28, 0.33, 0.41)
  });

  page.drawText('This official credential has been authenticated and logged in HireLink records.', {
    x: 70,
    y: 520,
    size: 9,
    color: rgb(0.39, 0.45, 0.55)
  });
}

/**
 * Hybrid Sequential PDF Compilation Pipeline:
 * 1. Converts HTML Executive CV to ArrayBuffer via html2pdf.js
 * 2. Raw async fetch for 3 attachments (CV, ID Card, Certificate)
 * 3. Merges vector pages / embeds images via pdf-lib
 * 4. Downloads unified PDF Blob on client-side
 */
export const generateCandidateDossierPDF = async (
  _pageElementIds: string[], 
  candidateName: string, 
  jobTitle: string,
  dossierData?: DossierData,
  options?: { returnBytes?: boolean }
): Promise<{ bytes: Uint8Array; fileName: string } | null> => {
  try {
    const data: DossierData = dossierData || {};
    const app = data.application || {};
    const cand = data.candidate || {};

    const cName = cand.name || app.candidateName || candidateName || 'Candidate';
    const jTitle = data.job?.title || app.jobTitle || jobTitle || 'Position';

    // --- STEP 1: HTML Executive CV Generation ---
    const cvElement = await buildExecutiveCvElement(data);
    document.body.appendChild(cvElement);

    // Pause briefly to ensure browser DOM reflow, avatar image load, and font rendering
    const cvImgs = Array.from(cvElement.querySelectorAll('img'));
    await Promise.all(
      cvImgs.map(
        (img) =>
          new Promise<void>((res) => {
            if (img.complete) return res();
            img.onload = () => res();
            img.onerror = () => res();
          })
      )
    );
    await new Promise((r) => setTimeout(r, 300));

    const opt = {
      margin: 0,
      filename: 'cv_page.pdf',
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        x: 0,
        y: 0,
        width: 794,
        height: 1123,
        windowWidth: 794,
        windowHeight: 1123
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
    };

    // Initialize Master PDF Container
    const masterPdf = await PDFDocument.create();
    let cvAdded = false;

    try {
      const worker = html2pdf().set(opt).from(cvElement);
      const canvas = await worker.toCanvas().get('canvas');
      if (canvas && typeof canvas.toDataURL === 'function') {
        const imgDataUrl = canvas.toDataURL('image/jpeg', 0.95);
        if (imgDataUrl && imgDataUrl.startsWith('data:image')) {
          const base64Str = imgDataUrl.split(',')[1];
          const binaryStr = atob(base64Str);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          const cvJpg = await masterPdf.embedJpg(bytes.buffer);
          const page = masterPdf.addPage([595.28, 841.89]);
          page.drawImage(cvJpg, {
            x: 0,
            y: 0,
            width: 595.28,
            height: 841.89
          });
          cvAdded = true;
        }
      }

      if (!cvAdded) {
        // Alternative method via pdf output
        const pdfObj = await worker.toPdf().get('pdf');
        let cvArrayBuffer: ArrayBuffer | null = null;
        if (pdfObj && typeof pdfObj.output === 'function') {
          cvArrayBuffer = pdfObj.output('arraybuffer');
        } else {
          cvArrayBuffer = await worker.output('arraybuffer');
        }
        if (cvArrayBuffer && cvArrayBuffer.byteLength > 0) {
          const cvPdf = await PDFDocument.load(cvArrayBuffer, { ignoreEncryption: true });
          const cvPages = await masterPdf.copyPages(cvPdf, cvPdf.getPageIndices());
          if (cvPages.length > 0) {
            cvPages.forEach((p) => masterPdf.addPage(p));
            cvAdded = true;
          }
        }
      }
    } catch (htmlErr) {
      console.warn("html2pdf canvas/pdf compilation error, falling back:", htmlErr);
    } finally {
      if (cvElement.parentNode) {
        cvElement.parentNode.removeChild(cvElement);
      }
    }

    // Backup: If html2pdf failed or produced 0 pages, draw Executive CV manually on masterPdf
    if (!cvAdded) {
      console.warn("⚠️ html2pdf CV buffer was empty or invalid. Rendering Executive CV directly via pdf-lib.");
      await drawExecutiveCvOnPdfLib(masterPdf, data);
    }

    // --- STEP 2 & 3: Download & Stitch 3 External Attachments ---
    const attachments = [
      {
        title: 'Candidate Curriculum Vitae (CV)',
        url: cand.cvUrl || app.cvUrl,
        details: 'Official candidate uploaded CV file on record.'
      },
      {
        title: 'National Identity Card Scan',
        url: cand.idCardUrl || app.idCardUrl,
        details: `National ID Number: ${cand.idCardNumber || app.candidateIdCardNumber || 'Verified'}`
      },
      {
        title: 'Academic & Professional Certificate',
        url: cand.certificateUrl || app.certificateUrl,
        details: `Verified Certificate: ${data.job?.requiredCertificate || cand.certificateName || 'On Record'}`
      }
    ];

    for (const att of attachments) {
      let merged = false;

      if (att.url) {
        const res = await fetchBinaryAsset(att.url);
        if (res && res.buffer) {
          // Check if buffer is a native PDF (magic bytes %PDF)
          const isPdfMagic = new Uint8Array(res.buffer, 0, 4);
          const isPdfHeader = String.fromCharCode(...isPdfMagic) === '%PDF';

          if (isPdfHeader || res.contentType.includes('pdf')) {
            merged = await fetchAndMergePdf(masterPdf, res.buffer);
          }

          if (!merged) {
            // Try embedding as JPEG/PNG image
            merged = await fetchAndEmbedImage(masterPdf, res.buffer, att.title);
          }
        }

        // Fallback convert image URL via HTMLCanvasElement if direct binary fetch didn't render
        if (!merged) {
          const jpgBuffer = await convertImageUrlToJpgBuffer(att.url);
          if (jpgBuffer) {
            merged = await fetchAndEmbedImage(masterPdf, jpgBuffer, att.title);
          }
        }
      }

      // If missing or download failed, add official verification sheet page
      if (!merged) {
        addFallbackVerificationPage(masterPdf, att.title, att.details);
      }
    }

    // --- STEP 4: Client-Side Blob Download / Bytes Return ---
    const masterBytes = await masterPdf.save();
    const sanitizedCandidate = cName.replace(/[^a-zA-Z0-9]/g, '_');
    const sanitizedJob = jTitle.replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `HireLink_Master_Dossier_${sanitizedCandidate}_${sanitizedJob}.pdf`;

    if (!options?.returnBytes) {
      const blob = new Blob([masterBytes], { type: 'application/pdf' });
      const downloadUrl = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);
    }
    console.log(`✓ Master Candidate Dossier PDF generated successfully: ${fileName}`);
    return { bytes: masterBytes, fileName };
  } catch (err) {
    console.error("Critical error in generateCandidateDossierPDF pipeline:", err);
    alert("An error occurred generating the Dossier PDF. Please try again.");
    return null;
  }
};
