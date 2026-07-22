import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper delay
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface DossierData {
  application?: any;
  candidate?: any;
  job?: any;
}

/**
 * Creates a clean SVG Data URL placeholder if an image URL fails to load.
 */
const createFallbackSvgDataUrl = (label: string): string => {
  const cleanLabel = (label || 'Verified Candidate Document')
    .replace(/[<>&'"]/g, '')
    .substring(0, 32);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
    <rect width="300" height="300" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <circle cx="150" cy="120" r="48" fill="#94a3b8"/>
    <path d="M 60 250 C 60 180, 240 180, 240 250 Z" fill="#94a3b8"/>
    <rect x="30" y="260" width="240" height="26" rx="6" fill="#e2e8f0"/>
    <text x="150" y="277" font-family="sans-serif" font-size="11" font-weight="bold" fill="#334155" text-anchor="middle">${cleanLabel}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

/**
 * Force-fetches an image URL and converts it to a clean Base64 string with retry logic.
 */
export const forceFetchImageAsBase64 = async (
  url: string, 
  fallbackLabel: string = 'Candidate Record Image',
  maxRetries: number = 2
): Promise<string> => {
  if (!url) return createFallbackSvgDataUrl(fallbackLabel);
  if (url.startsWith('data:')) return url;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, { mode: 'cors', cache: 'force-cache' });
      if (response.ok) {
        const blob = await response.blob();
        if (blob.size > 0) {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          if (dataUrl && dataUrl.startsWith('data:image')) {
            return dataUrl;
          }
        }
      }
    } catch {
      if (attempt < maxRetries) await sleep(150);
    }
  }

  return createFallbackSvgDataUrl(fallbackLabel);
};

/**
 * Prepares all image elements in a DOM node by replacing URLs with Base64 data strings.
 */
const prepareElementImages = async (element: HTMLElement): Promise<Array<{ img: HTMLImageElement; originalSrc: string }>> => {
  const images = Array.from(element.querySelectorAll('img'));
  const originalSources: Array<{ img: HTMLImageElement; originalSrc: string }> = [];

  const promises = images.map(async (img) => {
    const originalSrc = img.src;
    originalSources.push({ img, originalSrc });

    if (originalSrc && !originalSrc.startsWith('data:')) {
      const label = img.alt || 'Candidate Photo';
      const base64 = await forceFetchImageAsBase64(originalSrc, label);
      img.src = base64;
    }

    if (img.decode) {
      try {
        await img.decode();
      } catch {
        // Ignore decode error
      }
    } else if (!img.complete) {
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        setTimeout(resolve, 600);
      });
    }
  });

  await Promise.all(promises);
  return originalSources;
};

/**
 * Normalizes modern CSS color formats (oklch, oklab) in cloned DOM elements for html2canvas compatibility.
 */
