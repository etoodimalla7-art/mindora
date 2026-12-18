import { Directory, Filesystem } from "@capacitor/filesystem";
import { Preferences } from "@capacitor/preferences";
import { isCapacitorNative } from "./apiBase";
import { isPluginAvailable } from "./capacitorSafe";
import { clearLocalCrashLogs } from "./sentry";

export const MAX_OFFLINE_DOWNLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_DOCUMENT_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_MEDIA_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

const WEB_PDF_CACHE_NAME = "mindora-offline-pdfs-v1";
const PDF_DIR = "mindora_pdfs";

// Protected keys that MUST NEVER be deleted by cache purge
export const PROTECTED_ACCOUNT_STORAGE_KEYS = new Set<string>([
  "mindora_access_token",
  "mindora_refresh_token",
  "has_seen_onboarding",
  "onboarding_done",
  "mindora_user_onboarding_completed_v1",
  "mindora_ai_consent_v1",
  "mindora_favorites_v1",
  "mindora_offline_outbox_v1",
  "mindora_mistakes_v1",
  "mindora_ui_pref_v1",
  "mindora_study_reminder_last_v1",
  "mindora_sound_enabled_v1",
]);

const PURGEABLE_PREF_KEYS = [
  "mindora_offline_papers_v1",
  "mindora_offline_decks_v1",
  "mindora_offline_workspace_v1",
  "mindora_download_partials_v1",
  "mindora_breadcrumbs_v1",
];

export interface StorageQuotaAlert {
  id: number;
  source: string;
  timestamp: string;
}

export interface LocalStorageBreakdown {
  totalUsedBytes: number;
  purgeableBytes: number;
  quotaBytes: number | null;
  availableBytes: number | null;
  isBrowserEstimated: boolean;
  pdfCacheBytes: number;
  pdfFileCount: number;
  flashcardsAndOfflineBytes: number;
  crashLogsBytes: number;
  favoritesBytes: number;
  preferencesBytes: number;
  protectedAccountBytes: number;
  measuredAt: string;
}

export interface PurgeCacheResult {
  freedBytes: number;
  clearedPdfs: number;
  clearedCrashLogs: boolean;
}

type QuotaListener = (alert: StorageQuotaAlert) => void;
const quotaListeners = new Set<QuotaListener>();
let lastQuotaNotifyAt = 0;

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  if (typeof DOMException !== "undefined" && err instanceof DOMException) {
    if (
      err.name === "QuotaExceededError" ||
      err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      err.code === 22 ||
      err.code === 1014
    ) {
      return true;
    }
  }
  const obj = typeof err === "object" ? (err as { name?: string; code?: unknown; message?: string }) : null;
  const name = String(obj?.name || "").toLowerCase();
  const code = String(obj?.code || "").toLowerCase();
  const msg = String(obj?.message || (typeof err === "string" ? err : "")).toLowerCase();
  return (
    name.includes("quota") ||
    code === "enospc" ||
    code === "22" ||
    msg.includes("quotaexceeded") ||
    msg.includes("quota exceeded") ||
    msg.includes("exceeded the quota") ||
    msg.includes("enospc") ||
    msg.includes("disk full") ||
    msg.includes("no space left") ||
    msg.includes("storage is full")
  );
}

export function subscribeStorageQuotaExceeded(listener: QuotaListener): () => void {
  quotaListeners.add(listener);
  return () => {
    quotaListeners.delete(listener);
  };
}

