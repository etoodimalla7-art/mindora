import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  Play,
  Plus,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, ExamStatus } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { EmptyState, MindoraCard, PageHeader, ReadinessRing } from "../components/MindoraComponents";

export const MockExamsListView: React.FC = () => {
  const { state, goBack, navigate } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.learn.mockExams}
        subtitle={s.learn.mockExamsDesc}
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() => navigate("/mock-exams/create")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>{isFr ? "Nouvel examen blanc" : "New Mock Exam"}</span>
          </button>
        }
      />

      {state.mockExams.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-6 w-6" />}
          title={isFr ? "Aucun examen blanc" : "No mock exams yet"}
          description={s.learn.mockExamsDesc}
          action={
            <button
              type="button"
              onClick={() => navigate("/mock-exams/create")}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {isFr ? "Créer mon premier examen blanc" : "Create First Mock Exam"}
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {state.mockExams.map((exam) => {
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
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                    >
                      <GraduationCap className="h-3.5 w-3.5" />
                      <span>{isFr ? "Voir la correction" : "View Results"}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate(`/mock-exams/take/${exam.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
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
      )}
    </div>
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
        onBack={goBack}
      />

      <MindoraCard>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Titre de l'épreuve" : "Exam Title"}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`${subject} Practice Checkpoint`}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Matière" : "Subject"}
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {state.settings.mergedSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Difficulté" : "Difficulty"}
              </label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as "Foundation" | "Standard" | "Challenge")
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="Foundation">{isFr ? "Fondamental" : "Foundation"}</option>
                <option value="Standard">Standard</option>
                <option value="Challenge">{isFr ? "Avancé" : "Challenge"}</option>
              </select>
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
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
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

  useEffect(() => {
    if (!exam || exam.status === ExamStatus.SUBMITTED) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          submitMockExam(exam.id, totalSeconds);
          navigate(`/mock-exams/results/${exam.id}`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [exam, navigate, submitMockExam, totalSeconds]);

  if (!exam) return <PageHeader title="Exam not found" onBack={goBack} />;

  const question = exam.questions[currentIdx];
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const handleFinish = () => {
    submitMockExam(exam.id, totalSeconds - secondsLeft);
    navigate(`/mock-exams/results/${exam.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {exam.subject} · {currentIdx + 1}/{exam.questions.length}
          </p>
          <h1 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {exam.title}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 font-mono text-sm font-bold text-amber-700 tabular-nums dark:bg-amber-950/60 dark:text-amber-300">
            <Clock className="h-4 w-4" />
            {mm}:{ss}
          </span>
          <button
            type="button"
            onClick={handleFinish}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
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
              className={`h-9 w-9 rounded-xl text-xs font-bold tabular-nums transition ${
                active
                  ? "bg-indigo-600 text-white"
                  : answered
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {question && (
        <MindoraCard className="space-y-5 p-6">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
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
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${
                    selected
                      ? "border-indigo-600 bg-indigo-50 font-semibold text-indigo-800 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200"
                      : "border-slate-200 text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 disabled:opacity-30 dark:text-slate-300"
            >
              {isFr ? "Précédent" : "Previous"}
            </button>
            {currentIdx < exam.questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(exam.questions.length - 1, i + 1))}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                {isFr ? "Suivant" : "Next"}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={exam.title}
        subtitle={`${exam.subject} · ${exam.difficulty}`}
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
              <p className="mt-1 text-xs text-slate-500">
                {isFr ? "Temps :" : "Duration:"} {Math.floor(exam.timeSpentSeconds / 60)}m{" "}
                {exam.timeSpentSeconds % 60}s
              </p>
            )}
          </div>
        </div>
      </MindoraCard>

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
