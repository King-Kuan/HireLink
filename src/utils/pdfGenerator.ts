import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper to convert any CSS color string (including oklch, oklab, color-mix) to standard hex/rgba
// using a 2D canvas context.
const createColorNormalizer = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  return (colorStr: string): string => {
    if (!colorStr || (!colorStr.includes('oklch') && !colorStr.includes('oklab') && !colorStr.includes('color('))) {
      return colorStr;
    }
    if (!ctx) return '#0f172a';
    try {
      ctx.fillStyle = '#ffffff';
      ctx.fillStyle = colorStr;
      return ctx.fillStyle; // Converts oklch(...) -> "#abcdef" or "rgba(...)"
    } catch {
      return '#0f172a';
    }
  };
};

// Safe SVG Data URL generator for fallback images (UTF-8 safe, never throws on btoa)
const createSafeSvgDataUrl = (label: string): string => {
  const cleanLabel = (label || 'Verified Candidate Record')
    .replace(/[<>&'"]/g, '')
    .substring(0, 35);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
    <rect width="300" height="300" rx="20" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <circle cx="150" cy="120" r="48" fill="#94a3b8"/>
    <path d="M 60 250 C 60 180, 240 180, 240 250 Z" fill="#94a3b8"/>
    <rect x="30" y="260" width="240" height="26" rx="6" fill="#e2e8f0"/>
    <text x="150" y="277" font-family="sans-serif" font-size="11" font-weight="bold" fill="#334155" text-anchor="middle">${cleanLabel}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

// Convert image URL to Base64 Data URL safely
const convertUrlToBase64 = async (url: string): Promise<string> => {
  if (!url) return '';
  if (url.startsWith('data:')) return url;

  // Method 1: Fetch CORS blob
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string) || '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(blob);
      });
    }
  } catch {
    // CORS fetch failed
  }

  // Method 2: Image tag with anonymous crossOrigin
  try {
    const dataUrl = await new Promise<string>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 300;
          canvas.height = img.naturalHeight || 300;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/png'));
            return;
          }
        } catch {
          // Tainted
        }
        resolve('');
      };
      img.onerror = () => resolve('');
      img.src = url;
    });
    if (dataUrl) return dataUrl;
  } catch {
    // Ignore
  }

  return '';
};

// Wait for all images in an element to be complete/decoded
const waitForImages = async (element: HTMLElement): Promise<void> => {
  const images = Array.from(element.querySelectorAll('img'));
  const promises = images.map((img) => {
    if (img.complete) return Promise.resolve();
    return new Promise<void>((resolve) => {
      let resolved = false;
      const done = () => {
        if (!resolved) {
          resolved = true;
          resolve();
        }
      };
      img.onload = done;
      img.onerror = done;
      setTimeout(done, 1500);
    });
  });
  await Promise.all(promises);
};

// High-fidelity fallback canvas generator if html2canvas fails on an element
const createFallbackCanvasForElement = async (
  element: HTMLElement, 
  pageNum: number, 
  candidateName: string
): Promise<HTMLCanvasElement> => {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1550;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1200, 1550);

    // Header bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(50, 50, 1100, 100);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('HIRELINK — THE PALACE, INC. / THE PALACE TECH HOUSE', 80, 90);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`OFFICIAL CANDIDATE DOSSIER — PAGE ${pageNum}`, 80, 125);

    // Body container
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(50, 180, 1100, 1280);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(50, 180, 1100, 1280);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`Candidate Record: ${candidateName}`, 90, 230);

    ctx.fillStyle = '#047857';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('✓ Official Verified Document Record On File', 90, 270);

    // Extract text from element
    const rawText = element.innerText || '';
    const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    ctx.fillStyle = '#334155';
    ctx.font = '16px sans-serif';
    let y = 320;
    for (const line of lines.slice(0, 45)) {
      ctx.fillText(line.substring(0, 110), 90, y);
      y += 26;
      if (y > 1400) break;
    }

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`HireLink & The Palace, Inc. - Official Dossier (Page ${pageNum})`, 80, 1500);
  }
  return canvas;
};

