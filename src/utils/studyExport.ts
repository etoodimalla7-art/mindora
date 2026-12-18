import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { FlashcardDeck, MistakeEntry } from "../types/mindora";
import { isCapacitorNative } from "./apiBase";
import { classifySm2Card } from "./sm2Stats";

export type StudyExportFormat = "pdf" | "txt";

export interface StudyExportResult {
  ok: boolean;
  canceled?: boolean;
  mode: "native_share" | "native_saved" | "web_download";
  fileName: string;
  localPath?: string;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

function sanitizeFilename(raw: string): string {
  return (
    raw
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 64) || "mindora_fiche"
  );
}

function toPdfAscii(line: string): string {
  return line
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[•·]/g, "-")
    .replace(/[→←]/g, "->")
    .replace(/[^\x20-\x7e]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapTextLine(text: string, maxChars = 84): string[] {
  const clean = text.replace(/\r/g, "");
  const paragraphs = clean.split("\n");
  const out: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trimEnd();
    if (!trimmed) {
      out.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      if (word.length > maxChars) {
        if (current) {
          out.push(current);
          current = "";
        }
        for (let i = 0; i < word.length; i += maxChars) {
          out.push(word.slice(i, i + maxChars));
        }
        continue;
      }
      const next = current ? `${current} ${word}` : word;
      if (next.length > maxChars) {
        out.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) out.push(current);
  }
  return out;
}

/**
 * Generates a valid multi-page A4 PDF (Helvetica) from plain lines, wrapping long lines cleanly.
 */
export function buildMultiPageStudyPdfBytes(title: string, rawLines: string[]): Uint8Array {
  const wrapped: string[] = [];
  for (const raw of rawLines) {
    wrapped.push(...wrapTextLine(raw, 84));
  }

  const linesPerPage = 46;
  const pages: string[][] = [];
  for (let i = 0; i < wrapped.length; i += linesPerPage) {
    pages.push(wrapped.slice(i, i + linesPerPage));
  }
  if (pages.length === 0) {
    pages.push([title]);
  }

  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // 3: Font (Helvetica)
  // For each page k (0..N-1): Page obj = 4 + k*2, Content obj = 5 + k*2
  const pageObjIds = pages.map((_, idx) => 4 + idx * 2);
  const objects: string[] = [];

  objects.push(`1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n`);
  objects.push(
    `2 0 obj << /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >> endobj\n`
  );
  objects.push(`3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n`);

  const totalPages = pages.length;
  pages.forEach((pageLines, idx) => {
    const pageObjId = 4 + idx * 2;
    const contentObjId = 5 + idx * 2;
    const footer = `MINDORA - ${toPdfAscii(title).slice(0, 48)} | Page ${idx + 1}/${totalPages}`;

    const ops = [
      "BT",
      "/F1 10.5 Tf",
      "44 792 Td",
      "14.5 TL",
      ...pageLines.map((line, lineIdx) => {
        const safe = toPdfAscii(line);
        return lineIdx === 0 ? `(${safe}) Tj` : `T* (${safe}) Tj`;
      }),
      "ET",
      "BT",
      "/F1 8.5 Tf",
      "44 28 Td",
      `(${footer}) Tj`,
      "ET",
    ].join("\n");

    objects.push(
      `${pageObjId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentObjId} 0 R /Resources << /Font << /F1 3 0 R >> >> >> endobj\n`
    );
    objects.push(
      `${contentObjId} 0 obj << /Length ${ops.length} >> stream\n${ops}\nendstream endobj\n`
    );
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}

async function deliverStudyExport(params: {
  baseFileName: string;
  title: string;
  shareText: string;
  format: StudyExportFormat;
  textContent: string;
  pdfLines: string[];
}): Promise<StudyExportResult> {
  const ext = params.format;
  const fileName = `${sanitizeFilename(params.baseFileName)}.${ext}`;
  const bytes =
    params.format === "pdf"
      ? buildMultiPageStudyPdfBytes(params.title, params.pdfLines)
      : new TextEncoder().encode(params.textContent);

  if (isCapacitorNative()) {
    const folder = "mindora_exports";
    const relPath = `${folder}/${fileName}`;
    await Filesystem.mkdir({
      path: folder,
      directory: Directory.Cache,
      recursive: true,
    }).catch(() => {});

    if (params.format === "txt") {
      await Filesystem.writeFile({
        path: relPath,
        data: params.textContent,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
        recursive: true,
      });
    } else {
      await Filesystem.writeFile({
        path: relPath,
        data: uint8ToBase64(bytes),
        directory: Directory.Cache,
        recursive: true,
      });
    }

    // Also persist an offline copy under Directory.Data so student never loses it even if cache clears
    await Filesystem.mkdir({
      path: folder,
      directory: Directory.Data,
      recursive: true,
    }).catch(() => {});
    await Filesystem.writeFile({
      path: relPath,
      data: params.format === "txt" ? params.textContent : uint8ToBase64(bytes),
      directory: Directory.Data,
      ...(params.format === "txt" ? { encoding: Encoding.UTF8 } : {}),
      recursive: true,
    }).catch(() => {});

    try {
      const uriRes = await Filesystem.getUri({
        path: relPath,
        directory: Directory.Cache,
      });
      await Share.share({
        title: params.title,
        text: params.shareText,
        url: uriRes.uri,
        dialogTitle: params.title,
      });
      return { ok: true, mode: "native_share", fileName, localPath: relPath };
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      if (msg.includes("cancel") || msg.includes("abort") || msg.includes("dismiss")) {
        return { ok: true, canceled: true, mode: "native_saved", fileName, localPath: relPath };
      }
      return { ok: true, mode: "native_saved", fileName, localPath: relPath };
    }
  }

  // Web / Desktop browser Blob download (works offline too)
  const mime =
    params.format === "pdf" ? "application/pdf" : "text/plain;charset=utf-8";
  const blobBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([blobBuffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { ok: true, mode: "web_download", fileName };
}

export async function exportFlashcardDeck(
  deck: FlashcardDeck,
  format: StudyExportFormat,
  isFr: boolean
): Promise<StudyExportResult> {
  const nowLabel = new Date().toISOString().slice(0, 16).replace("T", " ");
  const headerLines = [
    `MINDORA — ${isFr ? "FICHE DE RÉVISION (FLASHCARDS SM-2)" : "STUDY SHEET (SM-2 FLASHCARDS)"}`,
    `${isFr ? "Paquet" : "Deck"} : ${deck.title}`,
    `${isFr ? "Matière" : "Subject"} : ${deck.subject}`,
    `${isFr ? "Date d'export" : "Exported"} : ${nowLabel}`,
    `${isFr ? "Nombre de fiches" : "Card count"} : ${deck.cards.length}`,
    "=".repeat(64),
    "",
  ];

  const cardLines: string[] = [];
  deck.cards.forEach((card, idx) => {
    const tier = classifySm2Card(card);
    const tierText =
      tier === "mastered"
        ? isFr
          ? "Maîtrisée"
          : "Mastered"
        : tier === "in_progress"
          ? isFr
            ? "En cours"
            : "In Progress"
          : isFr
            ? "À revoir"
            : "Due";

    cardLines.push(
      `#${idx + 1} [${tierText} · ${card.intervalDays}j · EF ${card.easeFactor}]`
    );
    cardLines.push(`${isFr ? "Recto" : "Front"} : ${card.front}`);
    cardLines.push(`${isFr ? "Verso" : "Back"} : ${card.back}`);
    if (card.hint) {
      cardLines.push(`${isFr ? "Indice" : "Hint"} : ${card.hint}`);
    }
    cardLines.push("-".repeat(52));
  });

  const allLines = [...headerLines, ...cardLines];
  const dateStamp = new Date().toISOString().slice(0, 10);

  return deliverStudyExport({
    baseFileName: `mindora_deck_${deck.title}_${dateStamp}`,
    title: deck.title,
    shareText: isFr
      ? `Fiche de révision MINDORA : ${deck.title} (${deck.cards.length} fiches)`
      : `MINDORA Study Sheet: ${deck.title} (${deck.cards.length} cards)`,
    format,
    textContent: allLines.join("\n"),
    pdfLines: allLines,
  });
}

export async function exportMistakeNotebook(
  entries: MistakeEntry[],
  opts: { title?: string; filterSummary?: string },
  format: StudyExportFormat,
  isFr: boolean
): Promise<StudyExportResult> {
  const nowLabel = new Date().toISOString().slice(0, 16).replace("T", " ");
  const title =
    opts.title || (isFr ? "Carnet d'erreurs MINDORA" : "MINDORA Mistake Notebook");

  const headerLines = [
    `MINDORA — ${isFr ? "FICHE DE REMÉDIATION (CARNET D'ERREURS)" : "MISTAKE REMEDIATION SHEET"}`,
    `${isFr ? "Titre" : "Title"} : ${title}`,
    ...(opts.filterSummary
      ? [`${isFr ? "Sélection" : "Selection"} : ${opts.filterSummary}`]
      : []),
    `${isFr ? "Date d'export" : "Exported"} : ${nowLabel}`,
    `${isFr ? "Questions incluses" : "Questions included"} : ${entries.length}`,
    "=".repeat(64),
    "",
  ];

  const itemLines: string[] = [];
  entries.forEach((item, idx) => {
    const statusLabel =
      item.status === "mastered"
        ? isFr
          ? "Maîtrisée"
          : "Mastered"
        : isFr
          ? `À revoir (ratée ${item.errorCount}x)`
          : `Pending (missed ${item.errorCount}x)`;
    const sourceLabel =
      item.sourceType === "quiz"
        ? "Quiz IA"
        : isFr
          ? "Examen blanc"
          : "Mock Exam";

    itemLines.push(
      `#${idx + 1} [${item.subject} · ${item.topic} · ${sourceLabel} · ${statusLabel}]`
    );
    itemLines.push(`${isFr ? "Énoncé" : "Question"} : ${item.prompt}`);
    itemLines.push(
      `${isFr ? "Votre réponse" : "Your answer"} : ${
        item.userAnswer || (isFr ? "(Sans réponse)" : "(Unanswered)")
      }`
    );
    itemLines.push(`${isFr ? "Bonne réponse" : "Correct answer"} : ${item.correctAnswer}`);
    if (item.explanation) {
      itemLines.push(`${isFr ? "Explication" : "Explanation"} : ${item.explanation}`);
    }
    itemLines.push("-".repeat(52));
  });

  const allLines = [...headerLines, ...itemLines];
  const dateStamp = new Date().toISOString().slice(0, 10);

  return deliverStudyExport({
    baseFileName: `mindora_carnet_erreurs_${dateStamp}`,
    title,
    shareText: isFr
      ? `Carnet d'erreurs MINDORA (${entries.length} questions)`
      : `MINDORA Mistake Notebook (${entries.length} questions)`,
    format,
    textContent: allLines.join("\n"),
    pdfLines: allLines,
  });
}
