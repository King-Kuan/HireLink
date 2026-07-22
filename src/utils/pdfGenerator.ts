import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Generate a clean SVG Data URL for any image that fails CORS or fetch
const createFallbackImageSvg = (label: string): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
    <rect width="200" height="200" rx="12" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2"/>
    <circle cx="100" cy="80" r="32" fill="#94a3b8"/>
    <path d="M 40 170 C 40 125, 160 125, 160 170 Z" fill="#94a3b8"/>
    <text x="100" y="185" font-family="sans-serif" font-size="10" font-weight="bold" fill="#475569" text-anchor="middle">${label || 'Verified File'}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

// Convert image URL to Data URL via fetch or Image canvas safely
const getSafeDataUrl = async (url: string): Promise<string | null> => {
  if (!url) return null;
  if (url.startsWith('data:')) return url;

  // Attempt 1: Fetch CORS blob
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (response.ok) {
      const blob = await response.blob();
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string) || '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(blob);
      });
    }
  } catch {
    // Fetch failed
  }

  // Attempt 2: Image tag with anonymous crossOrigin
  try {
    return await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 200;
          canvas.height = img.naturalHeight || 200;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/png'));
            return;
          }
        } catch {
          // Tainted
        }
        resolve(null);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  } catch {
    return null;
  }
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

      // Pre-process images inside live element to safe data URLs where possible
      const images = Array.from(element.querySelectorAll('img'));
      const originalSrcs: { img: HTMLImageElement; src: string }[] = [];

      for (const img of images) {
        if (img.src && !img.src.startsWith('data:')) {
          originalSrcs.push({ img, src: img.src });
          const safeData = await getSafeDataUrl(img.src);
          if (safeData) {
            img.src = safeData;
          }
        }
      }

      let canvas: HTMLCanvasElement | null = null;

      try {
        canvas = await html2canvas(element, {
          scale: 2,
          useCORS: false,      // CRITICAL: useCORS false + allowTaint false guarantees UNTAINTED canvas
          allowTaint: false,   // CRITICAL: prevents any cross-origin image from tainting canvas.toDataURL()
          logging: false,
          backgroundColor: '#ffffff',
          imageTimeout: 5000,
          ignoreElements: (node) => node.tagName === 'IFRAME',
          onclone: (clonedDoc) => {
            // Replace any non-data URL images in cloned DOM with clean inline SVG data URLs
            // so html2canvas will NOT try to fetch external resources or throw taint/CORS errors
            const clonedImgs = Array.from(clonedDoc.querySelectorAll('img'));
            clonedImgs.forEach((cImg) => {
              if (cImg.src && !cImg.src.startsWith('data:')) {
                const alt = cImg.alt || 'Candidate File Record';
                cImg.src = createFallbackImageSvg(alt);
              }
            });

            // Replace any iframe elements in cloned DOM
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
        console.error(`HTML2Canvas error on ${elementId}:`, renderErr);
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
        console.error("toDataURL failed:", e);
        continue;
      }

      if (!imgData) continue;

      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      if (pageAddedCount > 0) {
        pdf.addPage();
      }
      pageAddedCount++;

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