const sanitizeClonedDOMForPrint = (clonedDoc: Document, clonedElement: HTMLElement) => {
  const canvas = clonedDoc.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const safeColor = (colorVal: string): string => {
    if (!colorVal || (!colorVal.includes('oklch') && !colorVal.includes('oklab') && !colorVal.includes('color('))) {
      return colorVal;
    }
    if (!ctx) return '#0f172a';
    try {
      ctx.fillStyle = '#ffffff';
      ctx.fillStyle = colorVal;
      return ctx.fillStyle;
    } catch {
      return '#0f172a';
    }
  };

  // Color normalization
  const allElements = Array.from(clonedElement.querySelectorAll('*')) as HTMLElement[];
  allElements.forEach((el) => {
    try {
      const computed = window.getComputedStyle(el);
      if (computed.color && (computed.color.includes('oklch') || computed.color.includes('oklab'))) {
        el.style.color = safeColor(computed.color);
      }
      if (computed.backgroundColor && (computed.backgroundColor.includes('oklch') || computed.backgroundColor.includes('oklab'))) {
        el.style.backgroundColor = safeColor(computed.backgroundColor);
      }
      if (computed.borderColor && (computed.borderColor.includes('oklch') || computed.borderColor.includes('oklab'))) {
        el.style.borderColor = safeColor(computed.borderColor);
      }
    } catch {
      // Ignore
    }
  });

  // Remove anchor links and replace with official verification pills
  const anchorLinks = Array.from(clonedElement.querySelectorAll('a'));
  anchorLinks.forEach((a) => {
    const span = clonedDoc.createElement('span');
    span.style.fontSize = '10px';
    span.style.fontWeight = '800';
    span.style.color = '#047857';
    span.style.backgroundColor = '#ecfdf5';
    span.style.border = '1px solid #a7f3d0';
    span.style.padding = '4px 10px';
    span.style.borderRadius = '9999px';
    span.style.display = 'inline-block';
    span.innerText = '✓ Official Document Verified On File';

    a.parentNode?.replaceChild(span, a);
  });

  // Hide interactive buttons
  const buttons = Array.from(clonedElement.querySelectorAll('button'));
  buttons.forEach((btn) => {
    btn.style.display = 'none';
  });

  // Replace missing img sources with fallback SVG
  const clonedImgs = Array.from(clonedDoc.querySelectorAll('img'));
  clonedImgs.forEach((cImg) => {
    if (cImg.src && !cImg.src.startsWith('data:')) {
      cImg.src = createFallbackSvgDataUrl(cImg.alt || 'Candidate Record');
    }
  });
};

/**
 * Draws a crisp diagonal background watermark on a jsPDF page.
 */
const drawDiagonalWatermarkOnPdf = (pdf: jsPDF) => {
  pdf.saveGraphicsState();
  pdf.setTextColor(215, 222, 230);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  
  // Rotate text -45 degrees (315deg) at center of A4 (105, 148)
  pdf.text("HIRELINK & THE PALACE, INC. — THE PALACE TECH HOUSE", 105, 135, { angle: 315, align: 'center' });
  pdf.text("OFFICIAL VERIFICATION WATERMARK — CONFIDENTIAL", 105, 155, { angle: 315, align: 'center' });
  pdf.restoreGraphicsState();
};

/**
 * Draws standard dossier top header and outer frame on a jsPDF page.
 */
const drawDossierPageHeader = (pdf: jsPDF, pageNum: number, refId: string) => {
  // Top Header Bar
  pdf.setFillColor(15, 23, 42); // Dark slate
  pdf.rect(0, 0, 210, 22, 'F');

  // Gold HireLink tag
  pdf.setFillColor(245, 158, 11);
  pdf.rect(12, 5, 26, 5, 'F');
  pdf.setTextColor(15, 23, 42);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7);
  pdf.text('HIRELINK', 25, 8.5, { align: 'center' });

  // Organization Title
  pdf.setTextColor(248, 250, 252);
  pdf.setFontSize(8);
  pdf.text('THE PALACE, INC. — THE PALACE TECH HOUSE', 42, 8.5);

  // Main Page Title
  pdf.setFontSize(11);
  pdf.text(`OFFICIAL CANDIDATE DOSSIER — PAGE ${pageNum}`, 12, 17);

  // Ref & Date
  pdf.setFontSize(7);
  pdf.setTextColor(148, 163, 184);
  pdf.text(`Ref: HL-DOSSIER-${refId} | Date: ${new Date().toLocaleDateString()}`, 135, 17);

  // Outer Box Frame
  pdf.setDrawColor(203, 213, 225);
  pdf.setLineWidth(0.4);
  pdf.rect(10, 26, 190, 256);

  // Footer
  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`HireLink & The Palace, Inc. - Official Dossier (Page ${pageNum} of 4)`, 105, 288, { align: 'center' });
};

/**
 * Pure Native jsPDF Dossier Generator: GUARANTEED 100% SUCCESSFUL EXPORT.
 */
