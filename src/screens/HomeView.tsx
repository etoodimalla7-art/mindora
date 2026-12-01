import React from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  GraduationCap,
  Layers,
  Play,
  Sparkles,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, SessionStatus } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { EmptyState, MindoraCard, ProgressBar, ReadinessRing } from "../components/MindoraComponents";

export const HomeView: React.FC = () => {
  const {
    state,
    navigate,
    examReadinessPercent,
    daysUntilExam,
    totalDueFlashcards,
    todaySessions,
    subjectReadinessList,
    completeStudySession,
  } = useMindora();

  const s = tStrings(state.language);
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? s.home.greetingMorning
      : hour < 18
        ? s.home.greetingAfternoon
        : s.home.greetingEvening;

  const totalDoneSessions = state.studyPlans.reduce(
    (sum, p) => sum + p.sessions.filter((x) => x.status === SessionStatus.COMPLETED).length,
    0
  );
  const studiedHours = (state.user.totalMinutesStudied / 60).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Top Hero Readiness Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-indigo-800 p-6 text-white shadow-md sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
              {state.user.educationSystem} · {state.user.level}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {greeting}, {state.user.name.split(" ")[0]}
            </h1>
            <p className="max-w-lg text-sm text-indigo-100">
              {daysUntilExam !== null
                ? state.language === AppLanguage.FR
                  ? `J-${daysUntilExam} avant votre examen cible (${state.user.targetExamDate})`
                  : `${daysUntilExam} days remaining until your target exam (${state.user.targetExamDate})`
                : state.user.studyGoal}
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => navigate("/ai")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-700 shadow-xs hover:bg-indigo-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{s.nav.ai}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/flashcards")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>
                  {totalDueFlashcards}{" "}
                  {state.language === AppLanguage.FR ? "fiches dues" : "due cards"}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-white/10 px-5 py-4 backdrop-blur-xs">
            <div className="text-white">
              <ReadinessRing percent={examReadinessPercent} size={92} strokeWidth={8} />
            </div>
            <div>
              <p className="text-xs font-medium text-indigo-100">{s.home.readiness}</p>
              <p className="font-display text-lg font-bold tabular-nums">{examReadinessPercent}%</p>
              <button
                type="button"
                onClick={() => navigate("/progress")}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:underline"
              >
                <span>{s.home.viewAnalytics}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MindoraCard className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{s.home.streak}</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {state.user.streakDays}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4" onClick={() => navigate("/flashcards")}>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{s.home.dueCards}</span>
            <Layers className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {totalDueFlashcards}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4" onClick={() => navigate("/planner")}>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{s.home.sessionsDone}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {totalDoneSessions}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4" onClick={() => navigate("/progress")}>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{s.home.studyTime}</span>
            <Clock className="h-4 w-4 text-blue-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {studiedHours} {s.common.hours}
          </p>
        </MindoraCard>
      </div>

      {/* Main 2-column grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today's Study Queue */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {s.home.todayFocus}
            </h2>
            <button
              type="button"
              onClick={() => navigate("/planner")}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {s.nav.planner} →
            </button>
          </div>

          {todaySessions.length === 0 ? (
            <EmptyState
              illustration="planner"
              title={
                state.language === AppLanguage.FR
                  ? "Aucune séance prévue aujourd'hui"
                  : "No sessions scheduled today"
              }
              description={s.home.noSessions}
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
            <div className="space-y-3">
              {todaySessions.map((session) => (
                <MindoraCard key={session.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                        {session.subject} · {session.scheduledTime} · {session.durationMinutes}{" "}
                        {s.common.minutes}
                      </p>
                      <p className="mt-0.5 truncate font-display text-base font-bold text-slate-900 dark:text-white">
                        {session.topic}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/session/${session.id}`)}
                        className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{s.home.startSession}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => completeStudySession(session.id)}
                        title={s.planner.markComplete}
                        aria-label={s.planner.markComplete}
                        className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-emerald-600 hover:bg-emerald-50 dark:border-[#2D3748] dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </MindoraCard>
              ))}
            </div>
          )}

          {/* Quick Actions */}
          <h2 className="pt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
            {s.home.quickActions}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                path: "/mock-exams",
                icon: GraduationCap,
                title: s.learn.mockExams,
                sub: s.learn.mockExamsDesc,
              },
              {
                path: "/past-papers",
                icon: FileText,
                title: s.learn.pastPapers,
                sub: s.learn.pastPapersDesc,
              },
              {
                path: "/documents/contribute",
                icon: BookOpen,
                title: s.learn.documents,
                sub: s.learn.documentsDesc,
              },
              {
                path: "/progress",
                icon: BarChart3,
                title: s.home.viewAnalytics,
                sub: s.profile.progress,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <MindoraCard
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className="flex items-start gap-3 p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {item.sub}
                    </p>
                  </div>
                </MindoraCard>
              );
            })}
          </div>
        </div>

        {/* Subject Readiness Column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {s.home.subjectProgress}
            </h2>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          {subjectReadinessList.length === 0 ? (
            <EmptyState
              illustration="dashboard"
              title={
                state.language === AppLanguage.FR
                  ? "Aucune matière suivie"
                  : "No tracked subjects yet"
              }
              description={
                state.language === AppLanguage.FR
                  ? "Ajoutez vos matières ou créez un programme pour suivre votre préparation réelle."
                  : "Add subjects in your profile or create a study plan to track real readiness."
              }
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
            <MindoraCard className="space-y-4">
              {subjectReadinessList.map((item) => (
                <div key={item.subject} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {item.subject}
                    </span>
                    <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                      {item.progressPercent}%
                    </span>
                  </div>
                  <ProgressBar value={item.progressPercent} />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.sessionsDone}/{item.sessionsTotal}{" "}
                    {state.language === AppLanguage.FR ? "séances" : "sessions"}
                    {item.averageExamScore !== undefined
                      ? state.language === AppLanguage.FR
                        ? ` · Moy. exam ${item.averageExamScore}%`
                        : ` · Avg exam ${item.averageExamScore}%`
                      : ""}
                  </p>
                </div>
              ))}
            </MindoraCard>
          )}
        </div>
      </div>
    </div>
  );
};
