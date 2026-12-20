import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Plus,
  RotateCcw,
} from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { BottomSheetPicker } from "./BottomSheetPicker";
import { MindoraCard } from "./MindoraComponents";
import {
  addDaysIso,
  addMonthsIso,
  getMonthGridDates,
  parseIsoDate,
  PlannerAdherenceStats,
  toLocalIsoDate,
} from "../utils/plannerStats";
import { FlattenedStudySession } from "../utils/plannerStats";
import { StudySession } from "../types/mindora";
import { triggerHaptic } from "../utils/feedback";

export const PLANNER_TIME_SLOTS = [
  "06:30",
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "21:30",
];

const DURATION_OPTIONS = [30, 45, 60, 90];

function weekdayHeaders(isFr: boolean): string[] {
  return isFr
    ? ["L", "M", "M", "J", "V", "S", "D"]
    : ["M", "T", "W", "T", "F", "S", "S"];
}

export function formatShortDate(iso: string, isFr: boolean): string {
  const d = parseIsoDate(iso);
  return d.toLocaleDateString(isFr ? "fr-FR" : "en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

interface InlineMonthCalendarProps {
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  isFr: boolean;
  minDate?: string;
  maxDate?: string;
  allowYearJump?: boolean;
}

const InlineMonthCalendar: React.FC<InlineMonthCalendarProps> = ({
  selectedDate,
  onSelectDate,
  isFr,
  minDate,
  maxDate,
  allowYearJump,
}) => {
  const todayIso = useMemo(() => toLocalIsoDate(), []);
  const [cursorIso, setCursorIso] = useState(selectedDate || (maxDate && maxDate < todayIso ? maxDate : todayIso));

  useEffect(() => {
    if (selectedDate) {
      setCursorIso(selectedDate);
    }
  }, [selectedDate]);

  const parsedCursor = useMemo(() => parseIsoDate(cursorIso), [cursorIso]);
  const cells = useMemo(() => getMonthGridDates(cursorIso), [cursorIso]);
  const monthLabel = useMemo(
    () =>
      parsedCursor.toLocaleDateString(isFr ? "fr-FR" : "en-US", {
        month: "long",
        year: "numeric",
      }),
    [parsedCursor, isFr]
  );

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const minY = minDate ? Number(minDate.slice(0, 4)) : currentYear - 100;
    const maxY = maxDate ? Number(maxDate.slice(0, 4)) : currentYear + 10;
    const list: Array<{ value: string; label: string }> = [];
    for (let y = maxY; y >= minY; y -= 1) {
      list.push({ value: String(y), label: String(y) });
    }
    return list;
  }, [minDate, maxDate]);

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(2024, idx, 1);
        return {
          value: String(idx + 1).padStart(2, "0"),
          label: d.toLocaleDateString(isFr ? "fr-FR" : "en-US", { month: "long" }),
        };
      }),
    [isFr]
  );

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]/70">
      {allowYearJump && (
        <div className="grid grid-cols-2 gap-2">
          <BottomSheetPicker
            label={isFr ? "Mois" : "Month"}
            sheetTitle={isFr ? "Choisir le mois" : "Select Month"}
            value={String(parsedCursor.getMonth() + 1).padStart(2, "0")}
            options={monthOptions}
            onSelect={(mm) => {
              const yyyy = String(parsedCursor.getFullYear());
              setCursorIso(`${yyyy}-${mm}-01`);
            }}
          />
          <BottomSheetPicker
            label={isFr ? "Année" : "Year"}
            sheetTitle={isFr ? "Choisir l'année" : "Select Year"}
            value={String(parsedCursor.getFullYear())}
            options={yearOptions}
            searchable
            searchPlaceholder={isFr ? "Ex : 2005..." : "e.g. 2005..."}
            onSelect={(yyyy) => {
              const mm = String(parsedCursor.getMonth() + 1).padStart(2, "0");
              setCursorIso(`${yyyy}-${mm}-01`);
            }}
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={isFr ? "Mois précédent" : "Previous month"}
          onClick={() => setCursorIso((prev) => addMonthsIso(prev, -1))}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <p className="text-sm font-bold capitalize text-slate-900 dark:text-white">
          {monthLabel}
        </p>
        <button
          type="button"
          aria-label={isFr ? "Mois suivant" : "Next month"}
          onClick={() => setCursorIso((prev) => addMonthsIso(prev, 1))}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-600 dark:text-[#94A3B8]">
        {weekdayHeaders(isFr).map((h, i) => (
          <span key={`${h}-${i}`} className="py-1">
            {h}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell) => {
          const isSelected = cell.iso === selectedDate;
          const isToday = cell.iso === todayIso;
          const disabled = Boolean((minDate && cell.iso < minDate) || (maxDate && cell.iso > maxDate));
          return (
            <button
              key={cell.iso}
              type="button"
              disabled={disabled}
              aria-label={cell.iso}
              aria-pressed={isSelected}
              onClick={() => {
                triggerHaptic(8);
                onSelectDate(cell.iso);
              }}
              className={`inline-flex h-11 w-full items-center justify-center rounded-xl text-xs font-semibold tabular-nums transition ${
                isSelected
                  ? "bg-indigo-600 text-white shadow-xs dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  : isToday
                    ? "border border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                    : cell.inCurrentMonth
                      ? "text-slate-800 hover:bg-white dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                      : "text-slate-400 dark:text-slate-500"
              } ${disabled ? "cursor-not-allowed opacity-35" : ""}`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface DatePickerSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  value: string;
  onSelect: (iso: string) => void;
  isFr: boolean;
  minDate?: string;
  maxDate?: string;
  allowYearJump?: boolean;
  allowClear?: boolean;
  hideQuickChoices?: boolean;
}

export const DatePickerSheet: React.FC<DatePickerSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  value,
  onSelect,
  isFr,
  minDate,
  maxDate,
  allowYearJump,
  allowClear,
  hideQuickChoices,
}) => {
  const todayIso = useMemo(() => toLocalIsoDate(), []);
  const quickChoices = hideQuickChoices
    ? []
    : [
        { label: isFr ? "Aujourd'hui" : "Today", iso: todayIso },
        { label: isFr ? "Demain" : "Tomorrow", iso: addDaysIso(todayIso, 1) },
        { label: isFr ? "+3 jours" : "+3 days", iso: addDaysIso(todayIso, 3) },
        { label: isFr ? "+7 jours" : "+7 days", iso: addDaysIso(todayIso, 7) },
      ].filter((q) => (!minDate || q.iso >= minDate) && (!maxDate || q.iso <= maxDate));

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {quickChoices.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {quickChoices.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  onSelect(q.iso);
                  onClose();
                }}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  value === q.iso
                    ? "border-indigo-600 bg-indigo-600 text-white dark:border-[#818CF8] dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        )}

        <InlineMonthCalendar
          selectedDate={value || (maxDate && maxDate < todayIso ? maxDate : todayIso)}
          minDate={minDate}
          maxDate={maxDate}
          allowYearJump={allowYearJump}
          isFr={isFr}
          onSelectDate={(iso) => {
            onSelect(iso);
            onClose();
          }}
        />

        {allowClear && value && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                onSelect("");
                onClose();
              }}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              {isFr ? "Effacer la date" : "Clear date"}
            </button>
          </div>
        )}
      </div>
    </ResponsiveModal>
  );
};

interface RescheduleSessionSheetProps {
  session: StudySession | FlattenedStudySession | null;
  onClose: () => void;
  onReschedule: (sessionId: string, scheduledDate: string, scheduledTime: string) => Promise<void>;
  isFr: boolean;
}

export const RescheduleSessionSheet: React.FC<RescheduleSessionSheetProps> = ({
  session,
  onClose,
  onReschedule,
  isFr,
}) => {
  const todayIso = useMemo(() => toLocalIsoDate(), []);
  const [date, setDate] = useState(todayIso);
  const [time, setTime] = useState("18:00");
  const [showCalendar, setShowCalendar] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    setDate(session.scheduledDate || todayIso);
    setTime(session.scheduledTime || "18:00");
    setShowCalendar(false);
  }, [session, todayIso]);

  const timeOptions = useMemo(() => {
    const set = new Set(PLANNER_TIME_SLOTS);
    if (time) set.add(time);
    return Array.from(set)
      .sort()
      .map((slot) => ({ value: slot, label: slot }));
  }, [time]);

  const quickApply = async (targetIso: string) => {
    if (!session || busy) return;
    setBusy(true);
    await onReschedule(session.id, targetIso, time);
    setBusy(false);
    onClose();
  };

  return (
    <ResponsiveModal
      open={Boolean(session)}
      onClose={onClose}
      title={isFr ? "Reporter la séance" : "Reschedule Session"}
      subtitle={
        session
          ? `${session.subject} · ${session.topic}`
          : undefined
      }
      maxWidthClass="max-w-md"
    >
      {session && (
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-[#94A3B8]">
              {isFr ? "Report rapide en 1 tap" : "1-tap quick reschedule"}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: isFr ? "Demain" : "Tomorrow", iso: addDaysIso(todayIso, 1) },
                { label: isFr ? "Dans 3 j" : "In 3 days", iso: addDaysIso(todayIso, 3) },
                { label: isFr ? "Dans 7 j" : "In 7 days", iso: addDaysIso(todayIso, 7) },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  disabled={busy}
                  onClick={() => quickApply(opt.iso)}
                  className="btn-interactive flex min-h-[56px] flex-col items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50/70 px-2 py-2 text-center hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-[#818CF8]"
                >
                  <span className="text-xs font-bold text-indigo-700 dark:text-[#818CF8]">
                    {opt.label}
                  </span>
                  <span className="mt-0.5 text-[10px] font-medium text-indigo-600/80 dark:text-indigo-300/80">
                    {formatShortDate(opt.iso, isFr)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <BottomSheetPicker
            label={isFr ? "Heure de la séance" : "Session time"}
            sheetTitle={isFr ? "Choisir l'horaire" : "Choose time"}
            value={time}
            options={timeOptions}
            icon={<Clock className="h-4 w-4" />}
            onSelect={setTime}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Date personnalisée" : "Custom date"}
              </span>
              <button
                type="button"
                onClick={() => setShowCalendar((prev) => !prev)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
              >
                <Calendar className="h-3.5 w-3.5 text-indigo-600 dark:text-[#818CF8]" />
                <span>{formatShortDate(date, isFr)}</span>
              </button>
            </div>
            {showCalendar && (
              <InlineMonthCalendar
                selectedDate={date}
                isFr={isFr}
                onSelectDate={(iso) => setDate(iso)}
              />
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
            <button
              type="button"
              onClick={onClose}
              className="btn-interactive min-h-[46px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]"
            >
              {isFr ? "Fermer" : "Cancel"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => quickApply(date)}
              className="btn-interactive inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <CalendarClock className="h-4 w-4" />
              <span>{isFr ? "Confirmer le report" : "Confirm reschedule"}</span>
            </button>
          </div>
        </div>
      )}
    </ResponsiveModal>
  );
};

export interface CreateSessionInitialData {
  planId?: string;
  subject?: string;
  topic?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  durationMinutes?: number;
  notes?: string;
  source?: "plan" | "manual" | "mistakes";
}

interface CreateSessionSheetProps {
  open: boolean;
  onClose: () => void;
  subjects: string[];
  initial?: CreateSessionInitialData | null;
  onSubmit: (data: {
    planId?: string;
    subject: string;
    topic: string;
    scheduledDate: string;
    scheduledTime: string;
    durationMinutes: number;
    notes?: string;
    source?: "plan" | "manual" | "mistakes";
  }) => Promise<void>;
  isFr: boolean;
}

export const CreateSessionSheet: React.FC<CreateSessionSheetProps> = ({
  open,
  onClose,
  subjects,
  initial,
  onSubmit,
  isFr,
}) => {
  const todayIso = useMemo(() => toLocalIsoDate(), []);
  const availableSubjects = useMemo(() => {
    const list = subjects.length > 0 ? [...subjects] : ["Mathematics", "Physics", "English"];
    if (initial?.subject && !list.includes(initial.subject)) {
      list.unshift(initial.subject);
    }
    return list;
  }, [initial?.subject, subjects]);

  const [subject, setSubject] = useState(availableSubjects[0]);
  const [topic, setTopic] = useState("");
  const [scheduledDate, setScheduledDate] = useState(todayIso);
  const [scheduledTime, setScheduledTime] = useState("18:00");
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [notes, setNotes] = useState("");
  const [showCalendar, setShowCalendar] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSubject(initial?.subject || availableSubjects[0] || "Mathematics");
    setTopic(initial?.topic || "");
    setScheduledDate(initial?.scheduledDate || todayIso);
    setScheduledTime(initial?.scheduledTime || "18:00");
    setDurationMinutes(initial?.durationMinutes || 45);
    setNotes(initial?.notes || "");
    setShowCalendar(false);
  }, [availableSubjects, initial, open, todayIso]);

  const timeOptions = useMemo(() => {
    const set = new Set(PLANNER_TIME_SLOTS);
    if (scheduledTime) set.add(scheduledTime);
    return Array.from(set)
      .sort()
      .map((slot) => ({ value: slot, label: slot }));
  }, [scheduledTime]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || busy) return;
    setBusy(true);
    await onSubmit({
      planId: initial?.planId,
      subject,
      topic: topic.trim(),
      scheduledDate,
      scheduledTime,
      durationMinutes,
      notes: notes.trim() || undefined,
      source: initial?.source || "manual",
    });
    setBusy(false);
    onClose();
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={
        initial?.source === "mistakes"
          ? isFr
            ? "Planifier une révision ciblée"
            : "Schedule Mistake Review"
          : isFr
            ? "Ajouter une séance"
            : "Add Study Session"
      }
      subtitle={
        initial?.source === "mistakes"
          ? isFr
            ? "Créez une séance dédiée aux notions ratées dans votre carnet d'erreurs."
            : "Create a focused session targeting concepts from your Mistake Notebook."
          : isFr
            ? "Fonctionne même hors-ligne — synchronisation automatique au retour du réseau."
            : "Works offline — automatically synced when back online."
      }
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <BottomSheetPicker
          label={isFr ? "Matière" : "Subject"}
          sheetTitle={isFr ? "Choisir la matière" : "Select subject"}
          value={subject}
          searchable={availableSubjects.length > 6}
          searchPlaceholder={isFr ? "Rechercher..." : "Search..."}
          options={availableSubjects.map((sub) => ({ value: sub, label: sub }))}
          onSelect={setSubject}
        />

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
            {isFr ? "Objectif / chapitre" : "Topic / Goal"}
          </label>
          <input
            type="text"
            required
            enterKeyHint="done"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={
              isFr ? "Ex : Corriger mes erreurs sur les dérivées" : "e.g. Review missed calculus rules"
            }
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {isFr ? "Date" : "Date"}
            </span>
            <button
              type="button"
              onClick={() => setShowCalendar((prev) => !prev)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-indigo-400 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            >
              <Calendar className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
              <span>{formatShortDate(scheduledDate, isFr)}</span>
            </button>
          </div>
          {showCalendar && (
            <InlineMonthCalendar
              selectedDate={scheduledDate}
              isFr={isFr}
              onSelectDate={(iso) => {
                setScheduledDate(iso);
                setShowCalendar(false);
              }}
            />
          )}
        </div>

        <BottomSheetPicker
          label={isFr ? "Heure" : "Time"}
          sheetTitle={isFr ? "Choisir l'horaire" : "Select time"}
          value={scheduledTime}
          options={timeOptions}
          icon={<Clock className="h-4 w-4" />}
          onSelect={setScheduledTime}
        />

        <div>
          <span className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
            {isFr ? "Durée" : "Duration"}
          </span>
          <div className="mt-1.5 grid grid-cols-4 gap-2">
            {DURATION_OPTIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDurationMinutes(mins)}
                className={`min-h-[44px] rounded-xl border text-xs font-bold tabular-nums transition ${
                  durationMinutes === mins
                    ? "border-indigo-600 bg-indigo-600 text-white dark:border-[#818CF8] dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
            {isFr ? "Notes (optionnel)" : "Notes (optional)"}
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              isFr
                ? "Points clés à revoir, page ou chapitre..."
                : "Key areas to revise, page or chapter..."
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
          <button
            type="button"
            onClick={onClose}
            className="btn-interactive min-h-[46px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]"
          >
            {isFr ? "Annuler" : "Cancel"}
          </button>
          <button
            type="submit"
            disabled={busy || !topic.trim()}
            className="btn-interactive inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            <Plus className="h-4 w-4" />
            <span>{isFr ? "Enregistrer la séance" : "Save session"}</span>
          </button>
        </div>
      </form>
    </ResponsiveModal>
  );
};

interface PlannerAdherenceCardProps {
  stats: PlannerAdherenceStats;
  isFr: boolean;
}

export const PlannerAdherenceCard: React.FC<PlannerAdherenceCardProps> = ({ stats, isFr }) => {
  const [windowKey, setWindowKey] = useState<"days7" | "days30" | "all">("days7");
  const current = stats[windowKey];
  const maxBarPlanned = Math.max(1, ...stats.dailyBars7.map((b) => Math.max(b.planned, b.completed)));

  return (
    <MindoraCard className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Adhérence au planning" : "Plan Adherence"}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {current.ratePercent}%
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 tabular-nums dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              {stats.streakDays}{" "}
              {isFr ? "j consécutifs" : stats.streakDays === 1 ? "day streak" : "days streak"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-[#0A0E1A]">
          {(
            [
              { key: "days7" as const, label: isFr ? "7 j" : "7d" },
              { key: "days30" as const, label: isFr ? "30 j" : "30d" },
              { key: "all" as const, label: isFr ? "Tout" : "All" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setWindowKey(tab.key)}
              className={`min-h-[36px] rounded-xl px-3 text-xs font-bold transition ${
                windowKey === tab.key
                  ? "bg-white text-indigo-600 shadow-xs dark:bg-[#1E2433] dark:text-[#818CF8]"
                  : "text-slate-600 dark:text-[#94A3B8]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-4">
        <div className="rounded-xl bg-emerald-50/70 px-2 py-2 dark:bg-emerald-950/30">
          <p className="font-mono text-sm font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
            {current.completed}
          </p>
          <p className="text-[11px] font-medium text-emerald-700/80 dark:text-emerald-300/80">
            {isFr ? "Faites" : "Done"}
          </p>
        </div>
        <div className="rounded-xl bg-indigo-50/70 px-2 py-2 dark:bg-indigo-950/30">
          <p className="font-mono text-sm font-bold text-indigo-700 tabular-nums dark:text-[#818CF8]">
            {current.planned}
          </p>
          <p className="text-[11px] font-medium text-indigo-700/80 dark:text-[#818CF8]/80">
            {isFr ? "Planifiées" : "Planned"}
          </p>
        </div>
        <div className="rounded-xl bg-rose-50/70 px-2 py-2 dark:bg-rose-950/30">
          <p className="font-mono text-sm font-bold text-rose-700 tabular-nums dark:text-rose-300">
            {current.missed}
          </p>
          <p className="text-[11px] font-medium text-rose-700/80 dark:text-rose-300/80">
            {isFr ? "Manquées" : "Missed"}
          </p>
        </div>
        <div className="col-span-3 rounded-xl bg-slate-100/80 px-2 py-2 sm:col-span-1 dark:bg-[#1E2433]/70">
          <p className="font-mono text-sm font-bold text-slate-700 tabular-nums dark:text-[#E2E8F0]">
            {current.cancelled}
          </p>
          <p className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Annulées" : "Cancelled"}
          </p>
        </div>
      </div>

      {/* 7-day completion bar chart */}
      <div className="space-y-1.5 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#94A3B8]">
          <span>{isFr ? "Rythme des 7 derniers jours" : "Last 7 days pace"}</span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-xs bg-emerald-500" />
              {isFr ? "Faites" : "Done"}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-xs bg-slate-200 dark:bg-slate-700" />
              {isFr ? "Prévues" : "Planned"}
            </span>
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2 pt-1">
          {stats.dailyBars7.map((bar) => {
            const plannedPct = Math.round((bar.planned / maxBarPlanned) * 100);
            const completedPct = Math.round((bar.completed / maxBarPlanned) * 100);
            return (
              <div key={bar.iso} className="flex flex-col items-center gap-1">
                <div className="relative flex h-16 w-full max-w-[34px] items-end justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-[#0A0E1A]">
                  {bar.planned > 0 && (
                    <div
                      className="w-full rounded-t-md bg-indigo-200 transition-all dark:bg-indigo-900/70"
                      style={{ height: `${Math.max(12, plannedPct)}%` }}
                    />
                  )}
                  {bar.completed > 0 && (
                    <div
                      className="absolute bottom-0 left-0 right-0 rounded-t-md bg-emerald-500 transition-all"
                      style={{ height: `${Math.max(12, completedPct)}%` }}
                    />
                  )}
                </div>
                <span className="text-[10px] font-semibold capitalize text-slate-500 dark:text-[#94A3B8]">
                  {bar.label}
                </span>
                <span className="font-mono text-[10px] font-bold text-slate-700 tabular-nums dark:text-[#E2E8F0]">
                  {bar.completed}/{bar.planned}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {current.planned === 0 && (
        <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-[#94A3B8]">
          <RotateCcw className="h-3 w-3 shrink-0" />
          {isFr
            ? "Ajoutez ou terminez une séance pour suivre votre taux d'adhérence."
            : "Add or complete a session to start tracking adherence."}
        </p>
      )}
    </MindoraCard>
  );
};
