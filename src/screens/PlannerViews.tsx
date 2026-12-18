import React, { useEffect, useMemo, useState } from "react";
import {
  Ban,
  Calendar,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudOff,
  Flame,
  GraduationCap,
  History,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Zap,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, SessionStatus, StudySession } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  PageHeader,
  ProgressBar,
  PullToRefresh,
} from "../components/MindoraComponents";
import {
  CreateSessionInitialData,
  CreateSessionSheet,
  DatePickerSheet,
  formatShortDate,
  PlannerAdherenceCard,
  RescheduleSessionSheet,
} from "../components/PlannerCalendarWidgets";
import {
  addDaysIso,
  addMonthsIso,
  computePlannerAdherenceStats,
  FlattenedStudySession,
  flattenSessions,
  formatPeriodLabel,
  getMonthGridDates,
  getWeekDates,
  parseIsoDate,
  toLocalIsoDate,
} from "../utils/plannerStats";

type PlannerTemplateId = "exam30" | "daily" | "mastery";
type CalendarViewMode = "day" | "week" | "month";

function futureIsoDate(daysAhead: number): string {
  return addDaysIso(toLocalIsoDate(), daysAhead);
}

function sessionStatusBadge(
  status: SessionStatus,
  isFr: boolean
): { label: string; className: string; dotClass: string } {
  if (status === SessionStatus.COMPLETED) {
    return {
      label: isFr ? "Fait" : "Done",
      className:
        "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
      dotClass: "bg-emerald-500",
    };
  }
  if (status === SessionStatus.CANCELLED) {
    return {
      label: isFr ? "Annulée" : "Cancelled",
      className:
        "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300",
      dotClass: "bg-slate-400",
    };
  }
  if (status === SessionStatus.MISSED) {
    return {
      label: isFr ? "Manquée" : "Missed",
      className:
        "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300",
      dotClass: "bg-rose-500",
    };
  }
  return {
    label: isFr ? "Planifiée" : "Scheduled",
    className:
      "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-[#818CF8]",
    dotClass: "bg-indigo-500",
  };
}

interface SessionRowCardProps {
  session: StudySession | FlattenedStudySession;
  planTitle?: string;
  isFr: boolean;
  isPendingSync: boolean;
  onStartFocus: () => void;
  onToggleDone: () => void;
  onReschedule: () => void;
  onCancel: () => void;
  onDelete: () => void;
}

