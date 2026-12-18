import { resolveApiUrl } from "./apiBase";
import { getAccessToken } from "./authStorage";
import {
  buildSampleExamPdfBytes,
  getOfflinePapersIndex,
  OfflinePaperEntry,
  removeOfflinePdf,
  saveOfflineBinaryEntry,
} from "./offlineStore";
import {
  isQuotaExceededError,
  MAX_OFFLINE_DOWNLOAD_BYTES,
  notifyStorageQuotaExceeded,
} from "./storageManager";

export type DownloadStatus = "idle" | "downloading" | "paused" | "error" | "completed";
export type DownloadKind = "past_paper" | "document";

export interface DownloadTaskState {
  id: string;
  kind: DownloadKind;
  title: string;
  fileName: string;
  status: DownloadStatus;
  receivedBytes: number;
  totalBytes: number | null;
  progressPercent: number;
  error: string | null;
  canResume: boolean;
  updatedAt: number;
}

export interface StartDownloadOptions {
  id: string;
  kind: DownloadKind;
  title: string;
  fileName: string;
  url?: string;
  expectedMimeType?: string;
  forceRedownload?: boolean;
  fallbackText?: { title: string; subject: string; year: number; lines: string[] };
}

interface InternalDownloadSession {
  options: StartDownloadOptions;
  controller: AbortController | null;
  chunks: Uint8Array[];
  receivedBytes: number;
  totalBytes: number | null;
  mimeType: string;
  manualAction: "pause" | "cancel" | null;
}

const SUPPORTED_MIMES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "text/plain",
  "application/octet-stream",
];

type TaskMapListener = (tasks: Record<string, DownloadTaskState>) => void;

const taskMap: Record<string, DownloadTaskState> = {};
const sessions = new Map<string, InternalDownloadSession>();
const listeners = new Set<TaskMapListener>();

function emitSnapshot(): void {
  const snapshot: Record<string, DownloadTaskState> = {};
  for (const [k, v] of Object.entries(taskMap)) {
    snapshot[k] = { ...v };
  }
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // Ignore subscriber errors
    }
  });
}

function setTaskState(id: string, patch: Partial<DownloadTaskState>): DownloadTaskState {
  const current: DownloadTaskState = taskMap[id] || {
    id,
    kind: "past_paper",
    title: id,
    fileName: `${id}.pdf`,
    status: "idle",
    receivedBytes: 0,
    totalBytes: null,
    progressPercent: 0,
    error: null,
    canResume: false,
    updatedAt: Date.now(),
  };
  const next: DownloadTaskState = {
    ...current,
    ...patch,
    updatedAt: Date.now(),
  };
  if (next.totalBytes && next.totalBytes > 0) {
    next.progressPercent = Math.min(100, Math.round((next.receivedBytes / next.totalBytes) * 100));
  } else if (next.status === "completed") {
    next.progressPercent = 100;
  }
  taskMap[id] = next;
  emitSnapshot();
  return next;
}

export function subscribeDownloadTasks(listener: TaskMapListener): () => void {
  listeners.add(listener);
  listener({ ...taskMap });
  return () => {
    listeners.delete(listener);
  };
}

export function getDownloadTasksSnapshot(): Record<string, DownloadTaskState> {
  return { ...taskMap };
}

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((acc, c) => acc + c.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function isSupportedDownloadMime(contentType: string, fallbackMime?: string): boolean {
  const ct = contentType.split(";")[0].trim().toLowerCase();
  if (!ct) return Boolean(fallbackMime);
  return SUPPORTED_MIMES.some((m) => ct === m || ct.startsWith("image/"));
}

function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
}

