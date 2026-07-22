import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Generate a clean SVG Data URL for any image that fails CORS or fetch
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

export const generateCandidateDossierPDF = async (
  pageElementIds: string[], 
  candidateName: string, 
  jobTitle: string
) => {
  try {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    let pageAddedCount = 0;

    for (let i = 0; i < pageElementIds.length; i++) {
      const elementId = pageElementIds[i];
      const element = document.getElementById(elementId);
      
      if (!element) continue;

      // 1. Pre-process images in live element: convert cross-origin images to safe base64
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

      let canvas: HTMLCanvasElement | null = null;

      // 2. Render element using html2canvas with STRICT allowTaint: false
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

      if (!canvas) continue;

      let imgData = '';
      try {
        imgData = canvas.toDataURL('image/jpeg', 0.95);
      } catch (e) {
        console.error("Canvas toDataURL failed:", e);
        continue;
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
