import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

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

      // Convert images inside element to data URLs if possible to prevent CORS canvas taint
      const images = element.querySelectorAll('img');
      await Promise.all(
        Array.from(images).map(async (img) => {
          if (img.src && !img.src.startsWith('data:')) {
            try {
              const res = await fetch(img.src, { mode: 'cors' });
              if (res.ok) {
                const blob = await res.blob();
                const dataUrl = await new Promise<string>((resolve) => {
                  const reader = new FileReader();
                  reader.onloadend = () => resolve(reader.result as string);
                  reader.readAsDataURL(blob);
                });
                img.src = dataUrl;
              }
            } catch (e) {
              // Ignore inline conversion if cross-origin fails, html2canvas will attempt fallback
            }
          }
        })
      );

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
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