export function notifyStorageQuotaExceeded(source = "local_storage"): void {
  const now = Date.now();
  if (now - lastQuotaNotifyAt < 2500) return;
  lastQuotaNotifyAt = now;
  const alert: StorageQuotaAlert = {
    id: now,
    source,
    timestamp: new Date().toISOString(),
  };
  quotaListeners.forEach((cb) => {
    try {
      cb(alert);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function safeLocalStorageSet(key: string, value: string, source = key): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    if (isQuotaExceededError(err)) {
      notifyStorageQuotaExceeded(source);
    }
    return false;
  }
}

export async function safePreferencesSet(key: string, value: string, source = key): Promise<boolean> {
  const localOk = safeLocalStorageSet(key, value, source);
  try {
    await Preferences.set({ key, value });
    return true;
  } catch (err) {
    if (isQuotaExceededError(err)) {
      notifyStorageQuotaExceeded(`preferences:${source}`);
    }
    return localOk;
  }
}

function byteLengthUtf8(str: string | null | undefined): number {
  if (!str) return 0;
  try {
    return new TextEncoder().encode(str).length;
  } catch {
    return str.length * 2;
  }
}

export function formatStorageBytes(bytes: number, isFr = true): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (safe < 1024) {
    return `${Math.round(safe)} ${isFr ? "o" : "B"}`;
  }
  if (safe < 1024 * 1024) {
    return `${(safe / 1024).toFixed(safe >= 10 * 1024 ? 0 : 1)} ${isFr ? "Ko" : "KB"}`;
  }
  if (safe < 1024 * 1024 * 1024) {
    return `${(safe / (1024 * 1024)).toFixed(1)} ${isFr ? "Mo" : "MB"}`;
  }
  return `${(safe / (1024 * 1024 * 1024)).toFixed(2)} ${isFr ? "Go" : "GB"}`;
}

async function measurePdfStorage(): Promise<{ bytes: number; count: number }> {
  let bytes = 0;
  let count = 0;

  if (isCapacitorNative() && isPluginAvailable("Filesystem")) {
    try {
      const dir = await Filesystem.readdir({ path: PDF_DIR, directory: Directory.Data });
      for (const entry of dir.files) {
        if (entry.type === "directory") continue;
        count += 1;
        if (typeof entry.size === "number" && entry.size > 0) {
          bytes += entry.size;
        } else {
          try {
            const st = await Filesystem.stat({
              path: `${PDF_DIR}/${entry.name}`,
              directory: Directory.Data,
            });
            bytes += Number(st.size || 0);
          } catch {
            // Fallback handled below
          }
        }
      }
      if (bytes > 0 || count > 0) {
        return { bytes, count };
      }
    } catch {
      // Directory may not exist yet
    }
  } else if (typeof caches !== "undefined") {
    try {
      const cache = await caches.open(WEB_PDF_CACHE_NAME);
      const keys = await cache.keys();
      count = keys.length;
      for (const req of keys) {
        const res = await cache.match(req);
        if (!res) continue;
        const cl = Number(res.headers.get("content-length") || 0);
        if (cl > 0) {
          bytes += cl;
        } else {
          const buf = await res.arrayBuffer();
          bytes += buf.byteLength;
        }
      }
      if (bytes > 0 || count > 0) {
        return { bytes, count };
      }
    } catch {
      // Fallback to index metadata
    }
  }

  try {
    const rawIdx = localStorage.getItem("mindora_offline_papers_v1");
    if (rawIdx) {
      const parsed = JSON.parse(rawIdx) as Record<string, { sizeBytes?: number }>;
      const entries = Object.values(parsed || {});
      count = entries.length;
      bytes = entries.reduce((sum, item) => sum + Number(item?.sizeBytes || 0), 0);
    }
  } catch {
    // Ignore
  }

  return { bytes, count };
}

export async function computeLocalStorageStats(): Promise<LocalStorageBreakdown> {
  const { bytes: pdfCacheBytes, count: pdfFileCount } = await measurePdfStorage();

  let flashcardsAndOfflineBytes = 0;
  let crashLogsBytes = 0;
  let favoritesBytes = 0;
  let preferencesBytes = 0;
  let protectedAccountBytes = 0;
  let purgeableExtraBytes = 0;

  // Measure localStorage keys cleanly without double counting
  const seenKeys = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key) continue;
      seenKeys.add(key);
      const val = localStorage.getItem(key) || "";
      const size = byteLengthUtf8(key) + byteLengthUtf8(val);

      if (key === "mindora_offline_papers_v1" || key === "mindora_download_partials_v1") {
        purgeableExtraBytes += size;
      } else if (
        key === "mindora_offline_decks_v1" ||
        key === "mindora_offline_workspace_v1" ||
        key === "mindora_mistakes_v1"
      ) {
        flashcardsAndOfflineBytes += size;
        if (key === "mindora_offline_decks_v1" || key === "mindora_offline_workspace_v1") {
          purgeableExtraBytes += size;
        }
      } else if (key === "mindora_crash_logs_v1" || key === "mindora_breadcrumbs_v1") {
        crashLogsBytes += size;
        purgeableExtraBytes += size;
      } else if (key === "mindora_favorites_v1") {
        favoritesBytes += size;
      } else if (
        key === "mindora_access_token" ||
        key === "mindora_refresh_token" ||
        key === "has_seen_onboarding" ||
        key === "onboarding_done" ||
        key === "mindora_user_onboarding_completed_v1" ||
        key === "mindora_ai_consent_v1"
      ) {
        protectedAccountBytes += size;
      } else if (key.startsWith("mindora_tmp_") || key.startsWith("mindora_export_")) {
        preferencesBytes += size;
        purgeableExtraBytes += size;
      } else if (key.startsWith("mindora") || key.startsWith("CapacitorStorage.")) {
        preferencesBytes += size;
      }
    }
  } catch {
    // Ignore restricted localStorage access
  }

  // Add native Preferences items not already mirrored in localStorage
  if (isCapacitorNative() && isPluginAvailable("Preferences")) {
    try {
      const { keys } = await Preferences.keys();
      for (const key of keys) {
        if (seenKeys.has(key)) continue;
        const { value } = await Preferences.get({ key });
        const size = byteLengthUtf8(key) + byteLengthUtf8(value || "");
        if (key === "mindora_crash_logs_v1") {
          crashLogsBytes += size;
          purgeableExtraBytes += size;
        } else if (key === "mindora_favorites_v1") {
          favoritesBytes += size;
        } else if (key === "mindora_offline_decks_v1" || key === "mindora_mistakes_v1") {
          flashcardsAndOfflineBytes += size;
          if (key === "mindora_offline_decks_v1") purgeableExtraBytes += size;
        } else if (
          key === "mindora_access_token" ||
          key === "mindora_refresh_token" ||
          key === "has_seen_onboarding" ||
          key === "onboarding_done" ||
          key === "mindora_user_onboarding_completed_v1" ||
          key === "mindora_ai_consent_v1"
        ) {
          protectedAccountBytes += size;
        } else {
          preferencesBytes += size;
        }
      }
    } catch {
      // Ignore Preferences enumeration failure
    }
  }

  // Include native crash log file size if present
  if (isCapacitorNative() && isPluginAvailable("Filesystem")) {
    try {
      const st = await Filesystem.stat({
        path: "mindora-crash-logs.txt",
        directory: Directory.Data,
      });
      const fileBytes = Number(st.size || 0);
      crashLogsBytes += fileBytes;
      purgeableExtraBytes += fileBytes;
    } catch {
      // No crash dump file on disk
    }
  }

  const totalUsedBytes =
    pdfCacheBytes +
    flashcardsAndOfflineBytes +
    crashLogsBytes +
    favoritesBytes +
    preferencesBytes +
    protectedAccountBytes;

  const purgeableBytes = pdfCacheBytes + purgeableExtraBytes;

  let quotaBytes: number | null = null;
  let availableBytes: number | null = null;
  let isBrowserEstimated = false;

  if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.quota === "number" && est.quota > 0) {
        quotaBytes = est.quota;
        const estUsage = typeof est.usage === "number" ? est.usage : totalUsedBytes;
        availableBytes = Math.max(0, est.quota - Math.max(estUsage, totalUsedBytes));
        isBrowserEstimated = true;
      }
    } catch {
      // Fallback below
    }
  }

  if (quotaBytes === null) {
    // WebView / fallback quota budget (100 MB app sandbox target)
    quotaBytes = isCapacitorNative() ? 256 * 1024 * 1024 : 50 * 1024 * 1024;
    availableBytes = Math.max(0, quotaBytes - totalUsedBytes);
  }

  return {
    totalUsedBytes,
    purgeableBytes,
    quotaBytes,
    availableBytes,
    isBrowserEstimated,
    pdfCacheBytes,
    pdfFileCount,
    flashcardsAndOfflineBytes,
    crashLogsBytes,
    favoritesBytes,
    preferencesBytes,
    protectedAccountBytes,
    measuredAt: new Date().toISOString(),
  };
}

