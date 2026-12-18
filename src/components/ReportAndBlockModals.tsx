import React, { useEffect, useState } from "react";
import { Ban, Check, Flag, Loader2, ShieldAlert } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { AppLanguage, ReportTargetType } from "../types/mindora";
import { useMindora } from "../store/MindoraContext";

interface ReportContentSheetProps {
  open: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string;
  parentId?: string;
  previewText?: string;
}

export const ReportContentSheet: React.FC<ReportContentSheetProps> = ({
  open,
  onClose,
  targetType,
  targetId,
  parentId,
  previewText,
}) => {
  const { state, submitContentReport } = useMindora();
  const isFr = state.language === AppLanguage.FR;

  const presetReasons = isFr
    ? [
        "Harcèlement ou propos offensants",
        "Spam ou publicité non sollicitée",
        "Contenu inapproprié ou dangereux",
        "Information académique trompeuse",
      ]
    : [
        "Harassment or abusive language",
        "Spam or unsolicited advertising",
        "Inappropriate or unsafe content",
        "Misleading academic information",
      ];

  const [selectedPreset, setSelectedPreset] = useState<string>(presetReasons[0]);
  const [customNote, setCustomNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedPreset(presetReasons[0]);
      setCustomNote("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !targetId) return;
    const reason = customNote.trim()
      ? `${selectedPreset} — ${customNote.trim()}`
      : selectedPreset;
    setSubmitting(true);
    const ok = await submitContentReport({
      targetType,
      targetId,
      parentId,
      reason,
    });
    setSubmitting(false);
    if (ok) onClose();
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={isFr ? "Signaler ce contenu" : "Report Content"}
      subtitle={
        isFr
          ? "Nos modérateurs examineront ce signalement rapidement."
          : "Our moderation team will review this report promptly."
      }
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {previewText && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 line-clamp-2 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]">
            {previewText}
          </div>
        )}

        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 dark:divide-[#2D3748] dark:border-[#2D3748]">
          {presetReasons.map((reason) => {
            const active = selectedPreset === reason;
            return (
              <button
                key={reason}
                type="button"
                onClick={() => setSelectedPreset(reason)}
                className={`flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition ${
                  active
                    ? "bg-indigo-50/80 font-semibold text-indigo-700 dark:bg-[#1E2433] dark:text-[#818CF8]"
                    : "bg-white text-slate-700 hover:bg-slate-50 dark:bg-[#131824] dark:text-[#E2E8F0]"
                }`}
              >
                <span>{reason}</span>
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
            {isFr ? "Précisions (optionnel)" : "Additional details (optional)"}
          </label>
          <textarea
            rows={2}
            maxLength={240}
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder={
              isFr
                ? "Ajoutez du contexte pour l'équipe de modération..."
                : "Add any context for the moderation team..."
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-interactive inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
          >
            {isFr ? "Annuler" : "Cancel"}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-interactive inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
            <span>{isFr ? "Envoyer le signalement" : "Submit Report"}</span>
          </button>
        </div>
      </form>
    </ResponsiveModal>
  );
};

interface BlockUserConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
  onBlocked?: () => void;
}

export const BlockUserConfirmSheet: React.FC<BlockUserConfirmSheetProps> = ({
  open,
  onClose,
  userId,
  userName,
  onBlocked,
}) => {
  const { state, blockUser } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (submitting || !userId) return;
    setSubmitting(true);
    const ok = await blockUser(userId);
    setSubmitting(false);
    if (ok) {
      onClose();
      onBlocked?.();
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={isFr ? `Bloquer ${userName} ?` : `Block ${userName}?`}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/30">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <div className="space-y-1 text-xs leading-relaxed text-slate-700 dark:text-[#E2E8F0]">
            <p className="font-bold text-slate-900 dark:text-white">
              {isFr ? "Effets immédiats du blocage :" : "What happens immediately:"}
            </p>
            <p>
              {isFr
                ? "• Ses messages sont immédiatement masqués dans les groupes et conversations privées."
                : "• Their messages are immediately hidden from your groups and direct messages."}
            </p>
            <p>
              {isFr
                ? "• Cette personne ne pourra plus vous envoyer de message ni vous défier en duel."
                : "• They can no longer send you direct messages or battle challenges."}
            </p>
            <p className="text-slate-500 dark:text-[#94A3B8]">
              {isFr
                ? "Vous pouvez débloquer cet utilisateur à tout moment dans Paramètres > Confidentialité."
                : "You can unblock this user anytime in Settings > Privacy."}
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-interactive inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
          >
            {isFr ? "Annuler" : "Cancel"}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="btn-interactive inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
            <span>{isFr ? "Confirmer le blocage" : "Confirm Block"}</span>
          </button>
        </div>
      </div>
    </ResponsiveModal>
  );
};
