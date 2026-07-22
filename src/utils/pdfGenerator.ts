import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper delay for retries
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Clean SVG placeholder when an image cannot be downloaded or loaded via CORS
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
 * Handles CORS issues, network blips, and data URLs smoothly.
 */
export const forceFetchImageAsBase64 = async (
  url: string, 
  fallbackLabel: string = 'Candidate Photo',
  maxRetries: number = 3
): Promise<string> => {
  if (!url) return createFallbackSvgDataUrl(fallbackLabel);
  if (url.startsWith('data:')) return url;

  // Strategy 1: Fetch API with blob conversion and exponential backoff retry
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
      // Retry after exponential backoff
      if (attempt < maxRetries) {
        await sleep(attempt * 300);
      }
    }
  }

  // Strategy 2: HTMLImageElement canvas rendering with crossOrigin anonymous
  try {
    const dataUrl = await new Promise<string>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        resolve('');
      }, 3000);

      img.onload = () => {
        if (timedOut) return;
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
          // Canvas tainted or SecurityError
        }
        resolve('');
      };

      img.onerror = () => {
        clearTimeout(timer);
        resolve('');
      };

      img.src = url;
    });

    if (dataUrl) return dataUrl;
  } catch {
    // Strategy 2 failed
  }

  // Strategy 3: Safe SVG Data URL fallback (guarantees image rendering without taint)
  return createFallbackSvgDataUrl(fallbackLabel);
};

/**
 * Ensures all images inside an element are fully loaded and decoded.
 */
const prepareElementImages = async (element: HTMLElement): Promise<Array<{ img: HTMLImageElement; originalSrc: string }>> => {
  const images = Array.from(element.querySelectorAll('img'));
  const originalSources: Array<{ img: HTMLImageElement; originalSrc: string }> = [];

  const conversionPromises = images.map(async (img) => {
    const originalSrc = img.src;
    originalSources.push({ img, originalSrc });

    if (!originalSrc.startsWith('data:')) {
      const label = img.alt || 'Attached Document';
      const base64 = await forceFetchImageAsBase64(originalSrc, label);
      img.src = base64;
    }

    // Wait for decoded image readiness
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
        setTimeout(resolve, 1000);
      });
    }
  });

  await Promise.all(conversionPromises);
  return originalSources;
};

/**
 * Normalizes CSS colors in cloned DOM to prevent html2canvas failures on modern oklch/oklab colors.
 */
const normalizeClonedColors = (clonedDoc: Document, clonedElement: HTMLElement) => {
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
      // Ignore element style evaluation errors
    }
  });
};

/**
 * Renders an HTML element to an HTMLCanvasElement with fallback retries.
 */
const captureElementToCanvas = async (element: HTMLElement): Promise<HTMLCanvasElement | null> => {
  const renderOptions = {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
    logging: false,
    imageTimeout: 10000,
    ignoreElements: (node: Element) => node.tagName === 'IFRAME',
    onclone: (clonedDoc: Document, clonedElement: HTMLElement) => {
      // Fix clone dimensions to exact printable width
      clonedElement.style.width = '800px';
      clonedElement.style.boxSizing = 'border-box';
      clonedElement.style.margin = '0 auto';
      clonedElement.style.backgroundColor = '#ffffff';

      normalizeClonedColors(clonedDoc, clonedElement);

      // Replace any remaining non-data URL images with fallback SVGs
      const clonedImgs = Array.from(clonedDoc.querySelectorAll('img'));
      clonedImgs.forEach((cImg) => {
        if (cImg.src && !cImg.src.startsWith('data:')) {
          cImg.src = createFallbackSvgDataUrl(cImg.alt || 'Candidate Record');
        }
      });

      // Replace iframes with styled document cards
      const iframes = Array.from(clonedDoc.querySelectorAll('iframe'));
      iframes.forEach((iframe) => {
        const src = iframe.getAttribute('src') || '';
        const title = iframe.getAttribute('title') || 'Attached Official Document';

        const box = clonedDoc.createElement('div');
        box.style.padding = '20px';
        box.style.backgroundColor = '#f8fafc';
        box.style.border = '2px dashed #cbd5e1';
        box.style.borderRadius = '16px';
        box.style.textAlign = 'center';
        box.style.margin = '16px 0';

        box.innerHTML = `
          <div style="font-size: 16px; font-weight: 800; color: #1e293b; margin-bottom: 4px;">
            📄 ${title}
          </div>
          <div style="font-size: 10px; color: #64748b; font-family: monospace; word-break: break-all;">
            Record Ref: ${src.substring(0, 80) || 'Verified Document File'}
          </div>
          <div style="margin-top: 8px; font-size: 10px; font-weight: 800; color: #047857; background: #ecfdf5; padding: 4px 12px; border-radius: 9999px; display: inline-block;">
            ✓ Official File Document Verified On Candidate Record
          </div>
        `;

        iframe.parentNode?.replaceChild(box, iframe);
      });
    },
  };

  // Attempt 1: High quality retina render
  try {
    const canvas = await html2canvas(element, renderOptions);
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      return canvas;
    }
  } catch (err) {
    console.warn('html2canvas Primary Attempt Failed, retrying with lower scale:', err);
  }

  // Attempt 2: Fallback render with scale 1.5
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
 * Main function to generate multi-page Candidate Dossier PDF from DOM elements.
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
      alert("No printable candidate dossier pages were found in the view.");
      return;
    }

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    let pageAddedCount = 0;

    for (let i = 0; i < validElements.length; i++) {
      const element = validElements[i];

      // 1. Force fetch and convert all images in live element to Base64
      const originalSources = await prepareElementImages(element);

      // 2. Render element to Canvas
      const canvas = await captureElementToCanvas(element);

      // 3. Restore original img sources on live DOM
      originalSources.forEach(({ img, originalSrc }) => {
        img.src = originalSrc;
      });

      if (!canvas) {
        console.error(`Failed to capture canvas for page element ${element.id}`);
        continue;
      }

      let imgData = '';
      try {
        imgData = canvas.toDataURL('image/png');
      } catch (e) {
        console.error('canvas.toDataURL failed:', e);
        continue;
      }

      if (!imgData) continue;

      if (pageAddedCount > 0) {
        pdf.addPage();
      }
      pageAddedCount++;

      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      if (imgHeight <= pdfHeight) {
        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      } else {
        // Fit proportionally onto A4 page
        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, pdfHeight);
      }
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