/**
 * Purges ONLY transient cache (offline PDFs, cached deck/workspace snapshots, crash logs, temp exports).
 * NEVER removes account tokens, favorites, created flashcards, progress, or offline sync outbox.
 */
export async function purgeNonEssentialCache(): Promise<PurgeCacheResult> {
  const before = await computeLocalStorageStats();
  let clearedPdfs = before.pdfFileCount;

  // 1. Delete downloaded offline PDFs (native & web CacheStorage)
  if (isCapacitorNative() && isPluginAvailable("Filesystem")) {
    try {
      await Filesystem.rmdir({
        path: PDF_DIR,
        directory: Directory.Data,
        recursive: true,
      });
    } catch {
      // Ignore if directory does not exist
    }
    try {
      const cacheDir = await Filesystem.readdir({ path: "", directory: Directory.Cache });
      for (const item of cacheDir.files) {
        if (item.name.startsWith("mindora_") || item.name.endsWith(".pdf") || item.name.endsWith(".json")) {
          await Filesystem.deleteFile({ path: item.name, directory: Directory.Cache }).catch(() => {});
        }
      }
    } catch {
      // Ignore cache dir error
    }
  }
  if (typeof caches !== "undefined") {
    try {
      const cache = await caches.open(WEB_PDF_CACHE_NAME);
      const keys = await cache.keys();
      clearedPdfs = Math.max(clearedPdfs, keys.length);
      await caches.delete(WEB_PDF_CACHE_NAME);
    } catch {
      // Ignore CacheStorage errors
    }
  }

  // 2. Remove only purgeable cache keys (strictly skip PROTECTED_ACCOUNT_STORAGE_KEYS)
  const extraTempKeys: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (
        k &&
        !PROTECTED_ACCOUNT_STORAGE_KEYS.has(k) &&
        (k.startsWith("mindora_tmp_") || k.startsWith("mindora_export_"))
      ) {
        extraTempKeys.push(k);
      }
    }
  } catch {
    // Ignore
  }

  for (const key of [...PURGEABLE_PREF_KEYS, ...extraTempKeys]) {
    if (PROTECTED_ACCOUNT_STORAGE_KEYS.has(key)) continue;
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
    if (isCapacitorNative() && isPluginAvailable("Preferences")) {
      await Preferences.remove({ key }).catch(() => {});
    }
  }

  // 3. Clear local crash logs & breadcrumbs
  await clearLocalCrashLogs().catch(() => {});

  const after = await computeLocalStorageStats();
  const freedBytes = Math.max(0, before.totalUsedBytes - after.totalUsedBytes);

  return {
    freedBytes,
    clearedPdfs,
    clearedCrashLogs: before.crashLogsBytes > 0,
  };
}