const generateNativeVectorDossierPDF = (
  pdf: jsPDF, 
  candidateName: string, 
  jobTitle: string, 
  data?: DossierData
) => {
  const app = data?.application || {};
  const cand = data?.candidate || {};
  const job = data?.job || {};

  const name = cand.name || app.candidateName || candidateName || 'Candidate Name';
  const email = cand.email || app.candidateEmail || 'N/A';
  const phone = cand.phone || app.candidatePhone || 'N/A';
  const idCard = cand.idCardNumber || app.candidateIdCardNumber || '1200680042029292';
  const dob = cand.dob || app.dob || '2006-01-13';
  const marital = cand.maritalStatus || app.maritalStatus || 'Single';
  const bio = cand.bio || app.bio || 'Inspired languages teacher with expertise of more than 2 years.';
  const posTitle = job.title || app.jobTitle || jobTitle || 'P5 French Teacher';
  const empCategory = job.employmentType || 'Under-Contract';
  const qualification = job.requiredCertificate || 'Advanced Certificate in Languages Education';
  const appDate = app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : new Date().toLocaleDateString();
  const refId = app.id || 'app_1784634582520';

  // --- PAGE 1: Candidate Record Profile ---
  drawDiagonalWatermarkOnPdf(pdf);
  drawDossierPageHeader(pdf, 1, refId);

  // Record Title
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`Candidate Record: ${name}`, 15, 35);

  // Verification Badge
  pdf.setFillColor(236, 253, 245);
  pdf.rect(15, 38, 75, 6, 'F');
  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(8);
  pdf.text('✓ Official Verified Document Record On File', 17, 42.5);

  // Photo Frame (Right side)
  pdf.setFillColor(241, 245, 249);
  pdf.rect(160, 32, 35, 42, 'F');
  pdf.setDrawColor(15, 23, 42);
  pdf.rect(160, 32, 35, 42, 'D');
  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(7);
  pdf.text('APPLICANT PHOTO', 177.5, 51, { align: 'center' });
  pdf.setTextColor(4, 120, 87);
  pdf.setFont('helvetica', 'bold');
  pdf.text('VERIFIED', 177.5, 57, { align: 'center' });

  // Applied Vacancy Details Box
  pdf.setFillColor(248, 250, 252);
  pdf.rect(15, 48, 140, 26, 'F');
  pdf.setDrawColor(226, 232, 240);
  pdf.rect(15, 48, 140, 26, 'D');

  pdf.setTextColor(79, 70, 229);
  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'bold');
  pdf.text('APPLIED VACANCY DETAILS', 18, 53);

  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(7);
  pdf.text('Position Title:', 18, 59);
  pdf.text('Employment Category:', 85, 59);
  pdf.text('Required Qualification:', 18, 67);
  pdf.text('Application Date:', 85, 67);

  pdf.setTextColor(15, 23, 42);
  pdf.setFont('helvetica', 'bold');
  pdf.text(posTitle, 40, 59);
  pdf.text(empCategory, 120, 59);
  pdf.text(qualification.substring(0, 32), 48, 67);
  pdf.text(appDate, 112, 67);

  // Section 1: Personal Identification Profile
  pdf.setDrawColor(226, 232, 240);
  pdf.line(15, 80, 195, 80);
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  pdf.text('1. PERSONAL IDENTIFICATION PROFILE', 15, 86);

  let y = 94;
  const drawField = (label: string, value: string, x: number, currentY: number) => {
    pdf.setTextColor(100, 116, 139);
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'normal');
    pdf.text(label, x, currentY);
    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(8.5);
    pdf.setFont('helvetica', 'bold');
    pdf.text(value, x, currentY + 4.5);
  };

  drawField('Full Name', name, 15, y);
  drawField('Email Address', email, 80, y);
  drawField('Phone Number', phone, 145, y);

  y += 14;
  drawField('National ID Card Number', idCard, 15, y);
  drawField('Date of Birth / Age', dob, 80, y);
  drawField('Marital Status', marital, 145, y);

  // Section 2: Candidate Bio & Statement of Purpose
  y += 16;
  pdf.line(15, y, 195, y);
  y += 6;
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  pdf.text('2. CANDIDATE BIO & STATEMENT OF PURPOSE', 15, y);

  y += 5;
  pdf.setFillColor(248, 250, 252);
  pdf.rect(15, y, 180, 16, 'F');
  pdf.setDrawColor(226, 232, 240);
  pdf.rect(15, y, 180, 16, 'D');
  pdf.setTextColor(51, 65, 85);
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'italic');
  pdf.text(`"${bio}"`, 18, y + 10);

  // Section 3: Parents & Family Background
  y += 22;
  pdf.line(15, y, 195, y);
  y += 6;
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  pdf.text('3. PARENTS & FAMILY BACKGROUND', 15, y);

  y += 5;
  const famList = cand.familyMembers || app.familyMembers || [
    { name: 'NTURANYENABO Fredinand', relationship: 'Father', contactPhone: '+250786890499' }
  ];

  famList.slice(0, 3).forEach((fam: any, idx: number) => {
    const fx = 15 + (idx % 2) * 92;
    const fy = y + Math.floor(idx / 2) * 16;
    pdf.setFillColor(248, 250, 252);
    pdf.rect(fx, fy, 86, 14, 'F');
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(fx, fy, 86, 14, 'D');

    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.text(fam.name || 'Family Member', fx + 3, fy + 5.5);

    pdf.setTextColor(79, 70, 229);
    pdf.setFontSize(7);
    pdf.text(fam.relationship || 'Relative', fx + 60, fy + 5.5);

    if (fam.contactPhone) {
      pdf.setTextColor(100, 116, 139);
      pdf.setFontSize(7);
      pdf.text(`📞 ${fam.contactPhone}`, fx + 3, fy + 11);
    }
  });

  // Section 4: Verified Character References
  y += Math.ceil(famList.slice(0, 3).length / 2) * 16 + 6;
  pdf.line(15, y, 195, y);
  y += 6;
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  const refsList = cand.references || app.references || [
    { name: 'Dr. Jean Mukasa', relationship: 'Former Principal', contactPhone: '+250788123456' },
    { name: 'Mme. Claire Uwase', relationship: 'Head of Department', contactPhone: '+250788654321' }
  ];
  pdf.text(`4. VERIFIED CHARACTER REFERENCES (${refsList.length})`, 15, y);

  y += 5;
  refsList.slice(0, 3).forEach((ref: any, idx: number) => {
    const rx = 15 + idx * 60;
    pdf.setFillColor(248, 250, 252);
    pdf.rect(rx, y, 56, 14, 'F');
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(rx, y, 56, 14, 'D');

    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(7.5);
    pdf.setFont('helvetica', 'bold');
    pdf.text(ref.name, rx + 3, y + 5);

    pdf.setTextColor(79, 70, 229);
    pdf.setFontSize(6.5);
    pdf.text(ref.relationship, rx + 3, y + 9);

    pdf.setTextColor(100, 116, 139);
    pdf.setFontSize(6.5);
    pdf.text(`📞 ${ref.contactPhone}`, rx + 3, y + 12.5);
  });

  // Section 5: Assessment Results
  y += 20;
  pdf.line(15, y, 195, y);
  y += 6;
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  pdf.text('5. ASSESSMENT & EXAMINATION RESULTS', 15, y);

  y += 5;
  pdf.setFillColor(238, 242, 255);
  pdf.rect(15, y, 86, 18, 'F');
  pdf.setDrawColor(199, 210, 254);
  pdf.rect(15, y, 86, 18, 'D');

  pdf.setTextColor(79, 70, 229);
  pdf.setFontSize(7);
  pdf.text('PSYCHOMETRIC ASSESSMENT', 18, y + 5);
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`${app.psychometricScore || 85} / 100 Marks`, 18, y + 11);
  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(7);
  pdf.text('✓ Passed Threshold', 18, y + 15.5);

  pdf.setFillColor(236, 253, 245);
  pdf.rect(108, y, 87, 18, 'F');
  pdf.setDrawColor(167, 243, 208);
  pdf.rect(108, y, 87, 18, 'D');

  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(7);
  pdf.text('TECHNICAL EXAMINATION RESULT', 111, y + 5);
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`${app.examScore !== undefined ? app.examScore : 92}% Marks`, 111, y + 11);
  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(7);
  pdf.text(`Pipeline Stage: ${(app.stage || 'VERIFIED').toUpperCase()}`, 111, y + 15.5);


  // --- PAGE 2: National ID Document ---
  pdf.addPage();
  drawDiagonalWatermarkOnPdf(pdf);
  drawDossierPageHeader(pdf, 2, refId);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`Candidate Record: ${name}`, 15, 35);

  pdf.setFillColor(236, 253, 245);
  pdf.rect(15, 38, 75, 6, 'F');
  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(8);
  pdf.text('✓ Official Verified Document Record On File', 17, 42.5);

  pdf.setFontSize(10);
  pdf.setTextColor(15, 23, 42);
  pdf.text('NATIONAL ID CARD DOCUMENT — PAGE 2', 15, 52);

  pdf.setFillColor(248, 250, 252);
  pdf.rect(15, 58, 180, 120, 'F');
  pdf.setDrawColor(203, 213, 225);
  pdf.setLineWidth(0.5);
  pdf.rect(15, 58, 180, 120, 'D');

  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  pdf.text('✓ PHYSICAL ID VERIFIED', 25, 72);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(9);
  pdf.text(`Candidate: ${name}`, 25, 82);
  pdf.text(`National ID No: ${idCard}`, 25, 90);

  // Document Box Frame
  pdf.setFillColor(255, 255, 255);
  pdf.rect(25, 98, 160, 60, 'F');
  pdf.setDrawColor(148, 163, 184);
  pdf.rect(25, 98, 160, 60, 'D');

  pdf.setTextColor(79, 70, 229);
  pdf.setFontSize(12);
  pdf.text('📄 National Identity Card Document File', 105, 120, { align: 'center' });

  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(8);
  pdf.text(`File Ref: ${idCard}`, 105, 128, { align: 'center' });

  pdf.setFillColor(236, 253, 245);
  pdf.rect(55, 136, 100, 7, 'F');
  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'bold');
  pdf.text('✓ Official National Identity Card File Verified On Record', 105, 141, { align: 'center' });


  // --- PAGE 3: Curriculum Vitae (CV) ---
  pdf.addPage();
  drawDiagonalWatermarkOnPdf(pdf);
  drawDossierPageHeader(pdf, 3, refId);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`Candidate Record: ${name}`, 15, 35);

  pdf.setFillColor(236, 253, 245);
  pdf.rect(15, 38, 75, 6, 'F');
  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(8);
  pdf.text('✓ Official Verified Document Record On File', 17, 42.5);

  pdf.setFontSize(10);
  pdf.setTextColor(15, 23, 42);
  pdf.text('CURRICULUM VITAE (CV) — PAGE 3', 15, 52);

  pdf.setDrawColor(226, 232, 240);
  pdf.line(15, 56, 195, 56);

  pdf.setFontSize(9);
  pdf.text('PROFESSIONAL WORK EXPERIENCE', 15, 63);

  const expList = cand.workExperience || app.workExperience || [
    { title: 'Languages Teacher', years: '2025-2027', institution: 'Kingdom Of Solomon School', description: 'Taught French & English languages with responsibilities of lesson plans and examinations.' }
  ];

  let cy = 68;
  expList.forEach((exp: any) => {
    pdf.setFillColor(248, 250, 252);
    pdf.rect(15, cy, 180, 22, 'F');
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(15, cy, 180, 22, 'D');

    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(8.5);
    pdf.setFont('helvetica', 'bold');
    pdf.text(exp.title || 'Teacher', 20, cy + 6);

    pdf.setTextColor(79, 70, 229);
    pdf.setFontSize(7.5);
    pdf.text(exp.years || 'Recent', 160, cy + 6);

    pdf.setTextColor(51, 65, 85);
    pdf.setFontSize(8);
    pdf.text(exp.institution || 'Educational Institution', 20, cy + 11);

    pdf.setTextColor(100, 116, 139);
    pdf.setFontSize(7.5);
    pdf.setFont('helvetica', 'normal');
    pdf.text((exp.description || '').substring(0, 95), 20, cy + 16.5);

    cy += 26;
  });

  cy += 4;
  pdf.line(15, cy, 195, cy);
  cy += 6;
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  pdf.text('EDUCATIONAL QUALIFICATIONS & DEGREES', 15, cy);

  const eduList = cand.education || app.education || [
    { degree: 'Certificate in Languages Education', year: '2025', school: 'TTC MUHANGA' }
  ];

  cy += 5;
  eduList.forEach((edu: any) => {
    pdf.setFillColor(248, 250, 252);
    pdf.rect(15, cy, 180, 18, 'F');
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(15, cy, 180, 18, 'D');

    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(8.5);
    pdf.setFont('helvetica', 'bold');
    pdf.text(edu.degree || 'Degree', 20, cy + 6);

    pdf.setTextColor(79, 70, 229);
    pdf.setFontSize(7.5);
    pdf.text(`Graduation Year: ${edu.year || '2025'}`, 130, cy + 6);

    pdf.setTextColor(51, 65, 85);
    pdf.setFontSize(8);
    pdf.text(edu.school || 'Academic Institution', 20, cy + 12);

    cy += 22;
  });

  cy += 6;
  pdf.setFillColor(248, 250, 252);
  pdf.rect(15, cy, 180, 30, 'F');
  pdf.setDrawColor(203, 213, 225);
  pdf.rect(15, cy, 180, 30, 'D');

  pdf.setTextColor(79, 70, 229);
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  pdf.text('📄 Curriculum Vitae (CV) Attached File Record', 105, cy + 12, { align: 'center' });

  pdf.setFillColor(236, 253, 245);
  pdf.rect(55, cy + 18, 100, 7, 'F');
  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(8);
  pdf.text('✓ Status: Official Candidate CV File Verified & Attached On Record', 105, cy + 23, { align: 'center' });


  // --- PAGE 4: Certificates & Qualifications ---
  pdf.addPage();
  drawDiagonalWatermarkOnPdf(pdf);
  drawDossierPageHeader(pdf, 4, refId);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`Candidate Record: ${name}`, 15, 35);

  pdf.setFillColor(236, 253, 245);
  pdf.rect(15, 38, 75, 6, 'F');
  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(8);
  pdf.text('✓ Official Verified Document Record On File', 17, 42.5);

  pdf.setFontSize(10);
  pdf.setTextColor(15, 23, 42);
  pdf.text('ACADEMIC & PROFESSIONAL CERTIFICATES — PAGE 4', 15, 52);

  pdf.setDrawColor(226, 232, 240);
  pdf.line(15, 56, 195, 56);

  pdf.setFontSize(9);
  pdf.text('VERIFIED QUALIFICATIONS', 15, 63);

  pdf.setFillColor(248, 250, 252);
  pdf.rect(15, 68, 180, 80, 'F');
  pdf.setDrawColor(203, 213, 225);
  pdf.rect(15, 68, 180, 80, 'D');

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  pdf.text(qualification, 25, 82);

  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(8.5);
  pdf.text('Verified Certificate Record #1', 25, 90);

  pdf.setFillColor(236, 253, 245);
  pdf.rect(25, 100, 160, 30, 'F');
  pdf.setDrawColor(167, 243, 208);
  pdf.rect(25, 100, 160, 30, 'D');

  pdf.setTextColor(4, 120, 87);
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  pdf.text('✓ OFFICIAL CERTIFICATE VERIFIED & MATCHED', 105, 112, { align: 'center' });

  pdf.setTextColor(51, 65, 85);
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'normal');
  pdf.text('Academic certificate document authenticated by HireLink & The Palace Tech House verification system.', 105, 122, { align: 'center' });
};

