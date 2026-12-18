import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Clock,
  GraduationCap,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  WifiOff,
  X,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, ExamStatus } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  EmptyState,
  ErrorRetryCard,
  MindoraCard,
  PageHeader,
  PaginationBar,
  PullToRefresh,
  ReadinessRing,
} from "../components/MindoraComponents";
import { BottomSheetPicker } from "../components/BottomSheetPicker";

export const MockExamsListView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    startOfficialMockExam,
    quotaAlert,
    dismissQuotaAlert,
    refreshWorkspace,
    isOffline,
    backendOffline,
    workspaceError,
    retryBackendConnection,
  } = useMindora();
  const networkUnavailable = isOffline || backendOffline;
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const pendingMistakesCount = state.mistakes.filter((m) => m.status === "pending").length;
  const [startingOfficialId, setStartingOfficialId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const EXAMS_PAGE_SIZE = 10;
  const paginatedExams = state.mockExams.slice((page - 1) * EXAMS_PAGE_SIZE, page * EXAMS_PAGE_SIZE);

  return (
    <PullToRefresh onRefresh={refreshWorkspace} className="space-y-6">
      {workspaceError && (
        <ErrorRetryCard message={workspaceError} onRetry={refreshWorkspace} />
      )}
      {networkUnavailable && (
        <MindoraCard className="flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-800/70 dark:bg-amber-950/25">
          <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-[#E2E8F0]">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              {isFr
                ? "Mode hors-ligne : vos examens déjà chargés et corrigés restent accessibles. Une connexion est requise pour générer de nouvelles épreuves IA."
                : "Offline mode: cached exams and results remain available. Connect to generate new AI mock exams."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => retryBackendConnection()}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 dark:border-amber-700 dark:bg-[#131824] dark:text-amber-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isFr ? "Réessayer" : "Retry"}</span>
          </button>
        </MindoraCard>
      )}
      <PageHeader
        title={s.learn.mockExams}
        subtitle={s.learn.mockExamsDesc}
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/mistakes")}
              className="btn-interactive inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 whitespace-nowrap shrink-0 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <Target className="h-4 w-4" />
              <span>
                {isFr
                  ? `Carnet d'erreurs (${pendingMistakesCount})`
                  : `Mistakes (${pendingMistakesCount})`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/mock-exams/create")}
              className="btn-interactive inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Nouvel examen blanc" : "New Mock Exam"}</span>
            </button>
          </div>
        }
      />

      {quotaAlert && (
        <MindoraCard className="border-rose-200 bg-rose-50/80 p-4 dark:border-rose-900/60 dark:bg-rose-950/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{quotaAlert.message}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  dismissQuotaAlert();
                  navigate("/subscriptions");
                }}
                className="btn-interactive rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isFr ? "Voir les forfaits" : "Upgrade Plan"}
              </button>
              <button
                type="button"
                onClick={dismissQuotaAlert}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </MindoraCard>
      )}

      {state.officialMockExams.length > 0 && (
        <MindoraCard className="space-y-3 border-indigo-200 bg-indigo-50/40 p-4 sm:p-5 dark:border-indigo-900/60 dark:bg-indigo-950/20">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
              {isFr ? "Examens Blancs Officiels MINDORA" : "MINDORA Official Mock Exams"}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {isFr
                ? "Épreuves officielles préparées par l'équipe pédagogique (gratuites, sans quota IA)."
                : "Curriculum-verified timed checkpoints curated by our academic team."}
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {state.officialMockExams.map((oexam) => (
              <div
                key={oexam.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-200 bg-white p-3.5 dark:border-indigo-900/60 dark:bg-[#131824]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="text-indigo-600 dark:text-[#818CF8]">
                      {oexam.subject} · {oexam.level}
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {oexam.questions.length} Q · {oexam.durationMinutes} min
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
                    {oexam.title}
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={startingOfficialId === oexam.id}
                  onClick={async () => {
                    setStartingOfficialId(oexam.id);
                    const id = await startOfficialMockExam(oexam.id);
                    setStartingOfficialId(null);
                    if (id) navigate(`/mock-exams/take/${id}`);
                  }}
                  className="btn-interactive inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>
                    {startingOfficialId === oexam.id
                      ? "..."
                      : isFr
                        ? "Lancer l'épreuve officielle"
                        : "Start Official Exam"}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </MindoraCard>
      )}

      {state.mockExams.length === 0 ? (
        <EmptyState
          illustration="mock_exams"
          title={isFr ? "Aucun examen blanc" : "No mock exams yet"}
          description={s.learn.mockExamsDesc}
          action={
            <button
              type="button"
              onClick={() => navigate("/mock-exams/create")}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {isFr ? "Créer mon premier examen blanc" : "Create First Mock Exam"}
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
          {paginatedExams.map((exam) => {
            const isSubmitted = exam.status === ExamStatus.SUBMITTED;
            return (
              <MindoraCard key={exam.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-indigo-600 dark:text-indigo-400">
                      {exam.subject} · {exam.difficulty}
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        isSubmitted ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600"
                      }`}
                    >
                      {isSubmitted ? `${exam.scorePercent}%` : `${exam.durationMinutes} min`}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {exam.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {exam.questions.length} questions · {exam.totalMarks}{" "}
                    {isFr ? "points" : "marks"}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="text-xs text-slate-500">
                    {isSubmitted
                      ? `${isFr ? "Soumis le" : "Submitted"} ${exam.submittedAt}`
                      : isFr
                        ? "Prêt à passer"
                        : "Ready to take"}
                  </span>
                  {isSubmitted ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/mock-exams/results/${exam.id}`)}
                      className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-[#818CF8]"
                    >
                      <GraduationCap className="h-3.5 w-3.5" />
                      <span>{isFr ? "Voir la correction" : "View Results"}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate(`/mock-exams/take/${exam.id}`)}
                      className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{isFr ? "Commencer" : "Start Exam"}</span>
                    </button>
                  )}
                </div>
              </MindoraCard>
            );
          })}
          </div>
          <PaginationBar
            page={page}
            pageSize={EXAMS_PAGE_SIZE}
            totalItems={state.mockExams.length}
            onPageChange={setPage}
          />
        </div>
      )}
    </PullToRefresh>
  );
};

