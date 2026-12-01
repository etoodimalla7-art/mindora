function sanitizeAscii(text: string): string {
  const normalized = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[«»“”]/g, '"')
    .replace(/[’']/g, "'")
    .replace(/—|–/g, "-");
  return normalized.replace(/[^\x20-\x7e]/g, " ");
}

function escapePdfString(text: string): string {
  return sanitizeAscii(text)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars = 84): string[] {
  const words = sanitizeAscii(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current = `${current} ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface LegalPdfSection {
  heading: string;
  body: string;
}

export function buildLegalPdfBytes(params: {
  title: string;
  updated: string;
  disclaimer: string;
  sections: ReadonlyArray<LegalPdfSection>;
}): Uint8Array {
  const allLines: Array<{ text: string; size: number }> = [
    { text: params.title, size: 16 },
    { text: params.updated, size: 10 },
    { text: `[!] ${params.disclaimer}`, size: 10 },
    { text: "", size: 10 },
  ];

  for (const sec of params.sections) {
    allLines.push({ text: sec.heading, size: 12 });
    for (const line of wrapText(sec.body, 82)) {
      allLines.push({ text: line, size: 10 });
    }
    allLines.push({ text: "", size: 8 });
  }

  const pageChunks: Array<Array<{ text: string; size: number }>> = [];
  let currentChunk: Array<{ text: string; size: number }> = [];
  let y = 740;
  for (const item of allLines) {
    const step = item.size + 6;
    if (y - step < 60 && currentChunk.length > 0) {
      pageChunks.push(currentChunk);
      currentChunk = [];
      y = 740;
    }
    currentChunk.push(item);
    y -= step;
  }
  if (currentChunk.length > 0) pageChunks.push(currentChunk);

  // Build objects: 1 Catalog, 2 Pages, 3 Font, then (Page + Content) pairs
  const objects: string[] = [];
  const pageObjNumbers: number[] = [];
  let nextObjNum = 4;

  const pagePairs = pageChunks.map((chunk) => {
    const pageNum = nextObjNum++;
    const contentNum = nextObjNum++;
    pageObjNumbers.push(pageNum);

    let stream = "BT\n";
    let cursorY = 748;
    for (const line of chunk) {
      if (line.text) {
        stream += `/F1 ${line.size} Tf 1 0 0 1 52 ${cursorY} Tm (${escapePdfString(line.text)}) Tj\n`;
      }
      cursorY -= line.size + 6;
    }
    stream += "ET\n";
    return { pageNum, contentNum, stream };
  });

  objects.push("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n");
  objects.push(
    `2 0 obj << /Type /Pages /Kids [${pageObjNumbers.map((n) => `${n} 0 R`).join(" ")}] /Count ${pageObjNumbers.length} >> endobj\n`
  );
  objects.push("3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n");

  for (const pair of pagePairs) {
    objects.push(
      `${pair.pageNum} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${pair.contentNum} 0 R /Resources << /Font << /F1 3 0 R >> >> >> endobj\n`
    );
    objects.push(
      `${pair.contentNum} 0 obj << /Length ${pair.stream.length} >> stream\n${pair.stream}endstream endobj\n`
    );
  }

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (const off of offsets.slice(1)) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}

export function downloadLegalPdf(params: {
  filename: string;
  title: string;
  updated: string;
  disclaimer: string;
  sections: ReadonlyArray<LegalPdfSection>;
}): void {
  const bytes = buildLegalPdfBytes(params);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = params.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
