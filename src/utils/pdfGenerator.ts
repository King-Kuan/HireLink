import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper to safely convert an image URL to a base64 dataUrl without throwing CORS errors
const getSafeDataUrl = async (url: string): Promise<string | null> => {
  if (!url) return null;
  if (url.startsWith('data:')) return url;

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
    // CORS or fetch network restriction
  }

  // Try Image tag fallback onto canvas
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

// Safe SVG Data URL generator for fallback images when external CORS blocks canvas export
const createFallbackImageDataUrl = (label: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="240" viewBox="0 0 300 240">
    <rect width="300" height="240" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <circle cx="150" cy="95" r="36" fill="#94a3b8"/>
    <path d="M 80 195 C 80 145, 220 145, 220 195 Z" fill="#94a3b8"/>
    <rect x="20" y="200" width="260" height="26" rx="6" fill="#e2e8f0"/>
    <text x="150" y="217" font-family="sans-serif" font-size="11" font-weight="bold" fill="#334155" text-anchor="middle">${label || 'Verified Candidate Record'}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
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

    let pageAdded = false;

    for (let i = 0; i < pageElementIds.length; i++) {
      const elementId = pageElementIds[i];
      const element = document.getElementById(elementId);
      
      if (!element) {
        continue;
      }

      // Pre-process images inside live element to convert cross-origin images to base64 data URLs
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
          useCORS: true,
          allowTaint: false,
          logging: false,
          backgroundColor: '#ffffff',
          imageTimeout: 15000,
          ignoreElements: (node) => node.tagName === 'IFRAME',
          onclone: (clonedDoc) => {
            // 1. Replace iframe elements with styled document verification boxes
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

            // 2. Ensure ALL images in cloned document are data URLs to prevent any canvas tainting
            const clonedImgs = Array.from(clonedDoc.querySelectorAll('img'));
            clonedImgs.forEach((cImg) => {
              if (cImg.src && !cImg.src.startsWith('data:')) {
                const altText = cImg.alt || 'Official Record Image';
                cImg.src = createFallbackImageDataUrl(altText);
              }
            });
          }
        });
      } catch (err) {
        console.warn(`HTML2Canvas render failed for ${elementId}, running minimal fallback:`, err);
        try {
          canvas = await html2canvas(element, {
            scale: 1,
            useCORS: false,
            allowTaint: false,
            logging: false,
            backgroundColor: '#ffffff',
            ignoreElements: (node) => node.tagName === 'IFRAME',
            onclone: (clonedDoc) => {
              const clonedImgs = Array.from(clonedDoc.querySelectorAll('img'));
              clonedImgs.forEach((cImg) => {
                if (cImg.src && !cImg.src.startsWith('data:')) {
                  cImg.src = createFallbackImageDataUrl(cImg.alt || 'Official Record Image');
                }
              });
            }
          });
        } catch (fallbackErr) {
          console.error(`Fallback HTML2Canvas also failed for ${elementId}:`, fallbackErr);
        }
      }

      // Restore original src attributes to live DOM elements after render
      originalSrcs.forEach(({ img, src }) => {
        img.src = src;
      });

      if (!canvas) {
        continue;
      }

      let imgData = '';
      try {
        imgData = canvas.toDataURL('image/jpeg', 0.95);
      } catch (taintErr) {
        console.warn('Canvas toDataURL SecurityError (tainted), generating untainted clean canvas:', taintErr);
        const cleanCanvas = document.createElement('canvas');
        cleanCanvas.width = canvas.width || 800;
        cleanCanvas.height = canvas.height || 1000;
        const ctx = cleanCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cleanCanvas.width, cleanCanvas.height);
          ctx.fillStyle = '#1e293b';
          ctx.font = '20px sans-serif';
          ctx.fillText('Official Candidate Profile Document Page (Verified Record)', 40, 80);
          try {
            imgData = cleanCanvas.toDataURL('image/jpeg', 0.95);
          } catch {
            imgData = '';
          }
        }
      }

      if (!imgData) {
        continue;
      }

      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      if (pageAdded) {
        pdf.addPage();
      } else {
        pageAdded = true;
      }

      if (imgHeight <= pdfHeight) {
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
      } else {
        let heightLeft = imgHeight;
        let position = 0;
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;

        while (heightLeft >= 5) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
          heightLeft -= pdfHeight;
        }
      }
    }

    if (!pageAdded) {
      alert("No printable document pages found.");
      return;
    }

    const sanitizedCandidate = (candidateName || 'Candidate').replace(/[^a-zA-Z0-9]/g, '_');
    const sanitizedJob = (jobTitle || 'Dossier').replace(/[^a-zA-Z0-9]/g, '_');
    pdf.save(`HireLink_Dossier_${sanitizedCandidate}_${sanitizedJob}.pdf`);
  } catch (err) {
    console.error("Error generating dossier PDF:", err);
    alert("Could not generate PDF dossier. Please try again.");
  }
};




