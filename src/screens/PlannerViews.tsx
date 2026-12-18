import React, { useEffect, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  GraduationCap,
  Play,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, SessionStatus } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  PageHeader,
  ProgressBar,
  PullToRefresh,
} from "../components/MindoraComponents";

type PlannerTemplateId = "exam30" | "daily" | "mastery";

function futureIsoDate(daysAhead: number): string {
  const dt = new Date(Date.now() + daysAhead * 86_400_000);
  return dt.toISOString().slice(0, 10);
}

export const PlannerListView: React.FC = () => {
  const { state, navigate, refreshWorkspace } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const templates: Array<{
    id: PlannerTemplateId;
    title: string;
    desc: string;
    minutes: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "exam30",
      title: s.planner.templateExam30Title,
      desc: s.planner.templateExam30Desc,
      minutes: 120,
      icon: Flame,
    },
    {
      id: "daily",
      title: s.planner.templateDailyTitle,
      desc: s.planner.templateDailyDesc,
      minutes: 60,
      icon: Calendar,
    },
    {
      id: "mastery",
      title: s.planner.templateMasteryTitle,
      desc: s.planner.templateMasteryDesc,
      minutes: 150,
      icon: GraduationCap,
    },
  ];

  const totalSessionsAll = state.studyPlans.reduce((sum, p) => sum + p.totalSessions, 0);
  const completedSessionsAll = state.studyPlans.reduce((sum, p) => sum + p.completedSessions, 0);
  const overallPct =
    totalSessionsAll > 0 ? Math.round((completedSessionsAll / totalSessionsAll) * 100) : 0;

  return (
    <PullToRefresh onRefresh={refreshWorkspace} className="space-y-6">
      <PageHeader
        title={s.planner.title}
        subtitle={s.planner.subtitle}
        actions={
          <button
            type="button"
            onClick={() => navigate("/planner/create")}
            className="btn-interactive inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            <Plus className="h-4 w-4" />
            <span>{s.planner.newPlan}</span>
          </button>
        }
      />

      {state.studyPlans.length === 0 ? (
        <div className="space-y-5">
          <EmptyState
            illustration="planner"
            title={isFr ? "Aucun planning actif" : "No active study plan yet"}
            description={
              isFr
                ? "Choisissez un modèle ci-dessous ou créez votre propre programme de révision adapté à votre examen."
                : "Pick a template below or build a custom revision plan tailored to your target exam date."
            }
          />
          <MindoraCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {s.planner.chooseTemplate}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate("/planner/create")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{s.planner.createCustomPlan}</span>
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {templates.map((tpl) => {
                const Icon = tpl.icon;
                return (
                  <MindoraCard
                    key={tpl.id}
                    onClick={() => navigate(`/planner/create?template=${tpl.id}`)}
                    className="flex flex-col justify-between gap-3 border-slate-200 bg-slate-50/70 p-4 dark:border-[#2D3748] dark:bg-[#1E2433]/60"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-[#818CF8]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                          {tpl.minutes} {s.common.minutes}/{isFr ? "j" : "d"}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {tpl.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8]">
                        {tpl.desc}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-indigo-600 dark:text-[#818CF8]">
                      {s.planner.useTemplate} →
                    </span>
                  </MindoraCard>
                );
              })}
            </div>
          </MindoraCard>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Active plans summary */}
          <MindoraCard className="space-y-2.5 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-slate-700 dark:text-[#E2E8F0]">
                {state.studyPlans.length} {isFr ? "programme(s)" : "plan(s)"} · {completedSessionsAll}/
                {totalSessionsAll} {s.planner.sessions.toLowerCase()}
              </span>
              <span className="font-mono font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                {overallPct}%
              </span>
            </div>
            <ProgressBar value={overallPct} />
          </MindoraCard>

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
                  className="space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                        {plan.examName} · {plan.examDate}
                      </p>
                      <h2 className="mt-1 truncate font-display text-lg font-bold text-slate-900 dark:text-white">
                        {plan.title}
                      </h2>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                      {pct}%
                    </span>
                  </div>

                  <ProgressBar value={pct} />

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#94A3B8]">
                    <span>
                      {plan.completedSessions}/{plan.totalSessions}{" "}
                      {s.planner.sessions.toLowerCase()}
                    </span>
                    <span>
                      {plan.dailyMinutes} {s.common.minutes}/{isFr ? "jour" : "day"}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs text-slate-600 dark:text-[#94A3B8]">
                    {plan.subjects.join(" · ")}
                  </p>
                </MindoraCard>
              );
            })}
          </div>
        </div>
      )}
    </PullToRefresh>
  );
};

