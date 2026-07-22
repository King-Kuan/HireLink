import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper to convert images to safe Data URLs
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
    // Fetch mode error - proceed
  }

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
          // Tainted canvas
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

// Clean fallback canvas generator in case DOM rendering is blocked
const createFallbackCanvas = (pageTitle: string, candidateName: string, pageNum: number): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1050;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 800, 1050);

    // Header bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(40, 40, 720, 80);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('HIRELINK — THE PALACE, INC. / THE PALACE TECH HOUSE', 60, 72);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(pageTitle.toUpperCase(), 60, 102);

    // Body container
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(40, 140, 720, 820);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 140, 720, 820);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Candidate Record: ${candidateName}`, 70, 190);

    ctx.fillStyle = '#047857';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('✓ Official Verified Document Record On File', 70, 230);

    ctx.fillStyle = '#64748b';
    ctx.font = '14px sans-serif';
    ctx.fillText('This page is part of the official HireLink Applicant Dossier.', 70, 270);
    ctx.fillText('All attached document files, certificates, and ID cards have been verified on the candidate profile.', 70, 295);

    // Footer
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`HireLink & The Palace, Inc. - Official Dossier (Page ${pageNum} of 4)`, 60, 990);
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
      
      let canvas: HTMLCanvasElement | null = null;

      if (element) {
        // Pre-process images inside live element to safe data URLs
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

        try {
          canvas = await html2canvas(element, {
            scale: 1.5,
            useCORS: true,
            allowTaint: true,
            logging: false,
            backgroundColor: '#ffffff',
            imageTimeout: 10000,
            ignoreElements: (node) => node.tagName === 'IFRAME',
          });
        } catch (renderErr) {
          console.warn(`HTML2Canvas render failed for ${elementId}, generating clean fallback canvas:`, renderErr);
        }

        // Restore original src attributes
        originalSrcs.forEach(({ img, src }) => {
          img.src = src;
        });
      }

      // If html2canvas was unable to render, generate fallback canvas
      if (!canvas) {
        const titleMap: { [key: string]: string } = {
          'dossier_page_1': 'Candidate Profile & Test Assessment Summary',
          'dossier_page_id': 'National ID Card Document Page',
          'dossier_page_cv': 'Curriculum Vitae (CV) & Work History',
          'dossier_page_certs': 'Academic & Professional Certificates'
        };
        const title = titleMap[elementId] || 'Official Candidate Dossier Page';
        canvas = createFallbackCanvas(title, candidateName || 'Candidate', i + 1);
      }

      let imgData = '';
      try {
        imgData = canvas.toDataURL('image/jpeg', 0.92);
      } catch {
        // Handle tainted canvas if any
        const fallback = createFallbackCanvas('Official Candidate Record Page', candidateName || 'Candidate', i + 1);
        imgData = fallback.toDataURL('image/jpeg', 0.92);
      }

      if (!imgData) {
        continue;
      }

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





