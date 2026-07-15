import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const MARGIN = 14;
const HEAD_FILL = [30, 41, 59];

export function createReportDoc({ title, filterLines = [] }) {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.setTextColor(0);
  doc.text(`IMTSecure — ${title}`, MARGIN, 18);

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated ${new Date().toLocaleString()}`, MARGIN, 25);

  let y = 25;
  for (const line of filterLines) {
    y += 5;
    doc.text(line, MARGIN, y);
  }

  doc.setTextColor(0);
  doc.cursorY = y + 8;
  return doc;
}

export function addReportSection(doc, title) {
  if (doc.cursorY > doc.internal.pageSize.getHeight() - 30) {
    doc.addPage();
    doc.cursorY = 20;
  }
  doc.setFontSize(12);
  doc.setTextColor(0);
  doc.text(title, MARGIN, doc.cursorY);
  doc.cursorY += 5;
}

export function addReportTable(doc, { head, body }) {
  autoTable(doc, {
    startY: doc.cursorY,
    head: [head],
    body,
    margin: { left: MARGIN, right: MARGIN },
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: HEAD_FILL },
    theme: "striped",
  });
  doc.cursorY = doc.lastAutoTable.finalY + 10;
}

export function finalizeReportDoc(doc) {
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() - MARGIN,
      doc.internal.pageSize.getHeight() - 10,
      { align: "right" }
    );
  }
}
