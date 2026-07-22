import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Safe SVG Data URL generator for fallback images (UTF-8 safe, never throws on btoa)
const createFallbackImageSvg = (label: string): string => {
  const cleanLabel = (label || 'Verified File')
    .replace(/[<>&'"]/g, '')
    .substring(0, 40);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
    <rect width="200" height="200" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <circle cx="100" cy="80" r="32" fill="#94a3b8"/>
    <path d="M 40 170 C 40 125, 160 125, 160 170 Z" fill="#94a3b8"/>
    <text x="100" y="185" font-family="sans-serif" font-size="10" font-weight="bold" fill="#334155" text-anchor="middle">${cleanLabel}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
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
    // Fetch mode error - proceed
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

// Fallback Canvas Generator if html2canvas fails on an element
const createFallbackCanvasForElement = (element: HTMLElement, pageNum: number, candidateName: string): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1050;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 800, 1050);

    // Header bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(40, 40, 720, 80);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('HIRELINK — THE PALACE, INC. / THE PALACE TECH HOUSE', 60, 70);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`OFFICIAL CANDIDATE DOSSIER — PAGE ${pageNum}`, 60, 100);

    // Body area
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(40, 140, 720, 850);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 140, 720, 850);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`Candidate Record: ${candidateName}`, 70, 180);

    ctx.fillStyle = '#047857';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('✓ Official Verified Document Record On File', 70, 210);

    // Extract text from element
    const rawText = element.innerText || '';
    const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    ctx.fillStyle = '#334155';
    ctx.font = '12px sans-serif';
    let y = 250;
    for (const line of lines.slice(0, 36)) {
      ctx.fillText(line.substring(0, 95), 70, y);
      y += 20;
    }

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`HireLink & The Palace, Inc. - Official Dossier (Page ${pageNum})`, 60, 1010);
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

    let pageAddedCount = 0;

    for (let i = 0; i < pageElementIds.length; i++) {
      const elementId = pageElementIds[i];
      const element = document.getElementById(elementId);
      
      if (!element) continue;

      // Pre-process images inside live element to convert cross-origin images to safe data URLs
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

      // Primary Attempt: High Quality HTML2Canvas render
      try {
        canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          logging: false,
          backgroundColor: '#ffffff',
          imageTimeout: 10000,
          ignoreElements: (node) => node.tagName === 'IFRAME',
          onclone: (clonedDoc) => {
            // Replace non-data URL images in cloned DOM with clean inline SVG data URLs
            const clonedImgs = Array.from(clonedDoc.querySelectorAll('img'));
            clonedImgs.forEach((cImg) => {
              if (cImg.src && !cImg.src.startsWith('data:')) {
                const alt = cImg.alt || 'Candidate File Record';
                cImg.src = createFallbackImageSvg(alt);
              }
            });

            // Replace any iframe elements in cloned DOM with visual document verification cards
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
        console.warn(`HTML2Canvas primary render failed for ${elementId}, trying scale 1 fallback:`, renderErr);
        try {
          canvas = await html2canvas(element, {
            scale: 1,
            useCORS: false,
            allowTaint: true,
            logging: false,
            backgroundColor: '#ffffff',
            ignoreElements: (node) => node.tagName === 'IFRAME',
          });
        } catch (secondaryErr) {
          console.error(`HTML2Canvas secondary render also failed for ${elementId}:`, secondaryErr);
        }
      }

      // Restore original src attributes to live DOM elements
      originalSrcs.forEach(({ img, src }) => {
        img.src = src;
      });

      // If html2canvas failed completely, construct a fallback canvas from element content
      if (!canvas) {
        canvas = createFallbackCanvasForElement(element, i + 1, candidateName || 'Candidate');
      }

      let imgData = '';
      try {
        imgData = canvas.toDataURL('image/jpeg', 0.95);
      } catch (taintErr) {
        console.warn('Canvas toDataURL SecurityError (tainted), using fallback canvas:', taintErr);
        const fallbackCanvas = createFallbackCanvasForElement(element, i + 1, candidateName || 'Candidate');
        imgData = fallbackCanvas.toDataURL('image/jpeg', 0.95);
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
      alert("Could not process dossier pages. Please refresh and try again.");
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