export const PlannerCreateView: React.FC = () => {
  const { state, isOffline, backendOffline, currentPath, goBack, navigate, createStudyPlan } =
    useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const templateParam = new URLSearchParams(currentPath.split("?")[1] || "").get("template");

  const [title, setTitle] = useState("");
  const [examName, setExamName] = useState(state.user.educationSystem || "Final Exams");
  const [examDate, setExamDate] = useState(state.user.targetExamDate || futureIsoDate(30));
  const [dailyMinutes, setDailyMinutes] = useState(90);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(
    state.user.subjects.length > 0
      ? state.user.subjects
      : state.settings.mergedSubjects.slice(0, 2)
  );

  useEffect(() => {
    if (!templateParam) return;
    if (templateParam === "exam30") {
      setTitle(s.planner.templateExam30Title);
      setExamDate(futureIsoDate(30));
      setDailyMinutes(120);
    } else if (templateParam === "daily") {
      setTitle(s.planner.templateDailyTitle);
      setExamDate(state.user.targetExamDate || futureIsoDate(45));
      setDailyMinutes(60);
    } else if (templateParam === "mastery") {
      setTitle(s.planner.templateMasteryTitle);
      setExamDate(futureIsoDate(90));
      setDailyMinutes(150);
    }
  }, [
    s.planner.templateDailyTitle,
    s.planner.templateExam30Title,
    s.planner.templateMasteryTitle,
    state.user.targetExamDate,
    templateParam,
  ]);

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
      <PageHeader
        title={s.planner.createTitle}
        subtitle={
          isFr
            ? "Définissez votre examen cible, vos matières et votre rythme quotidien pour générer vos séances."
            : "Set your target exam, subjects, and daily study budget to generate your schedule."
        }
        onBack={goBack}
      />

      {(isOffline || backendOffline) && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          {isFr
            ? "Mode hors-ligne actif · Votre planning est généré localement dès maintenant et synchronisé automatiquement au retour du réseau."
            : "Offline mode active · Your plan is generated locally right away and synced automatically once back online."}
        </div>
      )}

      <MindoraCard className="p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {s.planner.planTitle}
            </label>
            <input
              type="text"
              enterKeyHint="next"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isFr ? "Ex : Sprint Bac C Juin" : "e.g. June A-Level Revision Sprint"}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.planner.examName}
              </label>
              <input
                type="text"
                enterKeyHint="done"
                required
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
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
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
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
              className="mt-2 h-8 w-full accent-indigo-600"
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
                    className={`btn-interactive flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                      selected
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <span className="truncate">{subj}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={goBack}
              className="btn-interactive min-h-[48px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting || selectedSubjects.length === 0}
              className="btn-interactive min-h-[48px] rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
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
  const isFr = state.language === AppLanguage.FR;
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingPlan, setDeletingPlan] = useState(false);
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
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{s.common.delete}</span>
          </button>
        }
      />

      <ConfirmActionModal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        busy={deletingPlan}
        title={isFr ? "Supprimer ce planning ?" : "Delete this study plan?"}
        description={
          isFr
            ? `Le programme « ${plan.title} » et toutes ses séances associées seront définitivement supprimés.`
            : `"${plan.title}" and all its scheduled sessions will be permanently deleted.`
        }
        confirmLabel={s.common.delete}
        onConfirm={async () => {
          setDeletingPlan(true);
          await deleteStudyPlan(plan.id);
          setDeletingPlan(false);
          setConfirmDeleteOpen(false);
          navigate("/planner");
        }}
      />

      <MindoraCard className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
          <span className="truncate">{plan.subjects.join(" · ")}</span>
          <span className="shrink-0 font-mono text-indigo-600 tabular-nums dark:text-indigo-400">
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
                    className={`mt-1 font-display text-base font-bold break-words ${
                      isDone
                        ? "text-emerald-700 line-through dark:text-emerald-400"
                        : "text-slate-900 dark:text-white"
                    }`}
                  >
                    {session.topic}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!isDone && (
                    <button
                      type="button"
                      onClick={() => navigate(`/session/${session.id}`)}
                      className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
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
                    className={`btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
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
                      className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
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
