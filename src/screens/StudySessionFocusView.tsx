import React, { useEffect, useState } from "react";
import { CheckCircle2, Pause, Play, RotateCcw } from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, SessionStatus } from "../types/mindora";
import { MindoraCard, PageHeader } from "../components/MindoraComponents";

export const StudySessionFocusView: React.FC<{ sessionId: string }> = ({ sessionId }) => {
  const { state, goBack, completeStudySession } = useMindora();
  const isFr = state.language === AppLanguage.FR;

  const session = state.studyPlans
    .flatMap((p) => p.sessions)
    .find((s) => s.id === sessionId);

  const initialSeconds = (session?.durationMinutes || 30) * 60;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState(session?.notes || "");
  const deadlineRef = React.useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      deadlineRef.current = null;
      return;
    }
    if (!deadlineRef.current) {
      deadlineRef.current = Date.now() + secondsLeft * 1000;
    }
    const tick = () => {
      if (!deadlineRef.current) return;
      const rem = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) {
        setRunning(false);
      }
    };
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  if (!session) {
    return (
      <div className="space-y-4">
        <PageHeader title={isFr ? "Séance introuvable" : "Session not found"} onBack={goBack} />
      </div>
    );
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const elapsedPct = Math.round(((initialSeconds - secondsLeft) / initialSeconds) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-4">
      <PageHeader
        title={session.topic}
        subtitle={`${session.subject} · ${session.durationMinutes} min · ${
          isFr
            ? "Chronomètre local + notes enregistrées automatiquement"
            : "Local timer + notes saved on completion"
        }`}
        onBack={goBack}
      />

      <MindoraCard className="p-4 text-center sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-[#818CF8]">
          {isFr ? "Mode Concentration" : "Deep Focus Timer"}
        </p>
        <div className="mt-4 font-mono text-5xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white sm:text-6xl">
          {mm}:{ss}
        </div>
        <div className="mx-auto mt-4 h-2 max-w-sm overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all dark:bg-[#818CF8]"
            style={{ width: `${Math.max(2, elapsedPct)}%` }}
          />
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!running && secondsLeft === 0) {
                setSecondsLeft(initialSeconds);
              }
              setRunning((r) => !r);
            }}
            className="btn-interactive inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{running ? (isFr ? "Pause" : "Pause") : (isFr ? "Démarrer" : "Start Timer")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              deadlineRef.current = null;
              setRunning(false);
              setSecondsLeft(initialSeconds);
            }}
            aria-label={isFr ? "Réinitialiser le minuteur" : "Reset timer"}
            className="btn-interactive inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-[#2D3748] dark:text-slate-300 dark:hover:bg-[#1E2433]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </MindoraCard>

      <MindoraCard className="space-y-4 p-4 sm:p-6">
        <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
          {isFr ? "Notes de séance" : "Session Takeaways & Notes"}
        </label>
        <textarea
          rows={4}
          enterKeyHint="done"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={
            isFr
              ? "Formules retenues, erreurs à éviter..."
              : "Key formulas mastered, tricky steps to revisit..."
          }
          className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
        />

        <div className="flex justify-end">
          <button
            type="button"
            disabled={session.status === SessionStatus.COMPLETED || saving}
            onClick={async () => {
              setSaving(true);
              await completeStudySession(session.id, notes);
              setSaving(false);
              goBack();
            }}
            className="btn-interactive inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 sm:w-auto"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {session.status === SessionStatus.COMPLETED
                ? isFr
                  ? "Déjà terminée"
                  : "Already Completed"
                : isFr
                  ? "Terminer la séance"
                  : "Complete Session"}
            </span>
          </button>
        </div>
      </MindoraCard>
    </div>
  );
};
