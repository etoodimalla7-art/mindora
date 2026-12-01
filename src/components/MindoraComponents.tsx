import React from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Info, RefreshCw, X } from "lucide-react";
import { useMindora } from "../store/MindoraContext";

export const MindoraLogo: React.FC<{ size?: "sm" | "md" | "lg"; showText?: boolean }> = ({
  size = "md",
  showText = true,
}) => {
  const dims = size === "lg" ? "h-12 w-12" : size === "sm" ? "h-7 w-7" : "h-9 w-9";
  const textCls =
    size === "lg"
      ? "text-2xl tracking-tight"
      : size === "sm"
        ? "text-base tracking-tight"
        : "text-lg tracking-tight";
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/mindora_logo.png"
        alt="MINDORA"
        className={`${dims} shrink-0 rounded-xl shadow-sm object-cover`}
      />
      {showText && (
        <span className={`font-display font-extrabold text-slate-900 dark:text-white ${textCls}`}>
          MINDORA
        </span>
      )}
    </div>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: React.ReactNode;
}> = ({ title, subtitle, onBack, actions }) => (
  <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
    <div className="flex items-start gap-3 min-w-0">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
      )}
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
    </div>
    {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
  </header>
);

export const MindoraCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = "", onClick }) => {
  const interactive = onClick
    ? "cursor-pointer transition hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-700"
    : "";
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 ${interactive} ${className}`}
    >
      {children}
    </div>
  );
};

export const ReadinessRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}> = ({ percent, size = 88, strokeWidth = 8, label }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-indigo-600 transition-all duration-500 dark:text-indigo-400"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
          {clamped}%
        </span>
        {label && (
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};

export const ProgressBar: React.FC<{
  value: number;
  colorClass?: string;
}> = ({ value, colorClass = "bg-indigo-600 dark:bg-indigo-400" }) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
      <div
        className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useMindora();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 md:bottom-6">
      {toasts.map((toast) => {
        const icon =
          toast.variant === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
          ) : toast.variant === "error" ? (
            <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-indigo-500 shrink-0" />
          );
        return (
          <div
            key={toast.id}
            role="status"
            className="flex max-w-sm items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          >
            {icon}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/50">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
      {icon}
    </div>
    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
      {title}
    </h3>
    <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const LoadingSkeleton: React.FC<{ cards?: number }> = ({ cards = 4 }) => (
  <div className="space-y-4 animate-pulse">
    <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  </div>
);

export const ErrorRetryCard: React.FC<{
  message: string;
  retryLabel?: string;
  onRetry: () => void;
}> = ({ message, retryLabel = "Retry", onRetry }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-10 text-center dark:border-rose-900 dark:bg-rose-950/30">
    <AlertCircle className="mb-3 h-8 w-8 text-rose-600 dark:text-rose-400" />
    <p className="max-w-md text-sm font-medium text-rose-800 dark:text-rose-200">{message}</p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
    >
      <RefreshCw className="h-3.5 w-3.5" />
      <span>{retryLabel}</span>
    </button>
  </div>
);
