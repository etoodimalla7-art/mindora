import React from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { evaluatePasswordStrength } from "../utils/passwordPolicy";

interface PasswordStrengthMeterProps {
  password: string;
  isFr: boolean;
}

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({
  password,
  isFr,
}) => {
  const status = evaluatePasswordStrength(password);

  const label =
    status.level === "strong"
      ? isFr
        ? "Fort"
        : "Strong"
      : status.level === "good"
        ? isFr
          ? "Bon"
          : "Good"
        : status.level === "fair"
          ? isFr
            ? "Moyen"
            : "Fair"
          : isFr
            ? "Faible"
            : "Weak";

  const activeBarClass =
    status.level === "strong"
      ? "bg-emerald-500 dark:bg-emerald-400"
      : status.level === "good"
        ? "bg-indigo-500 dark:bg-[#818CF8]"
        : status.level === "fair"
          ? "bg-amber-500 dark:bg-amber-400"
          : "bg-rose-500 dark:bg-rose-400";

  const labelClass =
    status.level === "strong"
      ? "text-emerald-700 dark:text-emerald-400"
      : status.level === "good"
        ? "text-indigo-700 dark:text-[#818CF8]"
        : status.level === "fair"
          ? "text-amber-700 dark:text-amber-400"
          : "text-rose-700 dark:text-rose-400";

  const rules = [
    {
      ok: status.rules.minLength,
      text: isFr ? "8 caractères minimum" : "At least 8 characters",
    },
    {
      ok: status.rules.hasUpper,
      text: isFr ? "1 majuscule (A-Z)" : "1 uppercase letter (A-Z)",
    },
    {
      ok: status.rules.hasLower,
      text: isFr ? "1 minuscule (a-z)" : "1 lowercase letter (a-z)",
    },
    {
      ok: status.rules.hasDigit,
      text: isFr ? "1 chiffre (0-9)" : "1 digit (0-9)",
    },
  ];

  return (
    <div className="mt-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-slate-600 dark:text-[#94A3B8]">
          {isFr ? "Robustesse du mot de passe" : "Password strength"}
        </span>
        <span className={`font-bold ${labelClass}`}>
          {password ? label : isFr ? "Requis" : "Required"}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-colors ${
              password && status.score >= step
                ? activeBarClass
                : "bg-slate-200 dark:bg-[#1E2433]"
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        {rules.map((rule) => (
          <div
            key={rule.text}
            className={`flex items-center gap-1.5 text-[11px] ${
              rule.ok
                ? "font-semibold text-emerald-700 dark:text-emerald-400"
                : "text-slate-500 dark:text-[#94A3B8]"
            }`}
          >
            {rule.ok ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 opacity-50" />
            )}
            <span className="truncate">{rule.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