export const CreateMockExamView: React.FC = () => {
  const { state, goBack, navigate, createMockExam } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [difficulty, setDifficulty] = useState<"Foundation" | "Standard" | "Challenge">("Standard");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [count, setCount] = useState(5);
  const [useAi, setUseAi] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    const id = await createMockExam({
      title: title || `${subject} ${difficulty} Mock`,
      subject,
      difficulty,
      durationMinutes,
      count,
      useAi,
    });
    setLoading(false);
    if (id) {
      navigate(`/mock-exams/take/${id}`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={isFr ? "Créer un examen blanc" : "Create Mock Exam"}
        subtitle={
          isFr
            ? "Choisissez la matière, la difficulté et la durée pour lancer votre simulation chronométrée."
            : "Pick subject, difficulty, and timer to start a timed exam simulation."
        }
        onBack={goBack}
      />

      <MindoraCard className="p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Titre de l'épreuve" : "Exam Title"}
            </label>
            <input
              type="text"
              enterKeyHint="done"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`${subject} Practice Checkpoint`}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <BottomSheetPicker
            label={isFr ? "Matière" : "Subject"}
            sheetTitle={isFr ? "Choisir la matière" : "Choose Subject"}
            value={subject}
            searchable={state.settings.mergedSubjects.length > 6}
            searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
            icon={<BookOpen className="h-4 w-4" />}
            options={state.settings.mergedSubjects.map((sub) => ({ value: sub, label: sub }))}
            onSelect={setSubject}
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Difficulté" : "Difficulty"}
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "Foundation" as const, label: isFr ? "Fondamental" : "Foundation" },
                  { id: "Standard" as const, label: "Standard" },
                  { id: "Challenge" as const, label: isFr ? "Avancé" : "Challenge" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDifficulty(opt.id)}
                  className={`btn-interactive min-h-[48px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    difficulty === opt.id
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                      : "border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Durée (min)" : "Duration (min)"}: {durationMinutes}
              </label>
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-2 w-full accent-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Questions: {count}
              </label>
              <input
                type="range"
                min={3}
                max={10}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="mt-2 w-full accent-indigo-600"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-sm dark:border-slate-800">
            <input
              type="checkbox"
              checked={useAi}
              onChange={(e) => setUseAi(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
              <Sparkles className="h-4 w-4 text-amber-500" />
              {isFr
                ? "Générer des questions inédites avec Gemini IA"
                : "Generate fresh syllabus questions with Gemini AI"}
            </span>
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={goBack}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {loading ? s.common.loading : isFr ? "Lancer l'épreuve" : "Launch Exam"}
            </button>
          </div>
        </form>
      </MindoraCard>
    </div>
  );
};

export const TakeMockExamView: React.FC<{ examId: string }> = ({ examId }) => {
  const { state, goBack, navigate, saveExamAnswer, submitMockExam } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const exam = state.mockExams.find((e) => e.id === examId);

  const totalSeconds = (exam?.durationMinutes || 15) * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [currentIdx, setCurrentIdx] = useState(0);
  const endTimeRef = React.useRef<number>(Date.now() + totalSeconds * 1000);
  const submittedOnceRef = React.useRef(false);

  useEffect(() => {
    endTimeRef.current = Date.now() + totalSeconds * 1000;
    setSecondsLeft(totalSeconds);
    submittedOnceRef.current = false;
  }, [examId, totalSeconds]);

  useEffect(() => {
    if (!exam || exam.status === ExamStatus.SUBMITTED) return;
    const syncRemaining = () => {
      const rem = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    syncRemaining();
    const timer = window.setInterval(syncRemaining, 1000);
    document.addEventListener("visibilitychange", syncRemaining);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", syncRemaining);
    };
  }, [exam]);

  useEffect(() => {
    if (!exam || exam.status === ExamStatus.SUBMITTED) return;
    if (secondsLeft === 0 && !submittedOnceRef.current) {
      submittedOnceRef.current = true;
      submitMockExam(exam.id, totalSeconds);
      navigate(`/mock-exams/results/${exam.id}`);
    }
  }, [exam, navigate, secondsLeft, submitMockExam, totalSeconds]);

  if (!exam) return <PageHeader title="Exam not found" onBack={goBack} />;

  const question = exam.questions[currentIdx];
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const handleFinish = () => {
    if (submittedOnceRef.current) return;
    submittedOnceRef.current = true;
    submitMockExam(exam.id, Math.max(0, totalSeconds - secondsLeft));
    navigate(`/mock-exams/results/${exam.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 dark:border-[#2D3748] dark:bg-[#131824]">
        <div>
          <p className="text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
            {exam.subject} · {currentIdx + 1}/{exam.questions.length}
          </p>
          <h1 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {exam.title}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 font-mono text-sm font-bold text-amber-700 tabular-nums dark:bg-amber-950/60 dark:text-[#FBBF24]">
            <Clock className="h-4 w-4" />
            {mm}:{ss}
          </span>
          <button
            type="button"
            onClick={handleFinish}
            className="btn-interactive min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            {isFr ? "Soumettre" : "Submit Exam"}
          </button>
        </div>
      </div>

      {/* Question Navigator */}
      <div className="flex flex-wrap gap-2">
        {exam.questions.map((q, idx) => {
          const answered = Boolean(q.userAnswer);
          const active = idx === currentIdx;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIdx(idx)}
              aria-label={`Question ${idx + 1}`}
              className={`btn-interactive h-11 w-11 rounded-xl text-xs font-bold tabular-nums transition ${
                active
                  ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  : answered
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "border border-slate-200 bg-white text-slate-600 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {question && (
        <MindoraCard className="space-y-5 p-6">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
            <span>{question.topic}</span>
            <span>
              {question.marks} {isFr ? "pts" : "marks"}
            </span>
          </div>
          <p className="font-display text-lg font-bold leading-snug text-slate-900 dark:text-white">
            {question.prompt}
          </p>

          <div className="space-y-2.5">
            {question.options.map((opt) => {
              const selected = question.userAnswer === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => saveExamAnswer(exam.id, question.id, opt)}
                  className={`btn-interactive flex min-h-[48px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${
                    selected
                      ? "border-indigo-600 bg-indigo-50 font-semibold text-indigo-800 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-white"
                      : "border-slate-200 text-slate-800 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                  }`}
                >
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-[#2D3748]">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 disabled:opacity-30 dark:text-[#E2E8F0]"
            >
              {isFr ? "Précédent" : "Previous"}
            </button>
            {currentIdx < exam.questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(exam.questions.length - 1, i + 1))}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isFr ? "Suivant" : "Next"}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="btn-interactive min-h-[44px] rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {isFr ? "Terminer et noter" : "Finish & Grade"}
              </button>
            )}
          </div>
        </MindoraCard>
      )}
    </div>
  );
};

export const MockExamResultsView: React.FC<{ examId: string }> = ({ examId }) => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const exam = state.mockExams.find((e) => e.id === examId);

  if (!exam) return <PageHeader title="Results not found" onBack={() => navigate("/mock-exams")} />;

  const mistakesCount = exam.questions.filter(
    (q) => q.userAnswer?.trim().toLowerCase() !== q.correctAnswer.trim().toLowerCase()
  ).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={exam.title}
        subtitle={`${exam.subject} · ${exam.difficulty} · ${isFr ? "Correction détaillée" : "Detailed Review"}`}
        onBack={() => navigate("/mock-exams")}
      />

      <MindoraCard className="flex flex-wrap items-center justify-between gap-6 p-6">
        <div className="flex items-center gap-5">
          <ReadinessRing percent={exam.scorePercent || 0} size={96} strokeWidth={9} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {isFr ? "Note finale" : "Final Score"}
            </p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {exam.earnedMarks || 0} / {exam.totalMarks} {isFr ? "pts" : "marks"}
            </p>
            {exam.timeSpentSeconds !== undefined && (
              <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Temps :" : "Duration:"} {Math.floor(exam.timeSpentSeconds / 60)}m{" "}
                {exam.timeSpentSeconds % 60}s
              </p>
            )}
          </div>
        </div>
        {(exam.scorePercent || 0) >= 70 && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <Sparkles className="h-4 w-4 text-amber-500 dark:text-[#FBBF24]" />
            <span>
              {isFr
                ? "Excellent résultat ! Seuil de maîtrise atteint (≥ 70%)."
                : "Great job! Mastery threshold reached (≥ 70%)."}
            </span>
          </div>
        )}
      </MindoraCard>

      {mistakesCount > 0 && (
        <MindoraCard className="flex flex-wrap items-center justify-between gap-3 border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/60 dark:bg-rose-950/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {isFr
                  ? `${mistakesCount} erreur(s) ajoutée(s) à votre Carnet d'erreurs`
                  : `${mistakesCount} missed question(s) added to your Mistake Notebook`}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-[#94A3B8]">
                {isFr
                  ? "Rejouez uniquement ces questions pour combler vos lacunes."
                  : "Drill only the missed questions to close knowledge gaps."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate("/mistakes")}
              className="btn-interactive inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <Target className="h-4 w-4" />
              <span>{isFr ? "Réviser mes erreurs" : "Review Mistakes"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const topicSummary = Array.from(
                  new Set(
                    exam.questions
                      .filter(
                        (q) =>
                          q.userAnswer?.trim().toLowerCase() !==
                          q.correctAnswer.trim().toLowerCase()
                      )
                      .map((q) => q.topic)
                      .filter(Boolean)
                  )
                )
                  .slice(0, 2)
                  .join(", ");
                const label = topicSummary
                  ? `${isFr ? "Erreurs" : "Mistakes"}: ${topicSummary}`
                  : `${isFr ? "Corriger" : "Review"} ${exam.title}`;
                navigate(
                  `/planner?newSession=1&subject=${encodeURIComponent(
                    exam.subject
                  )}&topic=${encodeURIComponent(label)}&source=mistakes`
                );
              }}
              className="btn-interactive inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-[#131824] dark:text-[#818CF8]"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>
                {isFr ? "Planifier sur mes erreurs" : "Schedule Error Review"}
              </span>
            </button>
          </div>
        </MindoraCard>
      )}

      <div className="space-y-4">
        {exam.questions.map((q, idx) => {
          const correct =
            q.userAnswer?.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
          return (
            <MindoraCard key={q.id} className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-500">
                  Q{idx + 1} · {q.topic}
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    correct ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600"
                  }`}
                >
                  {correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  {correct ? `${q.marks}/${q.marks}` : `0/${q.marks}`}
                </span>
              </div>
              <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                {q.prompt}
              </p>
              <div className="space-y-1 text-xs">
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">{isFr ? "Votre réponse :" : "Your answer:"}</span>{" "}
                  {q.userAnswer || (isFr ? "(Sans réponse)" : "(Unanswered)")}
                </p>
                {!correct && (
                  <p className="text-emerald-700 dark:text-emerald-400">
                    <span className="font-semibold">
                      {isFr ? "Bonne réponse :" : "Correct answer:"}
                    </span>{" "}
                    {q.correctAnswer}
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                {q.explanation}
              </div>
            </MindoraCard>
          );
        })}
      </div>
    </div>
  );
};
