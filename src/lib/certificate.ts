export async function downloadCertificate(opts: { studentName: string; levelNumber: number; levelName: string; color: string; courses: string[]; evidence?: string[] }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight();
  doc.setDrawColor(opts.color); doc.setLineWidth(14); doc.rect(20, 20, w - 40, h - 40);
  doc.setLineWidth(2); doc.rect(42, 42, w - 84, h - 84);
  doc.setTextColor("#1f3b30"); doc.setFont("times", "bold"); doc.setFontSize(40);
  doc.text("Certificate of Curiosity", w / 2, 140, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(16); doc.text("This certifies that", w / 2, 200, { align: "center" });
  doc.setFont("times", "bolditalic"); doc.setFontSize(34); doc.text(opts.studentName, w / 2, 250, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(16);
  doc.text(`has completed Level ${opts.levelNumber}`, w / 2, 300, { align: "center" });
  doc.setTextColor(opts.color); doc.setFont("helvetica", "bold"); doc.setFontSize(26);
  doc.text(opts.levelName, w / 2, 340, { align: "center" });
  doc.setTextColor("#555555"); doc.setFont("helvetica", "normal"); doc.setFontSize(13);
  doc.text(opts.courses.join("  ·  "), w / 2, 380, { align: "center" });
  doc.text(`QuestionsCamp · ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, w / 2, h - 80, { align: "center" });
  if(opts.evidence?.length){doc.addPage();doc.setTextColor(opts.color);doc.setFontSize(22);doc.text("Teacher-validated learning evidence",40,60);doc.setFontSize(12);doc.setTextColor(opts.color);let y=90;for(const item of opts.evidence){const lines=doc.splitTextToSize(item,w-80);if(y+lines.length*16>h-50){doc.addPage();y=50;}doc.text(lines,40,y);y+=lines.length*16+15;}}
  doc.save(`certificate-level-${opts.levelNumber}.pdf`);
}