const SessionRowCard: React.FC<SessionRowCardProps> = ({
  session,
  planTitle,
  isFr,
  isPendingSync,
  onStartFocus,
  onToggleDone,
  onReschedule,
  onCancel,
  onDelete,
}) => {
  const isDone = session.status === SessionStatus.COMPLETED;
  const isCancelled = session.status === SessionStatus.CANCELLED;
  const badge = sessionStatusBadge(session.status, isFr);

  return (
    <MindoraCard className={`space-y-3 p-4 ${isCancelled ? "opacity-75" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            <span className="text-indigo-600 dark:text-[#818CF8]">{session.subject}</span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span className="text-slate-500 dark:text-[#94A3B8]">
              {session.scheduledDate} · {session.scheduledTime}
            </span>
            <span className="inline-flex items-center gap-0.5 text-slate-500 dark:text-[#94A3B8]">
              <Clock className="h-3 w-3" />
              {session.durationMinutes}m
            </span>
            {session.source === "mistakes" && (
              <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <Target className="h-2.5 w-2.5" />
                {isFr ? "Erreurs" : "Mistakes"}
              </span>
            )}
            {session.source === "manual" && (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#94A3B8]">
                {isFr ? "Libre" : "Manual"}
              </span>
            )}
            {isPendingSync && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                <CloudOff className="h-2.5 w-2.5" />
                {isFr ? "En attente de synchro" : "Pending sync"}
              </span>
            )}
          </div>

          <p
            className={`font-display text-base font-bold break-words ${
              isDone
                ? "text-emerald-700 line-through dark:text-emerald-400"
                : isCancelled
                  ? "text-slate-500 line-through dark:text-slate-400"
                  : "text-slate-900 dark:text-white"
            }`}
          >
            {session.topic}
          </p>

          {(planTitle || session.notes) && (
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] break-words">
              {planTitle ? `${planTitle}` : ""}
              {planTitle && session.notes ? " · " : ""}
              {session.notes || ""}
            </p>
          )}
        </div>

        <span
          className={`shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold ${badge.className}`}
        >
          {badge.label}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-[#2D3748]">
        {!isDone && !isCancelled && (
          <button
            type="button"
            onClick={onStartFocus}
            className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{isFr ? "Focus" : "Focus"}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleDone}
          className={`btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
            isDone
              ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
          }`}
        >
          {isDone ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isFr ? "Réouvrir" : "Reopen"}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{isFr ? "Fait" : "Done"}</span>
            </>
          )}
        </button>

        {!isDone && (
          <button
            type="button"
            onClick={onReschedule}
            className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-[#818CF8]"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            <span>{isFr ? "Reporter" : "Reschedule"}</span>
          </button>
        )}

        {!isDone && !isCancelled && (
          <button
            type="button"
            onClick={onCancel}
            className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#94A3B8]"
          >
            <Ban className="h-3.5 w-3.5" />
            <span>{isFr ? "Annulé" : "Cancel"}</span>
          </button>
        )}

        {isCancelled && (
          <button
            type="button"
            onClick={onToggleDone}
            className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isFr ? "Restaurer" : "Restore"}</span>
          </button>
        )}

        <button
          type="button"
          aria-label={isFr ? "Supprimer la séance" : "Delete session"}
          onClick={onDelete}
          className="btn-interactive ml-auto inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </MindoraCard>
  );
};

export const PlannerListView: React.FC = () => {
  const {
    state,
    currentPath,
    isOffline,
    backendOffline,
    pendingPlannerSessionIds,
    pendingPlannerPlanIds,
    syncPendingChanges,
    navigate,
    refreshWorkspace,
    createStudySession,
    rescheduleStudySession,
    completeStudySession,
    markSessionStatus,
    deleteStudySession,
    showToast,
  } = useMindora();

  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const todayIso = useMemo(() => toLocalIsoDate(), []);

  const [viewMode, setViewMode] = useState<CalendarViewMode>("day");
  const [anchorIso, setAnchorIso] = useState<string>(todayIso);
  const [selectedDayIso, setSelectedDayIso] = useState<string>(todayIso);
  const [showHistory, setShowHistory] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<FlattenedStudySession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FlattenedStudySession | null>(null);
  const [deletingSession, setDeletingSession] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [createInitial, setCreateInitial] = useState<CreateSessionInitialData | null>(null);

  // Support deep links from Mock Exam Results or Mistake Notebook
  useEffect(() => {
    const queryStr = currentPath.split("?")[1] || "";
    if (!queryStr) return;
    const params = new URLSearchParams(queryStr);
    if (params.get("newSession") === "1") {
      setCreateInitial({
        subject: params.get("subject") || undefined,
        topic: params.get("topic") || undefined,
        notes: params.get("notes") || undefined,
        scheduledDate: params.get("date") || todayIso,
        source:
          params.get("source") === "mistakes" ? "mistakes" : "manual",
      });
      setCreateOpen(true);
    }
  }, [currentPath, todayIso]);

  const allSessions = useMemo(
    () => flattenSessions(state.studyPlans),
    [state.studyPlans]
  );

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, FlattenedStudySession[]>();
    for (const sess of allSessions) {
      const list = map.get(sess.scheduledDate) || [];
      list.push(sess);
      map.set(sess.scheduledDate, list);
    }
    return map;
  }, [allSessions]);

  const adherenceStats = useMemo(
    () => computePlannerAdherenceStats(state.studyPlans, todayIso, isFr),
    [isFr, state.studyPlans, todayIso]
  );

  const daySessions = useMemo(
    () => sessionsByDate.get(anchorIso) || [],
    [anchorIso, sessionsByDate]
  );

  const dayActiveCount = daySessions.filter(
    (sess) => sess.status !== SessionStatus.CANCELLED
  ).length;
  const dayDoneCount = daySessions.filter(
    (sess) => sess.status === SessionStatus.COMPLETED
  ).length;
  const dayPct =
    dayActiveCount > 0 ? Math.round((dayDoneCount / dayActiveCount) * 100) : 0;

  const upcomingSessions = useMemo(
    () =>
      allSessions
        .filter(
          (sess) =>
            sess.status === SessionStatus.SCHEDULED &&
            sess.scheduledDate >= todayIso
        )
        .slice(0, 5),
    [allSessions, todayIso]
  );

  const historySessions = useMemo(
    () =>
      allSessions
        .filter(
          (sess) =>
            sess.status === SessionStatus.COMPLETED ||
            sess.status === SessionStatus.CANCELLED
        )
        .slice()
        .reverse(),
    [allSessions]
  );

  const weekDates = useMemo(() => getWeekDates(anchorIso), [anchorIso]);
  const monthCells = useMemo(() => getMonthGridDates(anchorIso), [anchorIso]);
  const monthSelectedSessions = useMemo(
    () => sessionsByDate.get(selectedDayIso) || [],
    [selectedDayIso, sessionsByDate]
  );

  const pendingTotal =
    pendingPlannerSessionIds.length + pendingPlannerPlanIds.length;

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

  const shiftPeriod = (dir: -1 | 1) => {
    if (viewMode === "day") {
      const next = addDaysIso(anchorIso, dir);
      setAnchorIso(next);
      setSelectedDayIso(next);
    } else if (viewMode === "week") {
      setAnchorIso(addDaysIso(anchorIso, dir * 7));
    } else {
      const next = addMonthsIso(anchorIso, dir);
      setAnchorIso(next);
      setSelectedDayIso(next);
    }
  };

  const goToToday = () => {
    setAnchorIso(todayIso);
    setSelectedDayIso(todayIso);
  };

  const handleManualSync = async () => {
    if (syncingNow) return;
    setSyncingNow(true);
    await syncPendingChanges();
    setSyncingNow(false);
    showToast(
      isFr ? "Synchronisation vérifiée." : "Sync checked.",
      "info"
    );
  };

  const toggleSessionDone = async (sess: StudySession) => {
    if (sess.status === SessionStatus.COMPLETED || sess.status === SessionStatus.CANCELLED) {
      await markSessionStatus(sess.id, SessionStatus.SCHEDULED);
    } else {
      await completeStudySession(sess.id);
    }
  };

  const renderSessionCard = (sess: FlattenedStudySession) => (
    <SessionRowCard
      key={sess.id}
      session={sess}
      planTitle={sess.planTitle}
      isFr={isFr}
      isPendingSync={pendingPlannerSessionIds.includes(sess.id)}
      onStartFocus={() => navigate(`/session/${sess.id}`)}
      onToggleDone={() => toggleSessionDone(sess)}
      onReschedule={() => setRescheduleTarget(sess)}
      onCancel={() => markSessionStatus(sess.id, SessionStatus.CANCELLED)}
      onDelete={() => setDeleteTarget(sess)}
    />
  );

  const weekdayShortHeaders = isFr
    ? ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
    : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <PullToRefresh onRefresh={refreshWorkspace} className="space-y-5">
      <PageHeader
        title={s.planner.title}
        subtitle={
          isFr
            ? "Planifiez vos séances en vue Jour, Semaine ou Mois, reportez en 1 tap et suivez votre assiduité."
            : "Manage sessions in Day, Week, or Month view, reschedule in 1 tap, and track adherence."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate("/express-revision")}
              className="btn-interactive inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <Zap className="h-4 w-4" />
              <span>{isFr ? "Express 5 min" : "5-min Express"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateInitial({ scheduledDate: viewMode === "month" ? selectedDayIso : anchorIso });
                setCreateOpen(true);
              }}
              className="btn-interactive inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-[#818CF8]"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Séance" : "Session"}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/planner/create")}
              className="btn-interactive inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <CalendarDays className="h-4 w-4" />
              <span>{s.planner.newPlan}</span>
            </button>
          </div>
        }
      />

      {/* Offline / Pending Sync Banner */}
      {(isOffline || backendOffline || pendingTotal > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-start gap-2.5">
            <CloudOff className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">
                {pendingTotal > 0
                  ? isFr
                    ? `En attente de synchro (${pendingTotal} modification${pendingTotal > 1 ? "s" : ""})`
                    : `Pending sync (${pendingTotal} change${pendingTotal > 1 ? "s" : ""})`
                  : isFr
                    ? "Mode hors-ligne actif"
                    : "Offline mode active"}
              </p>
              <p className="mt-0.5 opacity-90">
                {isFr
                  ? "Vos actions sont enregistrées localement. Règle de conflit : dernier arrivé gagne au retour du réseau."
                  : "Changes are saved locally. Conflict rule: last write wins once back online."}
              </p>
            </div>
          </div>
          {pendingTotal > 0 && !isOffline && (
            <button
              type="button"
              disabled={syncingNow}
              onClick={handleManualSync}
              className="btn-interactive inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-[#131824] dark:text-amber-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingNow ? "animate-spin" : ""}`} />
              <span>{isFr ? "Synchroniser" : "Sync now"}</span>
            </button>
          )}
        </div>
      )}

      {/* Adherence stats card */}
      <PlannerAdherenceCard stats={adherenceStats} isFr={isFr} />

      {/* View Switcher + Period Navigation */}
      <MindoraCard className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-[#0A0E1A]">
            {(
              [
                { id: "day" as const, label: isFr ? "Jour" : "Day" },
                { id: "week" as const, label: isFr ? "Semaine" : "Week" },
                { id: "month" as const, label: isFr ? "Mois" : "Month" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`min-h-[40px] rounded-xl px-4 text-xs font-bold transition ${
                  viewMode === tab.id
                    ? "bg-white text-indigo-600 shadow-xs dark:bg-[#1E2433] dark:text-[#818CF8]"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={isFr ? "Période précédente" : "Previous period"}
              onClick={() => shiftPeriod(-1)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goToToday}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
            >
              {isFr ? "Aujourd'hui" : "Today"}
            </button>
            <button
              type="button"
              aria-label={isFr ? "Période suivante" : "Next period"}
              onClick={() => shiftPeriod(1)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="font-display text-base font-bold capitalize text-slate-900 dark:text-white">
          {formatPeriodLabel(anchorIso, viewMode, isFr)}
        </p>

        {/* DAY VIEW */}
        {viewMode === "day" && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-[#0A0E1A]">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-600 dark:text-[#94A3B8]">
                  {isFr ? "Progression du jour" : "Daily progress"} · {dayDoneCount}/{dayActiveCount}
                </span>
                <span className="font-mono font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                  {dayPct}%
                </span>
              </div>
              <ProgressBar value={dayPct} />
            </div>

            {daySessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 p-6 text-center dark:border-[#2D3748]">
                <Calendar className="h-7 w-7 text-slate-400" />
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    {isFr ? "Aucune séance ce jour" : "No sessions scheduled for this day"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                    {isFr
                      ? "Ajoutez une séance rapide ou générez un planning d'examen."
                      : "Add a quick session or generate a full exam plan."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCreateInitial({ scheduledDate: anchorIso });
                    setCreateOpen(true);
                  }}
                  className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isFr ? "Ajouter une séance" : "Add session"}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">{daySessions.map(renderSessionCard)}</div>
            )}

            {/* Upcoming deadlines */}
            {upcomingSessions.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-[#2D3748]">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Prochaines échéances" : "Upcoming deadlines"}
                </p>
                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-[#2D3748] dark:border-[#2D3748]">
                  {upcomingSessions.map((sess) => (
                    <div
                      key={sess.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900 dark:text-white">
                          {sess.topic}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                          {sess.subject} · {formatShortDate(sess.scheduledDate, isFr)} ·{" "}
                          {sess.scheduledTime}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRescheduleTarget(sess)}
                        className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                      >
                        <CalendarClock className="h-3 w-3 text-indigo-600 dark:text-[#818CF8]" />
                        {isFr ? "Reporter" : "Move"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* WEEK VIEW */}
        {viewMode === "week" && (
          <div className="grid gap-2.5 md:grid-cols-7">
            {weekDates.map((iso, idx) => {
              const items = sessionsByDate.get(iso) || [];
              const isToday = iso === todayIso;
              const d = parseIsoDate(iso);
              return (
                <div
                  key={iso}
                  className={`flex min-h-[120px] flex-col gap-2 rounded-2xl border p-2.5 ${
                    isToday
                      ? "border-indigo-400 bg-indigo-50/40 dark:border-[#818CF8] dark:bg-indigo-950/25"
                      : "border-slate-200 bg-slate-50/50 dark:border-[#2D3748] dark:bg-[#0A0E1A]/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAnchorIso(iso);
                      setSelectedDayIso(iso);
                      setViewMode("day");
                    }}
                    className="flex items-center justify-between gap-1 text-left"
                  >
                    <span className="text-[11px] font-bold uppercase text-slate-500 dark:text-[#94A3B8]">
                      {weekdayShortHeaders[idx]}
                    </span>
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${
                        isToday
                          ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                          : "text-slate-800 dark:text-white"
                      }`}
                    >
                      {d.getDate()}
                    </span>
                  </button>

                  {items.length === 0 ? (
                    <p className="py-2 text-center text-[11px] text-slate-400">—</p>
                  ) : (
                    <div className="space-y-1.5">
                      {items.map((sess) => {
                        const badge = sessionStatusBadge(sess.status, isFr);
                        return (
                          <button
                            key={sess.id}
                            type="button"
                            onClick={() => setRescheduleTarget(sess)}
                            className={`w-full rounded-xl border p-2 text-left transition hover:brightness-95 ${badge.className}`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[10px] font-bold tabular-nums">
                              <span>{sess.scheduledTime}</span>
                              {pendingPlannerSessionIds.includes(sess.id) && (
                                <CloudOff className="h-3 w-3 shrink-0" />
                              )}
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[11px] font-semibold leading-tight">
                              {sess.topic}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setCreateInitial({ scheduledDate: iso });
                      setCreateOpen(true);
                    }}
                    className="mt-auto inline-flex min-h-[30px] items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 text-[10px] font-semibold text-slate-500 hover:border-indigo-400 hover:text-indigo-600 dark:border-[#2D3748] dark:text-[#94A3B8]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{isFr ? "Ajouter" : "Add"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* MONTH VIEW */}
        {viewMode === "month" && (
          <div className="space-y-4">
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
              {weekdayShortHeaders.map((h) => (
                <span key={h} className="py-1">
                  {h}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((cell) => {
                const items = sessionsByDate.get(cell.iso) || [];
                const isToday = cell.iso === todayIso;
                const isSelected = cell.iso === selectedDayIso;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDayIso(cell.iso)}
                    className={`flex min-h-[54px] flex-col items-center justify-start gap-1 rounded-xl border p-1.5 transition ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50 dark:border-[#818CF8] dark:bg-indigo-950/50"
                        : isToday
                          ? "border-indigo-300 bg-white dark:border-indigo-800 dark:bg-[#1E2433]"
                          : "border-transparent bg-slate-50/70 hover:bg-slate-100 dark:bg-[#0A0E1A]/60 dark:hover:bg-[#1E2433]/60"
                    } ${cell.inCurrentMonth ? "" : "opacity-40"}`}
                  >
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        isSelected || isToday
                          ? "text-indigo-700 dark:text-[#818CF8]"
                          : "text-slate-800 dark:text-[#E2E8F0]"
                      }`}
                    >
                      {cell.day}
                    </span>
                    {items.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-0.5">
                        {items.slice(0, 4).map((sess) => (
                          <span
                            key={sess.id}
                            className={`h-1.5 w-1.5 rounded-full ${sessionStatusBadge(sess.status, isFr).dotClass}`}
                          />
                        ))}
                        {items.length > 4 && (
                          <span className="text-[9px] font-bold text-slate-500">
                            +{items.length - 4}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold capitalize text-slate-900 dark:text-white">
                  {formatShortDate(selectedDayIso, isFr)} ({monthSelectedSessions.length})
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCreateInitial({ scheduledDate: selectedDayIso });
                    setCreateOpen(true);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-[#818CF8]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isFr ? "Séance" : "Session"}</span>
                </button>
              </div>
              {monthSelectedSessions.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr
                    ? "Aucune séance prévue à cette date."
                    : "No sessions scheduled on this date."}
                </p>
              ) : (
                <div className="space-y-3">
                  {monthSelectedSessions.map(renderSessionCard)}
                </div>
              )}
            </div>
          </div>
        )}
      </MindoraCard>

      {/* History section: Completed / Cancelled */}
      <MindoraCard className="space-y-3 p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setShowHistory((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
            <History className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
            {isFr ? "Historique (faites & annulées)" : "History (done & cancelled)"} (
            {historySessions.length})
          </span>
          <span className="text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
            {showHistory
              ? isFr
                ? "Masquer"
                : "Hide"
              : isFr
                ? "Afficher"
                : "Show"}
          </span>
        </button>

        {showHistory && (
          historySessions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
              {isFr
                ? "Aucune séance terminée ou annulée pour le moment."
                : "No completed or cancelled sessions yet."}
            </p>
          ) : (
            <div className="space-y-3 pt-1">
              {historySessions.slice(0, 15).map(renderSessionCard)}
            </div>
          )
        )}
      </MindoraCard>

      {/* Active Plans or Templates */}
      {state.studyPlans.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            illustration="planner"
            title={isFr ? "Aucun planning actif" : "No active study plan yet"}
            description={
              isFr
                ? "Choisissez un modèle ci-dessous ou ajoutez des séances libres pour démarrer."
                : "Pick a template below or add standalone sessions to get started."
            }
          />
          <MindoraCard className="space-y-4 p-4 sm:p-5">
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
                className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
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
        <div className="space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isFr ? "Mes plannings d'examen" : "My Study Plans"} ({state.studyPlans.length})
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {state.studyPlans.map((plan) => {
              const pct =
                plan.totalSessions > 0
                  ? Math.round((plan.completedSessions / plan.totalSessions) * 100)
                  : 0;
              const isPlanPending = pendingPlannerPlanIds.includes(plan.id);
              return (
                <MindoraCard
                  key={plan.id}
                  onClick={() => navigate(`/planner/detail/${plan.id}`)}
                  className="space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                        <span className="truncate">
                          {plan.examName} · {plan.examDate}
                        </span>
                        {isPlanPending && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                            <CloudOff className="h-2.5 w-2.5" />
                            {isFr ? "En attente" : "Pending"}
                          </span>
                        )}
                      </p>
                      <h3 className="mt-1 truncate font-display text-lg font-bold text-slate-900 dark:text-white">
                        {plan.title}
                      </h3>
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

      <RescheduleSessionSheet
        session={rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        isFr={isFr}
        onReschedule={async (sessionId, scheduledDate, scheduledTime) => {
          await rescheduleStudySession(sessionId, scheduledDate, scheduledTime);
        }}
      />

      <CreateSessionSheet
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setCreateInitial(null);
          if (currentPath.includes("newSession=1")) {
            navigate("/planner");
          }
        }}
        subjects={state.settings.mergedSubjects}
        initial={createInitial}
        isFr={isFr}
        onSubmit={async (payload) => {
          const created = await createStudySession(payload);
          if (created) {
            setAnchorIso(created.scheduledDate);
            setSelectedDayIso(created.scheduledDate);
          }
        }}
      />

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        busy={deletingSession}
        title={isFr ? "Supprimer cette séance ?" : "Delete this session?"}
        description={
          deleteTarget
            ? isFr
              ? `La séance « ${deleteTarget.topic} » (${deleteTarget.scheduledDate}) sera supprimée.`
              : `"${deleteTarget.topic}" (${deleteTarget.scheduledDate}) will be removed.`
            : ""
        }
        confirmLabel={s.common.delete}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeletingSession(true);
          await deleteStudySession(deleteTarget.id);
          setDeletingSession(false);
          setDeleteTarget(null);
        }}
      />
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
  const [dateSheetOpen, setDateSheetOpen] = useState(false);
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
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.planner.examDate}
              </span>
              <button
                type="button"
                onClick={() => setDateSheetOpen(true)}
                className="mt-1.5 flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-slate-900 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <span className="inline-flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                  <span>{formatShortDate(examDate, isFr)}</span>
                </span>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {examDate}
                </span>
              </button>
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

      <DatePickerSheet
        open={dateSheetOpen}
        onClose={() => setDateSheetOpen(false)}
        title={isFr ? "Choisir la date d'examen" : "Choose target exam date"}
        value={examDate}
        minDate={toLocalIsoDate()}
        isFr={isFr}
        onSelect={setExamDate}
      />
    </div>
  );
};

