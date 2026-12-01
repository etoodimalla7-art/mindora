import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, RefreshCw, X } from "lucide-react";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue>({
  pushToast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((message: string, tone: ToastTone = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismiss = (id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => {
          const palette =
            t.tone === "error"
              ? { bg: "var(--bg-surface)", border: "var(--danger)", fg: "var(--danger)", Icon: AlertTriangle }
              : t.tone === "info"
              ? { bg: "var(--bg-surface)", border: "var(--info)", fg: "var(--info)", Icon: Info }
              : { bg: "var(--bg-surface)", border: "var(--success)", fg: "var(--success)", Icon: CheckCircle2 };
          const { Icon } = palette;
          return (
            <div
              key={t.id}
              role="status"
              className="pointer-events-auto p-3.5 rounded-xl border shadow-lg flex items-center justify-between gap-3 text-sm"
              style={{
                backgroundColor: palette.bg,
                borderColor: palette.border,
                color: "var(--text-primary)",
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" style={{ color: palette.fg }} />
                <span className="truncate font-medium">{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Fermer la notification"
                className="min-w-8 min-h-8 flex items-center justify-center rounded-lg cursor-pointer shrink-0"
                style={{ color: "var(--text-muted)" }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function SkeletonBlock({ className = "h-4 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-lg animate-pulse ${className}`}
      style={{ backgroundColor: "var(--bg-elevated)" }}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Chargement du tableau de bord">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="p-3 rounded-lg border space-y-2"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <SkeletonBlock className="h-3 w-20" />
            <SkeletonBlock className="h-6 w-12" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="p-5 rounded-xl border space-y-3"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-7 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement des données"
      className="rounded-xl border p-4 space-y-3"
      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
    >
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <SkeletonBlock key={c} className="h-5 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
  retryLabel = "Réessayer",
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-sm"
      style={{
        backgroundColor: "var(--danger-soft)",
        borderColor: "var(--danger)",
        color: "var(--danger)",
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span className="font-medium break-words">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 min-h-12 rounded-lg text-xs font-semibold border cursor-pointer shrink-0"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--danger)",
            color: "var(--danger)",
          }}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}
