import React from "react";
import * as Sentry from "@sentry/react";

let clientSentryInitialized = false;

export function initSentry(): boolean {
  if (typeof window === "undefined" || clientSentryInitialized) return false;
  const dsn = (import.meta.env?.VITE_SENTRY_DSN || "").trim();
  if (!dsn) {
    console.info("[Sentry] VITE_SENTRY_DSN non configuré — erreurs frontend loggées en console.");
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
  if (clientSentryInitialized) {
    Sentry.captureException(errObj, { extra: context });
  } else {
    console.error("[Sentry mock frontend]", errObj, context || {});
  }
}

const SentryFallback: React.FC<{
  error: unknown;
  resetError: () => void;
}> = ({ error, resetError }) => {
  const msg = error instanceof Error ? error.message : String(error || "Unexpected error");
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-10 dark:bg-[#0A0E1A]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-lg dark:border-[#2D3748] dark:bg-[#131824]">
        <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
          MINDORA
        </p>
        <h1 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
          Une erreur inattendue s&apos;est produite
        </h1>
        <p className="mt-2 text-xs text-slate-500 dark:text-[#94A3B8]">
          L&apos;incident a été signalé. Vous pouvez recharger l&apos;écran en toute sécurité.
        </p>
        <p className="mt-3 rounded-xl bg-slate-100 p-2.5 font-mono text-[11px] text-slate-700 break-words dark:bg-[#0A0E1A] dark:text-[#CBD5E1]">
          {msg.slice(0, 180)}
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
            Retour à l&apos;accueil / connexion
          </button>
        </div>
      </div>
    </div>
  );
};

export const MindoraErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Sentry.ErrorBoundary
    onError={(error, componentStack) => {
      console.error("[MINDORA ErrorBoundary crash]", error, componentStack);
      captureClientException(error, { source: "ErrorBoundary", componentStack });
    }}
    fallback={({ error, resetError }) => (
      <SentryFallback error={error} resetError={resetError} />
    )}
  >
    {children}
  </Sentry.ErrorBoundary>
);
