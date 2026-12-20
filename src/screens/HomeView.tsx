import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  GraduationCap,
  Heart,
  Layers,
  MessageSquare,
  Play,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  Users,
  WifiOff,
  Zap,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, ExamStatus, FriendScoreSummary, SessionStatus } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  EmptyState,
  ErrorRetryCard,
  MindoraCard,
  ProgressBar,
  PullToRefresh,
  ReadinessRing,
} from "../components/MindoraComponents";
import { ResponsiveModal } from "../components/ResponsiveModal";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { trackEvent } from "../utils/analytics";
import { computeNextBestAction } from "../utils/nextBestAction";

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
    favorites,
    createBattle,
    activateStreakShield,
    unreadNotificationCount,
    isOffline,
    backendOffline,
    workspaceError,
    refreshWorkspace,
    retryBackendConnection,
    showToast,
  } = useMindora();
  const networkUnavailable = isOffline || backendOffline;
  const [challengeFriend, setChallengeFriend] = useState<FriendScoreSummary | null>(null);
  const [challengeSubject, setChallengeSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [challengeCount, setChallengeCount] = useState<5 | 10 | 15>(10);
  const [sendingChallenge, setSendingChallenge] = useState(false);
  const [activatingShield, setActivatingShield] = useState(false);
  const viewedRef = useRef(false);

  useEffect(() => {
    if (viewedRef.current) return;
    viewedRef.current = true;
    trackEvent("home_viewed", { level: state.user.level });
    trackEvent("dashboard_viewed", {
      readinessPercent: examReadinessPercent,
      subjectsCount: state.user.subjects.length,
    });
  }, [examReadinessPercent, state.user.level, state.user.subjects.length]);

  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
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
  const submittedMockExamsCount = state.mockExams.filter(
    (e) => e.status === ExamStatus.SUBMITTED
  ).length;
  const visibleTodaySessions = todaySessions.slice(0, 3);
  const latestNotifications = state.notifications.slice(0, 3);

  const firstName = state.user.name.split(" ")[0] || state.user.name;

  type RecentActivityItem = {
    id: string;
    date: string;
    title: string;
    subtitle: string;
    route: string;
    kind: "session" | "exam" | "achievement" | "ai";
  };

  const recentActivity: RecentActivityItem[] = [
    ...state.studyPlans.flatMap((plan) =>
      plan.sessions
        .filter((sess) => sess.status === SessionStatus.COMPLETED)
        .map((sess) => ({
          id: `sess-${sess.id}`,
          date: sess.completedAt || sess.scheduledDate || "",
          title: sess.topic,
          subtitle: `${sess.subject} · ${isFr ? "Séance terminée" : "Session completed"} (${sess.durationMinutes} min)`,
          route: `/planner/${plan.id}`,
          kind: "session" as const,
        }))
    ),
    ...state.mockExams
      .filter((exam) => exam.status === ExamStatus.SUBMITTED)
      .map((exam) => ({
        id: `exam-${exam.id}`,
        date: exam.submittedAt || exam.startedAt || "",
        title: exam.title,
        subtitle: `${exam.subject} · ${isFr ? "Examen blanc" : "Mock Exam"} ${
          exam.scorePercent !== undefined ? `(${exam.scorePercent}%)` : ""
        }`,
        route: `/mock-exams/results/${exam.id}`,
        kind: "exam" as const,
      })),
    ...state.userAchievements.map((ua) => {
      const cat = state.achievementsCatalog.find((c) => c.id === ua.achievementId);
      return {
        id: `ach-${ua.achievementId}`,
        date: ua.unlockedAt || "",
        title: cat ? (isFr ? cat.nameFr : cat.nameEn) : ua.achievementId,
        subtitle: isFr ? "Succès débloqué" : "Achievement unlocked",
        route: "/achievements",
        kind: "achievement" as const,
      };
    }),
    ...state.conversations.slice(0, 4).map((conv) => ({
      id: `ai-${conv.id}`,
      date: conv.updatedAt || "",
      title: conv.title,
      subtitle: `${conv.subject} · ${isFr ? "Tuteur IA" : "AI Tutor"}`,
      route: "/ai",
      kind: "ai" as const,
    })),
  ]
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, 5);

  return (
    <PullToRefresh onRefresh={refreshWorkspace} className="space-y-6">
      {/* Contextual Header: Greeting + Streak + Search + Notifications */}
      <header className="flex items-center justify-between gap-2 md:hidden">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold text-slate-900 dark:text-white">
            {greeting}, {firstName}
          </p>
          <p className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-[#FBBF24]">
            <Flame className="h-3.5 w-3.5" />
            <span className="tabular-nums">
              {state.user.streakDays} {isFr ? "j de série" : "d streak"}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => navigate("/search")}
            aria-label={s.common.search}
            className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
          >
            <Search className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate("/notifications")}
            aria-label={s.profile.notifications}
            className="btn-interactive relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
          >
            <Bell className="h-5 w-5" />
            {unreadNotificationCount > 0 && (
              <span className="absolute right-1.5 top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white tabular-nums">
                {unreadNotificationCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {workspaceError && (
        <ErrorRetryCard message={workspaceError} onRetry={refreshWorkspace} />
      )}
      {/* 1. Compact Hero Card (max-h-[240px] on mobile, 2 CTAs) */}
      <section className="max-h-[240px] overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-indigo-800 p-5 text-white shadow-md sm:max-h-none sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-indigo-100">
              {state.user.educationSystem} · {state.user.level}
            </p>
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              {greeting}, {firstName}
            </h1>
            <p className="line-clamp-2 max-w-xl text-xs text-indigo-100 sm:text-sm">
              {daysUntilExam !== null
                ? isFr
                  ? `J-${daysUntilExam} avant votre examen cible (${state.user.targetExamDate})`
                  : `${daysUntilExam} days remaining until your target exam (${state.user.targetExamDate})`
                : state.user.studyGoal}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 pt-1 sm:pt-0">
            <button
              type="button"
              onClick={() => navigate("/ai")}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-700 shadow-xs hover:bg-indigo-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{s.home.aiTutorBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/progress")}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>{s.home.myPrepBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 1b. Bloc adaptatif « Prochaine meilleure action » (Lot 9) */}
      {(() => {
        const incomingBattles = state.battles.filter(
          (b) => b.status === "pending" && b.opponentId === state.user.id
        );
        const pendingMistakesCount = state.mistakes.filter(
          (m) => m.status !== "mastered"
        ).length;
        const shield = state.user.streakShield;
        const nba = computeNextBestAction({
          isFr,
          userId: state.user.id,
          daysUntilExam,
          totalDueFlashcards,
          pendingMistakesCount,
          streakDays: state.user.streakDays,
          streakShieldAvailable: shield ? shield.available : true,
          streakShieldActiveToday: shield?.status === "active_today",
          todaySessions,
          incomingBattles,
          friendsCount: state.friends.length,
          totalPlansCount: state.studyPlans.length,
        });
        const urgencyBorder =
          nba.urgency === "high"
            ? "border-amber-300 bg-amber-50/75 dark:border-amber-700/70 dark:bg-amber-950/25"
            : "border-indigo-200 bg-indigo-50/60 dark:border-indigo-800/70 dark:bg-indigo-950/25";
        const ctaTone =
          nba.urgency === "high"
            ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
            : "bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]";
        return (
          <section aria-label={isFr ? "Prochaine meilleure action" : "Next Best Action"}>
            <MindoraCard className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${urgencyBorder}`}>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>{isFr ? "Prochaine meilleure action" : "Next Best Action"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{nba.reasonLabel}</span>
                </p>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {nba.title}
                </h2>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-[#E2E8F0]">
                  {nba.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(nba.route)}
                className={`btn-interactive inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${ctaTone}`}
              >
                <span>{nba.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </MindoraCard>
          </section>
        );
      })()}

      {/* 2. Horizontal "Ta progression" Card */}
      <section className="space-y-3 border-t border-slate-200/70 pt-6 dark:border-[#2D3748]/80">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[length:var(--text-h2)] font-bold text-slate-900 dark:text-white">
            {s.home.yourProgress}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/progress")}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
          >
            {s.home.viewAnalytics} →
          </button>
        </div>

        <MindoraCard className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <ReadinessRing percent={examReadinessPercent} size={76} strokeWidth={7} />
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {s.home.readiness}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600 tabular-nums dark:text-[#FBBF24]">
                    <Flame className="h-3.5 w-3.5" />
                    {state.user.streakDays}d
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700 tabular-nums dark:text-[#E2E8F0]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {totalDoneSessions}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700 tabular-nums dark:text-[#E2E8F0]">
                    <Clock className="h-3.5 w-3.5 text-blue-500" />
                    {studiedHours} {s.common.hours}
                  </span>
                  <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                    {state.user.credits} cr
                  </span>
                </div>
              </div>
            </div>

            {submittedMockExamsCount === 0 && (
              <button
                type="button"
                onClick={() => navigate("/mock-exams/create")}
                className="btn-interactive inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 sm:w-auto dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
              >
                <GraduationCap className="h-4 w-4 shrink-0" />
                <span>{s.home.startFirstMockExam}</span>
              </button>
            )}
          </div>

          {/* Bouclier de série hebdomadaire (Lot 9) */}
          {(() => {
            const shield = state.user.streakShield || {
              available: true,
              status: "ready" as const,
              protectedDatesCount: 0,
            };
            return (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-[#2D3748]">
                <div className="flex min-w-0 items-center gap-2.5 text-xs">
                  {shield.status === "active_today" ? (
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Shield
                      className={`h-4 w-4 shrink-0 ${
                        shield.available
                          ? "text-indigo-600 dark:text-[#818CF8]"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {shield.status === "active_today"
                        ? isFr
                          ? "Bouclier actif aujourd'hui"
                          : "Streak Shield active today"
                        : shield.available
                          ? isFr
                            ? "Bouclier de série disponible (1/semaine)"
                            : "Weekly Streak Shield available (1/week)"
                          : isFr
                            ? "Bouclier utilisé cette semaine"
                            : "Streak Shield used this week"}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                      {shield.status === "active_today"
                        ? isFr
                          ? `Votre série est protégée · Prochain bouclier : ${shield.nextAvailableAt || "bientôt"}`
                          : `Your streak is protected · Next shield: ${shield.nextAvailableAt || "soon"}`
                        : shield.available
                          ? isFr
                            ? "Protège votre série en cas de jour manqué."
                            : "Protects your streak if you miss a day."
                          : isFr
                            ? `Prochain bouclier disponible le ${shield.nextAvailableAt || "—"}`
                            : `Next shield unlocks on ${shield.nextAvailableAt || "—"}`}
                    </p>
                  </div>
                </div>
                {shield.available && (
                  <button
                    type="button"
                    disabled={activatingShield || networkUnavailable}
                    onClick={async () => {
                      setActivatingShield(true);
                      await activateStreakShield();
                      setActivatingShield(false);
                    }}
                    className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>
                      {activatingShield
                        ? s.common.loading
                        : isFr
                          ? "Activer le bouclier"
                          : "Activate Shield"}
                    </span>
                  </button>
                )}
              </div>
            );
          })()}
        </MindoraCard>

        {(() => {
          const examSoon = daysUntilExam !== null && daysUntilExam >= 0 && daysUntilExam <= 7;
          return (
            <MindoraCard
              onClick={() => navigate("/express-revision")}
              className={`flex flex-wrap items-center justify-between gap-3 p-4 transition ${
                examSoon
                  ? "border-amber-300 bg-amber-50/80 dark:border-amber-700/70 dark:bg-amber-950/30"
                  : "border-indigo-100 bg-indigo-50/50 dark:border-indigo-900/60 dark:bg-indigo-950/25"
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    examSoon
                      ? "bg-amber-400 text-slate-950"
                      : "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  }`}
                >
                  <Zap className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                    {isFr ? "Révision Express (5 min)" : "5-Minute Express Revision"}
                    {examSoon
                      ? isFr
                        ? ` · J-${daysUntilExam}`
                        : ` · ${daysUntilExam}d left`
                      : ""}
                  </p>
                  <p className="line-clamp-2 text-xs text-slate-600 dark:text-[#94A3B8]">
                    {examSoon
                      ? isFr
                        ? "Examen imminent : 10 cartes critiques, 3 formules clés et vos erreurs fréquentes."
                        : "Exam coming up: 10 critical cards, 3 key formulas, and your frequent mistakes."
                      : isFr
                        ? "10 cartes critiques, 3 formules clés et vos erreurs fréquentes avec minuteur."
                        : "10 critical cards, 3 key formulas, and frequent mistakes with a timer."}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
                  examSoon
                    ? "bg-amber-400 text-slate-950"
                    : "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                }`}
              >
                <span>{isFr ? "Lancer" : "Start"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </MindoraCard>
          );
        })()}
      </section>

      {/* 2b. "Mes amis" — Friends scores, duel W/L & instant customizable challenge */}
      <section className="space-y-3 border-t border-slate-200/70 pt-6 dark:border-[#2D3748]/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-[length:var(--text-h2)] font-bold text-slate-900 dark:text-white">
            <Users className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
            <span>{isFr ? "Mes amis" : "My Friends"}</span>
          </h2>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={() => navigate("/battles")}
              className="text-indigo-600 hover:underline dark:text-[#818CF8]"
            >
              {isFr ? "Mes duels" : "My Battles"} →
            </button>
            <button
              type="button"
              onClick={() => navigate("/leaderboard")}
              className="text-indigo-600 hover:underline dark:text-[#818CF8]"
            >
              {isFr ? "Classement" : "Leaderboard"} →
            </button>
          </div>
        </div>

        {networkUnavailable && (
          <MindoraCard className="flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-800/70 dark:bg-amber-950/25">
            <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-[#E2E8F0]">
              <WifiOff className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                {isFr
                  ? "Hors-ligne — les scores en cache restent visibles. Reconnectez-vous pour défier un ami."
                  : "Offline — cached friend scores visible. Reconnect to send a battle challenge."}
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

        {state.friends.length === 0 ? (
          <MindoraCard className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 space-y-0.5">
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {isFr ? "Ajoutez vos camarades de classe" : "Connect with classmates"}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                {isFr
                  ? "Suivez leurs séries, leurs scores XP et lancez un duel en 1 clic."
                  : "Track their streaks, XP progress, and challenge them to 1v1 quizzes."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/leaderboard")}
              className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
            >
              <Users className="h-3.5 w-3.5" />
              <span>{isFr ? "Découvrir des amis" : "Find Friends"}</span>
            </button>
          </MindoraCard>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {state.friends.slice(0, 6).map((friend) => {
              const vsBattles = state.battles.filter(
                (b) =>
                  b.status === "finished" &&
                  ((b.challengerId === friend.id && b.opponentId === state.user.id) ||
                    (b.opponentId === friend.id && b.challengerId === state.user.id))
              );
              const vsWins = vsBattles.filter((b) => b.winnerId === state.user.id).length;
              const vsLosses = vsBattles.filter(
                (b) => b.winnerId && b.winnerId !== state.user.id
              ).length;

              return (
                <MindoraCard key={friend.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {friend.avatarUrl ? (
                      <img
                        src={friend.avatarUrl}
                        alt={friend.name}
                        className="h-10 w-10 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 font-display text-xs font-bold text-indigo-700 dark:bg-indigo-950/80 dark:text-[#818CF8]">
                        {friend.initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {friend.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                        {friend.level}
                        {vsBattles.length > 0
                          ? ` · ${vsWins}${isFr ? "V" : "W"}-${vsLosses}${isFr ? "D" : "L"}`
                          : ""}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold tabular-nums">
                        <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-[#FBBF24]">
                          <Flame className="h-3 w-3" />
                          {friend.streakDays}d
                        </span>
                        <span className="font-mono text-indigo-600 dark:text-[#818CF8]">
                          {friend.xp} XP
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                          <Trophy className="h-3 w-3" />
                          {friend.battlesWon}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (networkUnavailable) {
                        showToast(
                          isFr
                            ? "Connexion requise pour défier un ami."
                            : "Internet connection required to challenge a friend.",
                          "info"
                        );
                        return;
                      }
                      setChallengeSubject(
                        state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
                      );
                      setChallengeCount(10);
                      setChallengeFriend(friend);
                    }}
                    className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>{isFr ? "Défier" : "Challenge"}</span>
                  </button>
                </MindoraCard>
              );
            })}
          </div>
        )}
      </section>

      <ResponsiveModal
        open={Boolean(challengeFriend)}
        onClose={() => setChallengeFriend(null)}
        title={
          challengeFriend
            ? isFr
              ? `Défier ${challengeFriend.name}`
              : `Challenge ${challengeFriend.name}`
            : ""
        }
        subtitle={
          isFr
            ? "Choisissez la matière et le format du duel."
            : "Pick the battle subject and number of questions."
        }
        closeLabel={s.common.close}
        maxWidthClass="max-w-md"
      >
        {challengeFriend && (
          <div className="space-y-4">
            <BottomSheetPicker
              label={isFr ? "Matière du duel" : "Battle Subject"}
              sheetTitle={isFr ? "Matière du duel" : "Battle Subject"}
              value={challengeSubject}
              options={state.settings.mergedSubjects.map((sub) => ({
                value: sub,
                label: sub,
              }))}
              searchable
              searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
              onSelect={setChallengeSubject}
            />

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Nombre de questions" : "Question Count"}
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(
                  [
                    { count: 5, dur: "3 min" },
                    { count: 10, dur: "5 min" },
                    { count: 15, dur: "7m30" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.count}
                    type="button"
                    onClick={() => setChallengeCount(item.count)}
                    className={`btn-interactive flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition ${
                      challengeCount === item.count
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-white"
                        : "border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                    }`}
                  >
                    <span className="font-mono text-sm font-bold tabular-nums">{item.count} Q</span>
                    <span className="text-[11px] opacity-75">{item.dur}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setChallengeFriend(null)}
                className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
              >
                {s.common.cancel}
              </button>
              <button
                type="button"
                disabled={sendingChallenge || networkUnavailable}
                onClick={async () => {
                  if (!challengeFriend || sendingChallenge) return;
                  setSendingChallenge(true);
                  const battle = await createBattle(
                    challengeFriend.id,
                    challengeSubject,
                    challengeCount
                  );
                  setSendingChallenge(false);
                  if (battle) {
                    setChallengeFriend(null);
                    navigate(`/battles/${battle.id}`);
                  }
                }}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <Swords className="h-3.5 w-3.5" />
                <span>{sendingChallenge ? s.common.loading : isFr ? "Envoyer le défi" : "Send Challenge"}</span>
              </button>
            </div>
          </div>
        )}
      </ResponsiveModal>

      {/* 3. "Programme du jour" (max 3 items) */}
      <section className="space-y-3 border-t border-slate-200/70 pt-6 dark:border-[#2D3748]/80">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[length:var(--text-h2)] font-bold text-slate-900 dark:text-white">
            {s.home.todaySchedule}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/planner")}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
          >
            {s.home.seeAll} →
          </button>
        </div>

        {visibleTodaySessions.length === 0 ? (
          <EmptyState
            illustration="planner"
            title={s.home.noTodaySessions}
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
            {visibleTodaySessions.map((session) => (
              <MindoraCard key={session.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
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
      </section>

      {/* 4. Quick Actions (2x2 Grid on mobile) */}
      <section className="space-y-3 border-t border-slate-200/70 pt-6 dark:border-[#2D3748]/80">
        <h2 className="font-display text-[length:var(--text-h2)] font-bold text-slate-900 dark:text-white">
          {s.home.quickActions}
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              path: "/mock-exams",
              icon: GraduationCap,
              title: s.learn.mockExams,
              sub: `${state.mockExams.length} ${isFr ? "épreuves" : "exams"}`,
            },
            {
              path: "/past-papers",
              icon: FileText,
              title: s.learn.pastPapers,
              sub: `${state.pastPapers.length} ${isFr ? "sujets" : "papers"}`,
            },
            {
              path: "/flashcards",
              icon: Layers,
              title: s.learn.flashcards,
              sub: `${totalDueFlashcards} ${isFr ? "à réviser" : "due"}`,
            },
            {
              path: "/documents",
              icon: Heart,
              title: isFr ? "Documents & Favoris" : "Docs & Favorites",
              sub: `${favorites.length} ${isFr ? "favori(s)" : "fav"} · ${state.documents.length} docs`,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <MindoraCard
                key={item.path}
                onClick={() => navigate(item.path)}
                className="flex flex-col gap-2.5 p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-[#818CF8]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500 tabular-nums dark:text-[#94A3B8]">
                    {item.sub}
                  </p>
                </div>
              </MindoraCard>
            );
          })}
        </div>
      </section>

      {/* 5. Subject Mastery & 6. Latest Notifications */}
      <div className="grid gap-6 border-t border-slate-200/70 pt-6 lg:grid-cols-2 dark:border-[#2D3748]/80">
        {/* 5. Maîtrise par matière */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[length:var(--text-h2)] font-bold text-slate-900 dark:text-white">
              {s.home.subjectProgress}
            </h2>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          {subjectReadinessList.length === 0 ? (
            <EmptyState
              illustration="dashboard"
              title={isFr ? "Aucune matière suivie" : "No tracked subjects yet"}
              description={
                isFr
                  ? "Ajoutez vos matières ou créez un programme pour suivre votre préparation."
                  : "Add subjects in your profile or create a study plan to track mastery."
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
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                      {item.subject}
                    </span>
                    <span className="shrink-0 font-mono font-semibold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                      {item.progressPercent}%
                    </span>
                  </div>
                  <ProgressBar value={item.progressPercent} />
                  <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {item.sessionsDone}/{item.sessionsTotal}{" "}
                    {isFr ? "séances" : "sessions"}
                    {item.averageExamScore !== undefined
                      ? isFr
                        ? ` · Moy. exam ${item.averageExamScore}%`
                        : ` · Avg exam ${item.averageExamScore}%`
                      : ""}
                  </p>
                </div>
              ))}
            </MindoraCard>
          )}
        </section>

        {/* 6. Dernières notifications (2-3 items) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[length:var(--text-h2)] font-bold text-slate-900 dark:text-white">
              {s.home.latestNotifications}
            </h2>
            <button
              type="button"
              onClick={() => navigate("/notifications")}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
            >
              {s.home.seeAll} →
            </button>
          </div>
          {latestNotifications.length === 0 ? (
            <MindoraCard className="flex items-center gap-3 p-5 text-xs text-slate-500 dark:text-[#94A3B8]">
              <Bell className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>{s.home.noNotifications}</span>
            </MindoraCard>
          ) : (
            <div className="space-y-2.5">
              {latestNotifications.map((n) => (
                <MindoraCard
                  key={n.id}
                  onClick={() => navigate(n.targetRoute || "/notifications")}
                  className="p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2">
                        {!n.read && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-600 dark:bg-[#818CF8]" />
                        )}
                        <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                          {isFr ? n.titleFr : n.title}
                        </p>
                      </div>
                      <p className="line-clamp-2 text-xs text-slate-600 dark:text-[#94A3B8]">
                        {isFr ? n.bodyFr : n.body}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                      {n.createdAt}
                    </span>
                  </div>
                </MindoraCard>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 7. Activité récente */}
      <section className="space-y-3 border-t border-slate-200/70 pt-6 dark:border-[#2D3748]/80">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[length:var(--text-h2)] font-bold text-slate-900 dark:text-white">
            {isFr ? "Activité récente" : "Recent Activity"}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/progress")}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
          >
            {isFr ? "Voir l'historique" : "View History"} →
          </button>
        </div>

        {recentActivity.length === 0 ? (
          <MindoraCard className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-[#94A3B8]">
              <Clock className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>
                {isFr
                  ? "Votre historique apparaîtra ici dès votre première séance, examen blanc ou échange IA."
                  : "Your recent activity will appear here after your first study session, mock exam, or AI chat."}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/learn")}
              className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
            >
              {isFr ? "Explorer les révisions" : "Start Revising"}
            </button>
          </MindoraCard>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {recentActivity.map((act) => {
              const ActIcon =
                act.kind === "exam"
                  ? GraduationCap
                  : act.kind === "achievement"
                    ? Award
                    : act.kind === "ai"
                      ? MessageSquare
                      : CheckCircle2;
              return (
                <MindoraCard
                  key={act.id}
                  onClick={() => navigate(act.route)}
                  className="flex items-center gap-3 p-3.5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-[#818CF8]">
                    <ActIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                      {act.title}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                      {act.subtitle}
                    </p>
                    {act.date && (
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                        {act.date.slice(0, 10)}
                      </p>
                    )}
                  </div>
                </MindoraCard>
              );
            })}
          </div>
        )}
      </section>
    </PullToRefresh>
  );
};
