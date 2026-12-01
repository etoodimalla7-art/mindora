import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, ClipboardCheck, Clock, Plus, XCircle } from "lucide-react";
import {
  AppBadge,
  AppEmptyState,
  AppProgressRing,
  AppSurface,
  ConfirmDialog,
  MindoraTopBar,
} from "../components/MindoraComponents";
import { SeedCatalog } from "../data/seedCatalog";
import { useStrings } from "../i18n/strings";
import type { AppRoute } from "../navigation/routes";
import { useMindora } from "../state/MindoraContext";

export const MockExamsListScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ onNavigate, onBack }) => {
  const { state, startMockExam } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  return (
    <div className="pb-8">
      <MindoraTopBar
        title={s.mockExams}
        onBack={onBack}
        rightContent={
          <button
            type="button"
            onClick={() => onNavigate({ name: "mock-exams-create" })}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? "Nouvel examen" : "New Mock Exam"}</span>
          </button>
        }
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {state.mockExams.length === 0 ? (
          <AppEmptyState
            icon={<ClipboardCheck className="w-6 h-6" />}
            title={isFr ? "Aucun examen blanc" : "No mock exams created yet"}
            description={
              isFr
                ? "Génère une simulation chronométrée adaptée à ton niveau pour évaluer ta préparation."
                : "Generate a timed exam simulation to benchmark your readiness and pinpoint weak topics."
            }
            actionLabel={isFr ? "Créer un examen blanc" : "Create Mock Exam"}
            onAction={() => onNavigate({ name: "mock-exams-create" })}
          />
        ) : (
          <div className="space-y-3">
            {state.mockExams.map((exam) => {
              const isGraded = exam.status === "graded";
              return (
                <AppSurface
                  key={exam.id}
                  onClick={() => {
                    if (isGraded) {
                      onNavigate({ name: "mock-exams-results", examId: exam.id });
                    } else {
                      startMockExam(exam.id);
                      onNavigate({ name: "mock-exams-take", examId: exam.id });
                    }
                  }}
                  className="p-5 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <AppBadge label={exam.subject} tone="primary" />
                      <AppBadge
                        label={isGraded ? `${exam.score ?? 0}%` : exam.difficulty}
                        tone={isGraded ? ((exam.score ?? 0) >= 70 ? "success" : "warning") : "neutral"}
                      />
                    </div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 pt-1">
                      {exam.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {exam.questions.length} Qs · {exam.durationMinutes} min · {exam.academicLevel}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                    {isGraded ? (isFr ? "Voir résultats" : "View Results") : isFr ? "Démarrer" : "Start"}
                  </span>
                </AppSurface>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const CreateMockExamScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ onNavigate, onBack }) => {
  const { state, createMockExam, startMockExam } = useMindora();
  const isFr = state.language === "fr";
  const subjects = Object.keys(SeedCatalog.subjectTopics);

  const [subject, setSubject] = useState(state.profile.subjects[0] || "Mathematics");
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [questionCount, setQuestionCount] = useState(5);
  const [durationMinutes, setDurationMinutes] = useState(15);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createMockExam({
      title: title.trim() || `${subject} Practice Exam`,
      subject,
      academicLevel: state.profile.level,
      difficulty,
      questionCount,
      durationMinutes,
    });
    startMockExam(created.id);
    onNavigate({ name: "mock-exams-take", examId: created.id });
  };

  return (
    <div className="pb-8">
      <MindoraTopBar title={isFr ? "Créer un examen blanc" : "Configure Mock Exam"} onBack={onBack} />
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-5">
        <AppSurface className="p-6">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {isFr ? "Matière" : "Subject"}
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {isFr ? "Titre (optionnel)" : "Exam Title (optional)"}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`${subject} Timed Mock`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {isFr ? "Difficulté" : "Difficulty"}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["easy", "medium", "hard"].map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`py-2 rounded-xl border text-xs font-bold uppercase transition ${
                      difficulty === diff
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Questions: <span className="tabular-nums font-bold">{questionCount}</span>
                </label>
                <input
                  type="range"
                  min={3}
                  max={15}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {isFr ? "Durée (min)" : "Minutes"}: <span className="tabular-nums font-bold">{durationMinutes}</span>
                </label>
                <input
                  type="range"
                  min={5}
                  max={60}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition"
            >
              {isFr ? "Démarrer l'épreuve" : "Start Timed Exam"}
            </button>
          </form>
        </AppSurface>
      </div>
    </div>
  );
};

export const TakeMockExamScreen: React.FC<{
  examId: string;
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
  onCelebrate: () => void;
}> = ({ examId, onNavigate, onBack, onCelebrate }) => {
  const { state, saveExamAnswer, submitMockExam } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const exam = state.mockExams.find((e) => e.id === examId);

  const [qIdx, setQIdx] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState((exam?.durationMinutes ?? 15) * 60);
  const submittedRef = useRef(false);

  const finalizeExam = async () => {
    if (submittedRef.current || !exam) return;
    submittedRef.current = true;
    await submitMockExam(exam.id);
    onCelebrate();
    onNavigate({ name: "mock-exams-results", examId: exam.id });
  };

  useEffect(() => {
    if (!exam || exam.status === "graded") return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void finalizeExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam?.id, exam?.status]);

  if (!exam) {
    return (
      <div>
        <MindoraTopBar title="Mock Exam" onBack={onBack} />
        <div className="p-6 text-center text-sm text-slate-500">Exam not found.</div>
      </div>
    );
  }

  const question = exam.questions[qIdx];
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const answeredCount = Object.keys(exam.answers).length;

  return (
    <div className="pb-8">
      <MindoraTopBar
        title={exam.title}
        onBack={onBack}
        rightContent={
          <AppBadge
            label={`${mm}:${ss}`}
            tone={secondsLeft < 60 ? "danger" : "warning"}
            icon={<Clock className="w-3.5 h-3.5" />}
          />
        }
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Question Navigator */}
        <div className="flex flex-wrap gap-2">
          {exam.questions.map((q, idx) => {
            const isAnswered = Boolean(exam.answers[q.id]);
            const isCurrent = idx === qIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setQIdx(idx)}
                className={`w-9 h-9 rounded-xl text-xs font-bold tabular-nums border transition ${
                  isCurrent
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : isAnswered
                    ? "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {question && (
          <AppSurface className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <AppBadge label={`Q${question.position} · ${question.topic}`} tone="primary" />
              <span className="text-xs text-slate-500 tabular-nums">
                {answeredCount}/{exam.questions.length} {isFr ? "répondues" : "answered"}
              </span>
            </div>

            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-relaxed">
              {question.prompt}
            </h2>

            {question.questionType === "short_answer" ? (
              <input
                type="text"
                value={exam.answers[question.id] ?? ""}
                onChange={(e) => saveExamAnswer(exam.id, question.id, e.target.value)}
                placeholder={isFr ? "Écris ta réponse..." : "Type your answer..."}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            ) : (
              <div className="space-y-2.5">
                {question.options.map((opt) => {
                  const selected = exam.answers[question.id] === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => saveExamAnswer(exam.id, question.id, opt.label)}
                      className={`w-full p-3.5 rounded-xl border text-left text-sm flex items-start gap-3 transition ${
                        selected
                          ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100 font-semibold"
                          : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                          selected
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {opt.label}
                      </span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={qIdx === 0}
                onClick={() => setQIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold disabled:opacity-40"
              >
                {s.back}
              </button>
              {qIdx < exam.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setQIdx((i) => Math.min(exam.questions.length - 1, i + 1))}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
                >
                  {s.next}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                >
                  {isFr ? "Soumettre la copie" : "Submit Exam"}
                </button>
              )}
            </div>
          </AppSurface>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={isFr ? "Soumettre l'examen blanc ?" : "Submit mock exam?"}
        message={
          isFr
            ? `Tu as répondu à ${answeredCount} sur ${exam.questions.length} questions.`
            : `You have answered ${answeredCount} of ${exam.questions.length} questions.`
        }
        confirmLabel={isFr ? "Soumettre" : "Submit"}
        cancelLabel={s.cancel}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          void finalizeExam();
        }}
      />
    </div>
  );
};

export const MockExamResultsScreen: React.FC<{
  examId: string;
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ examId, onNavigate, onBack }) => {
  const { state } = useMindora();
  const isFr = state.language === "fr";
  const exam = state.mockExams.find((e) => e.id === examId);

  if (!exam) {
    return (
      <div>
        <MindoraTopBar title="Results" onBack={onBack} />
        <div className="p-6 text-center text-sm text-slate-500">Exam results not found.</div>
      </div>
    );
  }

  const score = exam.score ?? 0;

  return (
    <div className="pb-8">
      <MindoraTopBar title={exam.title} onBack={() => onNavigate({ name: "mock-exams" })} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        <AppSurface className="p-6 flex flex-col sm:flex-row items-center gap-6">
          <AppProgressRing
            progress={score / 100}
            size={108}
            strokeWidth={10}
            colorClass={
              score >= 75
                ? "text-emerald-600 dark:text-emerald-400"
                : score >= 50
                ? "text-amber-500"
                : "text-red-500"
            }
            centerLabel={`${score}%`}
            subLabel="Score"
          />
          <div className="space-y-2 text-center sm:text-left">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {score >= 80
                ? isFr
                  ? "Excellent travail !"
                  : "Great performance!"
                : isFr
                ? "Correction détaillée prête"
                : "Detailed Review Ready"}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{exam.feedbackSummary}</p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <AppBadge label={`${exam.correctCount ?? 0} ${isFr ? "justes" : "correct"}`} tone="success" />
              <AppBadge label={`${exam.wrongCount ?? 0} ${isFr ? "erreurs" : "wrong"}`} tone="danger" />
              <AppBadge label={`${exam.skippedCount ?? 0} ${isFr ? "passées" : "skipped"}`} tone="neutral" />
            </div>
          </div>
        </AppSurface>

        {/* Topic Breakdown */}
        {Object.keys(exam.topicBreakdown).length > 0 && (
          <AppSurface className="p-5 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              {isFr ? "Performance par chapitre" : "Topic Breakdown"}
            </h3>
            <div className="space-y-2.5">
              {Object.entries(exam.topicBreakdown).map(([topic, stat]) => {
                const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
                return (
                  <div key={topic} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700 dark:text-slate-300">{topic}</span>
                      <span className="tabular-nums font-bold text-slate-900 dark:text-slate-100">
                        {stat.correct}/{stat.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 dark:bg-indigo-400 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </AppSurface>
        )}

        {/* Answer Review */}
        <div className="space-y-3">
          {exam.questions.map((q) => {
            const res = exam.answerResults.find((r) => r.questionId === q.id);
            const isCorrect = Boolean(res?.isCorrect);
            return (
              <AppSurface key={q.id} className="p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500">
                    Q{q.position} · {q.topic}
                  </span>
                  <AppBadge
                    tone={isCorrect ? "success" : "danger"}
                    icon={isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    label={isCorrect ? (isFr ? "Correct" : "Correct") : isFr ? "À revoir" : "Review"}
                  />
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{q.prompt}</p>
                <div className="text-xs space-y-1">
                  <p className="text-slate-600 dark:text-slate-300">
                    {isFr ? "Ta réponse : " : "Your answer: "}
                    <span className="font-bold">{res?.userAnswer ?? "—"}</span> ·{" "}
                    {isFr ? "Réponse attendue : " : "Correct: "}
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {res?.correctAnswer}
                    </span>
                  </p>
                  {res?.explanation && (
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{res.explanation}</p>
                  )}
                </div>
              </AppSurface>
            );
          })}
        </div>
      </div>
    </div>
  );
};
