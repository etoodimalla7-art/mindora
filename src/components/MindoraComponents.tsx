import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Home,
  Info,
  Lock,
  RefreshCw,
  SearchX,
  ServerCrash,
  WifiOff,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage } from "../types/mindora";
import { triggerHaptic } from "../utils/feedback";
import { EmptyIllustration, EmptyIllustrationType } from "./EmptyIllustrations";

export const MindoraLogo: React.FC<{
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  lightText?: boolean;
}> = ({ size = "md", showText = true, lightText = false }) => {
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
        <span
          className={`font-display font-extrabold ${
            lightText ? "text-white" : "text-slate-900 dark:text-white"
          } ${textCls}`}
        >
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
    <div className="flex min-w-0 items-start gap-3">
      {onBack && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic(8);
            onBack();
          }}
          aria-label="Go back"
          className="btn-interactive inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
      )}
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-[1.75rem]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-[#E2E8F0]">
            {subtitle}
          </p>
        )}
      </div>
    </div>
    {actions && <div className="flex shrink-0 items-center gap-2.5">{actions}</div>}
  </header>
);

export const MindoraCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = "", onClick }) => {
  const interactive = onClick
    ? "card-interactive cursor-pointer hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-500/60"
    : "transition-colors duration-300";

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerHaptic(8);
      onClick();
    }
  };

  return (
    <div
      onClick={
        onClick
          ? () => {
              triggerHaptic(8);
              onClick();
            }
          : undefined
      }
      onKeyDown={onClick ? handleKeyDown : undefined}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-[#2D3748] dark:bg-[#131824] dark:shadow-[0_10px_28px_-8px_rgba(0,0,0,0.5)] ${interactive} ${className}`}
    >
      {children}
    </div>
  );
};

export const MindoraSwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}> = ({ checked, onChange, label, description }) => (
  <div className="flex min-h-[48px] items-center justify-between gap-4">
    <div className="min-w-0 flex-1">
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{label}</p>
      {description && (
        <p className="text-xs text-slate-600 dark:text-[#94A3B8]">{description}</p>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        triggerHaptic(10);
        onChange(!checked);
      }}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-200 ${
        checked
          ? "bg-indigo-600 dark:bg-[#818CF8]"
          : "bg-slate-300 dark:bg-[#2D3748]"
      }`}
    >
      <span
        className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  </div>
);

export const ModalContainer: React.FC<{
  open: boolean;
  onClose: () => void;
  title?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, maxWidthClass = "max-w-lg", children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={title || "Dialog"}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#2D3748] dark:bg-[#131824]`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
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
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-[#2D3748]"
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
          className="text-indigo-600 transition-all duration-500 dark:text-[#818CF8]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
          {clamped}%
        </span>
        {label && (
          <span className="text-[10px] font-medium text-slate-500 dark:text-[#94A3B8]">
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
}> = ({ value, colorClass = "bg-indigo-600 dark:bg-[#818CF8]" }) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1E2433]"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useMindora();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-24 right-4 z-50 flex flex-col gap-2 md:bottom-6"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const icon =
            toast.variant === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            ) : toast.variant === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-indigo-500 dark:text-[#818CF8]" />
            );
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              role="status"
              className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-lg dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-white"
            >
              {icon}
              <span className="flex-1">{toast.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(toast.id)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-[#131824] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  illustration?: EmptyIllustrationType;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, illustration, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/75 px-6 py-12 text-center dark:border-[#2D3748] dark:bg-[#131824]/70">
    {illustration ? (
      <div className="mb-4">
        <EmptyIllustration type={illustration} className="h-28 w-36" />
      </div>
    ) : (
      icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-[#1E2433] dark:text-[#818CF8]">
          {icon}
        </div>
      )
    )}
    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
      {title}
    </h3>
    <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-[#E2E8F0]">
      {description}
    </p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const LoadingSkeleton: React.FC<{ cards?: number }> = ({ cards = 4 }) => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading">
    <div className="mindora-shimmer h-28 rounded-3xl" />
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="mindora-shimmer h-32 rounded-2xl" />
      ))}
    </div>
  </div>
);

