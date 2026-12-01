import React from "react";
import { ArrowRight, Award, Clock, Flame, Layers, TrendingUp } from "lucide-react";
import {
  AppBadge,
  AppProgressRing,
  AppSurface,
  MindoraTopBar,
} from "../components/MindoraComponents";
import { useStrings } from "../i18n/strings";
import type { AppRoute } from "../navigation/routes";
import { useMindora } from "../state/MindoraContext";

export const ProgressAnalyticsScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ onNavigate, onBack }) => {
  const { state, dashboard, recommendation } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  const totalXp = state.sessionsCompleted * 25 + state.flashcardsReviewed * 5 + state.mockExamsCompleted * 40;

  const navigateRecommendation = () => {
    if (recommendation.deepLink.includes("flashcards")) {
      onNavigate({ name: "flashcards" });
    } else if (recommendation.deepLink.includes("mock")) {
      onNavigate({ name: "mock-exams-create" });
    } else {
      onNavigate({ name: "ai" });
    }
  };

  return (
    <div className="pb-8">
      <MindoraTopBar title={s.progressAnalytics} onBack={onBack} />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Readiness & XP Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <AppSurface className="lg:col-span-2 p-6 flex flex-col sm:flex-row items-center gap-6">
            <AppProgressRing
              progress={dashboard.readinessScore / 100}
              size={112}
              strokeWidth={10}
              centerLabel={`${dashboard.readinessScore}%`}
              subLabel={isFr ? "Score" : "Readiness"}
            />
            <div className="flex-1 w-full space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {s.readinessScore}
                </h2>
                <AppBadge label={`${totalXp} XP`} tone="primary" icon={<Award className="w-3.5 h-3.5" />} />
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { label: isFr ? "Connaissances" : "Knowledge", value: dashboard.readinessBreakdown.knowledge },
                  { label: isFr ? "Pratique" : "Practice", value: dashboard.readinessBreakdown.practice },
                  { label: isFr ? "Rétention" : "Retention", value: dashboard.readinessBreakdown.retention },
                  { label: isFr ? "Régularité" : "Consistency", value: dashboard.readinessBreakdown.consistency },
                ].map((metric) => (
                  <div key={metric.label} className="space-y-1">
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>{metric.label}</span>
                      <span className="tabular-nums font-bold text-slate-900 dark:text-slate-100">
                        {Math.round(metric.value * 100)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 dark:bg-indigo-400 rounded-full"
                        style={{ width: `${Math.round(metric.value * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </AppSurface>

          <AppSurface highlighted className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <AppBadge
                label={isFr ? "Prochaine étape conseillée" : "Recommended Next Step"}
                tone="primary"
              />
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 pt-1">
                {recommendation.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {recommendation.reason}
              </p>
            </div>
            <button
              type="button"
              onClick={navigateRecommendation}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
            >
              <span>{isFr ? `Lancer (${recommendation.estimatedMinutes} min)` : `Start (${recommendation.estimatedMinutes} min)`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </AppSurface>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              icon: <Flame className="w-5 h-5 text-amber-500" />,
              label: isFr ? "Série actuelle" : "Current Streak",
              value: `${state.streakDays}d`,
            },
            {
              icon: <Clock className="w-5 h-5 text-indigo-500" />,
              label: isFr ? "Minutes d'étude" : "Study Minutes",
              value: `${state.totalMinutesStudied}`,
            },
            {
              icon: <Layers className="w-5 h-5 text-emerald-500" />,
              label: isFr ? "Cartes révisées" : "Cards Reviewed",
              value: `${state.flashcardsReviewed}`,
            },
            {
              icon: <TrendingUp className="w-5 h-5 text-blue-500" />,
              label: isFr ? "Moy. examens" : "Avg Exam Score",
              value: state.averageExamScore != null ? `${Math.round(state.averageExamScore)}%` : "—",
            },
          ].map((kpi) => (
            <AppSurface key={kpi.label} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                {kpi.icon}
              </div>
              <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {kpi.value}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
            </AppSurface>
          ))}
        </div>

        {/* 30-Day Activity Heatmap */}
        <AppSurface className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              {isFr ? "Activité des 30 derniers jours" : "30-Day Study Heatmap"}
            </h3>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <span>{isFr ? "Moins" : "Less"}</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className={`w-3 h-3 rounded-xs ${
                    lvl === 0
                      ? "bg-slate-200 dark:bg-slate-800"
                      : lvl === 1
                      ? "bg-indigo-200 dark:bg-indigo-900"
                      : lvl === 2
                      ? "bg-indigo-400 dark:bg-indigo-700"
                      : lvl === 3
                      ? "bg-indigo-500 dark:bg-indigo-500"
                      : "bg-indigo-700 dark:bg-indigo-400"
                  }`}
                />
              ))}
              <span>{isFr ? "Plus" : "More"}</span>
            </div>
          </div>

          <div className="grid grid-cols-10 sm:grid-cols-15 gap-1.5">
            {state.activityHeatmap.map((day) => {
              const lvl = day.activityLevel;
              const cls =
                lvl === 0
                  ? "bg-slate-200 dark:bg-slate-800"
                  : lvl === 1
                  ? "bg-indigo-200 dark:bg-indigo-900"
                  : lvl === 2
                  ? "bg-indigo-400 dark:bg-indigo-700"
                  : lvl === 3
                  ? "bg-indigo-500"
                  : "bg-indigo-700 dark:bg-indigo-400";
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.minutes} min`}
                  className={`aspect-square rounded-sm ${cls}`}
                />
              );
            })}
          </div>
        </AppSurface>

        {/* Topic Masteries */}
        <AppSurface className="p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            {isFr ? "Maîtrise par chapitre" : "Topic Mastery"}
          </h3>
          <div className="space-y-3">
            {state.topicMasteries.map((tm) => {
              const pct = Math.round(tm.mastery * 100);
              return (
                <div key={`${tm.subject}-${tm.topic}`} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{tm.topic}</span>
                      <span className="text-slate-500 dark:text-slate-400"> · {tm.subject}</span>
                    </div>
                    <span className="tabular-nums font-bold text-slate-900 dark:text-slate-100">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 75
                          ? "bg-emerald-500"
                          : pct >= 55
                          ? "bg-indigo-600 dark:bg-indigo-400"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </AppSurface>
      </div>
    </div>
  );
};