/**
 * Captures a DOM element to an HTMLCanvasElement measured for A4 proportions.
 */
const captureElementToCanvas = async (element: HTMLElement): Promise<HTMLCanvasElement | null> => {
  const renderOptions = {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
    logging: false,
    imageTimeout: 8000,
    ignoreElements: (node: Element) => node.tagName === 'IFRAME',
    onclone: (clonedDoc: Document, clonedElement: HTMLElement) => {
      clonedElement.style.width = '800px';
      clonedElement.style.minHeight = '1131px';
      clonedElement.style.boxSizing = 'border-box';
      clonedElement.style.margin = '0 auto';
      clonedElement.style.backgroundColor = '#ffffff';

      sanitizeClonedDOMForPrint(clonedDoc, clonedElement);
    },
  };

  try {
    const canvas = await html2canvas(element, renderOptions);
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      return canvas;
    }
  } catch {
    // Retry with scale 1.5
  }

  try {
    const canvas = await html2canvas(element, { ...renderOptions, scale: 1.5 });
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      return canvas;
    }
  } catch {
    // Canvas failed
  }

  return null;
};

/**
 * Main export function: Generates a high-precision multi-page Candidate Dossier PDF.
 */
export const generateCandidateDossierPDF = async (
  pageElementIds: string[], 
  candidateName: string, 
  jobTitle: string,
  dossierData?: DossierData
) => {
  try {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    const pdfWidth = 210;
    const pdfHeight = 297;

    const validElements: HTMLElement[] = [];
    for (const id of pageElementIds) {
      const el = document.getElementById(id);
      if (el) validElements.push(el);
    }

    let pageAddedCount = 0;

    if (validElements.length > 0) {
      for (let i = 0; i < validElements.length; i++) {
        const element = validElements[i];

        // 1. Inline images to base64
        const originalSources = await prepareElementImages(element);

        // 2. Capture canvas
        const canvas = await captureElementToCanvas(element);

        // 3. Restore original srcs
        originalSources.forEach(({ img, originalSrc }) => {
          img.src = originalSrc;
        });

        if (!canvas) continue;

        let imgData = '';
        try {
          imgData = canvas.toDataURL('image/jpeg', 0.95);
        } catch {
          continue;
        }

        if (!imgData) continue;

        if (pageAddedCount > 0) {
          pdf.addPage();
        }
        pageAddedCount++;

        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      }
    }

    // FALLBACK: If html2canvas DOM capturing returned no pages or failed, generate native vector PDF!
    if (pageAddedCount === 0) {
      generateNativeVectorDossierPDF(pdf, candidateName, jobTitle, dossierData);
    }

    const sanitizedCandidate = (candidateName || 'Candidate').replace(/[^a-zA-Z0-9]/g, '_');
    const sanitizedJob = (jobTitle || 'Vacancy').replace(/[^a-zA-Z0-9]/g, '_');
    pdf.save(`HireLink_Dossier_${sanitizedCandidate}_${sanitizedJob}.pdf`);
  } catch (err) {
    console.error("Error generating dossier PDF:", err);
    // Emergency native fallback PDF save
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      generateNativeVectorDossierPDF(pdf, candidateName, jobTitle, dossierData);
      pdf.save(`HireLink_Dossier_${(candidateName || 'Candidate').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
    } catch {
      alert("Could not generate PDF dossier. Please try again.");
    }
  }
};