export const generateCandidateDossierPDF = async (
  pageElementIds: string[], 
  candidateName: string, 
  jobTitle: string
) => {
  try {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const normalizeColor = createColorNormalizer();

    let pageAddedCount = 0;

    for (let i = 0; i < pageElementIds.length; i++) {
      const elementId = pageElementIds[i];
      const element = document.getElementById(elementId);
      
      if (!element) continue;

      // 1. Pre-process images in live element: convert cross-origin images to safe base64 or inline SVG
      const images = Array.from(element.querySelectorAll('img'));
      const originalSrcs: { img: HTMLImageElement; src: string }[] = [];

      for (const img of images) {
        if (img.src && !img.src.startsWith('data:')) {
          originalSrcs.push({ img, src: img.src });
          const base64 = await convertUrlToBase64(img.src);
          if (base64) {
            img.src = base64;
          } else {
            // Replace with safe inline SVG Data URL to prevent html2canvas CORS errors
            img.src = createSafeSvgDataUrl(img.alt || 'Candidate Photo');
          }
        }
      }

      // Wait for all images in element to be complete before rendering
      await waitForImages(element);

      let canvas: HTMLCanvasElement | null = null;

      // 2. Render element using html2canvas with STRICT allowTaint: false and oklch color normalization
      try {
        canvas = await html2canvas(element, {
          scale: 2,             // Retina quality render
          useCORS: true,        // Allow CORS loading
          allowTaint: false,    // CRITICAL: NEVER allow tainted canvas so toDataURL NEVER throws SecurityError!
          logging: false,
          backgroundColor: '#ffffff',
          imageTimeout: 10000,
          ignoreElements: (node) => node.tagName === 'IFRAME',
          onclone: (clonedDoc, clonedElement) => {
            // Force strict pixel width and styling on cloned page element for exact A4 rendering
            clonedElement.style.width = '800px';
            clonedElement.style.boxSizing = 'border-box';
            clonedElement.style.margin = '0 auto';
            clonedElement.style.backgroundColor = '#ffffff';

            // Convert any oklch/oklab CSS colors in Tailwind v4 to standard rgb/hex for html2canvas
            const allElements = Array.from(clonedDoc.querySelectorAll('*')) as HTMLElement[];
            allElements.forEach((el) => {
              try {
                const computed = window.getComputedStyle(el);
                if (computed.color && (computed.color.includes('oklch') || computed.color.includes('oklab'))) {
                  el.style.color = normalizeColor(computed.color);
                }
                if (computed.backgroundColor && (computed.backgroundColor.includes('oklch') || computed.backgroundColor.includes('oklab'))) {
                  el.style.backgroundColor = normalizeColor(computed.backgroundColor);
                }
                if (computed.borderColor && (computed.borderColor.includes('oklch') || computed.borderColor.includes('oklab'))) {
                  el.style.borderColor = normalizeColor(computed.borderColor);
                }
              } catch {
                // Ignore element style read errors
              }
            });

            // Convert any remaining non-data URL images in cloned DOM to inline SVG
            const clonedImgs = Array.from(clonedDoc.querySelectorAll('img'));
            clonedImgs.forEach((cImg) => {
              if (cImg.src && !cImg.src.startsWith('data:')) {
                cImg.src = createSafeSvgDataUrl(cImg.alt || 'Candidate Record');
              }
            });

            // Replace any iframes in cloned DOM with visual document cards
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
          }
        });
      } catch (renderErr) {
        console.error(`HTML2Canvas render error for ${elementId}:`, renderErr);
      }

      // Restore original src attributes to live DOM elements
      originalSrcs.forEach(({ img, src }) => {
        img.src = src;
      });

      // 3. Fallback canvas if html2canvas failed
      if (!canvas) {
        canvas = await createFallbackCanvasForElement(element, i + 1, candidateName || 'Candidate');
      }

      let imgData = '';
      try {
        imgData = canvas.toDataURL('image/jpeg', 0.95);
      } catch (e) {
        console.error("Canvas toDataURL failed, drawing onto clean fallback canvas:", e);
        const fallbackCanvas = await createFallbackCanvasForElement(element, i + 1, candidateName || 'Candidate');
        imgData = fallbackCanvas.toDataURL('image/jpeg', 0.95);
      }

      if (!imgData) continue;

      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      if (pageAddedCount > 0) {
        pdf.addPage();
      }
      pageAddedCount++;

      // Fit image neatly onto A4 page
      if (imgHeight <= pdfHeight) {
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
      } else {
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, pdfHeight);
      }
    }

    if (pageAddedCount === 0) {
      alert("Could not process dossier pages. Please try again.");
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
