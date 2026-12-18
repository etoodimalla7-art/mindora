import { Directory, Filesystem } from "@capacitor/filesystem";
import { Preferences } from "@capacitor/preferences";
import { isCapacitorNative, resolveApiUrl } from "./apiBase";
import { isQuotaExceededError, notifyStorageQuotaExceeded, safePreferencesSet } from "./storageManager";

const OFFLINE_OUTBOX_KEY = "mindora_offline_outbox_v1";
const OFFLINE_PAPERS_INDEX_KEY = "mindora_offline_papers_v1";
const OFFLINE_DECKS_CACHE_KEY = "mindora_offline_decks_v1";
const OFFLINE_FAVORITES_KEY = "mindora_favorites_v1";
const OFFLINE_MISTAKES_KEY = "mindora_mistakes_v1";
const WEB_PDF_CACHE_NAME = "mindora-offline-pdfs-v1";

export interface FlashcardReviewMutation {
  id: string;
  type: "flashcard_review";
  deckId: string;
  cardId: string;
  quality: number;
  createdAt: number;
}

export interface SessionStatusMutation {
  id: string;
  type: "session_status";
  sessionId: string;
  status: string;
  notes?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  durationMinutes?: number;
  topic?: string;
  subject?: string;
  updatedAt?: string;
  createdAt: number;
}

export interface SessionCreateMutation {
  id: string;
  type: "session_create";
  tempSessionId: string;
  planId?: string;
  subject: string;
  topic: string;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  notes?: string;
  source?: "plan" | "manual" | "mistakes";
  updatedAt: string;
  createdAt: number;
}

export interface SessionDeleteMutation {
  id: string;
  type: "session_delete";
  sessionId: string;
  createdAt: number;
}

export interface PlanCreateMutation {
  id: string;
  type: "plan_create";
  tempPlanId: string;
  title: string;
  examName: string;
  examDate: string;
  subjects: string[];
  dailyMinutes: number;
  createdAt: number;
}

export interface PlanDeleteMutation {
  id: string;
  type: "plan_delete";
  planId: string;
  createdAt: number;
}

export interface FavoriteToggleMutation {
  id: string;
  type: "favorite_toggle";
  itemId: string;
  createdAt: number;
}

import type { BetaFeedbackDeviceInfo, BetaFeedbackType, MistakeEntry } from "../types/mindora";

export interface MockExamSubmitMutation {
  id: string;
  type: "mock_exam_submit";
  examId: string;
  answers: Record<string, string>;
  timeSpentSeconds: number;
  createdAt: number;
}

export interface FeedbackSubmitMutation {
  id: string;
  type: "feedback_submit";
  feedbackType: BetaFeedbackType;
  message: string;
  deviceInfo?: BetaFeedbackDeviceInfo;
  createdAt: number;
}

export interface MistakeReviewMutation {
  id: string;
  type: "mistake_review";
  mistakeId: string;
  selectedAnswer: string;
  isCorrect: boolean;
  createdAt: number;
}

export type OfflineMutation =
  | FlashcardReviewMutation
  | SessionStatusMutation
  | SessionCreateMutation
  | SessionDeleteMutation
  | PlanCreateMutation
  | PlanDeleteMutation
  | FavoriteToggleMutation
  | MockExamSubmitMutation
  | FeedbackSubmitMutation
  | MistakeReviewMutation;
export type OfflineMutationInput =
  | Omit<FlashcardReviewMutation, "id" | "createdAt">
  | Omit<SessionStatusMutation, "id" | "createdAt">
  | Omit<SessionCreateMutation, "id" | "createdAt">
  | Omit<SessionDeleteMutation, "id" | "createdAt">
  | Omit<PlanCreateMutation, "id" | "createdAt">
  | Omit<PlanDeleteMutation, "id" | "createdAt">
  | Omit<FavoriteToggleMutation, "id" | "createdAt">
  | Omit<MockExamSubmitMutation, "id" | "createdAt">
  | Omit<FeedbackSubmitMutation, "id" | "createdAt">
  | Omit<MistakeReviewMutation, "id" | "createdAt">;

export interface OfflinePaperEntry {
  paperId: string;
  fileName: string;
  localPath: string;
  sizeBytes: number;
  downloadedAt: string;
  sourceUrl: string;
}

