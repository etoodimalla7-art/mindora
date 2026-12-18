import React from "react";
import * as Sentry from "@sentry/react";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Preferences } from "@capacitor/preferences";
import { isCapacitorNative } from "./apiBase";
import {
  clearAndroidNativeCrash,
  getAndroidRuntimeCapabilities,
  getNativePlatform,
  isPluginAvailable,
} from "./capacitorSafe";

const CRASH_LOGS_KEY = "mindora_crash_logs_v1";
const BREADCRUMBS_KEY = "mindora_breadcrumbs_v1";
const CRASH_LOG_FILENAME = "mindora-crash-logs.txt";
const MAX_LOCAL_CRASH_LOGS = 15;
const MAX_BREADCRUMBS = 25;

export interface LocalCrashEntry {
  id: string;
  timestamp: string;
  source: string;
  message: string;
  stack?: string;
  breadcrumbs?: string[];
}

let clientSentryInitialized = false;
let memoryBreadcrumbs: string[] = [];

function loadBreadcrumbsSync(): string[] {
  if (memoryBreadcrumbs.length > 0) return memoryBreadcrumbs;
  try {
    const raw = localStorage.getItem(BREADCRUMBS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memoryBreadcrumbs = parsed.filter((x): x is string => typeof x === "string").slice(-MAX_BREADCRUMBS);
      return memoryBreadcrumbs;
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

export function recordDiagnosticBreadcrumb(step: string, detail?: string): void {
  const stamp = new Date().toISOString().slice(11, 23);
  const line = detail ? `[${stamp}] ${step}: ${detail.slice(0, 120)}` : `[${stamp}] ${step}`;
  const list = [...loadBreadcrumbsSync(), line].slice(-MAX_BREADCRUMBS);
  memoryBreadcrumbs = list;
  try {
    localStorage.setItem(BREADCRUMBS_KEY, JSON.stringify(list));
  } catch (err) {
    if (
      typeof DOMException !== "undefined" &&
      err instanceof DOMException &&
      (err.name === "QuotaExceededError" || err.code === 22)
    ) {
      // Do not loop recursively; leave memoryBreadcrumbs intact
    }
  }
}

export function getLocalCrashLogsSync(): LocalCrashEntry[] {
  try {
    const raw = localStorage.getItem(CRASH_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalCrashEntry[]) : [];
  } catch {
    return [];
  }
}

export async function getLocalCrashLogs(): Promise<LocalCrashEntry[]> {
  let entries = getLocalCrashLogsSync();
  if (isCapacitorNative() && isPluginAvailable("Preferences")) {
    try {
      const res = await Preferences.get({ key: CRASH_LOGS_KEY });
      if (res?.value) {
        const parsed = JSON.parse(res.value);
        if (Array.isArray(parsed) && parsed.length >= entries.length) {
          entries = parsed as LocalCrashEntry[];
          try {
            localStorage.setItem(CRASH_LOGS_KEY, JSON.stringify(entries));
          } catch {
            // Ignore
          }
        }
      }
    } catch {
      // Fallback to localStorage entries
    }
  }
  return entries;
}

async function persistLocalCrashLogs(entries: LocalCrashEntry[]): Promise<void> {
  const trimmed = entries.slice(0, MAX_LOCAL_CRASH_LOGS);
  const serialized = JSON.stringify(trimmed);
  try {
    localStorage.setItem(CRASH_LOGS_KEY, serialized);
  } catch {
    // Fallback to trimmed list if quota is tight
    try {
      localStorage.setItem(CRASH_LOGS_KEY, JSON.stringify(trimmed.slice(0, 3)));
    } catch {
      // Ignore storage quota errors
    }
  }
  if (isCapacitorNative() && isPluginAvailable("Preferences")) {
    try {
      await Preferences.set({ key: CRASH_LOGS_KEY, value: serialized });
    } catch {
      // Ignore native Preferences errors
    }
  }
  if (isCapacitorNative() && isPluginAvailable("Filesystem")) {
    try {
      const textDump = trimmed
        .map(
          (item) =>
            `=== ${item.timestamp} [${item.source}] ===\n${item.message}\n${item.stack || ""}\n`
        )
        .join("\n");
      await Filesystem.writeFile({
        path: CRASH_LOG_FILENAME,
        data: textDump || "No errors logged.",
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });
    } catch {
      // Ignore filesystem write failures
    }
  }
}

export function appendLocalCrashEntry(entry: Omit<LocalCrashEntry, "id">): LocalCrashEntry {
  const record: LocalCrashEntry = {
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...entry,
    breadcrumbs: entry.breadcrumbs || loadBreadcrumbsSync().slice(-10),
  };
  const next = [record, ...getLocalCrashLogsSync()].slice(0, MAX_LOCAL_CRASH_LOGS);
  persistLocalCrashLogs(next).catch(() => {});
  return record;
}

export async function clearLocalCrashLogs(): Promise<void> {
  try {
    localStorage.removeItem(CRASH_LOGS_KEY);
  } catch {
    // Ignore
  }
  if (isCapacitorNative() && isPluginAvailable("Preferences")) {
    await Preferences.remove({ key: CRASH_LOGS_KEY }).catch(() => {});
  }
  if (isCapacitorNative() && isPluginAvailable("Filesystem")) {
    await Filesystem.deleteFile({
      path: CRASH_LOG_FILENAME,
      directory: Directory.Data,
    }).catch(() => {});
  }
  await clearAndroidNativeCrash();
}

export async function syncNativeCrashLog(): Promise<LocalCrashEntry | null> {
  if (!isCapacitorNative()) return null;
  try {
    const caps = await getAndroidRuntimeCapabilities();
    if (!caps.lastNativeCrash) return null;
    const parsed = JSON.parse(caps.lastNativeCrash) as {
      timestamp?: string;
      thread?: string;
      message?: string;
      stack?: string;
    };
    const recorded = appendLocalCrashEntry({
      timestamp: parsed.timestamp || new Date().toISOString(),
      source: `Android Java (${parsed.thread || "main"})`,
      message: parsed.message || "Uncaught native Java exception",
      stack: parsed.stack,
    });
    await clearAndroidNativeCrash();
    return recorded;
  } catch {
    return null;
  }
}

export function formatCrashLogsReport(entries: LocalCrashEntry[]): string {
  const crumbs = loadBreadcrumbsSync();
  const nativePlat = getNativePlatform();
  const platformLabel =
    nativePlat === "ios"
      ? "iOS Capacitor"
      : nativePlat === "android"
        ? "Android Capacitor"
        : "Web";
  const header = [
    `MINDORA Diagnostic Report (${new Date().toISOString()})`,
    `Platform: ${platformLabel}`,
    `Route: ${typeof window !== "undefined" ? window.location.hash || window.location.pathname : ""}`,
    `UserAgent: ${typeof navigator !== "undefined" ? navigator.userAgent : ""}`,
    "",
  ].join("\n");

  const crashSection =
    entries.length === 0
      ? "Captured Errors: None\n"
      : entries
          .map(
            (e, idx) =>
              `#${idx + 1} [${e.timestamp}] (${e.source})\nMessage: ${e.message}\nStack:\n${(e.stack || "N/A").slice(0, 1200)}\n`
          )
          .join("\n---\n");

  const crumbSection =
    crumbs.length > 0 ? `\nRecent Breadcrumbs:\n${crumbs.join("\n")}` : "";

  return `${header}${crashSection}${crumbSection}`;
}

export function initSentry(): boolean {
  if (typeof window === "undefined" || clientSentryInitialized) return false;
  const dsn = (import.meta.env?.VITE_SENTRY_DSN || "").trim();
  if (!dsn) {
    console.info("[MINDORA] VITE_SENTRY_DSN absent — journalisation locale des crashs activée.");
    return false;
  }

  Sentry.init({
    dsn,
    environment: import.meta.env?.MODE || "development",
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 0.1,
  });
  clientSentryInitialized = true;
  return true;
}

export function captureClientException(
  error: unknown,
  context?: Record<string, unknown>
): void {
  const errObj = error instanceof Error ? error : new Error(String(error));
  const source = typeof context?.source === "string" ? context.source : "client";
  const compStack =
    typeof context?.componentStack === "string" ? context.componentStack : undefined;
  const fullStack = [errObj.stack, compStack].filter(Boolean).join("\n\nComponentStack:\n");

  appendLocalCrashEntry({
    timestamp: new Date().toISOString(),
    source,
    message: errObj.message || String(error || "Unknown error"),
    stack: fullStack ? fullStack.slice(0, 3500) : undefined,
  });

  try {
    if (clientSentryInitialized) {
      Sentry.captureException(errObj, { extra: context });
    }
  } catch {
    // Ignore Sentry SDK exceptions when DSN is unconfigured
  }
  console.error("[MINDORA Crash Capture]", errObj, context || {});
}

let globalHandlersInstalled = false;

export function installGlobalErrorHandlers(): void {
  if (typeof window === "undefined" || globalHandlersInstalled) return;
  globalHandlersInstalled = true;
  window.addEventListener("error", (event) => {
    captureClientException(event.error || event.message || "Unhandled window error", {
      source: "window.error",
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    });
  });
  window.addEventListener("unhandledrejection", (event) => {
    captureClientException(event.reason || "Unhandled promise rejection", {
      source: "window.unhandledrejection",
    });
  });
}

const SentryFallback: React.FC<{
  error: unknown;
  resetError: () => void;
}> = ({ error, resetError }) => {
  const msg = error instanceof Error ? error.message : String(error || "Unexpected error");
  const [copied, setCopied] = React.useState(false);

  const handleCopyReport = () => {
    const report = formatCrashLogsReport(getLocalCrashLogsSync());
    navigator.clipboard
      ?.writeText(report)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      })
      .catch(() => {});
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-10 dark:bg-[#0A0E1A]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-[#2D3748] dark:bg-[#131824]">
        <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
          MINDORA
        </p>
        <h1 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
          Une erreur inattendue s&apos;est produite
        </h1>
        <p className="mt-2 text-xs text-slate-500 dark:text-[#94A3B8]">
          L&apos;incident a été enregistré localement dans Diagnostics. Vous pouvez réessayer ou copier le rapport.
        </p>
        <p className="mt-3 break-words rounded-xl bg-slate-100 p-3 font-mono text-[11px] text-slate-700 dark:bg-[#0A0E1A] dark:text-[#CBD5E1]">
          {msg.slice(0, 240)}
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={resetError}
            className="btn-interactive min-h-[44px] w-full rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 active:scale-95"
          >
            Réessayer
          </button>
          <button
            type="button"
            onClick={handleCopyReport}
            className="btn-interactive min-h-[44px] w-full rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 active:scale-95 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
          >
            {copied ? "Rapport copié !" : "Copier le rapport d'erreur"}
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                window.location.hash = "#/login";
              } catch {
                // Ignore
              }
              resetError();
            }}
            className="btn-interactive min-h-[44px] w-full rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 active:scale-95 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
          >
            Retour à la connexion
          </button>
        </div>
      </div>
    </div>
  );
};

export const MindoraErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Sentry.ErrorBoundary
    onError={(error, componentStack) => {
      captureClientException(error, { source: "ErrorBoundary", componentStack });
    }}
    fallback={({ error, resetError }) => (
      <SentryFallback error={error} resetError={resetError} />
    )}
  >
    {children}
  </Sentry.ErrorBoundary>
);
