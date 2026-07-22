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
        reader.onloadend = () => resolve(reader.result as string);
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

      let canvas: HTMLCanvasElement;
      try {
        canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          allowTaint: false, // Must be false to prevent canvas taint SecurityError
          logging: false,
          backgroundColor: '#ffffff',
          imageTimeout: 10000,
          onclone: (clonedDoc) => {
            // Replace any remaining non-data-URL images in the clone with clean fallback placeholders if needed
            const clonedImgs = clonedDoc.querySelectorAll('img');
            clonedImgs.forEach((cImg) => {
              if (cImg.src && !cImg.src.startsWith('data:')) {
                // If the cloned image still has an external URL that couldn't be loaded via CORS,
                // set crossOrigin attribute or handle gracefully
                cImg.crossOrigin = 'anonymous';
              }
            });
          }
        });
      } catch (err) {
        console.warn(`HTML2Canvas primary render failed for ${elementId}, retrying fallback:`, err);
        // Fallback with minimal scale
        canvas = await html2canvas(element, {
          scale: 1,
          useCORS: false,
          allowTaint: true,
          logging: false,
          backgroundColor: '#ffffff'
        });
      }

      // Restore original src attributes to live DOM elements after render
      originalSrcs.forEach(({ img, src }) => {
        img.src = src;
      });

      let imgData = '';
      try {
        imgData = canvas.toDataURL('image/jpeg', 0.95);
      } catch (taintErr) {
        console.warn('Canvas toDataURL SecurityError (tainted), using fallback canvas:', taintErr);
        // If canvas is tainted, draw canvas to a clean new canvas without tainted pixels or PNG fallback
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
            // If drawImage still fails, generate an error placeholder canvas for this page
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

    const sanitizedCandidate = candidateName.replace(/[^a-zA-Z0-9]/g, '_');
    const sanitizedJob = jobTitle.replace(/[^a-zA-Z0-9]/g, '_');
    pdf.save(`HireLink_Dossier_${sanitizedCandidate}_${sanitizedJob}.pdf`);
  } catch (err) {
    console.error("Error generating dossier PDF:", err);
    alert("Could not generate PDF dossier. Please try again.");
  }
};


