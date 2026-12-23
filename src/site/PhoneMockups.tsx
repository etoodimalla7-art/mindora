import React from "react";
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Layers,
  MessageSquare,
  Sparkles,
  Swords,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { SiteFeatureItem } from "../i18n/site";

export const PhoneFrame: React.FC<{
  children: React.ReactNode;
  className?: string;
  compact?: boolean;
}> = ({ children, className = "", compact = false }) => {
  return (
    <div
      className={`relative mx-auto w-full ${
        compact ? "max-w-[276px]" : "max-w-[318px]"
      } rounded-[40px] bg-slate-950 p-[9px] shadow-[0_28px_64px_-20px_rgba(15,23,42,0.28)] ring-1 ring-slate-900/20 dark:bg-slate-900 dark:shadow-[0_28px_64px_-18px_rgba(0,0,0,0.7)] dark:ring-white/15 ${className}`}
    >
      <div className="overflow-hidden rounded-[31px] bg-white text-slate-900 ring-1 ring-white/10">
        {/* Status bar + Dynamic Island */}
        <div className="flex items-center justify-between bg-white px-5 pb-1.5 pt-2.5 text-[10px] font-semibold text-slate-900">
          <span className="font-mono tabular-nums">9:41</span>
          <div className="flex h-[18px] w-[72px] items-center justify-center rounded-full bg-slate-950">
            <span className="h-1.5 w-6 rounded-full bg-slate-800" />
          </div>
          <span className="flex items-center gap-1 text-[9px] text-slate-500">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
            5G
          </span>
        </div>
        {children}
      </div>
    </div>
  );
};

