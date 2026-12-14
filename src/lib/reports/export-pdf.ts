import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface BuildWisePdfReportOptions {
  title: string;
  subtitle: string;
  projectName?: string;
  location?: string;
  sections: Array<{
    heading: string;
    rows: Array<[string, string]>;
  }>;
  table?: {
    head: string[];
    body: Array<Array<string | number>>;
  };
  assumptions?: string[];
  disclaimer?: string;
  fileName: string;
}

export function downloadBuildWisePdf(opts: BuildWisePdfReportOptions) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Header architectural band
  doc.setFillColor(16, 17, 20);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setFillColor(227, 38, 54);
  doc.rect(0, 32, 210, 2, 'F');

  // Geometric emblem mark
  doc.setDrawColor(227, 38, 54);
  doc.setLineWidth(0.9);
  doc.rect(14, 9, 12, 14);
  doc.setFillColor(227, 38, 54);
  doc.triangle(14, 23, 20, 9, 26, 23, 'S');
  doc.circle(20, 14, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('BUILDWISE AI', 30, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(180, 180, 188);
  doc.text('ENGINEERING SMARTER CONSTRUCTION  |  TECHNICAL REPORT', 30, 21);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text(`Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`, 196, 15, {
    align: 'right',
  });
  if (opts.projectName) {
    doc.text(`Project: ${opts.projectName}`, 196, 21, { align: 'right' });
  }

  let y = 44;
  doc.setTextColor(16, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(opts.title, 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 94, 102);
  doc.text(opts.subtitle, 14, y);
  y += 8;

  for (const sec of opts.sections) {
    autoTable(doc, {
      startY: y,
      head: [[sec.heading, 'Value']],
      body: sec.rows,
      theme: 'grid',
      headStyles: { fillColor: [25, 26, 30], textColor: [255, 255, 255], fontSize: 9 },
      bodyStyles: { fontSize: 8.5, textColor: [25, 26, 30] },
      alternateRowStyles: { fillColor: [246, 247, 249] },
      margin: { left: 14, right: 14 },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  }

  if (opts.table && opts.table.body.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [opts.table.head],
      body: opts.table.body,
      theme: 'striped',
      headStyles: { fillColor: [227, 38, 54], textColor: [255, 255, 255], fontSize: 9 },
      bodyStyles: { fontSize: 8.5, textColor: [25, 26, 30] },
      margin: { left: 14, right: 14 },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
  }

  if (opts.assumptions && opts.assumptions.length > 0) {
    if (y > 245) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(16, 17, 20);
    doc.text('Engineering Assumptions & Methodology Notes', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(65, 70, 78);
    for (const a of opts.assumptions) {
      const lines = doc.splitTextToSize(`• ${a}`, 182);
      doc.text(lines, 14, y);
      y += lines.length * 4.2 + 1;
    }
    y += 4;
  }

  // Mandatory Engineering Disclaimer box
  if (y > 255) {
    doc.addPage();
    y = 18;
  }
  const disclaimerText =
    opts.disclaimer ||
    'ENGINEERING DISCLAIMER: Output is generated for preliminary engineering estimation and planning only. All structural concrete mix proportions, reinforcement detailing, load-bearing designs, and site safety assessments must be validated through laboratory testing and approved by a licensed Civil/Structural Engineer.';
  const dLines = doc.splitTextToSize(disclaimerText, 176);
  const boxHeight = dLines.length * 4 + 8;
  doc.setFillColor(250, 240, 241);
  doc.setDrawColor(227, 38, 54);
  doc.rect(14, y, 182, boxHeight, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(148, 24, 36);
  doc.text(dLines, 17, y + 5.5);

  doc.save(opts.fileName.endsWith('.pdf') ? opts.fileName : `${opts.fileName}.pdf`);
}

export function downloadCsv(fileName: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csvContent = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName.endsWith('.csv') ? fileName : `${fileName}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