export async function startManagedDownload(
  options: StartDownloadOptions
): Promise<OfflinePaperEntry | null> {
  const { id, kind, title, fileName } = options;

  // Deduplication: if already saved locally and not forced, return existing entry immediately
  if (!options.forceRedownload) {
    const existingIdx = await getOfflinePapersIndex();
    const existing = existingIdx[id];
    if (existing && existing.sizeBytes > 0) {
      setTaskState(id, {
        id,
        kind,
        title,
        fileName,
        status: "completed",
        receivedBytes: existing.sizeBytes,
        totalBytes: existing.sizeBytes,
        progressPercent: 100,
        error: null,
        canResume: false,
      });
      return existing;
    }
  }

  // Prevent duplicate concurrent downloads for the same ID
  const prevSession = sessions.get(id);
  if (prevSession?.controller && taskMap[id]?.status === "downloading") {
    return null;
  }

  const canContinuePartial =
    Boolean(prevSession) &&
    prevSession!.chunks.length > 0 &&
    prevSession!.receivedBytes > 0 &&
    taskMap[id]?.status !== "completed";

  const controller = new AbortController();
  const session: InternalDownloadSession = canContinuePartial
    ? {
        ...prevSession!,
        options,
        controller,
        manualAction: null,
      }
    : {
        options,
        controller,
        chunks: [],
        receivedBytes: 0,
        totalBytes: null,
        mimeType: options.expectedMimeType || "application/pdf",
        manualAction: null,
      };
  sessions.set(id, session);

  setTaskState(id, {
    id,
    kind,
    title,
    fileName,
    status: "downloading",
    receivedBytes: session.receivedBytes,
    totalBytes: session.totalBytes,
    progressPercent:
      session.totalBytes && session.totalBytes > 0
        ? Math.round((session.receivedBytes / session.totalBytes) * 100)
        : 0,
    error: null,
    canResume: false,
  });

  const resolvedUrl = options.url ? resolveApiUrl(options.url) : "";

  try {
    if (resolvedUrl) {
      const headers = new Headers();
      const token = getAccessToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      if (session.receivedBytes > 0) {
        headers.set("Range", `bytes=${session.receivedBytes}-`);
      }

      const resp = await fetch(resolvedUrl, {
        method: "GET",
        headers,
        signal: controller.signal,
      });

      if (resp.status === 416) {
        // Range not satisfiable -> reset partial chunks and restart cleanly
        session.chunks = [];
        session.receivedBytes = 0;
        session.totalBytes = null;
        return await startManagedDownload({ ...options, forceRedownload: true });
      }

      if (!resp.ok) {
        throw new Error(
          resp.status === 404
            ? "Fichier introuvable sur le serveur."
            : resp.status === 403
              ? "Accès refusé à ce document."
              : `Erreur serveur (${resp.status}).`
        );
      }

      // If server ignored Range and returned 200 instead of 206, restart byte accumulation from 0
      if (resp.status === 200 && session.receivedBytes > 0) {
        session.chunks = [];
        session.receivedBytes = 0;
      }

      const ct = (resp.headers.get("content-type") || "").toLowerCase();
      if (!isSupportedDownloadMime(ct, options.expectedMimeType)) {
        throw new Error("Format de fichier non supporté pour le téléchargement hors-ligne.");
      }
      if (ct && !ct.includes("octet-stream")) {
        session.mimeType = ct.split(";")[0].trim();
      }

      const contentLengthHeader = Number(resp.headers.get("content-length") || 0);
      const contentRangeHeader = resp.headers.get("content-range") || "";
      const totalFromRangeMatch = /\/(\d+)$/.exec(contentRangeHeader);
      const totalBytes = totalFromRangeMatch
        ? Number(totalFromRangeMatch[1])
        : contentLengthHeader > 0
          ? session.receivedBytes + contentLengthHeader
          : null;

      if (totalBytes && totalBytes > MAX_OFFLINE_DOWNLOAD_BYTES) {
        throw new Error("Fichier trop volumineux (limite 25 Mo).");
      }

      session.totalBytes = totalBytes;
      setTaskState(id, {
        totalBytes,
        status: "downloading",
      });

      if (resp.body && typeof resp.body.getReader === "function") {
        const reader = resp.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0) {
            if (session.receivedBytes + value.byteLength > MAX_OFFLINE_DOWNLOAD_BYTES) {
              controller.abort();
              throw new Error("Fichier trop volumineux (limite 25 Mo).");
            }
            session.chunks.push(value);
            session.receivedBytes += value.byteLength;
            setTaskState(id, {
              receivedBytes: session.receivedBytes,
              totalBytes: session.totalBytes ?? session.receivedBytes,
            });
          }
        }
      } else {
        const arr = new Uint8Array(await resp.arrayBuffer());
        if (arr.byteLength > MAX_OFFLINE_DOWNLOAD_BYTES) {
          throw new Error("Fichier trop volumineux (limite 25 Mo).");
        }
        session.chunks = [arr];
        session.receivedBytes = arr.byteLength;
        session.totalBytes = arr.byteLength;
      }

      const bytes = concatChunks(session.chunks);
      if (bytes.byteLength < 10) {
        throw new Error("Le fichier téléchargé est vide ou corrompu.");
      }
      if (session.mimeType === "application/pdf" && !hasPdfMagicHeader(bytes)) {
        throw new Error("Contenu PDF invalide.");
      }

      const saved = await saveOfflineBinaryEntry({
        paperId: id,
        fileName,
        bytes,
        mimeType: session.mimeType,
        sourceUrl: resolvedUrl,
      });

      sessions.delete(id);
      setTaskState(id, {
        status: "completed",
        receivedBytes: saved.sizeBytes,
        totalBytes: saved.sizeBytes,
        progressPercent: 100,
        error: null,
        canResume: false,
      });
      return saved;
    }

    // Fallback when no remote URL exists for an offline-capable catalog summary
    const fb = options.fallbackText || {
      title,
      subject: "Study",
      year: new Date().getFullYear(),
      lines: [title],
    };
    const bytes = buildSampleExamPdfBytes(fb.title, fb.subject, fb.year, fb.lines);
    const saved = await saveOfflineBinaryEntry({
      paperId: id,
      fileName,
      bytes,
      mimeType: "application/pdf",
      sourceUrl: "",
    });
    sessions.delete(id);
    setTaskState(id, {
      status: "completed",
      receivedBytes: saved.sizeBytes,
      totalBytes: saved.sizeBytes,
      progressPercent: 100,
      error: null,
      canResume: false,
    });
    return saved;
  } catch (err) {
    const activeSession = sessions.get(id);
    const action = activeSession?.manualAction;

    if (action === "cancel") {
      sessions.delete(id);
      setTaskState(id, {
        status: "idle",
        receivedBytes: 0,
        totalBytes: null,
        progressPercent: 0,
        error: null,
        canResume: false,
      });
      return null;
    }

    if (action === "pause") {
      setTaskState(id, {
        status: "paused",
        receivedBytes: activeSession?.receivedBytes || 0,
        totalBytes: activeSession?.totalBytes ?? null,
        error: null,
        canResume: (activeSession?.receivedBytes || 0) > 0,
      });
      return null;
    }

    if (isQuotaExceededError(err)) {
      notifyStorageQuotaExceeded(`download:${id}`);
      sessions.delete(id);
      setTaskState(id, {
        status: "error",
        error: "Stockage local plein — videz le cache dans Paramètres → Stockage.",
        canResume: false,
      });
      throw err;
    }

    const msg =
      err instanceof Error && err.message
        ? err.message
        : "Échec du téléchargement (vérifiez votre connexion).";
    setTaskState(id, {
      status: "error",
      receivedBytes: activeSession?.receivedBytes || 0,
      totalBytes: activeSession?.totalBytes ?? null,
      error: msg,
      canResume: true,
    });
    throw err;
  }
}

export function pauseManagedDownload(id: string): void {
  const session = sessions.get(id);
  if (!session) return;
  session.manualAction = "pause";
  session.controller?.abort();
  session.controller = null;
}

export function cancelManagedDownload(id: string): void {
  const session = sessions.get(id);
  if (session) {
    session.manualAction = "cancel";
    session.controller?.abort();
    sessions.delete(id);
  }
  setTaskState(id, {
    status: "idle",
    receivedBytes: 0,
    totalBytes: null,
    progressPercent: 0,
    error: null,
    canResume: false,
  });
}

export async function resumeManagedDownload(
  fallbackOptions?: StartDownloadOptions
): Promise<OfflinePaperEntry | null> {
  const id = fallbackOptions?.id;
  if (!id) return null;
  const session = sessions.get(id);
  return startManagedDownload(session?.options || fallbackOptions);
}

export async function removeManagedDownload(id: string): Promise<void> {
  cancelManagedDownload(id);
  await removeOfflinePdf(id);
  setTaskState(id, {
    status: "idle",
    receivedBytes: 0,
    totalBytes: null,
    progressPercent: 0,
    error: null,
    canResume: false,
  });
}
