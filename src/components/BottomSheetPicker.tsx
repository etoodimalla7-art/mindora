import React, { useMemo, useState } from "react";
import { Check, ChevronRight, Search } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { triggerHaptic } from "../utils/feedback";

export interface BottomSheetPickerOption {
  value: string;
  label: string;
  subtitle?: string;
}

interface BottomSheetPickerProps {
  label?: string;
  sheetTitle?: string;
  sheetSubtitle?: string;
  value: string;
  options: BottomSheetPickerOption[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
  icon?: React.ReactNode;
  onSelect: (value: string) => void;
  buttonClassName?: string;
}

export const BottomSheetPicker: React.FC<BottomSheetPickerProps> = ({
  label,
  sheetTitle,
  sheetSubtitle,
  value,
  options,
  placeholder = "Choose option",
  searchable = false,
  searchPlaceholder = "Search...",
  emptyText = "No matching options.",
  icon,
  onSelect,
  buttonClassName = "",
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q))
    );
  }, [options, query]);

  const handleOpen = () => {
    triggerHaptic(8);
    setQuery("");
    setOpen(true);
  };

  return (
    <div className="min-w-0">
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={handleOpen}
        className={`mt-1.5 flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm transition hover:border-indigo-400 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:hover:border-[#818CF8] ${buttonClassName}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          {icon && <span className="shrink-0 text-indigo-600 dark:text-[#818CF8]">{icon}</span>}
          <span
            className={`truncate font-medium ${
              selected
                ? "text-slate-900 dark:text-white"
                : "text-slate-400 dark:text-[#94A3B8]"
            }`}
          >
            {selected?.label || value || placeholder}
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      <ResponsiveModal
        open={open}
        onClose={() => setOpen(false)}
        title={sheetTitle || label || placeholder}
        subtitle={sheetSubtitle}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3">
          {searchable && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
          )}

          {filteredOptions.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
              {emptyText}
            </p>
          ) : (
            <div className="max-h-[55dvh] divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-100 dark:divide-[#2D3748] dark:border-[#2D3748]">
              {filteredOptions.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      triggerHaptic(8);
                      onSelect(opt.value);
                      setOpen(false);
                    }}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition ${
                      active
                        ? "bg-indigo-50/80 dark:bg-[#1E2433]"
                        : "bg-white hover:bg-slate-50 dark:bg-[#131824] dark:hover:bg-[#1E2433]/60"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          active
                            ? "text-indigo-700 dark:text-[#818CF8]"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {opt.label}
                      </p>
                      {opt.subtitle && (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                          {opt.subtitle}
                        </p>
                      )}
                    </div>
                    {active && (
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </ResponsiveModal>
    </div>
  );
};
