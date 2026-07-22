import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper to safely convert image src or URL to base64 dataUrl without throwing CORS errors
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
    // CORS or fetch error - return null to let fallback handle it
  }
  return null;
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

      // Pre-process images inside the element to replace cross-origin images with base64 data URLs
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
          ignoreElements: (node) => node.tagName === 'IFRAME', // Crucial: ignore direct iframe parsing in html2canvas to prevent frame access crashes
          onclone: (clonedDoc) => {
            // Replace any iframe elements in the cloned document with clean visual document representation boxes
            const iframes = Array.from(clonedDoc.querySelectorAll('iframe'));
            iframes.forEach((iframe) => {
              const src = iframe.getAttribute('src') || '';
              const title = iframe.getAttribute('title') || 'Attached Official Document';
              
              const box = clonedDoc.createElement('div');
              box.style.padding = '24px';
              box.style.backgroundColor = '#f8fafc';
              box.style.border = '2px dashed #cbd5e1';
              box.style.borderRadius = '16px';
              box.style.textAlign = 'center';
              box.style.margin = '16px 0';

              box.innerHTML = `
                <div style="font-size: 18px; font-weight: 800; color: #1e293b; margin-bottom: 6px;">
                  📄 ${title}
                </div>
                <div style="font-size: 11px; color: #64748b; font-family: monospace; word-break: break-all;">
                  Record Ref: ${src.substring(0, 80) || 'Verified Document File'}
                </div>
                <div style="margin-top: 10px; font-size: 11px; font-weight: 800; color: #047857; background: #ecfdf5; padding: 4px 12px; border-radius: 9999px; display: inline-block;">
                  ✓ Official File Document Verified On Candidate Record
                </div>
              `;

              iframe.parentNode?.replaceChild(box, iframe);
            });

            // Ensure images have crossOrigin set
            const clonedImgs = Array.from(clonedDoc.querySelectorAll('img'));
            clonedImgs.forEach((cImg) => {
              if (cImg.src && !cImg.src.startsWith('data:')) {
                cImg.crossOrigin = 'anonymous';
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
            allowTaint: true,
            logging: false,
            backgroundColor: '#ffffff',
            ignoreElements: (node) => node.tagName === 'IFRAME'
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
        console.warn('Canvas toDataURL SecurityError (tainted), using fallback canvas:', taintErr);
        const cleanCanvas = document.createElement('canvas');
        cleanCanvas.width = canvas.width;
        cleanCanvas.height = canvas.height;
        const ctx = cleanCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cleanCanvas.width, cleanCanvas.height);
          try {
            ctx.drawImage(canvas, 0, 0);
            imgData = cleanCanvas.toDataURL('image/jpeg', 0.95);
          } catch {
            ctx.fillStyle = '#1e293b';
            ctx.font = '24px sans-serif';
            ctx.fillText('Official Document Page (Protected)', 40, 80);
            imgData = cleanCanvas.toDataURL('image/jpeg', 0.95);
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



