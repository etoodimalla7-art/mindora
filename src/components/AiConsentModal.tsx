import React from "react";
import { ShieldCheck, Sparkles, Lock, FileText } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { AppLanguage } from "../types/mindora";
import { useMindora } from "../store/MindoraContext";

export const AiConsentModal: React.FC = () => {
  const {
    state,
    aiConsentModalOpen,
    resolveAiConsentPrompt,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;

  return (
    <ResponsiveModal
      open={aiConsentModalOpen}
      onClose={() => resolveAiConsentPrompt(false)}
      title={
        isFr
          ? "Confidentialité & Utilisation de l'IA"
          : "AI Data Processing & Privacy"
      }
      subtitle={
        isFr
          ? "Consentement requis avant votre première requête vers Google Gemini."
          : "Consent required before your first request to Google Gemini."
      }
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0 text-xs leading-relaxed text-slate-700 dark:text-[#E2E8F0]">
            <p className="font-bold text-slate-900 dark:text-white">
              {isFr
                ? "Fournisseur IA utilisé : Google Gemini"
                : "AI Provider Used: Google Gemini"}
            </p>
            <p className="mt-1">
              {isFr
                ? "Pour générer des explications, flashcards, quiz et analyses d'exercices, MINDORA transmet de façon sécurisée vos requêtes pédagogiques à Google Gemini."
                : "To generate explanations, flashcards, quizzes, and exercise solutions, MINDORA securely sends your study prompts to Google Gemini."}
            </p>
          </div>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            <FileText className="h-3.5 w-3.5 text-indigo-600 dark:text-[#818CF8]" />
            <span>
              {isFr ? "Données envoyées au fournisseur IA" : "Data sent to the AI provider"}
            </span>
          </p>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-[#E2E8F0]">
            <li>
              •{" "}
              {isFr
                ? "Le texte de votre question et le contexte récent de la conversation d'étude"
                : "Your question text and recent study session context"}
            </li>
            <li>
              •{" "}
              {isFr
                ? "La matière, le niveau scolaire et le thème que vous sélectionnez"
                : "The subject, grade level, and topic you select"}
            </li>
            <li>
              •{" "}
              {isFr
                ? "Les extraits de documents PDF ou photos d'exercices que vous joignez volontairement"
                : "PDF excerpts or exercise photos you explicitly attach"}
            </li>
          </ul>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:bg-[#1E2433] dark:text-[#E2E8F0]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            {isFr
              ? "Votre e-mail, numéro de téléphone et mot de passe ne sont jamais envoyés au fournisseur IA. Vous pouvez révoquer cet accord à tout moment dans Paramètres > Confidentialité."
              : "Your email, phone number, and password are never shared with the AI provider. You can withdraw consent anytime in Settings > Privacy."}
          </span>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => resolveAiConsentPrompt(false)}
            className="btn-interactive inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
          >
            {isFr ? "Refuser" : "Decline"}
          </button>
          <button
            type="button"
            onClick={() => resolveAiConsentPrompt(true)}
            className="btn-interactive inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>
              {isFr ? "Accepter et continuer" : "Accept & Continue"}
            </span>
          </button>
        </div>
      </div>
    </ResponsiveModal>
  );
};