async function prefGet(key: string): Promise<string | null> {
  try {
    const res = await Preferences.get({ key });
    if (res?.value !== null && res?.value !== undefined) return res.value;
  } catch {
    // Fallback
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function prefSet(key: string, value: string): Promise<void> {
  await safePreferencesSet(key, value, key);
}

export async function loadFavoritesLocal(): Promise<string[]> {
  try {
    const raw = await prefGet(OFFLINE_FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? Array.from(new Set(parsed.filter((x): x is string => typeof x === "string" && x.length > 0)))
      : [];
  } catch {
    return [];
  }
}

export async function saveFavoritesLocal(ids: string[]): Promise<void> {
  const unique = Array.from(
    new Set(ids.filter((x): x is string => typeof x === "string" && x.length > 0))
  );
  await prefSet(OFFLINE_FAVORITES_KEY, JSON.stringify(unique));
}

export async function getOfflineOutbox(): Promise<OfflineMutation[]> {
  try {
    const raw = await prefGet(OFFLINE_OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflineMutation(
  item: OfflineMutationInput
): Promise<void> {
  const queue = await getOfflineOutbox();
  const nextItem = {
    ...item,
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
  } as OfflineMutation;
  queue.push(nextItem);
  await prefSet(OFFLINE_OUTBOX_KEY, JSON.stringify(queue.slice(-200)));
}

export async function replaceOfflineOutbox(items: OfflineMutation[]): Promise<void> {
  await prefSet(OFFLINE_OUTBOX_KEY, JSON.stringify(items));
}

export function extractPendingPlannerIds(queue: OfflineMutation[]): {
  sessionIds: string[];
  planIds: string[];
} {
  const sessionIds = new Set<string>();
  const planIds = new Set<string>();
  for (const m of queue) {
    if (m.type === "session_status" || m.type === "session_delete") {
      sessionIds.add(m.sessionId);
    } else if (m.type === "session_create") {
      sessionIds.add(m.tempSessionId);
      if (m.planId) planIds.add(m.planId);
    } else if (m.type === "plan_create") {
      planIds.add(m.tempPlanId);
    } else if (m.type === "plan_delete") {
      planIds.add(m.planId);
    }
  }
  return {
    sessionIds: Array.from(sessionIds),
    planIds: Array.from(planIds),
  };
}

export async function saveOfflineDecksSnapshot(decks: unknown[]): Promise<void> {
  await prefSet(OFFLINE_DECKS_CACHE_KEY, JSON.stringify(decks));
}

export async function loadOfflineDecksSnapshot<T = unknown>(): Promise<T[] | null> {
  try {
    const raw = await prefGet(OFFLINE_DECKS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

export async function saveOfflineMistakes(mistakes: MistakeEntry[]): Promise<void> {
  await prefSet(OFFLINE_MISTAKES_KEY, JSON.stringify(mistakes));
}

export async function loadOfflineMistakes(): Promise<MistakeEntry[]> {
  try {
    const raw = await prefGet(OFFLINE_MISTAKES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MistakeEntry[]) : [];
  } catch {
    return [];
  }
}

export async function getOfflinePapersIndex(): Promise<Record<string, OfflinePaperEntry>> {
  try {
    const raw = await prefGet(OFFLINE_PAPERS_INDEX_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, OfflinePaperEntry>;
  } catch {
    return {};
  }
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

function base64ToUint8(base64: string): Uint8Array {
  const clean = base64.includes(",") ? base64.split(",")[1] : base64;
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generate a clean deterministic offline study PDF for catalog past papers when no binary URL exists,
 * or fetch the real PDF bytes from the server URL.
 */
export function buildSampleExamPdfBytes(title: string, subject: string, year: number, lines: string[]): Uint8Array {
  const safeAscii = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\x20-\x7e]/g, " ")
      .replace(/[()\\]/g, " ")
      .slice(0, 88);

  const bodyLines = [
    `MINDORA OFFICIAL PAST PAPER ARCHIVE`,
    `${safeAscii(title)} (${year})`,
    `Subject: ${safeAscii(subject)}`,
    `------------------------------------------------------------`,
    ...lines.slice(0, 28).map((l) => safeAscii(l)),
  ];

  const streamOps = [
    "BT",
    "/F1 12 Tf",
    "48 760 Td",
    "16 TL",
    ...bodyLines.map((l, idx) => (idx === 0 ? `(${l}) Tj` : `T* (${l}) Tj`)),
    "ET",
  ].join("\n");

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${streamOps.length} >> stream\n${streamOps}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];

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

export async function saveOfflineBinaryEntry(params: {
  paperId: string;
  fileName: string;
  bytes: Uint8Array;
  mimeType?: string;
  sourceUrl?: string;
}): Promise<OfflinePaperEntry> {
  const cleanName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const mime = (params.mimeType || "application/pdf").toLowerCase();
  const ext = mime.includes("png")
    ? "png"
    : mime.includes("jpeg") || mime.includes("jpg")
      ? "jpg"
      : mime.includes("text/plain")
        ? "txt"
        : "pdf";
  const localPath = cleanName.toLowerCase().endsWith(`.${ext}`)
    ? `mindora_pdfs/${params.paperId}_${cleanName}`
    : `mindora_pdfs/${params.paperId}_${cleanName}.${ext}`;

  try {
    if (isCapacitorNative()) {
      await Filesystem.mkdir({
        path: "mindora_pdfs",
        directory: Directory.Data,
        recursive: true,
      }).catch(() => {});
      await Filesystem.writeFile({
        path: localPath,
        data: uint8ToBase64(params.bytes),
        directory: Directory.Data,
        recursive: true,
      });
    } else if (typeof caches !== "undefined") {
      const cache = await caches.open(WEB_PDF_CACHE_NAME);
      const resp = new Response(
        params.bytes.buffer.slice(
          params.bytes.byteOffset,
          params.bytes.byteOffset + params.bytes.byteLength
        ) as ArrayBuffer,
        {
          headers: {
            "Content-Type": mime,
            "Content-Length": String(params.bytes.length),
          },
        }
      );
      await cache.put(`/${localPath}`, resp);
    }
  } catch (err) {
    if (isQuotaExceededError(err)) {
      notifyStorageQuotaExceeded("offline_pdf_write");
    }
    throw err;
  }

  const index = await getOfflinePapersIndex();
  const entry: OfflinePaperEntry = {
    paperId: params.paperId,
    fileName: cleanName,
    localPath,
    sizeBytes: params.bytes.length,
    downloadedAt: new Date().toISOString(),
    sourceUrl: params.sourceUrl || "",
  };
  index[params.paperId] = entry;
  await prefSet(OFFLINE_PAPERS_INDEX_KEY, JSON.stringify(index));
  return entry;
}

export async function downloadPdfForOffline(params: {
  paperId: string;
  fileName: string;
  url?: string;
  fallbackText?: { title: string; subject: string; year: number; lines: string[] };
}): Promise<OfflinePaperEntry> {
  let bytes: Uint8Array | null = null;
  const resolved = params.url ? resolveApiUrl(params.url) : "";
  if (resolved) {
    try {
      const resp = await fetch(resolved);
      if (resp.ok) {
        const ct = (resp.headers.get("content-type") || "").toLowerCase();
        if (ct.includes("pdf") || ct.includes("octet-stream")) {
          bytes = new Uint8Array(await resp.arrayBuffer());
        }
      }
    } catch {
      // Fallback to generated local study PDF if external host unreachable
    }
  }
  if (!bytes || bytes.length < 20) {
    const fb = params.fallbackText || {
      title: params.fileName,
      subject: "Revision",
      year: new Date().getFullYear(),
      lines: ["MINDORA Offline Study Document"],
    };
    bytes = buildSampleExamPdfBytes(fb.title, fb.subject, fb.year, fb.lines);
  }

  return saveOfflineBinaryEntry({
    paperId: params.paperId,
    fileName: params.fileName,
    bytes,
    mimeType: "application/pdf",
    sourceUrl: resolved,
  });
}

export async function removeOfflinePdf(paperId: string): Promise<void> {
  const index = await getOfflinePapersIndex();
  const entry = index[paperId];
  if (!entry) return;
  if (isCapacitorNative()) {
    await Filesystem.deleteFile({
      path: entry.localPath,
      directory: Directory.Data,
    }).catch(() => {});
  } else if (typeof caches !== "undefined") {
    const cache = await caches.open(WEB_PDF_CACHE_NAME);
    await cache.delete(`/${entry.localPath}`).catch(() => {});
  }
  delete index[paperId];
  await prefSet(OFFLINE_PAPERS_INDEX_KEY, JSON.stringify(index));
}

export async function readOfflinePdfBytes(paperId: string): Promise<Uint8Array | null> {
  const index = await getOfflinePapersIndex();
  const entry = index[paperId];
  if (!entry) return null;
  if (isCapacitorNative()) {
    try {
      const res = await Filesystem.readFile({
        path: entry.localPath,
        directory: Directory.Data,
      });
      if (typeof res.data === "string") {
        return base64ToUint8(res.data);
      }
      if (res.data instanceof Blob) {
        return new Uint8Array(await res.data.arrayBuffer());
      }
    } catch {
      return null;
    }
  } else if (typeof caches !== "undefined") {
    try {
      const cache = await caches.open(WEB_PDF_CACHE_NAME);
      const match = await cache.match(`/${entry.localPath}`);
      if (match) {
        return new Uint8Array(await match.arrayBuffer());
      }
    } catch {
      return null;
    }
  }
  return null;
}