export type AppErrorKind = "network" | "auth" | "not_found" | "rate_limit" | "server";

export function classifyAppError(
  message: string,
  status?: number,
  isOffline?: boolean
): AppErrorKind {
  const lower = (message || "").toLowerCase();
  if (isOffline || lower.includes("network") || lower.includes("failed to fetch")) {
    return "network";
  }
  if (status === 401 || lower.includes("unauthorized") || lower.includes("session")) {
    return "auth";
  }
  if (status === 404 || lower.includes("not found") || lower.includes("introuvable")) {
    return "not_found";
  }
  if (status === 429 || lower.includes("too many") || lower.includes("rate limit")) {
    return "rate_limit";
  }
  return "server";
}

export const ErrorRetryCard: React.FC<{
  message: string;
  statusCode?: number;
  retryLabel?: string;
  onRetry: () => void;
  onHome?: () => void;
}> = ({ message, statusCode, retryLabel, onRetry, onHome }) => {
  const { state, isOffline, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const kind = classifyAppError(message, statusCode, isOffline);

  const meta: Record<
    AppErrorKind,
    {
      icon: React.ReactNode;
      title: string;
      desc: string;
      cta: string;
    }
  > = {
    network: {
      icon: <WifiOff className="h-8 w-8 text-amber-600 dark:text-[#FBBF24]" />,
      title: isFr ? "Connexion interrompue" : "Connection unavailable",
      desc: isFr
        ? "Impossible de joindre MINDORA pour le moment. Vérifiez votre réseau et réessayez."
        : "Unable to reach MINDORA right now. Check your connection and try again.",
      cta: retryLabel || (isFr ? "Réessayer" : "Retry"),
    },
    auth: {
      icon: <Lock className="h-8 w-8 text-indigo-600 dark:text-[#818CF8]" />,
      title: isFr ? "Session expirée" : "Session expired",
      desc: isFr
        ? "Votre session de sécurité a expiré. Reconnectez-vous pour poursuivre."
        : "Your security session has expired. Please sign in again to continue.",
      cta: isFr ? "Se reconnecter" : "Sign In Again",
    },
    not_found: {
      icon: <SearchX className="h-8 w-8 text-slate-600 dark:text-[#94A3B8]" />,
      title: isFr ? "Contenu introuvable" : "Content not found",
      desc: message,
      cta: retryLabel || (isFr ? "Actualiser" : "Refresh"),
    },
    rate_limit: {
      icon: <Clock className="h-8 w-8 text-amber-600 dark:text-[#FBBF24]" />,
      title: isFr ? "Trop de requêtes" : "Too many requests",
      desc: isFr
        ? "Patientez quelques instants avant de relancer l'opération."
        : "Please wait a few seconds before trying again.",
      cta: retryLabel || (isFr ? "Réessayer" : "Try Again"),
    },
    server: {
      icon: <ServerCrash className="h-8 w-8 text-rose-600 dark:text-rose-400" />,
      title: isFr ? "Erreur temporaire du serveur" : "Temporary server issue",
      desc:
        message ||
        (isFr
          ? "Nos équipes sont mobilisées. Veuillez réessayer dans un instant."
          : "Something went wrong on our end. Please try again in a moment."),
      cta: retryLabel || (isFr ? "Réessayer" : "Retry"),
    },
  };

  const info = meta[kind];
  const handlePrimary = () => {
    triggerHaptic(12);
    if (kind === "auth") {
      navigate("/login");
    } else {
      onRetry();
    }
  };

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/75 px-6 py-10 text-center dark:border-rose-900/70 dark:bg-[#131824]"
    >
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-xs dark:bg-[#1E2433]">
        {info.icon}
      </div>
      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
        {info.title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-[#E2E8F0]">
        {info.desc}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handlePrimary}
          className="btn-interactive inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
        >
          <RefreshCw className="h-4 w-4" />
          <span>{info.cta}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(8);
            if (onHome) onHome();
            else navigate("/home");
          }}
          className="btn-interactive inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
        >
          <Home className="h-4 w-4" />
          <span>{isFr ? "Retour accueil" : "Back Home"}</span>
        </button>
      </div>
    </div>
  );
};
