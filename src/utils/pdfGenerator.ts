import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const generateCandidateDossierPDF = async (elementId: string, candidateName: string, jobTitle: string) => {
  const input = document.getElementById(elementId);
  if (!input) {
    console.error("PDF element not found:", elementId);
    return;
  }

  try {
    const canvas = await html2canvas(input, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: '#ffffff'
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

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

    const sanitizedCandidate = candidateName.replace(/[^a-zA-Z0-9]/g, '_');
    const sanitizedJob = jobTitle.replace(/[^a-zA-Z0-9]/g, '_');
    pdf.save(`HireLink_Dossier_${sanitizedCandidate}_${sanitizedJob}.pdf`);
  } catch (err) {
    console.error("Error generating dossier PDF:", err);
    alert("Could not generate PDF dossier. Please try again.");
  }
};
