import React from "react";

export type EmptyIllustrationType =
  | "dashboard"
  | "chat"
  | "planner"
  | "learn"
  | "documents"
  | "past_papers"
  | "flashcards"
  | "mock_exams"
  | "groups"
  | "dm"
  | "notifications"
  | "achievements";

export const EmptyIllustration: React.FC<{
  type: EmptyIllustrationType;
  className?: string;
}> = ({ type, className = "h-28 w-36" }) => {
  switch (type) {
    case "dashboard":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <rect x="20" y="24" width="140" height="86" rx="16" className="fill-indigo-50 dark:fill-[#1E2433]" />
          <rect x="34" y="40" width="54" height="54" rx="12" className="fill-white stroke-indigo-200 dark:fill-[#131824] dark:stroke-[#2D3748]" strokeWidth="2" />
          <circle cx="61" cy="67" r="16" className="stroke-indigo-100 dark:stroke-[#2D3748]" strokeWidth="5" />
          <path d="M61 51 A16 16 0 1 1 46 72" className="stroke-indigo-600 dark:stroke-indigo-400" strokeWidth="5" strokeLinecap="round" />
          <rect x="100" y="42" width="46" height="10" rx="5" className="fill-indigo-200 dark:fill-indigo-900" />
          <rect x="100" y="60" width="38" height="8" rx="4" className="fill-slate-200 dark:fill-[#2D3748]" />
          <rect x="100" y="76" width="46" height="16" rx="8" className="fill-amber-400" />
          <circle cx="150" cy="24" r="9" className="fill-amber-400/90" />
        </svg>
      );
    case "chat":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <rect x="22" y="22" width="136" height="86" rx="18" className="fill-indigo-50 dark:fill-[#1E2433]" />
          <rect x="36" y="38" width="84" height="28" rx="12" className="fill-indigo-600 dark:fill-indigo-500" />
          <rect x="48" y="49" width="54" height="6" rx="3" className="fill-white/85" />
          <rect x="64" y="74" width="80" height="24" rx="12" className="fill-white stroke-indigo-200 dark:fill-[#131824] dark:stroke-[#2D3748]" strokeWidth="2" />
          <circle cx="84" cy="86" r="3" className="fill-amber-400" />
          <circle cx="96" cy="86" r="3" className="fill-indigo-400" />
          <circle cx="108" cy="86" r="3" className="fill-indigo-400" />
          <path d="M138 26 L142 18 L146 26 L154 30 L146 34 L142 42 L138 34 L130 30 Z" className="fill-amber-400" />
        </svg>
      );
    case "planner":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <rect x="28" y="24" width="124" height="86" rx="16" className="fill-white stroke-indigo-200 dark:fill-[#1E2433] dark:stroke-[#2D3748]" strokeWidth="2" />
          <rect x="28" y="24" width="124" height="24" rx="12" className="fill-indigo-600 dark:fill-indigo-500" />
          <rect x="52" y="16" width="8" height="16" rx="4" className="fill-amber-400" />
          <rect x="120" y="16" width="8" height="16" rx="4" className="fill-amber-400" />
          <rect x="44" y="60" width="24" height="18" rx="6" className="fill-indigo-100 dark:fill-indigo-950" />
          <rect x="78" y="60" width="24" height="18" rx="6" className="fill-amber-100 dark:fill-amber-950/60" />
          <rect x="112" y="60" width="24" height="18" rx="6" className="fill-slate-100 dark:fill-[#2D3748]" />
          <rect x="44" y="84" width="92" height="12" rx="6" className="fill-slate-100 dark:fill-[#2D3748]" />
          <circle cx="90" cy="69" r="4" className="fill-amber-500" />
        </svg>
      );
    case "learn":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <circle cx="90" cy="65" r="46" className="fill-indigo-50 dark:fill-[#1E2433]" />
          <path d="M48 48 C68 40 86 44 90 52 C94 44 112 40 132 48 L132 92 C112 84 94 88 90 96 C86 88 68 84 48 92 Z" className="fill-white stroke-indigo-600 dark:fill-[#131824] dark:stroke-indigo-400" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="90" y1="52" x2="90" y2="96" className="stroke-indigo-400" strokeWidth="2" />
          <circle cx="132" cy="34" r="8" className="fill-amber-400" />
        </svg>
      );
    case "documents":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <rect x="42" y="20" width="76" height="92" rx="12" className="fill-indigo-50 stroke-indigo-200 dark:fill-[#1E2433] dark:stroke-[#2D3748]" strokeWidth="2" />
          <rect x="56" y="38" width="48" height="7" rx="3.5" className="fill-indigo-300 dark:fill-indigo-700" />
          <rect x="56" y="54" width="40" height="6" rx="3" className="fill-slate-200 dark:fill-[#2D3748]" />
          <rect x="56" y="68" width="44" height="6" rx="3" className="fill-slate-200 dark:fill-[#2D3748]" />
          <circle cx="122" cy="84" r="22" className="fill-indigo-600 dark:fill-indigo-500" />
          <path d="M122 93 V75 M115 82 L122 75 L129 82" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "past_papers":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <rect x="38" y="28" width="84" height="84" rx="12" className="fill-slate-100 dark:fill-[#1E2433]" />
          <rect x="50" y="18" width="84" height="88" rx="12" className="fill-white stroke-indigo-200 dark:fill-[#131824] dark:stroke-[#2D3748]" strokeWidth="2" />
          <rect x="64" y="34" width="56" height="8" rx="4" className="fill-indigo-600 dark:fill-indigo-400" />
          <rect x="64" y="52" width="44" height="6" rx="3" className="fill-slate-200 dark:fill-[#2D3748]" />
          <rect x="64" y="66" width="52" height="6" rx="3" className="fill-slate-200 dark:fill-[#2D3748]" />
          <circle cx="130" cy="88" r="14" className="fill-amber-400" />
          <path d="M125 88 L129 92 L136 84" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "flashcards":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <rect x="34" y="34" width="104" height="66" rx="14" transform="rotate(-6 34 34)" className="fill-indigo-100 dark:fill-[#1E2433]" />
          <rect x="46" y="26" width="104" height="68" rx="14" className="fill-white stroke-indigo-500 dark:fill-[#131824] dark:stroke-indigo-400" strokeWidth="2" />
          <rect x="68" y="48" width="60" height="8" rx="4" className="fill-indigo-600 dark:fill-indigo-400" />
          <rect x="78" y="64" width="40" height="6" rx="3" className="fill-amber-400" />
        </svg>
      );
    case "mock_exams":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <circle cx="90" cy="68" r="40" className="fill-indigo-50 stroke-indigo-500 dark:fill-[#1E2433] dark:stroke-indigo-400" strokeWidth="2.5" />
          <rect x="78" y="18" width="24" height="8" rx="4" className="fill-amber-400" />
          <path d="M90 46 V68 L106 76" className="stroke-indigo-600 dark:stroke-indigo-400" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="90" cy="68" r="4" className="fill-amber-400" />
        </svg>
      );
    case "groups":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <circle cx="56" cy="58" r="18" className="fill-indigo-100 dark:fill-indigo-950" />
          <circle cx="124" cy="58" r="18" className="fill-amber-100 dark:fill-amber-950/60" />
          <circle cx="90" cy="48" r="22" className="fill-indigo-600 dark:fill-indigo-500" />
          <path d="M56 100 C56 82 124 82 124 100" className="stroke-indigo-400" strokeWidth="4" strokeLinecap="round" />
          <path d="M32 98 C32 86 64 86 64 98" className="stroke-slate-300 dark:stroke-[#2D3748]" strokeWidth="3" strokeLinecap="round" />
          <path d="M116 98 C116 86 148 86 148 98" className="stroke-slate-300 dark:stroke-[#2D3748]" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "dm":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <rect x="24" y="28" width="132" height="74" rx="18" className="fill-indigo-50 dark:fill-[#1E2433]" />
          <rect x="42" y="42" width="70" height="20" rx="10" className="fill-white stroke-indigo-200 dark:fill-[#131824] dark:stroke-[#2D3748]" strokeWidth="2" />
          <rect x="68" y="70" width="70" height="20" rx="10" className="fill-indigo-600 dark:fill-indigo-500" />
          <circle cx="138" cy="32" r="8" className="fill-emerald-500" />
        </svg>
      );
    case "notifications":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <circle cx="90" cy="64" r="42" className="fill-indigo-50 dark:fill-[#1E2433]" />
          <path d="M68 78 L72 56 C72 44 80 36 90 36 C100 36 108 44 108 56 L112 78 Z" className="fill-white stroke-indigo-600 dark:fill-[#131824] dark:stroke-indigo-400" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M82 82 C84 88 96 88 98 82" className="stroke-amber-400" strokeWidth="3" strokeLinecap="round" />
          <circle cx="112" cy="40" r="8" className="fill-amber-400" />
        </svg>
      );
    case "achievements":
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" aria-hidden="true">
          <circle cx="90" cy="54" r="32" className="fill-amber-100 stroke-amber-400 dark:fill-amber-950/50 dark:stroke-amber-400" strokeWidth="2.5" />
          <path d="M90 36 L95 47 L107 49 L98 57 L100 69 L90 63 L80 69 L82 57 L73 49 L85 47 Z" className="fill-amber-400" />
          <path d="M74 82 L68 110 L90 98 L112 110 L106 82" className="fill-indigo-600 dark:fill-indigo-500" />
        </svg>
      );
  }
};
