import { SessionStatus, StudyPlan, StudySession } from "../types/mindora";

export function toLocalIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toLocalIsoDate(d);
}

export function addMonthsIso(iso: string, months: number): string {
  const d = parseIsoDate(iso);
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  return toLocalIsoDate(d);
}

/** Returns Monday-start week ISO dates for the week containing `anchorIso`. */
export function getWeekDates(anchorIso: string): string[] {
  const d = parseIsoDate(anchorIso);
  const dow = (d.getDay() + 6) % 7; // Mon=0..Sun=6
  const start = new Date(d);
  start.setDate(d.getDate() - dow);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    return toLocalIsoDate(day);
  });
}

/** Returns 42 cells (6 weeks x 7 days, Monday start) covering the month containing `anchorIso`. */
export function getMonthGridDates(anchorIso: string): Array<{
  iso: string;
  day: number;
  inCurrentMonth: boolean;
}> {
  const d = parseIsoDate(anchorIso);
  const year = d.getFullYear();
  const month = d.getMonth();
  const firstOfMonth = new Date(year, month, 1, 12, 0, 0);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - startOffset, 12, 0, 0);

  return Array.from({ length: 42 }, (_, idx) => {
    const cell = new Date(start);
    cell.setDate(start.getDate() + idx);
    return {
      iso: toLocalIsoDate(cell),
      day: cell.getDate(),
      inCurrentMonth: cell.getMonth() === month,
    };
  });
}

export function formatPeriodLabel(
  anchorIso: string,
  view: "day" | "week" | "month",
  isFr: boolean
): string {
  const locale = isFr ? "fr-FR" : "en-US";
  const d = parseIsoDate(anchorIso);
  if (view === "day") {
    return d.toLocaleDateString(locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }
  if (view === "week") {
    const week = getWeekDates(anchorIso);
    const start = parseIsoDate(week[0]);
    const end = parseIsoDate(week[6]);
    const startTxt = start.toLocaleDateString(locale, { day: "numeric", month: "short" });
    const endTxt = end.toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return `${startTxt} – ${endTxt}`;
  }
  return d.toLocaleDateString(locale, { month: "long", year: "numeric" });
}

export interface FlattenedStudySession extends StudySession {
  planTitle: string;
  examName: string;
}

export function flattenSessions(plans: StudyPlan[]): FlattenedStudySession[] {
  const out: FlattenedStudySession[] = [];
  for (const plan of plans) {
    for (const s of plan.sessions || []) {
      out.push({
        ...s,
        planTitle: plan.title,
        examName: plan.examName,
      });
    }
  }
  return out.sort((a, b) => {
    const cmp = a.scheduledDate.localeCompare(b.scheduledDate);
    if (cmp !== 0) return cmp;
    return (a.scheduledTime || "00:00").localeCompare(b.scheduledTime || "00:00");
  });
}

export interface AdherenceWindowStats {
  planned: number;
  completed: number;
  missed: number;
  cancelled: number;
  scheduled: number;
  ratePercent: number;
}

export interface PlannerDailyBar {
  iso: string;
  label: string;
  planned: number;
  completed: number;
}

export interface PlannerAdherenceStats {
  days7: AdherenceWindowStats;
  days30: AdherenceWindowStats;
  all: AdherenceWindowStats;
  streakDays: number;
  dailyBars7: PlannerDailyBar[];
}

function computeWindow(sessions: StudySession[]): AdherenceWindowStats {
  let completed = 0;
  let missed = 0;
  let cancelled = 0;
  let scheduled = 0;
  for (const s of sessions) {
    if (s.status === SessionStatus.COMPLETED) completed += 1;
    else if (s.status === SessionStatus.MISSED) missed += 1;
    else if (s.status === SessionStatus.CANCELLED) cancelled += 1;
    else scheduled += 1;
  }
  // Planned excludes cancelled sessions when computing adherence denominator if non-cancelled exist.
  const planned = completed + missed + scheduled;
  const ratePercent = planned > 0 ? Math.round((completed / planned) * 100) : 0;
  return { planned, completed, missed, cancelled, scheduled, ratePercent };
}

export function computePlannerAdherenceStats(
  plans: StudyPlan[],
  todayIso: string = toLocalIsoDate(),
  isFr: boolean = false
): PlannerAdherenceStats {
  const allSessions = plans.flatMap((p) => p.sessions || []);
  const start7 = addDaysIso(todayIso, -6);
  const start30 = addDaysIso(todayIso, -29);

  const in7 = allSessions.filter(
    (s) => s.scheduledDate >= start7 && s.scheduledDate <= todayIso
  );
  const in30 = allSessions.filter(
    (s) => s.scheduledDate >= start30 && s.scheduledDate <= todayIso
  );

  // Streak: consecutive days ending today (or yesterday if nothing done yet today) with >= 1 completed session
  const completedDates = new Set<string>();
  for (const s of allSessions) {
    if (s.status === SessionStatus.COMPLETED) {
      completedDates.add((s.completedAt || s.scheduledDate || "").slice(0, 10));
    }
  }
  let streakDays = 0;
  let cursor = completedDates.has(todayIso) ? todayIso : addDaysIso(todayIso, -1);
  while (completedDates.has(cursor) && streakDays < 3650) {
    streakDays += 1;
    cursor = addDaysIso(cursor, -1);
  }

  const locale = isFr ? "fr-FR" : "en-US";
  const dailyBars7: PlannerDailyBar[] = Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysIso(start7, i);
    const daySessions = allSessions.filter(
      (s) => s.scheduledDate === iso && s.status !== SessionStatus.CANCELLED
    );
    const d = parseIsoDate(iso);
    const label = d.toLocaleDateString(locale, { weekday: "short" }).replace(".", "").slice(0, 3);
    return {
      iso,
      label,
      planned: daySessions.length,
      completed: daySessions.filter((s) => s.status === SessionStatus.COMPLETED).length,
    };
  });

  return {
    days7: computeWindow(in7),
    days30: computeWindow(in30),
    all: computeWindow(allSessions),
    streakDays,
    dailyBars7,
  };
}