export const HeroDashboardMockup: React.FC<{
  isFr: boolean;
  label: string;
  greeting: string;
  readinessLabel: string;
  streakLabel: string;
  nextExam: string;
}> = ({ isFr, label, greeting, readinessLabel, streakLabel, nextExam }) => {
  return (
    <PhoneFrame>
      <div className="space-y-3.5 bg-white p-4 text-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500">{label}</p>
            <p className="font-display text-sm font-bold text-slate-900">{greeting}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 font-display text-xs font-bold text-white">
            AN
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
              <span>{readinessLabel}</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">78%</p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div className="h-full w-[78%] rounded-full bg-indigo-600" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              <span>{streakLabel}</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
              12 {isFr ? "j" : "d"}
            </p>
            <p className="mt-1 text-[10px] font-medium text-emerald-600">
              {isFr ? "Objectif du jour validé" : "Daily target met"}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-indigo-600 p-3.5 text-white">
          <div className="flex items-center justify-between text-[11px] text-indigo-100">
            <span>{isFr ? "Tuteur IA · Mode RAG" : "AI Tutor · RAG Mode"}</span>
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <p className="mt-1 text-xs font-semibold leading-snug">
            {isFr
              ? "Dérivée de f(x) = ln(x² + 1) expliquée étape par étape"
              : "Derivative of f(x) = ln(x² + 1) solved step by step"}
          </p>
          <p className="mt-1.5 text-[10px] text-indigo-200">
            {isFr ? "Source : Cours Analyse p. 4" : "Source: Calculus Notes p. 4"}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-600" />
              <div>
                <p className="text-[11px] font-semibold text-slate-900">{nextExam}</p>
                <p className="text-[10px] text-slate-500">
                  {isFr ? "25 min révision programmées" : "25 min focus session scheduled"}
                </p>
              </div>
            </div>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-amber-500" />
              <div>
                <p className="text-[11px] font-semibold text-slate-900">
                  {isFr ? "Fiches SM-2 dues" : "Due SM-2 Flashcards"}
                </p>
                <p className="text-[10px] text-slate-500">
                  {isFr ? "14 cartes · Physique & Chimie" : "14 cards · Physics & Chemistry"}
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-indigo-600 tabular-nums">14</span>
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
};

export const FeaturePhoneMockup: React.FC<{
  type: SiteFeatureItem["mockupType"];
  isFr: boolean;
}> = ({ type, isFr }) => {
  return (
    <PhoneFrame compact>
      <div className="min-h-[316px] bg-white p-4 text-slate-900">
        {type === "ai_tutor" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-900">AI Tutor</span>
              <span className="text-[11px] font-semibold text-indigo-600">Document RAG</span>
            </div>
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-3 py-2 text-[11px] text-white">
              {isFr
                ? "Explique la loi d'Ohm selon mon PDF de Physique."
                : "Explain Ohm's law using my Physics PDF."}
            </div>
            <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-700">
              <p className="font-semibold text-slate-900">U = R × I</p>
              <p className="mt-1">
                {isFr
                  ? "La tension aux bornes d'un dipôle ohmique est proportionnelle à l'intensité."
                  : "Voltage across an ohmic resistor is directly proportional to current."}
              </p>
              <p className="mt-2 border-t border-slate-200 pt-1.5 text-[10px] font-medium text-indigo-600">
                {isFr ? "Source · Électrocinétique_1ère.pdf" : "Source · Circuits_Notes.pdf"}
              </p>
            </div>
          </div>
        )}

        {type === "past_papers" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-900">
                {isFr ? "Annales officielles" : "Official Past Papers"}
              </span>
              <FileText className="h-4 w-4 text-indigo-600" />
            </div>
            {[
              { title: "BAC C Mathematics · 2024", tag: isFr ? "Corrigé inclus" : "Mark scheme" },
              { title: "GCE A-Level Physics P2 · 2023", tag: isFr ? "Hors ligne" : "Offline ready" },
              { title: "Probatoire D SVT · 2022", tag: isFr ? "Corrigé inclus" : "Mark scheme" },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-slate-200 p-2.5">
                <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                <p className="mt-0.5 text-[10px] font-medium text-emerald-600">{item.tag}</p>
              </div>
            ))}
          </div>
        )}

        {type === "flashcards" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-900">SM-2 Spaced Repetition</span>
              <span className="font-mono text-[11px] font-semibold text-indigo-600 tabular-nums">
                4 / 12
              </span>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-center">
              <p className="text-[10px] font-semibold text-indigo-600">
                {isFr ? "Question · Chimie Organique" : "Prompt · Organic Chemistry"}
              </p>
              <p className="mt-2 font-display text-sm font-bold text-slate-900">
                {isFr ? "Formule générale d'un alcène ?" : "General formula of an alkene?"}
              </p>
              <p className="mt-2 font-mono text-xs font-semibold text-emerald-700">CnH2n</p>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-semibold">
              <div className="rounded-lg border border-slate-200 py-2 text-rose-600">
                {isFr ? "Revoir (1j)" : "Again (1d)"}
              </div>
              <div className="rounded-lg border border-slate-200 py-2 text-amber-600">
                {isFr ? "Bien (6j)" : "Good (6d)"}
              </div>
              <div className="rounded-lg border border-indigo-200 bg-indigo-600 py-2 text-white">
                {isFr ? "Facile (14j)" : "Easy (14d)"}
              </div>
            </div>
          </div>
        )}

        {type === "mock_exams" && (
          <div className="space-y-3 text-center">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-left">
              <span className="text-xs font-bold text-slate-900">
                {isFr ? "Examen Blanc" : "Mock Exam"}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-600 tabular-nums">
                <Clock className="h-3.5 w-3.5" /> 42:18
              </span>
            </div>
            <svg viewBox="0 0 100 100" className="mx-auto h-24 w-24">
              <circle cx="50" cy="50" r="40" fill="none" stroke="#E2E8F0" strokeWidth="9" />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#4F46E5"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray="251.2"
                strokeDashoffset="42"
                transform="rotate(-90 50 50)"
              />
              <text
                x="50"
                y="54"
                textAnchor="middle"
                className="fill-slate-900 font-mono text-lg font-bold"
              >
                83%
              </text>
            </svg>
            <p className="text-xs font-semibold text-slate-900">
              {isFr ? "15 / 18 réponses justes" : "15 / 18 correct answers"}
            </p>
            <p className="text-[11px] text-slate-500">
              {isFr
                ? "Corrigé complet disponible par notion"
                : "Full step-by-step rubric unlocked"}
            </p>
          </div>
        )}

        {type === "planner" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-900">
                {isFr ? "Feuille de route" : "Study Roadmap"}
              </span>
              <Calendar className="h-4 w-4 text-indigo-600" />
            </div>
            {[
              { time: "17:00", sub: "Maths · Intégrales", done: true },
              { time: "18:00", sub: "Physics · Electromagnetism", done: false },
              { time: "19:30", sub: isFr ? "Révision SM-2" : "SM-2 Review", done: false },
            ].map((slot) => (
              <div
                key={slot.time}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2"
              >
                <div>
                  <p className="font-mono text-[10px] font-semibold text-indigo-600 tabular-nums">
                    {slot.time}
                  </p>
                  <p className="text-xs font-semibold text-slate-900">{slot.sub}</p>
                </div>
                <CheckCircle2
                  className={`h-4 w-4 ${slot.done ? "text-emerald-500" : "text-slate-300"}`}
                />
              </div>
            ))}
          </div>
        )}

        {type === "study_groups" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-900">Terminale C · Yaoundé</span>
              <Users className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="rounded-xl bg-slate-100 p-2.5 text-[11px]">
              <p className="font-semibold text-slate-900">Paul M.</p>
              <p className="text-slate-600">
                {isFr
                  ? "Qui a résolu l'exercice 3 des nombres complexes ?"
                  : "Anyone solved question 3 on complex numbers?"}
              </p>
            </div>
            <div className="ml-auto max-w-[85%] rounded-xl bg-indigo-600 p-2.5 text-[11px] text-white">
              {isFr
                ? "Voici la fiche PDF + ma note vocale de 25s !"
                : "Here is the PDF note + my 25s voice explanation!"}
            </div>
          </div>
        )}

        {type === "progress" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-900">
                {isFr ? "Analytique réelle" : "Real Analytics"}
              </span>
              <span className="font-mono text-xs font-bold text-amber-600 tabular-nums">
                12 {isFr ? "jours" : "days"}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {[1, 2, 3, 2, 4, 3, 1, 2, 4, 3, 2, 1, 3, 4].map((lvl, idx) => (
                <div
                  key={idx}
                  className={`h-5 rounded ${
                    lvl === 4
                      ? "bg-indigo-600"
                      : lvl === 3
                        ? "bg-indigo-400"
                        : lvl === 2
                          ? "bg-indigo-200"
                          : "bg-slate-100"
                  }`}
                />
              ))}
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-600">Mathematics</span>
                <span className="font-mono font-bold tabular-nums">84%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Physics</span>
                <span className="font-mono font-bold tabular-nums">71%</span>
              </div>
            </div>
          </div>
        )}

        {type === "gamification" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-900">
                {isFr ? "Duels & Classement" : "Battles & Leaderboard"}
              </span>
              <Swords className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-600" />
                <p className="text-xs font-bold text-slate-900">
                  {isFr ? "Série 7 jours débloquée" : "7-Day Streak Unlocked"}
                </p>
              </div>
              <p className="mt-0.5 text-[10px] text-amber-700">+100 XP</p>
            </div>
            {[
              { rank: "1", name: "Amina N.", xp: "1 240 XP" },
              { rank: "2", name: "Boris K.", xp: "1 120 XP" },
            ].map((row) => (
              <div
                key={row.rank}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <span className="font-semibold text-slate-900">
                  #{row.rank} · {row.name}
                </span>
                <span className="font-mono font-bold text-indigo-600 tabular-nums">{row.xp}</span>
              </div>
            ))}
          </div>
        )}

        {type === "profile" && (
          <div className="space-y-2.5">
            <div className="h-14 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600" />
            <div className="-mt-7 flex items-end gap-2.5 px-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-slate-900 font-display text-xs font-bold text-white">
                AN
              </div>
              <div className="pb-0.5">
                <p className="text-xs font-bold text-slate-900">Amina Njoya</p>
                <p className="text-[10px] text-slate-500">Lycée Leclerc · Yaoundé</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-center text-[11px]">
              <div className="rounded-lg border border-slate-200 py-2">
                <UserCheck className="mx-auto h-3.5 w-3.5 text-indigo-600" />
                <span className="mt-1 block font-semibold">{isFr ? "Suivi" : "Following"}</span>
              </div>
              <div className="rounded-lg border border-slate-200 py-2">
                <MessageSquare className="mx-auto h-3.5 w-3.5 text-indigo-600" />
                <span className="mt-1 block font-semibold">Message</span>
              </div>
            </div>
          </div>
        )}

        {type === "support" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-900">Contribute & Help</span>
              <BookOpen className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs">
              <p className="font-semibold text-emerald-900">
                {isFr ? "Cours approuvé (+5 crédits)" : "Notes Approved (+5 credits)"}
              </p>
              <p className="text-[10px] text-emerald-700">Annale_Maths_2024.pdf</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-indigo-600">
              {isFr ? "Contacter le support WhatsApp →" : "Contact WhatsApp Support →"}
            </div>
          </div>
        )}
      </div>
    </PhoneFrame>
  );
};
