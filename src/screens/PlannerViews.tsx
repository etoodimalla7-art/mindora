import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Play,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, SessionStatus } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { EmptyState, MindoraCard, PageHeader, ProgressBar } from "../components/MindoraComponents";

export const PlannerListView: React.FC = () => {
  const { state, navigate } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.planner.title}
        subtitle={s.planner.subtitle}
        actions={
          <button
            type="button"
            onClick={() => navigate("/planner/create")}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            <Plus className="h-4 w-4" />
            <span>{s.planner.newPlan}</span>
          </button>
        }
      />

      {state.studyPlans.length === 0 ? (
        <EmptyState
          illustration="planner"
          title={s.planner.title}
          description={s.planner.subtitle}
          action={
            <button
              type="button"
              onClick={() => navigate("/planner/create")}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {s.planner.newPlan}
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {state.studyPlans.map((plan) => {
            const pct =
              plan.totalSessions > 0
                ? Math.round((plan.completedSessions / plan.totalSessions) * 100)
                : 0;
            return (
              <MindoraCard
                key={plan.id}
                onClick={() => navigate(`/planner/detail/${plan.id}`)}
                className="space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {plan.examName} · {plan.examDate}
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                      {plan.title}
                    </h2>
                  </div>
                  <span className="font-mono text-sm font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                    {pct}%
                  </span>
                </div>

                <ProgressBar value={pct} />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {plan.completedSessions}/{plan.totalSessions}{" "}
                    {s.planner.sessions.toLowerCase()}
                  </span>
                  <span>
                    {plan.dailyMinutes} {s.common.minutes}/{isFr ? "jour" : "day"}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {plan.subjects.join(" · ")}
                </p>
              </MindoraCard>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const PlannerCreateView: React.FC = () => {
  const { state, goBack, navigate, createStudyPlan } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [title, setTitle] = useState("");
  const [examName, setExamName] = useState(state.user.educationSystem || "Final Exams");
  const [examDate, setExamDate] = useState(state.user.targetExamDate || "");
  const [dailyMinutes, setDailyMinutes] = useState(90);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(
    state.user.subjects.length > 0
      ? state.user.subjects
      : state.settings.mergedSubjects.slice(0, 2)
  );

  const toggleSubject = (subj: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subj) ? prev.filter((x) => x !== subj) : [...prev, subj]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const id = await createStudyPlan({
      title: title || `${examName} Revision Plan`,
      examName,
      examDate,
      subjects: selectedSubjects,
      dailyMinutes,
    });
    setSubmitting(false);
    if (id) {
      navigate(`/planner/detail/${id}`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={s.planner.createTitle} onBack={goBack} />

      <MindoraCard>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {s.planner.planTitle}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isFr ? "Ex : Sprint Bac C Juin" : "e.g. June A-Level Revision Sprint"}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.planner.examName}
              </label>
              <input
                type="text"
                required
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.planner.examDate}
              </label>
              <input
                type="date"
                required
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {s.planner.dailyMinutes}:{" "}
              <span className="font-mono font-bold text-indigo-600 tabular-nums">
                {dailyMinutes} min
              </span>
            </label>
            <input
              type="range"
              min={30}
              max={240}
              step={15}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value))}
              className="mt-2 w-full accent-indigo-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {s.planner.selectSubjects}
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {state.settings.mergedSubjects.map((subj) => {
                const selected = selectedSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleSubject(subj)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                      selected
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <span>{subj}</span>
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={goBack}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting || selectedSubjects.length === 0}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {submitting ? s.common.loading : s.planner.generatePlan}
            </button>
          </div>
        </form>
      </MindoraCard>
    </div>
  );
};

export const PlannerDetailView: React.FC<{ planId: string }> = ({ planId }) => {
  const {
    state,
    goBack,
    navigate,
    completeStudySession,
    markSessionStatus,
    deleteStudyPlan,
  } = useMindora();
  const s = tStrings(state.language);
  const plan = state.studyPlans.find((p) => p.id === planId);

  if (!plan) {
    return <PageHeader title="Plan not found" onBack={goBack} />;
  }

  const pct =
    plan.totalSessions > 0 ? Math.round((plan.completedSessions / plan.totalSessions) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={plan.title}
        subtitle={`${plan.examName} · ${plan.examDate} · ${plan.completedSessions}/${plan.totalSessions} ${s.planner.sessions.toLowerCase()}`}
        onBack={() => navigate("/planner")}
        actions={
          <button
            type="button"
            onClick={() => {
              deleteStudyPlan(plan.id);
              navigate("/planner");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{s.common.delete}</span>
          </button>
        }
      />

      <MindoraCard className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span>{plan.subjects.join(" · ")}</span>
          <span className="font-mono text-indigo-600 tabular-nums dark:text-indigo-400">
            {pct}%
          </span>
        </div>
        <ProgressBar value={pct} />
      </MindoraCard>

      <div className="space-y-3">
        {plan.sessions.map((session) => {
          const isDone = session.status === SessionStatus.COMPLETED;
          const isMissed = session.status === SessionStatus.MISSED;
          return (
            <MindoraCard key={session.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span className="text-indigo-600 dark:text-indigo-400">{session.subject}</span>{" "}
                    · {session.scheduledDate} · {session.scheduledTime} ·{" "}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {session.durationMinutes}m
                    </span>
                  </p>
                  <p
                    className={`mt-1 font-display text-base font-bold ${
                      isDone
                        ? "text-emerald-700 line-through dark:text-emerald-400"
                        : "text-slate-900 dark:text-white"
                    }`}
                  >
                    {session.topic}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!isDone && (
                    <button
                      type="button"
                      onClick={() => navigate(`/session/${session.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{s.planner.startFocus}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      isDone
                        ? markSessionStatus(session.id, SessionStatus.SCHEDULED)
                        : completeStudySession(session.id)
                    }
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      isDone
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isDone ? s.planner.completed : s.planner.markComplete}</span>
                  </button>
                  {!isDone && !isMissed && (
                    <button
                      type="button"
                      title={s.planner.missed}
                      aria-label={s.planner.missed}
                      onClick={() => markSessionStatus(session.id, SessionStatus.MISSED)}
                      className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl p-1.5 text-slate-400 hover:text-rose-500"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </MindoraCard>
          );
        })}
      </div>
    </div>
  );
};
