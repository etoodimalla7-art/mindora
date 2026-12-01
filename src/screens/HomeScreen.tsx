import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Layers,
  Pause,
  Play,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  AppBadge,
  AppProgressRing,
  AppSurface,
  MindoraTopBar,
} from "../components/MindoraComponents";
import { useStrings } from "../i18n/strings";
import type { AppRoute } from "../navigation/routes";
import { useMindora } from "../state/MindoraContext";

export const HomeScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
}> = ({ onNavigate }) => {
  const { state, dashboard, recommendation, startSession } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const firstName = state.profile.fullName.split(" ")[0] || (isFr ? "Étudiant" : "Student");

  return (
    <div className="pb-6">
      <MindoraTopBar
        showWordmark
        rightContent={
          <div className="flex items-center gap-2">
            <AppBadge
              label={s.creditsLabel(state.creditsBalance)}
              tone="primary"
              icon={<Award className="w-3.5 h-3.5" />}
            />
            <AppBadge
              label={s.streakDaysLabel(dashboard.streakDays)}
              tone="warning"
              icon={<Flame className="w-3.5 h-3.5" />}
            />
          </div>
        }
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {isFr ? `Bonjour, ${firstName}` : `Welcome back, ${firstName}`}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {state.profile.educationSystem} · {state.profile.level}
            </p>
          </div>
          {dashboard.examCountdown && (
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70">
              <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <div className="text-xs">
                <span className="font-semibold text-amber-900 dark:text-amber-200">
                  {dashboard.examCountdown.examName}
                </span>
                <span className="mx-1.5 text-amber-400">·</span>
                <span className="font-bold tabular-nums text-amber-700 dark:text-amber-300">
                  {dashboard.examCountdown.daysRemaining} {isFr ? "jours" : "days left"}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Today's Focus + Readiness Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <AppSurface highlighted className="lg:col-span-2 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <AppBadge label={s.todayFocus} tone="primary" />
                {dashboard.todayFocus ? (
                  <>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 pt-1">
                      {dashboard.todayFocus.title}
                    </h3>
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      {dashboard.todayFocus.subject} · {dashboard.todayFocus.topic} ·{" "}
                      <span className="tabular-nums">{dashboard.todayFocus.durationMinutes} min</span>
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 pt-1">
                      {dashboard.todayFocus.objective}
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 pt-1">
                      {recommendation.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{recommendation.reason}</p>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {dashboard.todayFocus ? (
                <button
                  type="button"
                  onClick={() => {
                    startSession(dashboard.todayFocus!.sessionId);
                    onNavigate({ name: "session", sessionId: dashboard.todayFocus!.sessionId });
                  }}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition active:scale-95"
                >
                  <Play className="w-4 h-4" />
                  <span>{s.startSession}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate({ name: "planner-create" })}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition"
                >
                  <span>{s.createPlan}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate({ name: "ai" })}
                className="px-4 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 text-sm font-semibold inline-flex items-center gap-2 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>{s.tabAiTutor}</span>
              </button>
            </div>
          </AppSurface>

          <AppSurface
            onClick={() => onNavigate({ name: "progress" })}
            className="p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{s.readinessScore}</span>
              <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>

            <div className="flex items-center gap-4">
              <AppProgressRing
                progress={dashboard.readinessScore / 100}
                size={84}
                centerLabel={`${dashboard.readinessScore}%`}
                subLabel={isFr ? "Prêt" : "Ready"}
              />
              <div className="flex-1 space-y-1.5 text-xs">
                {[
                  { label: isFr ? "Savoir" : "Knowledge", val: dashboard.readinessBreakdown.knowledge },
                  { label: isFr ? "Pratique" : "Practice", val: dashboard.readinessBreakdown.practice },
                  { label: isFr ? "Rétention" : "Retention", val: dashboard.readinessBreakdown.retention },
                  { label: isFr ? "Régularité" : "Consistency", val: dashboard.readinessBreakdown.consistency },
                ].map((m) => (
                  <div key={m.label} className="space-y-0.5">
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>{m.label}</span>
                      <span className="tabular-nums font-semibold">{Math.round(m.val * 100)}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 dark:bg-indigo-400 rounded-full"
                        style={{ width: `${Math.round(m.val * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1">
              <span>{s.progressAnalytics}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </AppSurface>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              title: s.tabAiTutor,
              subtitle: isFr ? "Poser une question" : "Ask a concept",
              icon: <Sparkles className="w-5 h-5" />,
              route: { name: "ai" } as AppRoute,
            },
            {
              title: s.mockExams,
              subtitle: isFr ? "Test chronométré" : "Timed simulator",
              icon: <ClipboardCheck className="w-5 h-5" />,
              route: { name: "mock-exams" } as AppRoute,
            },
            {
              title: s.flashcards,
              subtitle: isFr ? "Cartes SM-2" : "SM-2 review",
              icon: <Layers className="w-5 h-5" />,
              route: { name: "flashcards" } as AppRoute,
            },
            {
              title: s.pastPapers,
              subtitle: isFr ? "Sujets officiels" : "Official archive",
              icon: <BookOpen className="w-5 h-5" />,
              route: { name: "past-papers" } as AppRoute,
            },
          ].map((item) => (
            <AppSurface
              key={item.title}
              onClick={() => onNavigate(item.route)}
              className="p-4 flex flex-col gap-2.5"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                {item.icon}
              </div>
              <div>
                <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">{item.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</div>
              </div>
            </AppSurface>
          ))}
        </div>

        {/* Weak Topics & Recent Activity */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AppSurface className="p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{s.weakTopics}</h3>
              <button
                type="button"
                onClick={() => onNavigate({ name: "progress" })}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {isFr ? "Tout voir" : "See all"}
              </button>
            </div>
            {dashboard.weakTopics.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {isFr ? "Aucune faiblesse critique détectée." : "No weak topics flagged right now."}
              </p>
            ) : (
              <div className="space-y-2.5">
                {dashboard.weakTopics.map((wt) => (
                  <button
                    key={`${wt.subject}-${wt.topic}`}
                    type="button"
                    onClick={() => onNavigate({ name: "mock-exams-create" })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 flex items-center justify-between text-left transition"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{wt.topic}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{wt.subject}</div>
                    </div>
                    <AppBadge
                      label={`${Math.round(wt.mastery * 100)}%`}
                      tone={wt.mastery < 0.45 ? "danger" : "warning"}
                    />
                  </button>
                ))}
              </div>
            )}
          </AppSurface>

          <AppSurface className="p-5 space-y-3.5">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{s.recentActivity}</h3>
            {dashboard.recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {isFr ? "Termine ta première session pour la voir ici." : "Complete your first study session to see it here."}
              </p>
            ) : (
              <div className="space-y-2.5">
                {dashboard.recentActivity.map((act) => (
                  <div
                    key={act.sessionId}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {act.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{act.subject}</div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                      {act.durationMinutes} min
                    </span>
                  </div>
                ))}
              </div>
            )}
          </AppSurface>
        </div>
      </div>
    </div>
  );
};

export const StudySessionFocusScreen: React.FC<{
  sessionId: string;
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
  onCelebrate: () => void;
}> = ({ sessionId, onNavigate, onBack, onCelebrate }) => {
  const { state, startSession, completeSession, sendAiMessage } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  const session = state.plans.flatMap((p) => p.sessions).find((sess) => sess.id === sessionId);
  const totalSeconds = Math.max(60, (session?.durationMinutes ?? 25) * 60);
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (session && session.status === "scheduled") {
      startSession(session.id);
    }
  }, [session, startSession]);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, secondsLeft]);

  if (!session) {
    return (
      <div>
        <MindoraTopBar title={isFr ? "Session d'étude" : "Study Session"} onBack={onBack} />
        <div className="max-w-xl mx-auto p-6 text-center text-sm text-slate-500">
          {isFr ? "Session introuvable." : "Study session not found."}
        </div>
      </div>
    );
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const elapsedProgress = (totalSeconds - secondsLeft) / totalSeconds;

  return (
    <div className="pb-8">
      <MindoraTopBar title={session.title} onBack={onBack} />
      <div className="max-w-xl mx-auto px-4 pt-6 space-y-5">
        <AppSurface className="p-6 sm:p-8 flex flex-col items-center text-center gap-5">
          <AppBadge label={`${session.subject} · ${session.topic}`} tone="primary" />

          <AppProgressRing
            progress={elapsedProgress}
            size={180}
            strokeWidth={12}
            centerLabel={`${mm}:${ss}`}
            subLabel={running ? (isFr ? "En cours" : "Focusing") : (isFr ? "En pause" : "Paused")}
          />

          <div className="space-y-1.5 max-w-md">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{session.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{session.objective}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold text-sm inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{running ? s.pause : s.resume}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                completeSession(session.id);
                onCelebrate();
                onBack();
              }}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center gap-2 transition active:scale-95"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{s.markCompleted}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              void sendAiMessage(
                isFr
                  ? `Explique-moi le chapitre "${session.topic}" en ${session.subject} pour l'objectif : ${session.objective}`
                  : `Teach me "${session.topic}" in ${session.subject} to accomplish: ${session.objective}`
              );
              onNavigate({ name: "ai" });
            }}
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1.5 hover:underline pt-1"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isFr ? "Demander de l'aide au Tuteur IA" : "Ask AI Tutor about this topic"}</span>
          </button>
        </AppSurface>
      </div>
    </div>
  );
};
