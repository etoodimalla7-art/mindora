import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, ExpressRevisionPayload } from "../types/mindora";
import {
  EmptyState,
  MindoraCard,
  PageHeader,
} from "../components/MindoraComponents";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { buildExpressRevisionData } from "../utils/expressRevision";
import { resolveApiUrl } from "../utils/apiBase";
import { getAccessToken } from "../utils/authStorage";

function formatTimer(secondsLeft: number): string {
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const ExpressRevisionView: React.FC = () => {
  const { state, isOffline, backendOffline, goBack, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;

  const [subjectOverride, setSubjectOverride] = useState<string>("");
  const [data, setData] = useState<ExpressRevisionPayload>(() =>
    buildExpressRevisionData({
      studyPlans: state.studyPlans,
      decks: state.decks,
      mistakes: state.mistakes,
      isFr,
    })
  );
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [tab, setTab] = useState<"cards" | "formulas" | "mistakes">("cards");
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [running, setRunning] = useState(false);

  const loadData = useCallback(async () => {
    const localFallback = buildExpressRevisionData({
      studyPlans: state.studyPlans,
      decks: state.decks,
      mistakes: state.mistakes,
      preferredSubject: subjectOverride || undefined,
      isFr,
    });
    setData(localFallback);

    if (isOffline || backendOffline) return;
    try {
      const params = new URLSearchParams();
      params.set("lang", isFr ? "FR" : "EN");
      if (subjectOverride) params.set("subject", subjectOverride);
      const token = getAccessToken();
      const res = await fetch(
        resolveApiUrl(`/api/ai/express-revision?${params.toString()}`),
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: "include",
        }
      );
      if (res.ok) {
        const remote = (await res.json()) as ExpressRevisionPayload;
        setData(remote);
      }
    } catch {
      // Keep local offline computation
    }
  }, [backendOffline, isFr, isOffline, state.decks, state.mistakes, state.studyPlans, subjectOverride]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!running || secondsLeft <= 0) {
      if (secondsLeft <= 0 && running) setRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, secondsLeft]);

  const subjectOptions = useMemo(() => {
    const all = Array.from(new Set([...state.user.subjects, ...state.settings.mergedSubjects]));
    return [
      { value: "", label: isFr ? "Auto (prochain examen)" : "Auto (next exam)" },
      ...all.map((sub) => ({ value: sub, label: sub })),
    ];
  }, [isFr, state.settings.mergedSubjects, state.user.subjects]);

  const progressPct = Math.round(((300 - secondsLeft) / 300) * 100);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <PageHeader
        title={isFr ? "Révision Express (5 min)" : "5-Minute Express Revision"}
        subtitle={
          isFr
            ? `${data.examName}${
                typeof data.daysLeft === "number"
                  ? data.daysLeft === 0
                    ? " · Aujourd'hui !"
                    : ` · J-${data.daysLeft}`
                  : ""
              } — 10 cartes critiques, 3 formules clés et vos erreurs fréquentes en ${data.subject}.`
            : `${data.examName}${
                typeof data.daysLeft === "number"
                  ? data.daysLeft === 0
                    ? " · Today!"
                    : ` · ${data.daysLeft}d left`
                  : ""
              } — 10 critical cards, 3 key formulas, and frequent mistakes in ${data.subject}.`
        }
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() => navigate("/ai")}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isFr ? "Tuteur IA" : "AI Tutor"}</span>
          </button>
        }
      />

      {/* Timer + Subject switcher */}
      <MindoraCard className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Zap className="h-7 w-7" />
          </div>
          <div>
            <p className="font-mono text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
              {formatTimer(secondsLeft)}
            </p>
            <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{running ? (isFr ? "Pause" : "Pause") : isFr ? "Démarrer" : "Start"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(300);
            }}
            aria-label={isFr ? "Réinitialiser le chrono" : "Reset timer"}
            className="btn-interactive inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#94A3B8]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <div className="w-48">
            <BottomSheetPicker
              value={subjectOverride}
              sheetTitle={isFr ? "Choisir une matière" : "Focus subject"}
              searchable
              options={subjectOptions}
              onSelect={(val) => setSubjectOverride(val)}
              buttonClassName="mt-0 min-h-[42px] rounded-xl text-xs font-semibold dark:bg-[#0A0E1A]"
            />
          </div>
        </div>
      </MindoraCard>

      {/* Section tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            {
              id: "cards" as const,
              label: isFr
                ? `10 cartes critiques (${data.criticalCards.length})`
                : `10 Critical Cards (${data.criticalCards.length})`,
              icon: Layers,
            },
            {
              id: "formulas" as const,
              label: isFr
                ? `3 formules clés (${data.keyFormulas.length})`
                : `3 Key Formulas (${data.keyFormulas.length})`,
              icon: BookOpen,
            },
            {
              id: "mistakes" as const,
              label: isFr
                ? `Erreurs fréquentes (${data.frequentMistakes.length})`
                : `Frequent Mistakes (${data.frequentMistakes.length})`,
              icon: AlertCircle,
            },
          ]
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#94A3B8]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {tab === "cards" && (
        data.criticalCards.length === 0 ? (
          <EmptyState
            illustration="flashcards"
            title={isFr ? "Aucune carte disponible" : "No flashcards yet"}
            description={
              isFr
                ? "Créez un paquet de flashcards pour qu'il apparaisse automatiquement dans la révision express."
                : "Create a flashcard deck to populate your 5-minute express revision."
            }
            action={
              <button
                type="button"
                onClick={() => navigate("/flashcards")}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                {isFr ? "Ouvrir les Flashcards" : "Open Flashcards"}
              </button>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {data.criticalCards.map((card, idx) => {
              const flipped = Boolean(flippedIds[card.id]);
              return (
                <MindoraCard
                  key={card.id}
                  onClick={() =>
                    setFlippedIds((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
                  }
                  className="cursor-pointer space-y-2 transition hover:border-indigo-400"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-indigo-600 dark:text-[#818CF8]">
                      #{idx + 1} · {card.subject}
                    </span>
                    <span className="text-slate-400">
                      {flipped
                        ? isFr
                          ? "Réponse (tap pour retourner)"
                          : "Answer (tap to flip)"
                        : isFr
                          ? "Question (tap pour voir)"
                          : "Question (tap to reveal)"}
                    </span>
                  </div>
                  <p className="min-h-[3.25rem] whitespace-pre-wrap text-sm font-semibold text-slate-900 dark:text-white">
                    {flipped ? card.back : card.front}
                  </p>
                  <p className="text-[11px] text-slate-400">{card.deckTitle}</p>
                </MindoraCard>
              );
            })}
          </div>
        )
      )}

      {tab === "formulas" && (
        <div className="space-y-3">
          {data.keyFormulas.map((f, idx) => (
            <MindoraCard key={f.id} className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
                {isFr ? `Formule ${idx + 1}` : `Formula ${idx + 1}`} · {f.name}
              </p>
              <div className="rounded-xl bg-slate-50 px-4 py-3 font-mono text-sm font-bold text-slate-900 dark:bg-[#0A0E1A] dark:text-white">
                {f.expression}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{f.note}</p>
            </MindoraCard>
          ))}
        </div>
      )}

      {tab === "mistakes" && (
        data.frequentMistakes.length === 0 ? (
          <EmptyState
            illustration="planner"
            title={isFr ? "Aucune erreur enregistrée" : "No mistakes recorded yet"}
            description={
              isFr
                ? "Faites un examen blanc ou un quiz : vos erreurs à revoir avant l'examen s'afficheront ici."
                : "Take a mock exam or quiz to automatically collect frequent mistakes here."
            }
            action={
              <button
                type="button"
                onClick={() => navigate("/mock-exams")}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                {isFr ? "Faire un examen blanc" : "Start Mock Exam"}
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {data.frequentMistakes.map((m) => (
              <MindoraCard key={m.id} className="space-y-2">
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {m.subject}
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{m.question}</p>
                <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {isFr ? "Bonne réponse :" : "Correct answer:"} {m.correctAnswer}
                </p>
                {m.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{m.explanation}</p>
                )}
              </MindoraCard>
            ))}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => navigate("/mistakes")}
                className="btn-interactive inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              >
                {isFr ? "Ouvrir le carnet d'erreurs complet →" : "Open full mistake notebook →"}
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
};
