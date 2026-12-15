/**
 * Real Word (.docx) and PDF downloads for the tailored resume.
 * Both files are built in the browser from the same blocks as the preview.
 * The libraries are loaded only when someone clicks a download button,
 * so they don't slow down the first page load.
 *
 * Both outputs use real, selectable text in a single column with standard
 * fonts, which is what ATS parsers read best.
 */
import { toBlocks, safeFileName, type ResumeBlock } from "./resumeBlocks.ts";

const ACCENT = "215F42"; // forest green used for section headings

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ─── Word ─────────────────────────────────────────────────────────────────── */
export async function downloadDocx(markdown: string, baseName: string) {
  const { Document, Packer, Paragraph, TextRun, BorderStyle, AlignmentType } = await import("docx");
  const blocks = toBlocks(markdown);

  const runsFor = (b: ResumeBlock, size: number, extra: { bold?: boolean; color?: string; allCaps?: boolean } = {}) =>
    b.runs.map((r) => new TextRun({
      text: r.text,
      bold: extra.bold ?? r.bold,
      italics: r.italic,
      size,
      color: extra.color,
      allCaps: extra.allCaps,
      font: "Calibri",
    }));

  const children = blocks.map((b) => {
    switch (b.type) {
      case "h1":
        return new Paragraph({
          children: runsFor(b, 36, { bold: true }),
          alignment: AlignmentType.LEFT,
          spacing: { after: 120 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: "17201B", space: 4 } },
        });
      case "h2":
        return new Paragraph({
          children: runsFor(b, 24, { bold: true, color: ACCENT, allCaps: true }),
          spacing: { before: 240, after: 80 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "D0D5D2", space: 2 } },
        });
      case "h3":
        return new Paragraph({ children: runsFor(b, 21, { bold: true }), spacing: { before: 140, after: 40 } });
      case "li":
        return new Paragraph({ children: runsFor(b, 21), bullet: { level: 0 }, spacing: { after: 40 } });
      default:
        return new Paragraph({ children: runsFor(b, 21), spacing: { after: 80 } });
    }
  });

  const doc = new Document({
    creator: "ATS Resumer",
    title: baseName,
    styles: { default: { document: { run: { font: "Calibri", size: 21 } } } },
    sections: [{
      properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } },
      children,
    }],
  });

  const blob = await Packer.toBlob(doc);
  saveBlob(blob, `${safeFileName(baseName)}_tailored.docx`);
}

/* ─── PDF ──────────────────────────────────────────────────────────────────── */

/**
 * jsPDF's built-in fonts only cover Latin-1. Swap common "smart" characters
 * for plain ones and drop anything else that would print as garbage.
 */
function pdfSafe(text: string): string {
  return text
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[–—−]/g, "-")
    .replace(/…/g, "...")
    .replace(/[•●▪]/g, "-")
    .replace(/₹/g, "Rs.")
    .replace(/[   ]/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "");
}

export async function downloadPdf(markdown: string, baseName: string) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 50;
  const maxW = pageW - margin * 2;
  let y = margin;

  const ensureSpace = (h: number) => {
    if (y + h > pageH - margin) {
      pdf.addPage();
      y = margin;
    }
  };

  /** Lay out mixed bold/italic runs word by word, wrapping at maxW. */
  const writeRuns = (b: ResumeBlock, size: number, x: number, lineH: number, forceBold = false) => {
    const width = maxW - (x - margin);
    const words: { text: string; style: string }[] = [];
    for (const r of b.runs) {
      const style = forceBold || r.bold ? (r.italic ? "bolditalic" : "bold") : r.italic ? "italic" : "normal";
      for (const part of pdfSafe(r.text).split(/(\s+)/)) {
        if (part) words.push({ text: part, style });
      }
    }
    pdf.setFontSize(size);
    let line: { text: string; style: string }[] = [];
    let lineW = 0;
    const flush = () => {
      // Drop trailing spaces before drawing the line.
      while (line.length && !line[line.length - 1].text.trim()) line.pop();
      ensureSpace(lineH);
      let cx = x;
      for (const w of line) {
        pdf.setFont("helvetica", w.style);
        pdf.text(w.text, cx, y + size * 0.8);
        cx += pdf.getTextWidth(w.text);
      }
      y += lineH;
      line = [];
      lineW = 0;
    };
    for (const w of words) {
      pdf.setFont("helvetica", w.style);
      const ww = pdf.getTextWidth(w.text);
      const isSpace = !w.text.trim();
      if (isSpace && line.length === 0) continue;
      if (!isSpace && lineW + ww > width && line.length) flush();
      line.push(w);
      lineW += ww;
    }
    if (line.length) flush();
  };

  for (const b of toBlocks(markdown)) {
    switch (b.type) {
      case "h1":
        ensureSpace(34);
        pdf.setTextColor(23, 32, 27);
        writeRuns(b, 18, margin, 22, true);
        pdf.setDrawColor(23, 32, 27);
        pdf.setLineWidth(0.8);
        pdf.line(margin, y + 2, pageW - margin, y + 2);
        y += 12;
        break;
      case "h2":
        y += 10;
        ensureSpace(30);
        pdf.setTextColor(33, 95, 66);
        writeRuns({ ...b, runs: b.runs.map((r) => ({ ...r, text: r.text.toUpperCase() })) }, 11, margin, 15, true);
        pdf.setDrawColor(208, 213, 210);
        pdf.setLineWidth(0.5);
        pdf.line(margin, y + 1, pageW - margin, y + 1);
        y += 7;
        pdf.setTextColor(30, 41, 59);
        break;
      case "h3":
        y += 4;
        pdf.setTextColor(23, 32, 27);
        writeRuns(b, 10.5, margin, 14, true);
        pdf.setTextColor(30, 41, 59);
        y += 1;
        break;
      case "li": {
        pdf.setTextColor(30, 41, 59);
        ensureSpace(14);
        pdf.setFillColor(33, 95, 66);
        pdf.circle(margin + 5, y + 5.5, 1.6, "F");
        writeRuns(b, 10, margin + 16, 14);
        y += 2;
        break;
      }
      default:
        pdf.setTextColor(30, 41, 59);
        writeRuns(b, 10, margin, 14);
        y += 4;
    }
  }

  pdf.setProperties({ title: baseName, creator: "ATS Resumer" });
  saveBlob(pdf.output("blob"), `${safeFileName(baseName)}_tailored.pdf`);
}
