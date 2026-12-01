import React, { useState } from "react";
import { Calendar, CheckCircle2, Clock, Plus } from "lucide-react";
import {
  AppBadge,
  AppEmptyState,
  AppProgressRing,
  AppSurface,
  MindoraTopBar,
} from "../components/MindoraComponents";
import { SeedCatalog } from "../data/seedCatalog";
import { useStrings } from "../i18n/strings";
import type { AppRoute } from "../navigation/routes";
import { useMindora } from "../state/MindoraContext";

export const PlannerScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
}> = ({ onNavigate }) => {
  const { state } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  return (
    <div className="pb-6">
      <MindoraTopBar
        title={s.studyPlans}
        rightContent={
          <button
            type="button"
            onClick={() => onNavigate({ name: "planner-create" })}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>{s.createPlan}</span>
          </button>
        }
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {state.plans.length === 0 ? (
          <AppEmptyState
            icon={<Calendar className="w-6 h-6" />}
            title={isFr ? "Aucun plan actif" : "No study plans yet"}
            description={
              isFr
                ? "Crée un programme adapté à ton examen et ton rythme quotidien."
                : "Create an exam or subject roadmap tailored to your daily minutes."
            }
            actionLabel={s.createPlan}
            onAction={() => onNavigate({ name: "planner-create" })}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.plans.map((plan) => {
              const completed = plan.sessions.filter((sess) => sess.status === "completed").length;
              const total = plan.sessions.length;
              const pct = total > 0 ? completed / total : 0;
              const daysLeft = Math.max(0, Math.floor((plan.targetDateMillis - Date.now()) / 86_400_000));

              return (
                <AppSurface
                  key={plan.id}
                  onClick={() => onNavigate({ name: "planner-detail", planId: plan.id })}
                  className="p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <AppBadge
                        label={plan.planType === "exam" ? "Exam Plan" : "Subject Plan"}
                        tone="primary"
                      />
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 pt-1">
                        {plan.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {plan.subject} · {plan.examLevel}
                      </p>
                    </div>
                    <AppProgressRing
                      progress={pct}
                      size={56}
                      strokeWidth={6}
                      centerLabel={`${Math.round(pct * 100)}%`}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span className="tabular-nums">
                      {completed}/{total} {isFr ? "sessions" : "sessions"}
                    </span>
                    <span className="tabular-nums">
                      {plan.dailyMinutes} min/day · {daysLeft}d left
                    </span>
                  </div>
                </AppSurface>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const PlanDetailScreen: React.FC<{
  planId: string;
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ planId, onNavigate, onBack }) => {
  const { state, startSession } = useMindora();
  const isFr = state.language === "fr";
  const plan = state.plans.find((p) => p.id === planId);

  if (!plan) {
    return (
      <div>
        <MindoraTopBar title="Study Plan" onBack={onBack} />
        <div className="p-6 text-center text-sm text-slate-500">Plan not found.</div>
      </div>
    );
  }

  const completed = plan.sessions.filter((s) => s.status === "completed").length;
  const pct = plan.sessions.length > 0 ? completed / plan.sessions.length : 0;

  return (
    <div className="pb-8">
      <MindoraTopBar title={plan.title} onBack={onBack} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        <AppSurface className="p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <AppBadge label={`${plan.examSystem} · ${plan.examLevel}`} tone="primary" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 pt-1">{plan.title}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {plan.subject} · {plan.dailyMinutes} min / {isFr ? "jour" : "day"} · {completed}/
              {plan.sessions.length} {isFr ? "terminées" : "completed"}
            </p>
          </div>
          <AppProgressRing
            progress={pct}
            size={72}
            centerLabel={`${Math.round(pct * 100)}%`}
          />
        </AppSurface>

        <div className="space-y-2.5">
          {plan.sessions.map((sess) => {
            const isDone = sess.status === "completed";
            const dateLabel = new Date(sess.scheduledForMillis).toLocaleDateString(
              isFr ? "fr-FR" : "en-US",
              { month: "short", day: "numeric" }
            );
            return (
              <AppSurface
                key={sess.id}
                onClick={() => {
                  startSession(sess.id);
                  onNavigate({ name: "session", sessionId: sess.id });
                }}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isDone
                        ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                        : "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400"
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {sess.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {sess.objective}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                      {dateLabel} · {sess.durationMinutes} min
                    </div>
                  </div>
                </div>
                <AppBadge
                  label={
                    isDone
                      ? isFr
                        ? "Terminée"
                        : "Completed"
                      : sess.status === "in_progress"
                      ? isFr
                        ? "En cours"
                        : "In progress"
                      : isFr
                      ? "Planifiée"
                      : "Scheduled"
                  }
                  tone={isDone ? "success" : sess.status === "in_progress" ? "warning" : "neutral"}
                />
              </AppSurface>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const CreatePlanScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ onNavigate, onBack }) => {
  const { state, createPlan } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  const subjects = Object.keys(SeedCatalog.subjectTopics);
  const [planType, setPlanType] = useState<"exam" | "subject">("exam");
  const [subject, setSubject] = useState(state.profile.subjects[0] || "Mathematics");
  const [title, setTitle] = useState("");
  const [targetDays, setTargetDays] = useState(28);
  const [dailyMinutes, setDailyMinutes] = useState(45);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createPlan({
      planType,
      title: title.trim() || `${subject} ${planType === "exam" ? "Exam Prep" : "Mastery"}`,
      subject,
      examSystem: state.profile.educationSystem,
      examLevel: state.profile.level,
      targetDays,
      dailyMinutes,
    });
    onNavigate({ name: "planner-detail", planId: created.id });
  };

  return (
    <div className="pb-8">
      <MindoraTopBar title={s.createPlan} onBack={onBack} />
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-5">
        <AppSurface className="p-6 space-y-5">
          <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {(["exam", "subject"] as const).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setPlanType(pt)}
                  className={`py-2.5 rounded-xl border text-sm font-semibold transition ${
                    planType === pt
                      ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                      : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {pt === "exam"
                    ? isFr
                      ? "Préparation d'examen"
                      : "Exam Countdown"
                    : isFr
                    ? "Maîtrise matière"
                    : "Subject Mastery"}
                </button>
              ))}
            </div>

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
                {isFr ? "Titre du plan" : "Plan title"}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`${subject} Intensive`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {isFr ? "Horizon (jours)" : "Days until goal"}: <span className="tabular-nums font-bold">{targetDays}</span>
                </label>
                <input
                  type="range"
                  min={7}
                  max={90}
                  step={7}
                  value={targetDays}
                  onChange={(e) => setTargetDays(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {s.dailyMinutes}: <span className="tabular-nums font-bold">{dailyMinutes}</span>
                </label>
                <input
                  type="range"
                  min={15}
                  max={120}
                  step={15}
                  value={dailyMinutes}
                  onChange={(e) => setDailyMinutes(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition"
            >
              {isFr ? "Générer le programme" : "Generate Roadmap"}
            </button>
          </form>
        </AppSurface>
      </div>
    </div>
  );
};
