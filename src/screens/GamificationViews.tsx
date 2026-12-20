import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Swords,
  Trophy,
  WifiOff,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  AppLanguage,
  BattleRecord,
  LeaderboardEntry,
  PeerProfileSummary,
} from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  EmptyState,
  MindoraCard,
  PageHeader,
} from "../components/MindoraComponents";
import { ResponsiveModal } from "../components/ResponsiveModal";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { CardListSkeleton } from "../components/Skeletons";
import { triggerConfetti, triggerHaptic } from "../utils/feedback";
import { getAccessToken } from "../utils/authStorage";
import { resolveWsUrl } from "../utils/apiBase";
import { createReconnectingSocket } from "../utils/useReconnectingWebSocket";
import { AchievementBadgeSvg } from "../components/AchievementBadges";

export const AchievementsView: React.FC = () => {
  const { state, goBack, activateStreakShield, isOffline, backendOffline } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const networkUnavailable = isOffline || backendOffline;
  const [filter, setFilter] = useState<"all" | "unlocked" | "locked">("all");
  const [activatingShield, setActivatingShield] = useState(false);

  const unlockedMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const ua of state.userAchievements) {
      map.set(ua.achievementId, ua.unlockedAt);
    }
    return map;
  }, [state.userAchievements]);

  const unlockedCount = unlockedMap.size;
  const totalCount = state.achievementsCatalog.length;

  const filteredAchievements = useMemo(() => {
    return state.achievementsCatalog.filter((ach) => {
      const isUnlocked = unlockedMap.has(ach.id);
      if (filter === "unlocked") return isUnlocked;
      if (filter === "locked") return !isUnlocked;
      return true;
    });
  }, [filter, state.achievementsCatalog, unlockedMap]);

  const tabs: Array<{ id: "all" | "unlocked" | "locked"; label: string; count: number }> = [
    { id: "all", label: s.achievements.filterAll, count: totalCount },
    { id: "unlocked", label: s.achievements.filterUnlocked, count: unlockedCount },
    { id: "locked", label: s.achievements.filterLocked, count: Math.max(0, totalCount - unlockedCount) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={s.social.achievements}
        subtitle={`${unlockedCount}/${totalCount} ${s.achievements.progressSummary} · ${state.user.xp || 0} ${s.achievements.totalXp}`}
        onBack={goBack}
      />

      <MindoraCard className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-[#818CF8]">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Expérience & Progression" : "Experience & Mastery"}
            </p>
            <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {unlockedCount}/{totalCount} {s.achievements.progressSummary} · {state.user.xp || 0} XP
            </p>
          </div>
        </div>
        <div className="flex items-center gap-5 text-xs">
          <div>
            <p className="font-display text-base font-bold tabular-nums text-amber-600 dark:text-[#FBBF24]">
              {state.user.streakDays}d
            </p>
            <p className="text-slate-500 dark:text-[#94A3B8]">{s.home.streak}</p>
          </div>
          <div>
            <p className="font-display text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {Math.round(totalCount > 0 ? (unlockedCount / totalCount) * 100 : 0)}%
            </p>
            <p className="text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Complétion" : "Complete"}
            </p>
          </div>
        </div>
      </MindoraCard>

      {/* Bouclier de série (Streak Shield) */}
      {(() => {
        const shield = state.user.streakShield || {
          available: true,
          status: "ready" as const,
          protectedDatesCount: 0,
        };
        return (
          <MindoraCard className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  shield.status === "active_today"
                    ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                    : shield.available
                      ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-[#818CF8]"
                      : "bg-slate-100 text-slate-500 dark:bg-[#1E2433] dark:text-[#94A3B8]"
                }`}
              >
                {shield.status === "active_today" ? (
                  <ShieldCheck className="h-5 w-5" />
                ) : (
                  <Shield className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {shield.status === "active_today"
                    ? isFr
                      ? "Série protégée aujourd'hui"
                      : "Streak protected today"
                    : shield.available
                      ? isFr
                        ? "Bouclier de série disponible"
                        : "Streak Shield available"
                      : isFr
                        ? "Bouclier déjà utilisé cette semaine"
                        : "Streak Shield used this week"}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  {shield.available
                    ? isFr
                      ? "1 bouclier par semaine pour sauver votre série en cas de jour manqué."
                      : "1 shield per week to save your streak if you miss a day."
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
                className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {activatingShield
                    ? s.common.loading
                    : isFr
                      ? "Protéger ma série"
                      : "Protect Streak"}
                </span>
              </button>
            )}
          </MindoraCard>
        );
      })()}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] opacity-75 tabular-nums">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {filteredAchievements.length === 0 ? (
        <EmptyState
          illustration="achievements"
          title={
            totalCount === 0
              ? isFr
                ? "Catalogue de succès vide"
                : "No achievements configured"
              : isFr
                ? "Aucun badge dans ce filtre"
                : "No badges in this filter"
          }
          description={
            isFr
              ? "Terminez des séances d'étude, quiz et duels pour débloquer vos badges."
              : "Complete study sessions, quizzes, and duels to unlock your badges."
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {filteredAchievements.map((ach) => {
            const unlockedAt = unlockedMap.get(ach.id);
            const isUnlocked = Boolean(unlockedAt);
            return (
              <MindoraCard
                key={ach.id}
                className={`flex min-h-[120px] flex-col justify-between gap-2.5 p-3.5 ${
                  isUnlocked
                    ? "border-emerald-200 dark:border-emerald-800/80"
                    : "opacity-85"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <AchievementBadgeSvg
                    code={ach.code || ach.id}
                    unlocked={isUnlocked}
                    className="h-10 w-10 shrink-0"
                  />
                  <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-indigo-600 dark:text-[#818CF8]">
                    +{ach.xpReward} XP
                  </span>
                </div>

                <div className="min-w-0">
                  <h2 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                    {isFr ? ach.nameFr : ach.nameEn}
                  </h2>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-600 dark:text-[#94A3B8]">
                    {isFr ? ach.descriptionFr : ach.descriptionEn}
                  </p>
                </div>

                <div className="flex items-center gap-1 border-t border-slate-100 pt-2 text-[11px] font-semibold dark:border-[#2D3748]">
                  {isUnlocked ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {s.achievements.unlockedBadge} · {unlockedAt}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-400 dark:text-slate-500">
                      <Lock className="h-3 w-3 shrink-0" />
                      <span>{s.achievements.lockedBadge}</span>
                    </span>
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

export const BattlesListView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    searchPeers,
    createBattle,
    rematchBattle,
    acceptBattle,
    declineBattle,
    isOffline,
    backendOffline,
    retryBackendConnection,
    showToast,
  } = useMindora();

  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const networkUnavailable = isOffline || backendOffline;

  const [showModal, setShowModal] = useState(false);
  const [peers, setPeers] = useState<PeerProfileSummary[]>([]);
  const [loadingPeers, setLoadingPeers] = useState(false);
  const [selectedPeerId, setSelectedPeerId] = useState("");
  const [subject, setSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15>(10);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "finished">("all");
  const [creating, setCreating] = useState(false);
  const [rematchingId, setRematchingId] = useState<string | null>(null);

  const battleSummary = useMemo(() => {
    let won = 0;
    let lost = 0;
    let draw = 0;
    let pendingOrActive = 0;
    for (const b of state.battles) {
      if (b.status === "finished") {
        if (b.winnerId === state.user.id) won += 1;
        else if (b.winnerId === null) draw += 1;
        else lost += 1;
      } else if (b.status === "pending" || b.status === "active") {
        pendingOrActive += 1;
      }
    }
    return { won, lost, draw, pendingOrActive };
  }, [state.battles, state.user.id]);

  const sortedPeers = useMemo(() => {
    const friendIds = new Set(state.friends.map((f) => f.id));
    return [...peers].sort((a, b) => {
      const aFriend = a.isFriend || friendIds.has(a.id) ? 1 : 0;
      const bFriend = b.isFriend || friendIds.has(b.id) ? 1 : 0;
      if (aFriend !== bFriend) return bFriend - aFriend;
      return a.name.localeCompare(b.name);
    });
  }, [peers, state.friends]);

  const openChallengeModal = async () => {
    if (networkUnavailable) {
      showToast(
        isFr
          ? "Connexion requise pour défier un camarade en duel."
          : "Internet connection required to launch a live battle.",
        "info"
      );
      return;
    }
    setShowModal(true);
    setLoadingPeers(true);
    const list = await searchPeers("");
    setPeers(list);
    if (list.length > 0 && !selectedPeerId) {
      const friendIds = new Set(state.friends.map((f) => f.id));
      const firstFriend = list.find((p) => p.isFriend || friendIds.has(p.id));
      setSelectedPeerId(firstFriend ? firstFriend.id : list[0].id);
    }
    setLoadingPeers(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPeerId || creating || networkUnavailable) return;
    setCreating(true);
    const battle = await createBattle(selectedPeerId, subject, questionCount);
    setCreating(false);
    if (battle) {
      setShowModal(false);
      navigate(`/battles/${battle.id}`);
    }
  };

  const incomingInvites = state.battles.filter(
    (b) => b.status === "pending" && b.opponentId === state.user.id
  );
  const otherBattles = state.battles.filter(
    (b) => !(b.status === "pending" && b.opponentId === state.user.id)
  );
  const filteredBattles = otherBattles.filter((b) => {
    if (statusFilter === "active") return b.status === "pending" || b.status === "active";
    if (statusFilter === "finished") return b.status === "finished" || b.status === "declined";
    return true;
  });

  const questionChoices: Array<{ count: 5 | 10 | 15; durationLabel: string }> = [
    { count: 5, durationLabel: "3 min" },
    { count: 10, durationLabel: "5 min" },
    { count: 15, durationLabel: "7m30" },
  ];

  return (
    <div className="space-y-6 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
      <PageHeader
        title={s.social.battles}
        subtitle={
          isFr
            ? "Choisissez un ami, une matière et le format (5, 10 ou 15 questions) pour lancer un duel."
            : "Pick a friend, subject, and length (5, 10, or 15 questions) to start a timed duel."
        }
        onBack={goBack}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/leaderboard")}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-[#FBBF24]" />
              <span>{s.social.leaderboard}</span>
            </button>
            <button
              type="button"
              onClick={openChallengeModal}
              disabled={networkUnavailable}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{s.social.challengePeer}</span>
            </button>
          </div>
        }
      />

      {state.battles.length > 0 && (
        <MindoraCard className="grid grid-cols-3 gap-2 p-3.5 text-center sm:grid-cols-4">
          <div className="rounded-xl bg-emerald-50/70 px-2 py-2.5 dark:bg-emerald-950/30">
            <p className="font-mono text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {battleSummary.won}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-[#94A3B8]">
              {isFr ? "Victoires" : "Wins"}
            </p>
          </div>
          <div className="rounded-xl bg-rose-50/70 px-2 py-2.5 dark:bg-rose-950/30">
            <p className="font-mono text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400">
              {battleSummary.lost}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-[#94A3B8]">
              {isFr ? "Défaites" : "Losses"}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50/70 px-2 py-2.5 dark:bg-amber-950/30">
            <p className="font-mono text-lg font-bold tabular-nums text-amber-600 dark:text-[#FBBF24]">
              {battleSummary.draw}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-[#94A3B8]">
              {isFr ? "Égalités" : "Draws"}
            </p>
          </div>
          <div className="col-span-3 rounded-xl bg-indigo-50/70 px-2 py-2.5 sm:col-span-1 dark:bg-indigo-950/30">
            <p className="font-mono text-lg font-bold tabular-nums text-indigo-600 dark:text-[#818CF8]">
              {battleSummary.pendingOrActive}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-[#94A3B8]">
              {isFr ? "En cours" : "Active"}
            </p>
          </div>
        </MindoraCard>
      )}

      {networkUnavailable && (
        <MindoraCard className="border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/25">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {isFr
                    ? "Duels en ligne indisponibles hors connexion"
                    : "Live Quiz Battles require a connection"}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-[#E2E8F0]">
                  {isFr
                    ? "Vous consultez vos duels passés en cache. Reconnectez-vous pour défier un ami, ou entraînez-vous dès maintenant en Examen Blanc hors-ligne."
                    : "You are viewing cached battle history. Reconnect to challenge a friend, or practice offline right now with Mock Exams."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => retryBackendConnection()}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-[#131824] dark:text-amber-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{isFr ? "Réessayer" : "Retry"}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/mock-exams")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <BookOpenCheck className="h-3.5 w-3.5" />
                <span>{isFr ? "Examens Blancs" : "Mock Exams"}</span>
              </button>
            </div>
          </div>
        </MindoraCard>
      )}

      {incomingInvites.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            {isFr ? "Défis reçus" : "Incoming Battle Challenges"}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {incomingInvites.map((b) => {
              const qCount = b.questionCount || b.questions.length || 10;
              const mins = Math.max(1, Math.round((b.durationSeconds || 300) / 60));
              return (
                <MindoraCard
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-4 border-amber-200 dark:border-amber-800/70"
                >
                  <div>
                    <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                      {b.subject} · {qCount} questions · {mins} min
                    </p>
                    <p className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                      {b.challengerName} {isFr ? "vous défie !" : "challenged you!"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={networkUnavailable}
                      onClick={() => declineBattle(b.id)}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      {isFr ? "Refuser" : "Decline"}
                    </button>
                    <button
                      type="button"
                      disabled={networkUnavailable}
                      onClick={async () => {
                        if (networkUnavailable) return;
                        const accepted = await acceptBattle(b.id);
                        if (accepted) navigate(`/battles/${accepted.id}`);
                      }}
                      className="min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {isFr ? "Accepter le duel" : "Accept Battle"}
                    </button>
                  </div>
                </MindoraCard>
              );
            })}
          </div>
        </div>
      )}

      {otherBattles.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            {isFr ? "Historique & duels en cours" : "Battle History & Active Duels"}
          </h2>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#2D3748] dark:bg-[#131824]">
            {(
              [
                { id: "all", label: isFr ? "Tous" : "All" },
                { id: "active", label: isFr ? "À jouer" : "Active" },
                { id: "finished", label: isFr ? "Terminés" : "Finished" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  statusFilter === tab.id
                    ? "bg-white text-slate-900 shadow-xs dark:bg-[#1E2433] dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {otherBattles.length === 0 && incomingInvites.length === 0 ? (
        <EmptyState
          illustration="achievements"
          title={isFr ? "Aucun duel quiz pour l'instant" : "No quiz battles yet"}
          description={
            isFr
              ? "Défiez un ami dans l'une de vos matières (5, 10 ou 15 questions) pour remporter +60 XP en cas de victoire."
              : "Challenge a friend on any syllabus subject (5, 10, or 15 questions) to win +60 XP."
          }
          action={
            <button
              type="button"
              onClick={openChallengeModal}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {s.social.challengePeer}
            </button>
          }
        />
      ) : filteredBattles.length === 0 ? (
        <MindoraCard className="py-8 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
          {isFr ? "Aucun duel dans ce filtre." : "No battles match this filter."}
        </MindoraCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredBattles.map((b) => {
            const isChallenger = b.challengerId === state.user.id;
            const myScore = isChallenger ? b.challengerScore : b.opponentScore;
            const peerScore = isChallenger ? b.opponentScore : b.challengerScore;
            const peerName = isChallenger ? b.opponentName : b.challengerName;
            const qCount = b.questionCount || b.questions.length || 10;
            const statusText =
              b.status === "finished"
                ? b.winnerId === state.user.id
                  ? isFr
                    ? "Victoire"
                    : "Won"
                  : b.winnerId === null
                    ? isFr
                      ? "Égalité"
                      : "Draw"
                    : isFr
                      ? "Défaite"
                      : "Lost"
                : b.status === "active"
                  ? isFr
                    ? "En cours"
                    : "Active"
                  : b.status === "declined"
                    ? isFr
                      ? "Refusé"
                      : "Declined"
                    : isFr
                      ? "En attente"
                      : "Pending";

            return (
              <MindoraCard
                key={b.id}
                onClick={() => navigate(`/battles/${b.id}`)}
                className="flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span className="text-indigo-600 dark:text-indigo-400">{b.subject}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{qCount}Q</span>
                    <span aria-hidden="true"> · </span>
                    <span
                      className={
                        b.status === "finished" && b.winnerId === state.user.id
                          ? "text-emerald-600 dark:text-emerald-400"
                          : b.status === "finished" && b.winnerId && b.winnerId !== state.user.id
                            ? "text-rose-600 dark:text-rose-400"
                            : ""
                      }
                    >
                      {statusText}
                    </span>
                  </p>
                  <p className="mt-1 truncate font-display text-base font-bold text-slate-900 dark:text-white">
                    vs {peerName}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
                  <p className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    {myScore} - {peerScore}
                  </p>
                  {b.status === "finished" || b.status === "declined" ? (
                    <button
                      type="button"
                      disabled={networkUnavailable || rematchingId === b.id}
                      onClick={async (e) => {
                        e.stopPropagation();
                        setRematchingId(b.id);
                        const next = await rematchBattle(b.id);
                        setRematchingId(null);
                        if (next) navigate(`/battles/${next.id}`);
                      }}
                      className="btn-interactive inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-[#818CF8]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>
                        {rematchingId === b.id
                          ? "..."
                          : isFr
                            ? "Revanche"
                            : "Rematch"}
                      </span>
                    </button>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      {isFr ? "Ouvrir l'arène" : "Enter Arena"}
                    </p>
                  )}
                </div>
              </MindoraCard>
            );
          })}
        </div>
      )}

      {/* New Peer Battle Responsive Bottom Sheet / Modal */}
      <ResponsiveModal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={s.social.challengePeer}
        subtitle={
          isFr
            ? "Sélectionnez votre adversaire, la matière et le nombre de questions."
            : "Pick an opponent, subject, and number of questions."
        }
        closeLabel={s.common.close}
        maxWidthClass="max-w-md"
      >
        {loadingPeers ? (
          <CardListSkeleton cards={2} />
        ) : sortedPeers.length === 0 ? (
          <p className="py-4 text-xs text-slate-500 dark:text-[#94A3B8]">
            {isFr
              ? "Aucun autre étudiant inscrit pour l'instant."
              : "No other verified peer students available yet."}
          </p>
        ) : (
          <form onSubmit={handleCreate} className="space-y-4">
            <BottomSheetPicker
              label={isFr ? "Ami / Adversaire" : "Friend / Opponent"}
              sheetTitle={isFr ? "Choisir un adversaire" : "Choose Opponent"}
              value={selectedPeerId}
              options={sortedPeers.map((p) => {
                const isFriend = p.isFriend || state.friends.some((f) => f.id === p.id);
                return {
                  value: p.id,
                  label: p.name,
                  subtitle: `${isFriend ? (isFr ? "Ami · " : "Friend · ") : ""}${p.level} · ${p.educationSystem}`,
                };
              })}
              searchable
              searchPlaceholder={isFr ? "Rechercher un ami ou camarade..." : "Search friends or classmates..."}
              onSelect={setSelectedPeerId}
            />

            <BottomSheetPicker
              label={isFr ? "Matière du duel" : "Battle Subject"}
              sheetTitle={isFr ? "Matière du duel" : "Battle Subject"}
              value={subject}
              options={state.settings.mergedSubjects.map((sub) => ({
                value: sub,
                label: sub,
              }))}
              searchable
              searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
              onSelect={setSubject}
            />

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Nombre de questions" : "Question Count"}
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {questionChoices.map((choice) => {
                  const active = questionCount === choice.count;
                  return (
                    <button
                      key={choice.count}
                      type="button"
                      onClick={() => setQuestionCount(choice.count)}
                      className={`btn-interactive flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition ${
                        active
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                      }`}
                    >
                      <span className="font-mono text-sm font-bold tabular-nums">
                        {choice.count} Q
                      </span>
                      <span className="text-[11px] opacity-75">{choice.durationLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
              >
                {s.common.cancel}
              </button>
              <button
                type="submit"
                disabled={creating || !selectedPeerId || networkUnavailable}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {creating ? s.common.loading : isFr ? "Envoyer le défi" : "Send Challenge"}
              </button>
            </div>
          </form>
        )}
      </ResponsiveModal>
    </div>
  );
};

export const BattleArenaView: React.FC<{ battleId: string }> = ({ battleId }) => {
  const {
    state,
    goBack,
    navigate,
    fetchBattle,
    rematchBattle,
    acceptBattle,
    declineBattle,
    submitBattleAnswer,
    isOffline,
    backendOffline,
    retryBackendConnection,
    showToast,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const networkUnavailable = isOffline || backendOffline;
  const [battle, setBattle] = useState<BattleRecord | null>(
    () => state.battles.find((b) => b.id === battleId) || null
  );
  const [loading, setLoading] = useState(!battle);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(300);
  const [submitting, setSubmitting] = useState(false);
  const [rematching, setRematching] = useState(false);

  const loadBattle = useCallback(async () => {
    const b = await fetchBattle(battleId);
    if (b) setBattle(b);
    setLoading(false);
  }, [battleId, fetchBattle]);

  useEffect(() => {
    loadBattle();
  }, [loadBattle]);

  useEffect(() => {
    const tok = getAccessToken();
    const qs = tok ? `?token=${encodeURIComponent(tok)}` : "";
    const handle = createReconnectingSocket({
      url: resolveWsUrl(`/api/battles/${battleId}/ws${qs}`),
      onReconnect: loadBattle,
      onMessage: (ev) => {
        try {
          const packet = JSON.parse(String(ev.data)) as { event: string };
          if (
            packet.event === "battle:started" ||
            packet.event === "battle:updated" ||
            packet.event === "battle:declined"
          ) {
            if (packet.event === "battle:started") {
              showToast(
                isFr ? "Le duel vient de démarrer !" : "Your quiz battle is now live!",
                "info"
              );
            } else if (packet.event === "battle:declined") {
              showToast(
                isFr ? "Votre défi a été décliné." : "Your battle invitation was declined.",
                "info"
              );
            }
            loadBattle();
          }
        } catch {
          // Ignore
        }
      },
    });
    return () => handle.close();
  }, [battleId, isFr, loadBattle, showToast]);

  useEffect(() => {
    if (!battle || battle.status !== "active" || !battle.startedAt) return;
    const calcRemaining = () => {
      const startMs = new Date(battle.startedAt!).getTime();
      const elapsed = Math.floor((Date.now() - startMs) / 1000);
      return Math.max(0, battle.durationSeconds - elapsed);
    };
    setRemainingSec(calcRemaining());
    const timer = window.setInterval(() => {
      setRemainingSec(calcRemaining());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [battle]);

  useEffect(() => {
    if (battle?.status === "finished" && battle.winnerId === state.user.id) {
      triggerConfetti();
      triggerHaptic([20, 40, 20]);
    }
  }, [battle?.status, battle?.winnerId, state.user.id]);

  if (loading) return <CardListSkeleton cards={3} />;
  if (!battle) {
    return (
      <PageHeader
        title={isFr ? "Duel introuvable" : "Battle not found"}
        onBack={goBack}
      />
    );
  }

  const isChallenger = battle.challengerId === state.user.id;
  const myAnswers = isChallenger ? battle.challengerAnswers : battle.opponentAnswers;
  const iFinished = isChallenger ? battle.challengerFinished : battle.opponentFinished;

  const mins = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const secs = String(remainingSec % 60).padStart(2, "0");

  const handleSelectOption = async (questionId: string, option: string) => {
    if (submitting || battle.status !== "active" || iFinished) return;
    if (networkUnavailable) {
      showToast(
        isFr
          ? "Connexion perdue — reconnectez-vous pour soumettre votre réponse."
          : "Offline — reconnect to submit your battle answer.",
        "info"
      );
      return;
    }
    setSubmitting(true);
    const updated = await submitBattleAnswer(battle.id, {
      questionId,
      answer: option,
      finish: currentIdx >= battle.questions.length - 1,
    });
    setSubmitting(false);
    if (updated) {
      setBattle(updated);
      if (currentIdx < battle.questions.length - 1) {
        setCurrentIdx((idx) => idx + 1);
      }
    }
  };

  const handleFinishEarly = async () => {
    if (submitting || battle.status !== "active") return;
    if (networkUnavailable) {
      showToast(
        isFr
          ? "Connexion requise pour valider ce duel."
          : "Connection required to finish and score this battle.",
        "info"
      );
      return;
    }
    setSubmitting(true);
    const updated = await submitBattleAnswer(battle.id, { finish: true });
    setSubmitting(false);
    if (updated) setBattle(updated);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={`${battle.subject} · ${isFr ? "Duel Quiz" : "Quiz Battle"}`}
        subtitle={`${battle.challengerName} vs ${battle.opponentName}`}
        onBack={goBack}
        actions={
          battle.status === "active" && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
              <Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>
                {mins}:{secs}
              </span>
            </div>
          )
        }
      />

      {networkUnavailable && (
        <MindoraCard className="border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {isFr ? "Connexion interrompue" : "Connection lost"}
                </p>
                <p className="text-xs text-slate-600 dark:text-[#E2E8F0]">
                  {isFr
                    ? "Les réponses en duel nécessitent une connexion active."
                    : "Submitting live battle answers requires an active connection."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => retryBackendConnection()}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 dark:border-amber-700 dark:bg-[#131824] dark:text-amber-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{isFr ? "Réessayer" : "Retry"}</span>
            </button>
          </div>
        </MindoraCard>
      )}

      {/* Live Scoreboard Header */}
      <MindoraCard className="grid grid-cols-3 items-center gap-3 text-center">
        <div>
          <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
            {battle.challengerName}
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {battle.challengerScore}
          </p>
        </div>
        <div className="text-xs font-bold text-slate-400">VS</div>
        <div>
          <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
            {battle.opponentName}
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {battle.opponentScore}
          </p>
        </div>
      </MindoraCard>

      {battle.status === "pending" && (
        <MindoraCard className="space-y-4 py-8 text-center">
          <Swords className="mx-auto h-10 w-10 text-indigo-600 dark:text-indigo-400" />
          {isChallenger ? (
            <>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {isFr
                  ? `En attente de ${battle.opponentName}...`
                  : `Waiting for ${battle.opponentName} to accept...`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isFr
                  ? "La partie démarrera automatiquement dès que votre pair acceptera."
                  : "The timer and 10 questions will unlock automatically once accepted."}
              </p>
            </>
          ) : (
            <>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {battle.challengerName}{" "}
                {isFr ? "vous invite en duel !" : "invited you to a quiz battle!"}
              </h2>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={networkUnavailable}
                  onClick={async () => {
                    if (networkUnavailable) return;
                    await declineBattle(battle.id);
                    loadBattle();
                  }}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
                >
                  {isFr ? "Refuser" : "Decline"}
                </button>
                <button
                  type="button"
                  disabled={networkUnavailable}
                  onClick={async () => {
                    if (networkUnavailable) return;
                    const b = await acceptBattle(battle.id);
                    if (b) setBattle(b);
                  }}
                  className="min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isFr ? "Accepter & Commencer" : "Accept & Start"}
                </button>
              </div>
            </>
          )}
        </MindoraCard>
      )}

      {battle.status === "declined" && (
        <MindoraCard className="space-y-3 py-8 text-center">
          <XCircle className="mx-auto h-8 w-8 text-rose-500" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {isFr ? "Ce défi a été refusé." : "This battle invitation was declined."}
          </p>
          <button
            type="button"
            disabled={rematching || networkUnavailable}
            onClick={async () => {
              setRematching(true);
              const next = await rematchBattle(battle.id);
              setRematching(false);
              if (next) navigate(`/battles/${next.id}`);
            }}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>
              {rematching
                ? "..."
                : isFr
                  ? "Proposer une revanche"
                  : "Send Rematch"}
            </span>
          </button>
        </MindoraCard>
      )}

      {battle.status === "active" && !iFinished && battle.questions[currentIdx] && (
        <MindoraCard className="space-y-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">
              Question {currentIdx + 1}/{battle.questions.length}
            </span>
            <span>{battle.questions[currentIdx].topic}</span>
          </div>

          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {battle.questions[currentIdx].prompt}
          </h2>

          <div className="space-y-2.5">
            {battle.questions[currentIdx].options.map((opt) => {
              const selected = myAnswers[battle.questions[currentIdx].id] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSelectOption(battle.questions[currentIdx].id, opt)}
                  className={`btn-interactive flex min-h-[48px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                    selected
                      ? "border-indigo-600 bg-indigo-50 text-indigo-900 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-white"
                      : "border-slate-200 bg-white text-slate-800 hover:border-indigo-300 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:border-[#818CF8]"
                  }`}
                >
                  <span>{opt}</span>
                  {selected && <Check className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
            >
              {isFr ? "Précédente" : "Previous"}
            </button>
            <button
              type="button"
              onClick={handleFinishEarly}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
            >
              {isFr ? "Terminer mes réponses" : "Finish & Submit"}
            </button>
          </div>
        </MindoraCard>
      )}

      {battle.status === "active" && iFinished && (
        <MindoraCard className="py-8 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            {isFr ? "Vos réponses sont soumises !" : "Answers submitted!"}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isFr
              ? "En attente que votre adversaire termine pour afficher le corrigé complet."
              : "Waiting for your opponent to finish to reveal the winner and full review."}
          </p>
        </MindoraCard>
      )}

      {battle.status === "finished" && (
        <div className="space-y-4">
          <MindoraCard className="py-6 text-center">
            <Trophy
              className={`mx-auto h-10 w-10 ${
                battle.winnerId === state.user.id
                  ? "text-amber-500"
                  : "text-slate-400"
              }`}
            />
            <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
              {battle.winnerId === state.user.id
                ? isFr
                  ? "Victoire ! +60 XP"
                  : "Victory! +60 XP"
                : battle.winnerId === null
                  ? isFr
                    ? "Match nul ! +20 XP"
                    : "Draw! +20 XP"
                  : isFr
                    ? "Défaite — continuez à vous entraîner ! +20 XP"
                    : "Good effort! +20 XP"}
            </h2>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                disabled={rematching || networkUnavailable}
                onClick={async () => {
                  setRematching(true);
                  const next = await rematchBattle(battle.id);
                  setRematching(false);
                  if (next) navigate(`/battles/${next.id}`);
                }}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {rematching
                    ? "..."
                    : isFr
                      ? `Revanche (${battle.questions.length}Q · ${battle.subject})`
                      : `Rematch (${battle.questions.length}Q · ${battle.subject})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/leaderboard")}
                className="btn-interactive inline-flex min-h-[44px] items-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                {isFr ? "Voir le classement" : "View Leaderboard"}
              </button>
            </div>
          </MindoraCard>

          <div className="space-y-3">
            {battle.questions.map((q, idx) => {
              const mine = myAnswers[q.id];
              const isCorrect =
                mine?.trim().toLowerCase() === (q.correctAnswer || "").trim().toLowerCase();
              return (
                <MindoraCard key={q.id} className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="tabular-nums text-slate-500">
                      Q{idx + 1} · {q.topic}
                    </span>
                    <span
                      className={
                        isCorrect
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }
                    >
                      {isCorrect ? (isFr ? "Correct" : "Correct") : isFr ? "Incorrect" : "Incorrect"}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {q.prompt}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {isFr ? "Votre réponse :" : "Your answer:"} {mine || "—"} ·{" "}
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      {isFr ? "Bonne réponse :" : "Correct:"} {q.correctAnswer}
                    </span>
                  </p>
                  {q.explanation && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{q.explanation}</p>
                  )}
                </MindoraCard>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const LeaderboardView: React.FC = () => {
  const { state, goBack, navigate, fetchLeaderboard } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [scope, setScope] = useState<"global" | "level" | "subject">("global");
  const [subjectFilter, setSubjectFilter] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const filter =
        scope === "subject"
          ? subjectFilter
          : scope === "level"
            ? state.user.level
            : undefined;
      const list = await fetchLeaderboard(scope, filter);
      if (active) {
        setEntries(list);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchLeaderboard, scope, state.user.level, subjectFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.social.leaderboard}
        subtitle={
          isFr
            ? "Classement réel calculé selon l'XP gagné, les séries et les victoires en duel."
            : "Live student rankings based strictly on real XP, study streaks, and battle wins."
        }
        onBack={goBack}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              { id: "global", label: isFr ? "Global" : "Global" },
              { id: "level", label: isFr ? "Mon niveau" : "My Level" },
              { id: "subject", label: isFr ? "Par matière" : "By Subject" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScope(item.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                scope === item.id
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {scope === "subject" && (
          <div className="w-full sm:w-56">
            <BottomSheetPicker
              value={subjectFilter}
              options={state.settings.mergedSubjects.map((sub) => ({
                value: sub,
                label: sub,
              }))}
              sheetTitle={isFr ? "Filtrer par matière" : "Filter by Subject"}
              searchable
              searchPlaceholder={isFr ? "Rechercher..." : "Search..."}
              onSelect={setSubjectFilter}
              buttonClassName="mt-0 min-h-[40px]"
            />
          </div>
        )}
      </div>

      {loading ? (
        <CardListSkeleton cards={3} />
      ) : entries.length === 0 ? (
        <EmptyState
          illustration="achievements"
          title={isFr ? "Aucun classement disponible" : "No ranked students yet"}
          description={
            isFr
              ? "Complétez des séances et des duels pour apparaître dans ce classement."
              : "Complete sessions or battles to appear in this leaderboard filter."
          }
        />
      ) : (
        <MindoraCard className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">{isFr ? "Étudiant" : "Student"}</th>
                <th className="px-4 py-3">{isFr ? "Niveau" : "Level"}</th>
                <th className="px-4 py-3 text-right">XP</th>
                <th className="px-4 py-3 text-right">{isFr ? "Série" : "Streak"}</th>
                <th className="px-4 py-3 text-right">{isFr ? "Duels" : "Wins"}</th>
                <th className="px-4 py-3 text-right">{isFr ? "Badges" : "Badges"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {entries.map((entry) => (
                <tr
                  key={entry.userId}
                  className={
                    entry.isMe
                      ? "bg-indigo-50/70 dark:bg-indigo-950/40"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }
                >
                  <td className="px-4 py-3 font-mono text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                    {entry.rank}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/users/${entry.userId}`)}
                      className="flex items-center gap-2.5 text-left hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {entry.avatarUrl ? (
                        <img
                          src={entry.avatarUrl}
                          alt={entry.name}
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          {entry.initials}
                        </div>
                      )}
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {entry.name} {entry.isMe ? (isFr ? "(Vous)" : "(You)") : ""}
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    {entry.level}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {entry.xp}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5" />
                      {entry.streakDays}d
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                    {entry.battlesWon}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                    {entry.achievementsCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </MindoraCard>
      )}
    </div>
  );
};
