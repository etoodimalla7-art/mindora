import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { registerBackDismissible } from "../utils/backNavigation";

interface ResponsiveModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  showHeader?: boolean;
  closeLabel?: string;
}

export const ResponsiveModal: React.FC<ResponsiveModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-[640px]",
  showHeader = true,
  closeLabel = "Close",
}) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    const unregisterBack = registerBackDismissible(onClose);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      unregisterBack();
    };
  }, [open, onClose]);

  const mdMaxWidth = maxWidthClass
    .split(/\s+/)
    .filter(Boolean)
    .map((cls) => (cls.startsWith("md:") ? cls : `md:${cls}`))
    .join(" ");

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title || "Dialog"}
          className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-slate-200 bg-white shadow-2xl dark:border-[#2D3748] dark:bg-[#131824] md:max-h-[85dvh] md:rounded-2xl md:border ${mdMaxWidth}`}
          >
            {/* Mobile drag handle */}
            <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
              <div className="h-1 w-9 rounded-full bg-slate-300 dark:bg-slate-600" />
            </div>

            {showHeader && (
              <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-[#2D3748] sm:px-6">
                <div className="min-w-0 flex-1">
                  {title && (
                    <h3 className="font-display text-lg font-bold leading-snug text-slate-900 dark:text-white break-words">
                      {title}
                    </h3>
                  )}
                  {subtitle && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8] break-words">
                      {subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={closeLabel}
                  className="btn-interactive inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433] dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
