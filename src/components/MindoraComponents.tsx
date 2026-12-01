import React, { useEffect } from "react";
import { ArrowLeft, CheckCircle2, X } from "lucide-react";

export const MindoraBrandLogo: React.FC<{
  size?: number;
  withWordmark?: boolean;
}> = ({ size = 34, withWordmark = true }) => (
  <div className="inline-flex items-center gap-2.5 select-none">
    <img
      src="/mindora_logo.png"
      alt="MINDORA"
      width={size}
      height={size}
      className="rounded-xl object-cover shadow-sm"
      style={{ width: size, height: size }}
    />
    {withWordmark && (
      <span className="font-bold tracking-tight text-slate-900 dark:text-slate-100 text-lg">
        MINDORA
      </span>
    )}
  </div>
);

export const MindoraTopBar: React.FC<{
  title?: string;
  showWordmark?: boolean;
  onBack?: () => void;
  rightContent?: React.ReactNode;
}> = ({ title, showWordmark = false, onBack, rightContent }) => (
  <header className="sticky top-0 z-20 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
    <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        {showWordmark ? (
          <MindoraBrandLogo size={32} withWordmark />
        ) : (
          title && (
            <h1 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h1>
          )
        )}
      </div>
      {rightContent && <div className="flex items-center gap-2 shrink-0">{rightContent}</div>}
    </div>
  </header>
);

export const AppSurface: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  highlighted?: boolean;
}> = ({ children, className = "", onClick, highlighted = false }) => {
  const base =
    "rounded-2xl border transition-all " +
    (highlighted
      ? "border-indigo-500/50 bg-indigo-50/70 dark:bg-indigo-950/35 dark:border-indigo-400/40"
      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs");
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${base} text-left w-full hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm active:scale-[0.99] cursor-pointer ${className}`}
      >
        {children}
      </button>
    );
  }
  return <div className={`${base} ${className}`}>{children}</div>;
};

export type BadgeTone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";

const TONE_CLASSES: Record<BadgeTone, string> = {
  primary:
    "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70",
  success:
    "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
  warning:
    "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
  danger:
    "bg-red-50 text-red-700 border-red-200/80 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/70",
  info:
    "bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70",
  neutral:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

export const AppBadge: React.FC<{
  label: string;
  tone?: BadgeTone;
  icon?: React.ReactNode;
}> = ({ label, tone = "neutral", icon }) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-xs font-semibold ${TONE_CLASSES[tone]}`}
  >
    {icon}
    <span>{label}</span>
  </span>
);

export const AppAvatar: React.FC<{
  name: string;
  imageUrl?: string | null;
  size?: number;
}> = ({ name, imageUrl, size = 44 }) => {
  const initial = (name.trim().charAt(0) || "M").toUpperCase();
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name || "Avatar"}
        className="rounded-full object-cover border-2 border-indigo-500/30 shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 shadow-xs"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {initial}
    </div>
  );
};

export const AppProgressRing: React.FC<{
  progress: number; // 0..1
  size?: number;
  strokeWidth?: number;
  colorClass?: string;
  centerLabel?: string;
  subLabel?: string;
}> = ({
  progress,
  size = 92,
  strokeWidth = 8,
  colorClass = "text-indigo-600 dark:text-indigo-400",
  centerLabel,
  subLabel,
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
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
          className={`${colorClass} transition-all duration-500`}
        />
      </svg>
      {(centerLabel || subLabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
          {centerLabel && (
            <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums text-sm sm:text-base">
              {centerLabel}
            </span>
          )}
          {subLabel && (
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{subLabel}</span>
          )}
        </div>
      )}
    </div>
  );
};

export const AppEmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <AppSurface className="p-8 text-center flex flex-col items-center justify-center gap-3">
    <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
      {icon}
    </div>
    <div className="space-y-1 max-w-sm">
      <h3 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
    </div>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition active:scale-95"
      >
        {actionLabel}
      </button>
    )}
  </AppSurface>
);

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4">
        <div className="space-y-1.5">
          <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">{title}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition active:scale-95 ${
              destructive ? "bg-red-600 hover:bg-red-700" : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ConfettiBurstOverlay: React.FC<{
  trigger: number;
}> = ({ trigger }) => {
  if (trigger <= 0) return null;
  const pieces = [
    { left: "10%", color: "#4F46E5", delay: "0ms" },
    { left: "22%", color: "#F59E0B", delay: "80ms" },
    { left: "34%", color: "#10B981", delay: "40ms" },
    { left: "48%", color: "#3B82F6", delay: "120ms" },
    { left: "60%", color: "#818CF8", delay: "20ms" },
    { left: "72%", color: "#F59E0B", delay: "100ms" },
    { left: "84%", color: "#10B981", delay: "60ms" },
    { left: "92%", color: "#EF4444", delay: "140ms" },
  ];
  return (
    <div key={trigger} className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, idx) => (
        <span
          key={idx}
          className="animate-confetti absolute top-4 w-2.5 h-2.5 rounded-xs"
          style={{ left: p.left, backgroundColor: p.color, animationDelay: p.delay }}
        />
      ))}
    </div>
  );
};

export const MindoraToastBanner: React.FC<{
  message: string | null;
  isError?: boolean;
  onDismiss: () => void;
}> = ({ message, isError = false, onDismiss }) => {
  useEffect(() => {
    if (!message) return undefined;
    const t = window.setTimeout(onDismiss, 3600);
    return () => window.clearTimeout(t);
  }, [message, onDismiss]);

  if (!message) return null;
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:w-96 z-50">
      <div
        className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
          isError
            ? "bg-red-600 text-white border-red-500"
            : "bg-slate-900 dark:bg-slate-800 text-white border-slate-700"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="truncate">{message}</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close notification"
          className="p-1 rounded-lg hover:bg-white/10 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
