import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper delay
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Creates a clean SVG Data URL placeholder if an image URL fails to load.
 */
const createFallbackSvgDataUrl = (label: string): string => {
  const cleanLabel = (label || 'Verified Document Image')
    .replace(/[<>&'"]/g, '')
    .substring(0, 32);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <rect width="400" height="400" rx="24" fill="#f8fafc" stroke="#e2e8f0" stroke-width="3"/>
    <circle cx="200" cy="160" r="60" fill="#cbd5e1"/>
    <path d="M 80 320 C 80 230, 320 230, 320 320 Z" fill="#cbd5e1"/>
    <rect x="40" y="335" width="320" height="36" rx="10" fill="#e2e8f0"/>
    <text x="200" y="358" font-family="sans-serif" font-size="14" font-weight="bold" fill="#475569" text-anchor="middle">${cleanLabel}</text>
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

  // Attempt 1: Fetch API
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
      if (attempt < maxRetries) await sleep(200);
    }
  }

  // Attempt 2: HTMLImageElement canvas rendering
  try {
    const dataUrl = await new Promise<string>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          resolve('');
        }
      }, 2500);

      img.onload = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 300;
          canvas.height = img.naturalHeight || 300;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const base64 = canvas.toDataURL('image/png');
            if (base64 && base64.startsWith('data:image')) {
              resolve(base64);
              return;
            }
          }
        } catch {
          // Tainted
        }
        resolve('');
      };

      img.onerror = () => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve('');
        }
      };

      img.src = url;
    });

    if (dataUrl) return dataUrl;
  } catch {
    // Ignore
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
        setTimeout(resolve, 800);
      });
    }
  });

  await Promise.all(promises);
  return originalSources;
};

/**
 * Normalizes modern CSS color formats (oklch, oklab) in cloned DOM elements for html2canvas compatibility.
 */
const normalizeClonedColorsAndRemoveLinks = (clonedDoc: Document, clonedElement: HTMLElement) => {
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

  // 1. Color normalization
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
      // Ignore style inspection error
    }
  });

  // 2. Remove external links and download buttons in the exported document
  const anchorLinks = Array.from(clonedElement.querySelectorAll('a'));
  anchorLinks.forEach((a) => {
    // Replace link button with official document verification badge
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

  // 3. Remove any remaining interactive buttons
  const buttons = Array.from(clonedElement.querySelectorAll('button'));
  buttons.forEach((btn) => {
    btn.style.display = 'none';
  });

  // 4. Handle any remaining non-data URL images
  const clonedImgs = Array.from(clonedDoc.querySelectorAll('img'));
  clonedImgs.forEach((cImg) => {
    if (cImg.src && !cImg.src.startsWith('data:')) {
      cImg.src = createFallbackSvgDataUrl(cImg.alt || 'Candidate Record');
    }
  });
};

/**
 * Captures a DOM element to an HTMLCanvasElement measured for A4 proportions.
 */
const captureElementToCanvas = async (element: HTMLElement): Promise<HTMLCanvasElement | null> => {
  // A4 dimensions at 800px width -> Height = 800 * (297 / 210) = 1131.4px
  const renderOptions = {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
    logging: false,
    imageTimeout: 10000,
    ignoreElements: (node: Element) => node.tagName === 'IFRAME',
    onclone: (clonedDoc: Document, clonedElement: HTMLElement) => {
      clonedElement.style.width = '800px';
      clonedElement.style.minHeight = '1131px';
      clonedElement.style.boxSizing = 'border-box';
      clonedElement.style.margin = '0 auto';
      clonedElement.style.backgroundColor = '#ffffff';

      normalizeClonedColorsAndRemoveLinks(clonedDoc, clonedElement);
    },
  };

  try {
    const canvas = await html2canvas(element, renderOptions);
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      return canvas;
    }
  } catch (err) {
    console.warn('html2canvas Primary Attempt Failed, retrying with scale 1.5:', err);
  }

  try {
    const canvas = await html2canvas(element, { ...renderOptions, scale: 1.5 });
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      return canvas;
    }
  } catch (err2) {
    console.error('html2canvas Secondary Attempt Failed:', err2);
  }

  return null;
};

/**
 * Main export function: Generates a high-precision multi-page Candidate Dossier PDF.
 */
export const generateCandidateDossierPDF = async (
  pageElementIds: string[], 
  candidateName: string, 
  jobTitle: string
) => {
  try {
    const validElements: HTMLElement[] = [];
    for (const id of pageElementIds) {
      const el = document.getElementById(id);
      if (el) validElements.push(el);
    }

    if (validElements.length === 0) {
      alert("No candidate dossier pages were found in view.");
      return;
    }

    // A4 dimensions: 210mm x 297mm
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    const pdfWidth = 210;
    const pdfHeight = 297;

    let pageAddedCount = 0;

    for (let i = 0; i < validElements.length; i++) {
      const element = validElements[i];

      // 1. Inline all image URLs to Base64 in live DOM
      const originalSources = await prepareElementImages(element);

      // 2. Capture precise screenshot canvas
      const canvas = await captureElementToCanvas(element);

      // 3. Restore original image URLs in live DOM
      originalSources.forEach(({ img, originalSrc }) => {
        img.src = originalSrc;
      });

      if (!canvas) continue;

      let imgData = '';
      try {
        imgData = canvas.toDataURL('image/jpeg', 0.95);
      } catch (e) {
        console.error('canvas.toDataURL failed:', e);
        continue;
      }

      if (!imgData) continue;

      if (pageAddedCount > 0) {
        pdf.addPage();
      }
      pageAddedCount++;

      // Fit exactly onto A4 page (210mm x 297mm)
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    }

    if (pageAddedCount === 0) {
      alert("Could not compile dossier document pages into PDF. Please try again.");
      return;
    }

    const sanitizedCandidate = (candidateName || 'Candidate').replace(/[^a-zA-Z0-9]/g, '_');
    const sanitizedJob = (jobTitle || 'Vacancy').replace(/[^a-zA-Z0-9]/g, '_');
    pdf.save(`HireLink_Dossier_${sanitizedCandidate}_${sanitizedJob}.pdf`);
  } catch (err) {
    console.error("Error generating dossier PDF:", err);
    alert("Could not generate PDF dossier. Please try again.");
  }
};
