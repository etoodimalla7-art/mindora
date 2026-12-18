import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Download,
  FileText,
  Filter,
  GraduationCap,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, MistakeEntry } from "../types/mindora";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { EmptyState, MindoraCard, PageHeader, ProgressBar } from "../components/MindoraComponents";
import { triggerConfetti, triggerHaptic } from "../utils/feedback";
import { exportMistakeNotebook, StudyExportFormat } from "../utils/studyExport";

export const MistakeNotebookView: React.FC = () => {
  const { state, goBack, navigate, fetchMistakes, reviewMistake, showToast } = useMindora();
  const isFr = state.language === AppLanguage.FR;

  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");
  const [statusTab, setStatusTab] = useState<"pending" | "mastered" | "all">("pending");

  // Targeted remediation state
  const [remediationQueue, setRemediationQueue] = useState<MistakeEntry[] | null>(null);
  const [remediationIndex, setRemediationIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [sessionCorrectCount, setSessionCorrectCount] = useState(0);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<StudyExportFormat | null>(null);

  useEffect(() => {
    fetchMistakes().catch(() => {});
  }, [fetchMistakes]);

  const subjects = useMemo(() => {
    const set = new Set<string>(state.mistakes.map((m) => m.subject));
    return ["ALL", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [state.mistakes]);

  const pendingTotal = useMemo(
    () => state.mistakes.filter((m) => m.status === "pending").length,
    [state.mistakes]
  );
  const masteredTotal = useMemo(
    () => state.mistakes.filter((m) => m.status === "mastered").length,
    [state.mistakes]
  );
  const masteryPct =
    state.mistakes.length > 0 ? Math.round((masteredTotal / state.mistakes.length) * 100) : 0;

  const filteredMistakes = useMemo(() => {
    return state.mistakes.filter((m) => {
      if (subjectFilter !== "ALL" && m.subject !== subjectFilter) return false;
      if (sourceFilter !== "ALL" && m.sourceType !== sourceFilter) return false;
      if (statusTab !== "all" && m.status !== statusTab) return false;
      return true;
    });
  }, [state.mistakes, subjectFilter, sourceFilter, statusTab]);

  const pendingFiltered = useMemo(
    () => filteredMistakes.filter((m) => m.status === "pending"),
    [filteredMistakes]
  );

  const startTargetedReview = (entries: MistakeEntry[]) => {
    if (entries.length === 0) return;
    triggerHaptic(12);
    setRemediationQueue(entries);
    setRemediationIndex(0);
    setSelectedChoice(null);
    setSessionCorrectCount(0);
  };

  const handleExportMistakes = async (format: StudyExportFormat) => {
    const targetEntries =
      filteredMistakes.length > 0 ? filteredMistakes : state.mistakes;
    if (targetEntries.length === 0 || exportingFormat) return;
    triggerHaptic(10);
    setExportingFormat(format);
    try {
      const filterParts = [
        subjectFilter === "ALL"
          ? isFr
            ? "Toutes matières"
            : "All subjects"
          : subjectFilter,
        statusTab === "pending"
          ? isFr
            ? "À revoir"
            : "Pending"
          : statusTab === "mastered"
            ? isFr
              ? "Maîtrisées"
              : "Mastered"
            : isFr
              ? "Toutes"
              : "All",
      ];
      const res = await exportMistakeNotebook(
        targetEntries,
        {
          filterSummary: filterParts.join(" · "),
        },
        format,
        isFr
      );
      if (res.mode === "native_share") {
        showToast(
          isFr
            ? `Carnet exporté et prêt au partage (${res.fileName})`
            : `Mistake sheet saved & ready to share (${res.fileName})`,
          "success"
        );
      } else if (res.mode === "native_saved") {
        showToast(
          isFr
            ? `Enregistré hors-ligne sur l'appareil (${res.fileName})`
            : `Saved offline to device (${res.fileName})`,
          "success"
        );
      } else {
        showToast(
          isFr
            ? `Téléchargement lancé (${res.fileName})`
            : `Download started (${res.fileName})`,
          "success"
        );
      }
    } catch {
      showToast(
        isFr ? "Échec de l'export du carnet." : "Could not export mistake sheet.",
        "error"
      );
    } finally {
      setExportingFormat(null);
    }
  };

  // Interactive Remediation Mode
  if (remediationQueue !== null) {
    const activeItem = remediationQueue[remediationIndex];
    const total = remediationQueue.length;

    if (!activeItem) {
      const rate = total > 0 ? Math.round((sessionCorrectCount / total) * 100) : 0;
      return (
        <div className="mx-auto max-w-lg space-y-6 py-6 text-center">
          <PageHeader
            title={isFr ? "Révision ciblée terminée" : "Targeted Review Complete"}
            subtitle={isFr ? "Carnet d'erreurs · Bilan de session" : "Mistake Notebook · Session Summary"}
            onBack={() => setRemediationQueue(null)}
          />
          <MindoraCard className="space-y-4 p-6 sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {sessionCorrectCount}/{total} {isFr ? "réussies" : "corrected"} ({rate}%)
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#94A3B8]">
              {isFr
                ? "Les questions réussies passent automatiquement dans « Maîtrisées ». Les autres restent à revoir."
                : "Correctly answered items are now marked Mastered. Remaining mistakes stay queued for your next review."}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRemediationQueue(null)}
                className="btn-interactive min-h-[48px] rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isFr ? "Retour au carnet" : "Back to Notebook"}
              </button>
            </div>
          </MindoraCard>
        </div>
      );
    }

    const choices =
      activeItem.options && activeItem.options.length > 0
        ? activeItem.options
        : [activeItem.correctAnswer, activeItem.userAnswer || (isFr ? "Autre réponse" : "Other answer")].filter(
            (v, i, arr) => v && arr.indexOf(v) === i
          );
    const isAnswered = selectedChoice !== null;
    const isCorrect =
      isAnswered &&
      selectedChoice.trim().toLowerCase() === activeItem.correctAnswer.trim().toLowerCase();

    const handlePickOption = async (opt: string) => {
      if (isAnswered || submittingReview) return;
      triggerHaptic(10);
      setSelectedChoice(opt);
      setSubmittingReview(true);
      const res = await reviewMistake(activeItem.id, opt);
      setSubmittingReview(false);
      if (res.isCorrect) {
        setSessionCorrectCount((n) => n + 1);
      }
    };

    const handleNext = () => {
      triggerHaptic(8);
      if (remediationIndex + 1 >= total) {
        if (sessionCorrectCount > 0) {
          triggerConfetti("standard");
        }
        setRemediationIndex(total);
        return;
      }
      setRemediationIndex((i) => i + 1);
      setSelectedChoice(null);
    };

    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <PageHeader
          title={isFr ? "Révision ciblée" : "Targeted Remediation"}
          subtitle={`${isFr ? "Question" : "Question"} ${remediationIndex + 1}/${total} · ${activeItem.subject} · ${activeItem.topic}`}
          onBack={() => setRemediationQueue(null)}
        />

        <ProgressBar value={Math.round(((remediationIndex + (isAnswered ? 1 : 0)) / total) * 100)} />

        <MindoraCard className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
            <span>
              {activeItem.examTitle} ·{" "}
              {activeItem.sourceType === "quiz" ? "Quiz IA" : isFr ? "Examen blanc" : "Mock Exam"}
            </span>
            <span className="font-mono text-rose-600 tabular-nums dark:text-rose-400">
              {isFr ? `Ratée ${activeItem.errorCount}×` : `Missed ${activeItem.errorCount}×`}
            </span>
          </div>

          <p className="font-display text-lg font-bold leading-snug text-slate-900 dark:text-white">
            {activeItem.prompt}
          </p>

          <div className="space-y-2.5">
            {choices.map((opt) => {
              const optionCorrect =
                opt.trim().toLowerCase() === activeItem.correctAnswer.trim().toLowerCase();
              const isPicked = selectedChoice === opt;
              let cls =
                "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]";
              if (isAnswered) {
                if (optionCorrect) {
                  cls =
                    "border-emerald-500 bg-emerald-50 font-semibold text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200";
                } else if (isPicked) {
                  cls =
                    "border-rose-500 bg-rose-50 font-semibold text-rose-800 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-200";
                } else {
                  cls =
                    "border-slate-200 bg-white/60 text-slate-400 dark:border-[#2D3748] dark:bg-[#0A0E1A]/50 dark:text-slate-500";
                }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isAnswered || submittingReview}
                  onClick={() => handlePickOption(opt)}
                  className={`btn-interactive flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${cls}`}
                >
                  <span className="flex-1">{opt}</span>
                  {isAnswered && optionCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                  {isAnswered && isPicked && !optionCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className="space-y-4">
              <div
                className={`rounded-xl border p-4 text-xs leading-relaxed ${
                  isCorrect
                    ? "border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                    : "border-amber-300 bg-amber-50/80 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                }`}
              >
                <p className="font-bold">
                  {isCorrect
                    ? isFr
                      ? "Bravo ! Erreur corrigée et marquée comme maîtrisée."
                      : "Correct! Marked as mastered."
                    : isFr
                      ? `Bonne réponse : ${activeItem.correctAnswer}`
                      : `Correct answer: ${activeItem.correctAnswer}`}
                </p>
                {activeItem.explanation && <p className="mt-1.5 opacity-90">{activeItem.explanation}</p>}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="btn-interactive min-h-[48px] w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {remediationIndex + 1 >= total
                  ? isFr
                    ? "Voir le bilan"
                    : "View Summary"
                  : isFr
                    ? "Question suivante →"
                    : "Next Question →"}
              </button>
            </div>
          )}
        </MindoraCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isFr ? "Carnet d'erreurs" : "Mistake Notebook"}
        subtitle={
          isFr
            ? "Toutes vos questions ratées en Quiz et Examens blancs, regroupées pour les corriger sans rien oublier."
            : "Every missed Quiz & Mock Exam question collected automatically so you can drill weak spots."
        }
        onBack={goBack}
        actions={
          pendingTotal > 0 ? (
            <button
              type="button"
              onClick={() =>
                startTargetedReview(
                  pendingFiltered.length > 0
                    ? pendingFiltered
                    : state.mistakes.filter((m) => m.status === "pending")
                )
              }
              className="btn-interactive inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Play className="h-4 w-4" />
              <span>
                {isFr
                  ? `Révision ciblée (${pendingFiltered.length > 0 ? pendingFiltered.length : pendingTotal})`
                  : `Targeted Review (${pendingFiltered.length > 0 ? pendingFiltered.length : pendingTotal})`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/mock-exams")}
              className="btn-interactive inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap shrink-0 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
            >
              <GraduationCap className="h-4 w-4" />
              <span>{isFr ? "Examens blancs" : "Mock Exams"}</span>
            </button>
          )
        }
      />

      {/* Principe Directeur N°1 Summary Banner (OÙ / QUOI / COMMENT) */}
      <MindoraCard className="space-y-4 p-4 sm:p-6">
        <div className="grid grid-cols-3 gap-3 text-center sm:text-left">
          <div className="rounded-xl bg-rose-50/70 p-3 dark:bg-rose-950/30">
            <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
              {isFr ? "À revoir" : "To Review"}
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
              {pendingTotal}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/70 p-3 dark:bg-emerald-950/30">
            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              {isFr ? "Maîtrisées" : "Mastered"}
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {masteredTotal}
            </p>
          </div>
          <div className="rounded-xl bg-indigo-50/70 p-3 dark:bg-indigo-950/30">
            <p className="text-[11px] font-semibold text-indigo-700 dark:text-[#818CF8]">
              {isFr ? "Correction" : "Corrected"}
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
              {masteryPct}%
            </p>
          </div>
        </div>
        {state.mistakes.length > 0 && <ProgressBar value={masteryPct} colorClass="bg-emerald-500" />}
        {state.mistakes.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
            <p className="text-xs text-slate-600 dark:text-[#94A3B8]">
              {isFr
                ? "Export hors-ligne ou planification ciblée :"
                : "Offline export or targeted planning:"}
            </p>
            <div className="flex flex-wrap gap-2">
              {pendingTotal > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const topMistake = state.mistakes.find((m) => m.status !== "mastered");
                    const subject =
                      subjectFilter !== "ALL"
                        ? subjectFilter
                        : topMistake?.subject || "";
                    const topic = topMistake?.topic
                      ? isFr
                        ? `Erreurs : ${topMistake.topic}`
                        : `Mistakes: ${topMistake.topic}`
                      : isFr
                        ? "Révision ciblée du carnet d'erreurs"
                        : "Targeted mistake notebook review";
                    navigate(
                      `/planner?newSession=1&subject=${encodeURIComponent(
                        subject
                      )}&topic=${encodeURIComponent(topic)}&source=mistakes`
                    );
                  }}
                  className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  <span>
                    {isFr ? "Planifier dans le Planner" : "Schedule in Planner"}
                  </span>
                </button>
              )}
              <button
                type="button"
                disabled={Boolean(exportingFormat)}
                onClick={() => handleExportMistakes("pdf")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-[#818CF8]"
              >
                {exportingFormat === "pdf" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>{isFr ? "Exporter en PDF" : "Export PDF"}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(exportingFormat)}
                onClick={() => handleExportMistakes("txt")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
              >
                {exportingFormat === "txt" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileText className="h-3.5 w-3.5" />
                )}
                <span>{isFr ? "Exporter en fiche texte" : "Export Text"}</span>
              </button>
            </div>
          </div>
        )}
      </MindoraCard>

      {/* Filters (Segmented Status + BottomSheetPicker Matière & Type) */}
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-[#131824]">
          {(
            [
              { id: "pending" as const, label: `${isFr ? "À revoir" : "Pending"} (${pendingTotal})` },
              { id: "mastered" as const, label: `${isFr ? "Maîtrisées" : "Mastered"} (${masteredTotal})` },
              { id: "all" as const, label: `${isFr ? "Toutes" : "All"} (${state.mistakes.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusTab(t.id)}
              className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-semibold transition ${
                statusTab === t.id
                  ? "bg-white text-indigo-600 shadow-xs dark:bg-[#1E2433] dark:text-[#818CF8]"
                  : "text-slate-600 dark:text-[#94A3B8]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <BottomSheetPicker
            label={isFr ? "Filtrer par matière" : "Filter by subject"}
            sheetTitle={isFr ? "Choisir une matière" : "Select Subject"}
            value={subjectFilter}
            searchable={subjects.length > 6}
            searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
            icon={<BookOpen className="h-4 w-4" />}
            options={subjects.map((sub) => ({
              value: sub,
              label: sub === "ALL" ? (isFr ? "Toutes les matières" : "All subjects") : sub,
            }))}
            onSelect={setSubjectFilter}
          />
          <BottomSheetPicker
            label={isFr ? "Type d'épreuve" : "Assessment type"}
            sheetTitle={isFr ? "Type d'épreuve" : "Assessment type"}
            value={sourceFilter}
            icon={<Filter className="h-4 w-4" />}
            options={[
              { value: "ALL", label: isFr ? "Quiz & Examens blancs" : "All Assessments" },
              { value: "mock_exam", label: isFr ? "Examens blancs uniquement" : "Mock Exams only" },
              { value: "quiz", label: isFr ? "Quiz IA uniquement" : "AI Quizzes only" },
            ]}
            onSelect={setSourceFilter}
          />
        </div>
      </div>

      {/* List */}
      {filteredMistakes.length === 0 ? (
        <EmptyState
          illustration="mock_exams"
          title={
            state.mistakes.length === 0
              ? isFr
                ? "Aucune erreur enregistrée pour l'instant"
                : "No recorded mistakes yet"
              : isFr
                ? "Aucune erreur dans cette sélection"
                : "No mistakes match these filters"
          }
          description={
            state.mistakes.length === 0
              ? isFr
                ? "Passez un examen blanc ou un Quiz IA : chaque réponse incorrecte apparaîtra automatiquement ici pour révision ciblée."
                : "Complete a Mock Exam or AI Quiz — any missed questions automatically appear here for targeted practice."
              : isFr
                ? "Changez de filtre ou réinitialisez pour voir vos autres questions."
                : "Switch tabs or clear filters to inspect your other questions."
          }
          action={
            state.mistakes.length === 0 ? (
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/mock-exams/create")}
                  className="btn-interactive min-h-[48px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  {isFr ? "Passer un examen blanc" : "Start Mock Exam"}
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/quiz/generate")}
                  className="btn-interactive min-h-[48px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
                >
                  {isFr ? "Générer un Quiz IA" : "Generate AI Quiz"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSubjectFilter("ALL");
                  setSourceFilter("ALL");
                  setStatusTab("all");
                  showToast(isFr ? "Filtres réinitialisés" : "Filters cleared", "info");
                }}
                className="btn-interactive inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isFr ? "Tout afficher" : "Show All"}</span>
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3.5">
          {filteredMistakes.map((item) => {
            const isMastered = item.status === "mastered";
            return (
              <MindoraCard key={item.id} className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-indigo-600 dark:text-[#818CF8]">
                    {item.subject} · {item.topic} ·{" "}
                    {item.sourceType === "quiz" ? "Quiz IA" : isFr ? "Examen blanc" : "Mock Exam"}
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      isMastered
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {isMastered
                      ? isFr
                        ? "Maîtrisée"
                        : "Mastered"
                      : isFr
                        ? `À revoir · Ratée ${item.errorCount}×`
                        : `Pending · Missed ${item.errorCount}×`}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold leading-snug text-slate-900 dark:text-white">
                  {item.prompt}
                </h3>

                <div className="space-y-1 text-xs">
                  <p className="text-rose-600 dark:text-rose-400">
                    <span className="font-semibold">
                      {isFr ? "Votre réponse :" : "Your answer:"}
                    </span>{" "}
                    {item.userAnswer || (isFr ? "(Sans réponse)" : "(Unanswered)")}
                  </p>
                  <p className="text-emerald-700 dark:text-emerald-400">
                    <span className="font-semibold">
                      {isFr ? "Bonne réponse :" : "Correct answer:"}
                    </span>{" "}
                    {item.correctAnswer}
                  </p>
                </div>

                {item.explanation && (
                  <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-[#1E2433] dark:text-[#E2E8F0]">
                    {item.explanation}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                  <span className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {item.examTitle} · {item.lastMissedAt.slice(0, 10)}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const topic = isFr
                          ? `Erreur : ${item.topic}`
                          : `Mistake: ${item.topic}`;
                        navigate(
                          `/planner?newSession=1&subject=${encodeURIComponent(
                            item.subject
                          )}&topic=${encodeURIComponent(topic)}&source=mistakes`
                        );
                      }}
                      className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-indigo-600 dark:text-[#818CF8]" />
                      <span>{isFr ? "Planifier" : "Schedule"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startTargetedReview([item])}
                      className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-[#818CF8]"
                    >
                      {isMastered ? (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>{isFr ? "Rejouer" : "Practice Again"}</span>
                        </>
                      ) : (
                        <>
                          <Target className="h-3.5 w-3.5" />
                          <span>{isFr ? "Corriger maintenant" : "Drill Now"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </MindoraCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