export const PlannerDetailView: React.FC<{ planId: string }> = ({ planId }) => {
  const {
    state,
    pendingPlannerSessionIds,
    pendingPlannerPlanIds,
    goBack,
    navigate,
    createStudySession,
    rescheduleStudySession,
    completeStudySession,
    markSessionStatus,
    deleteStudySession,
    deleteStudyPlan,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [filterTab, setFilterTab] = useState<"all" | "active" | "history">("all");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingPlan, setDeletingPlan] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<StudySession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudySession | null>(null);
  const [deletingSession, setDeletingSession] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const plan = state.studyPlans.find((p) => p.id === planId);

  if (!plan) {
    return (
      <div className="space-y-4">
        <PageHeader title={isFr ? "Planning introuvable" : "Plan not found"} onBack={goBack} />
        <EmptyState
          illustration="planner"
          title={isFr ? "Ce planning n'existe plus" : "This study plan no longer exists"}
          description={
            isFr
              ? "Retournez au Planner pour consulter vos séances ou créer un nouveau programme."
              : "Return to the Planner to view your sessions or create a new schedule."
          }
          action={
            <button
              type="button"
              onClick={() => navigate("/planner")}
              className="btn-interactive min-h-[46px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              {isFr ? "Retour au Planner" : "Back to Planner"}
            </button>
          }
        />
      </div>
    );
  }

  const nonCancelled = plan.sessions.filter(
    (sess) => sess.status !== SessionStatus.CANCELLED
  ).length;
  const pct =
    nonCancelled > 0 ? Math.round((plan.completedSessions / nonCancelled) * 100) : 0;

  const visibleSessions = plan.sessions.filter((sess) => {
    if (filterTab === "active") {
      return (
        sess.status === SessionStatus.SCHEDULED ||
        sess.status === SessionStatus.MISSED
      );
    }
    if (filterTab === "history") {
      return (
        sess.status === SessionStatus.COMPLETED ||
        sess.status === SessionStatus.CANCELLED
      );
    }
    return true;
  });

  const isPlanPending = pendingPlannerPlanIds.includes(plan.id);

  return (
    <div className="space-y-5">
      <PageHeader
        title={plan.title}
        subtitle={`${plan.examName} · ${plan.examDate} · ${plan.completedSessions}/${nonCancelled} ${s.planner.sessions.toLowerCase()}`}
        onBack={() => navigate("/planner")}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-[#818CF8]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isFr ? "Séance" : "Session"}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{s.common.delete}</span>
            </button>
          </div>
        }
      />

      {isPlanPending && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <CloudOff className="h-4 w-4 shrink-0" />
          <span>
            {isFr
              ? "En attente de synchro — dernier arrivé gagne au retour du réseau."
              : "Pending sync — last write wins once back online."}
          </span>
        </div>
      )}

      <MindoraCard className="space-y-2 p-4">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
          <span className="truncate">{plan.subjects.join(" · ")}</span>
          <span className="shrink-0 font-mono text-indigo-600 tabular-nums dark:text-[#818CF8]">
            {pct}%
          </span>
        </div>
        <ProgressBar value={pct} />
      </MindoraCard>

      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-[#131824]">
        {(
          [
            { id: "all" as const, label: isFr ? `Toutes (${plan.sessions.length})` : `All (${plan.sessions.length})` },
            {
              id: "active" as const,
              label: isFr ? "À faire" : "Active",
            },
            {
              id: "history" as const,
              label: isFr ? "Historique" : "History",
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterTab(tab.id)}
            className={`min-h-[42px] rounded-xl px-2 text-xs font-bold transition ${
              filterTab === tab.id
                ? "bg-white text-indigo-600 shadow-xs dark:bg-[#1E2433] dark:text-[#818CF8]"
                : "text-slate-600 dark:text-[#94A3B8]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visibleSessions.length === 0 ? (
        <MindoraCard className="p-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
          {isFr
            ? "Aucune séance dans ce filtre."
            : "No sessions in this filter."}
        </MindoraCard>
      ) : (
        <div className="space-y-3">
          {visibleSessions.map((session) => (
            <SessionRowCard
              key={session.id}
              session={session}
              isFr={isFr}
              isPendingSync={pendingPlannerSessionIds.includes(session.id)}
              onStartFocus={() => navigate(`/session/${session.id}`)}
              onToggleDone={() =>
                session.status === SessionStatus.COMPLETED ||
                session.status === SessionStatus.CANCELLED
                  ? markSessionStatus(session.id, SessionStatus.SCHEDULED)
                  : completeStudySession(session.id)
              }
              onReschedule={() => setRescheduleTarget(session)}
              onCancel={() => markSessionStatus(session.id, SessionStatus.CANCELLED)}
              onDelete={() => setDeleteTarget(session)}
            />
          ))}
        </div>
      )}

      <RescheduleSessionSheet
        session={rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        isFr={isFr}
        onReschedule={async (sessionId, scheduledDate, scheduledTime) => {
          await rescheduleStudySession(sessionId, scheduledDate, scheduledTime);
        }}
      />

      <CreateSessionSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        subjects={plan.subjects.length > 0 ? plan.subjects : state.settings.mergedSubjects}
        initial={{ planId: plan.id, scheduledDate: toLocalIsoDate() }}
        isFr={isFr}
        onSubmit={async (payload) => {
          await createStudySession(payload);
        }}
      />

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        busy={deletingSession}
        title={isFr ? "Supprimer cette séance ?" : "Delete this session?"}
        description={
          deleteTarget
            ? isFr
              ? `La séance « ${deleteTarget.topic} » sera supprimée de ce planning.`
              : `"${deleteTarget.topic}" will be removed from this plan.`
            : ""
        }
        confirmLabel={s.common.delete}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeletingSession(true);
          await deleteStudySession(deleteTarget.id);
          setDeletingSession(false);
          setDeleteTarget(null);
        }}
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
    </div>
  );
};
