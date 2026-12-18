import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  ChevronDown,
  CreditCard,
  Flame,
  Hourglass,
  LifeBuoy,
  Mail,
  MessageCircle,
  MessageSquarePlus,
  Moon,
  Phone,
  Plus,
  RefreshCw,
  Swords,
  Trash2,
  Users,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, AppNotification, SupportTicket } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  EmptyState,
  MindoraCard,
  MindoraSwitch,
  PageHeader,
} from "../components/MindoraComponents";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { PushNotifications } from "@capacitor/push-notifications";
import { isCapacitorNative } from "../utils/apiBase";
import { isFirebasePushAvailable } from "../utils/capacitorSafe";
import { normalizeReminderTime, REMINDER_TIME_OPTIONS } from "../utils/localReminders";

export const SubscriptionsView: React.FC = () => {
  const { state, goBack } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isNative = isCapacitorNative();

  const freeFeatures = isFr
    ? [
        "Accès complet au Tuteur IA Socratique & Math",
        "Flashcards SM-2 illimitées + import PDF IA",
        "Annales officielles téléchargeables hors-ligne",
        "Examens blancs chronométrés & classements",
        "Groupes d'étude, messages & duels 1v1",
      ]
    : [
        "Full access to Socratic & Math AI Tutor",
        "Unlimited SM-2 Flashcards + AI PDF import",
        "Offline downloadable official past papers",
        "Timed mock exams & subject analytics",
        "Study groups, messaging & 1v1 arena battles",
      ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.profile.subscriptions}
        subtitle={
          isFr
            ? `Accès actuel : Bêta v1 Gratuite · ${state.user.credits} crédits disponibles`
            : `Current access: Free Beta v1 · ${state.user.credits} credits available`
        }
        onBack={goBack}
      />

      <MindoraCard className="border-emerald-200 bg-emerald-50/70 p-6 dark:border-emerald-900/60 dark:bg-emerald-950/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              {isFr ? "100% Gratuit · Bêta v1" : "100% Free · Beta v1"}
            </span>
            <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
              {isFr ? "MINDORA — Édition Lancement" : "MINDORA — Launch Edition"}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {isFr
                ? "Toutes les fonctionnalités de révision et d'IA sont offertes gratuitement pendant la phase de lancement. Gagnez davantage de crédits IA en contribuant des cours."
                : "All study and AI revision features are included free of charge during launch. Earn extra AI credits by sharing study notes."}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-300 bg-white px-4 py-3 text-center dark:border-emerald-800 dark:bg-[#131824]">
            <p className="font-mono text-2xl font-extrabold text-emerald-600 tabular-nums dark:text-emerald-400">
              {state.user.credits}
            </p>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
              {s.common.credits}
            </p>
          </div>
        </div>

        <ul className="mt-5 grid gap-2.5 text-xs text-slate-700 dark:text-slate-200 sm:grid-cols-2">
          {freeFeatures.map((feat) => (
            <li key={feat} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </MindoraCard>

      {!isNative && (
        <div className="grid gap-4 md:grid-cols-3">
          {state.settings.subscriptionPlans.map((plan) => {
            const features = isFr ? plan.featuresFr : plan.featuresEn;
            return (
              <MindoraCard key={plan.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {isFr ? plan.nameFr : plan.name}
                    </h2>
                    {plan.badge && (
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {isFr ? "Inclus gratuitement dans la Bêta v1" : "Included free in Beta v1"}
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>{isFr ? "Inclus (Bêta v1)" : "Included (Beta v1)"}</span>
                </div>
              </MindoraCard>
            );
          })}
        </div>
      )}
    </div>
  );
};

function getNotificationMeta(n: AppNotification) {
  switch (n.type || n.category) {
    case "SESSION_REMINDER":
    case "PLANNER":
      return {
        icon: CalendarClock,
        tone: "bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300",
      };
    case "EXAM_COUNTDOWN":
    case "EXAM":
      return {
        icon: Hourglass,
        tone: "bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300",
      };
    case "STREAK_PROTECTION":
      return {
        icon: Flame,
        tone: "bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300",
      };
    case "ACHIEVEMENT_UNLOCKED":
    case "ACHIEVEMENT":
      return {
        icon: Award,
        tone: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300",
      };
    case "BATTLE_CHALLENGE":
    case "BATTLE":
      return {
        icon: Swords,
        tone: "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300",
      };
    case "GROUP_MESSAGE":
    case "COMMUNITY":
      return {
        icon: Users,
        tone: "bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300",
      };
    case "DM_MESSAGE":
    case "SOCIAL":
      return {
        icon: MessageCircle,
        tone: "bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300",
      };
    case "WEEKLY_REPORT":
      return {
        icon: BarChart3,
        tone: "bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300",
      };
    default:
      return {
        icon: Bell,
        tone: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
      };
  }
}

export const NotificationsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
    updateNotificationPrefs,
    localReminderMode,
    triggerStudyReminderTest,
    registerNotificationDevice,
    runNotificationDispatchCheck,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const dailyReminderEnabled = state.notificationPrefs.dailyStudyReminderEnabled !== false;
  const dailyReminderTime = normalizeReminderTime(state.notificationPrefs.dailyStudyReminderTime);
  const [pushStatus, setPushStatus] = useState<string>(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    runNotificationDispatchCheck(false);
    if (isCapacitorNative()) {
      isFirebasePushAvailable()
        .then((ready) => {
          if (!ready) {
            setPushStatus("unconfigured");
            return;
          }
          return PushNotifications.checkPermissions().then((perm) => {
            if (perm.receive === "granted") setPushStatus("granted");
            else if (perm.receive === "denied") setPushStatus("denied");
            else setPushStatus("default");
          });
        })
        .catch(() => {});
    }
  }, [runNotificationDispatchCheck]);

  const handleEnablePush = async () => {
    try {
      if (isCapacitorNative()) {
        const ready = await isFirebasePushAvailable();
        if (!ready) {
          await registerNotificationDevice(undefined, "android");
          setPushStatus("unconfigured");
          return;
        }
        const ok = await registerNotificationDevice(undefined, "android");
        const perm = await PushNotifications.checkPermissions().catch(() => null);
        setPushStatus(perm?.receive === "granted" || ok ? "granted" : "default");
        return;
      }
      if (typeof Notification !== "undefined" && Notification.requestPermission) {
        const perm = await Notification.requestPermission();
        setPushStatus(perm);
        if (perm === "granted") {
          await registerNotificationDevice(undefined, "web");
        }
        return;
      }
      await registerNotificationDevice(undefined, "web");
      setPushStatus("granted");
    } catch {
      await registerNotificationDevice(undefined, "web");
    }
  };

  const handleDispatchRefresh = async () => {
    setChecking(true);
    await runNotificationDispatchCheck(false);
    setChecking(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.profile.notifications}
        subtitle={
          isFr
            ? `${state.notifications.filter((n) => !n.read).length} non lue(s) · Rappels, duels, messages et bilans`
            : `${state.notifications.filter((n) => !n.read).length} unread · Study reminders, battles, messages & reports`
        }
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDispatchRefresh}
              disabled={checking}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
              <span>{isFr ? "Actualiser" : "Check"}</span>
            </button>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              disabled={state.notifications.length === 0}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{isFr ? "Tout marquer lu" : "Mark all read"}</span>
            </button>
            <button
              type="button"
              onClick={clearAllNotifications}
              disabled={state.notifications.length === 0}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isFr ? "Effacer tout" : "Clear all"}</span>
            </button>
          </div>
        }
      />

      {pushStatus !== "granted" && (
        <MindoraCard className="flex flex-col justify-between gap-4 border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/30">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {isFr
                  ? "Activer les notifications push en temps réel"
                  : "Enable real-time push notifications"}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {isFr
                  ? "Recevez vos rappels 15 min avant chaque séance, alertes J-7/J-3/J-1, défis et messages."
                  : "Receive 15-min session reminders, J-7/J-3/J-1 exam countdowns, battles, and messages."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleEnablePush}
            className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <BellRing className="h-3.5 w-3.5" />
            <span>{isFr ? "Activer les push" : "Enable Push"}</span>
          </button>
        </MindoraCard>
      )}

      {state.notifications.length === 0 ? (
        <EmptyState
          illustration="notifications"
          title={isFr ? "Tu es à jour !" : "You're all caught up!"}
          description={
            isFr
              ? "Aucune alerte en attente. Vos prochains rappels de révision, défis et messages apparaîtront ici."
              : "No pending alerts. Your upcoming study reminders, peer battles, and messages will appear here."
          }
        />
      ) : (
        <div className="space-y-3">
          {state.notifications.map((n) => {
            const meta = getNotificationMeta(n);
            const Icon = meta.icon;
            return (
              <MindoraCard
                key={n.id}
                onClick={() => {
                  if (!n.read) markNotificationRead(n.id);
                  if (n.targetRoute) navigate(n.targetRoute);
                }}
                className={`rounded-2xl p-4 transition ${
                  !n.read
                    ? "border-indigo-300 bg-indigo-50/50 dark:border-indigo-800 dark:bg-indigo-950/25"
                    : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {!n.read && (
                          <span
                            aria-label={isFr ? "Non lue" : "Unread"}
                            className="h-2 w-2 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400"
                          />
                        )}
                        <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                          {isFr ? n.titleFr : n.title}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                        {n.createdAt}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 break-words dark:text-slate-400">
                      {isFr ? n.bodyFr : n.body}
                    </p>
                    {(n.targetRoute || !n.read) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {n.targetRoute ? (
                          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                            {isFr ? "Ouvrir →" : "Open →"}
                          </span>
                        ) : (
                          <span />
                        )}
                        {!n.read && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              markNotificationRead(n.id);
                            }}
                            className="min-h-[34px] rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-slate-200 dark:hover:bg-[#1E2433]"
                          >
                            {isFr ? "Marquer lu" : "Mark read"}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </MindoraCard>
            );
          })}
        </div>
      )}

      <MindoraCard className="space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Préférences d'alertes par type" : "Alert Preferences by Type"}
        </h2>
        <div className="space-y-3 border-b border-slate-100 pb-4 dark:border-[#2D3748]">
          <MindoraSwitch
            label={isFr ? "Rappel quotidien de révision (hors-ligne)" : "Daily Local Study Reminder (Offline)"}
            description={
              dailyReminderEnabled
                ? isFr
                  ? `Chaque jour à ${dailyReminderTime} (${localReminderMode === "native" ? "Android natif" : "Fallback interne"})`
                  : `Daily at ${dailyReminderTime} (${localReminderMode === "native" ? "Native Android" : "In-app fallback"})`
                : isFr
                  ? "Désactivé"
                  : "Disabled"
            }
            checked={dailyReminderEnabled}
            onChange={(checked) =>
              updateNotificationPrefs({
                ...state.notificationPrefs,
                dailyStudyReminderEnabled: checked,
                dailyStudyReminderTime: dailyReminderTime,
              })
            }
          />
          {dailyReminderEnabled && (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
              <div className="flex-1 sm:max-w-xs">
                <BottomSheetPicker
                  label={isFr ? "Heure du rappel" : "Reminder Time"}
                  sheetTitle={isFr ? "Choisir l'heure du rappel" : "Select Reminder Time"}
                  value={dailyReminderTime}
                  options={REMINDER_TIME_OPTIONS.map((opt) => ({
                    value: opt.value,
                    label: opt.label,
                    subtitle: isFr ? opt.subtitleFr : opt.subtitleEn,
                  }))}
                  onSelect={(nextTime) =>
                    updateNotificationPrefs({
                      ...state.notificationPrefs,
                      dailyStudyReminderEnabled: true,
                      dailyStudyReminderTime: nextTime,
                    })
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => triggerStudyReminderTest()}
                className="btn-interactive inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>{isFr ? "Tester" : "Test"}</span>
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          {(
            [
              ["studyReminders", isFr ? "Rappels de séances (15 min avant)" : "Study session reminders (15 min before)"],
              ["examCountdown", isFr ? "Compte à rebours examen (J-7, J-3, J-1)" : "Exam countdown alerts (J-7, J-3, J-1)"],
              ["streakProtection", isFr ? "Protection de série (23h sans activité)" : "Streak protection (23h inactivity alert)"],
              ["achievementAlerts", isFr ? "Succès & badges débloqués" : "Unlocked achievements & badges"],
              ["battleChallenges", isFr ? "Défis & quiz battles" : "Peer quiz battle challenges"],
              ["groupMessages", isFr ? "Messages des groupes d'étude" : "Study group messages"],
              ["dmMessages", isFr ? "Messages privés (DM)" : "Direct messages (DM)"],
              ["weeklyReport", isFr ? "Bilan hebdomadaire (dimanche soir)" : "Weekly progress report (Sunday evening)"],
              ["flashcardDueAlerts", isFr ? "Alertes fiches SM-2 dues" : "Due SM-2 flashcard alerts"],
            ] as const
          ).map(([key, label]) => (
            <MindoraSwitch
              key={key}
              label={label}
              checked={state.notificationPrefs[key] ?? true}
              onChange={(checked) =>
                updateNotificationPrefs({
                  ...state.notificationPrefs,
                  [key]: checked,
                })
              }
            />
          ))}
        </div>

        <div className="border-t border-slate-200 pt-4 dark:border-[#2D3748]">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Moon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>{isFr ? "Heures calmes (Ne pas déranger)" : "Quiet Hours (Do Not Disturb)"}</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {isFr
              ? "Suspend l'envoi de notifications push pendant cette plage horaire."
              : "Silences push notifications during your scheduled rest window."}
          </p>
          <div className="mt-3 space-y-3">
            <MindoraSwitch
              label={isFr ? "Activer les heures calmes" : "Enable quiet hours"}
              checked={Boolean(state.notificationPrefs.quietHoursEnabled)}
              onChange={(checked) =>
                updateNotificationPrefs({
                  ...state.notificationPrefs,
                  quietHoursEnabled: checked,
                })
              }
            />
            {state.notificationPrefs.quietHoursEnabled && (
              <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isFr ? "Début" : "Start"}
                  <input
                    type="time"
                    value={state.notificationPrefs.quietHoursStart || "22:00"}
                    onChange={(e) =>
                      updateNotificationPrefs({
                        ...state.notificationPrefs,
                        quietHoursStart: e.target.value,
                      })
                    }
                    className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                  />
                </label>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isFr ? "Fin" : "End"}
                  <input
                    type="time"
                    value={state.notificationPrefs.quietHoursEnd || "07:00"}
                    onChange={(e) =>
                      updateNotificationPrefs({
                        ...state.notificationPrefs,
                        quietHoursEnd: e.target.value,
                      })
                    }
                    className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </MindoraCard>
    </div>
  );
};

export const SupportView: React.FC = () => {
  const { state, goBack, navigate, createSupportTicket, refreshSupportPublic } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [showNew, setShowNew] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<SupportTicket["category"]>("CONTENT");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [faqQuery, setFaqQuery] = useState("");
  const [faqCategory, setFaqCategory] = useState<string>("All");
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  React.useEffect(() => {
    refreshSupportPublic();
  }, [refreshSupportPublic]);

  const filteredFaqs = state.faqEntries
    .filter((f) => f.isPublished)
    .filter((f) => faqCategory === "All" || f.category === faqCategory)
    .filter((f) => {
      if (!faqQuery.trim()) return true;
      const needle = faqQuery.trim().toLowerCase();
      return `${f.questionEn} ${f.questionFr} ${f.answerEn} ${f.answerFr}`
        .toLowerCase()
        .includes(needle);
    })
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const activeContacts = state.supportContacts
    .filter((c) => c.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim() || submitting) return;
    setSubmitting(true);
    const id = await createSupportTicket(subject, category, message);
    setSubmitting(false);
    if (id) {
      setSubject("");
      setMessage("");
      setShowNew(false);
      navigate(`/support/${id}`);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={s.profile.support}
        subtitle={
          isFr
            ? "Contactez directement l'équipe MINDORA sur WhatsApp, par e-mail ou parcourez la FAQ."
            : "Reach the MINDORA team in one click on WhatsApp, email, phone, or browse the FAQ."
        }
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/profile/feedback")}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap shrink-0 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span>{isFr ? "Envoyer un feedback" : "Send Feedback"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Nouveau ticket" : "New Ticket"}</span>
            </button>
          </div>
        }
      />

      {/* Quick Feedback Banner */}
      <MindoraCard className="flex flex-col justify-between gap-3 border-indigo-200 bg-indigo-50/60 p-4 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/25">
        <div className="min-w-0 space-y-0.5">
          <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
            {isFr ? "Signaler un bug ou proposer une amélioration" : "Report a bug or suggest a feature"}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {isFr
              ? "Votre retour aide directement l'équipe MINDORA à améliorer l'application."
              : "Your feedback goes straight to the MINDORA team to improve the app."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/profile/feedback")}
          className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>{isFr ? "Envoyer un feedback" : "Send Feedback"}</span>
        </button>
      </MindoraCard>

      {/* Section 1: Direct Admin Contacts */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Contacter un responsable directement" : "Direct Admin Contacts"}
        </h2>
        {activeContacts.length === 0 ? (
          <MindoraCard className="p-4 text-xs text-slate-500 dark:text-slate-400">
            {isFr
              ? "Aucun contact direct configuré pour le moment."
              : "No direct support contacts configured yet."}
          </MindoraCard>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {activeContacts.map((contact) => {
              const waDigits = contact.whatsapp.replace(/\D/g, "");
              const telHref = contact.phone.replace(/\s+/g, "");
              const waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
                isFr
                  ? `Bonjour ${contact.name}, j'ai besoin d'aide sur MINDORA (${state.user.email || "étudiant"}).`
                  : `Hello ${contact.name}, I need help with MINDORA (${state.user.email || "student"}).`
              )}`;
              return (
                <MindoraCard key={contact.id} className="flex flex-col justify-between gap-4">
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {contact.name}
                    </p>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {isFr ? contact.roleFr : contact.role}
                    </p>
                    <p className="mt-1.5 break-all text-xs text-slate-500 dark:text-slate-400">
                      {contact.phone} · {contact.email}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {waDigits && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    {contact.email && (
                      <a
                        href={`mailto:${contact.email}`}
                        className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span>Email</span>
                      </a>
                    )}
                    {telHref && (
                      <a
                        href={`tel:${telHref}`}
                        className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <span>{isFr ? "Appeler" : "Call"}</span>
                      </a>
                    )}
                  </div>
                </MindoraCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Searchable & Categorized FAQ Accordion */}
      <MindoraCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isFr ? "Questions fréquentes (FAQ)" : "Frequently Asked Questions"}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "All", label: s.common.all },
                { id: "GCE", label: "GCE" },
                { id: "Bac", label: "Bac" },
                { id: "Payments", label: isFr ? "Paiements" : "Payments" },
                { id: "Technical", label: isFr ? "Technique" : "Technical" },
                { id: "Account", label: isFr ? "Compte" : "Account" },
                { id: "AI", label: "IA" },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFaqCategory(cat.id)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  faqCategory === cat.id
                    ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={faqQuery}
          onChange={(e) => setFaqQuery(e.target.value)}
          placeholder={
            isFr
              ? "Rechercher dans la FAQ (GCE, Bac, Paiements, Hors-ligne...)"
              : "Search FAQ (GCE, Bac, Payments, Offline...)"
          }
          className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />

        {filteredFaqs.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
            {isFr ? "Aucune question ne correspond à votre recherche." : "No FAQ matches your query."}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
                        {faq.category}
                      </span>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {isFr ? faq.questionFr : faq.questionEn}
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-indigo-600 dark:text-[#818CF8]" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                          {isFr ? faq.answerFr : faq.answerEn}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </MindoraCard>

      {showNew && (
        <MindoraCard>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isFr ? "Objet de votre demande" : "Ticket subject"}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <BottomSheetPicker
              label={isFr ? "Catégorie" : "Category"}
              sheetTitle={isFr ? "Catégorie du ticket" : "Ticket Category"}
              value={category}
              options={[
                { value: "CONTENT", label: isFr ? "Contenu / Annales" : "Content / Past Papers" },
                { value: "TECHNICAL", label: isFr ? "Problème technique" : "Technical Issue" },
                { value: "BILLING", label: isFr ? "Abonnement et crédits" : "Billing & Credits" },
                { value: "AI_REPORT", label: isFr ? "Signalement Tuteur IA" : "AI Response Review" },
                { value: "OTHER", label: isFr ? "Autre" : "Other" },
              ]}
              onSelect={(val) => setCategory(val as SupportTicket["category"])}
            />
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={isFr ? "Décrivez votre besoin..." : "Describe your question or issue..."}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600"
              >
                {s.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {submitting ? s.common.loading : s.common.submit}
              </button>
            </div>
          </form>
        </MindoraCard>
      )}

      {/* Section 3: Support Tickets */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {isFr ? "Mes tickets d'assistance" : "My Support Tickets"}
        </h2>
        {state.supportTickets.length === 0 ? (
          <EmptyState
            illustration="learn"
            title={isFr ? "Aucun ticket de support" : "No support tickets"}
            description={
              isFr
                ? "Besoin d'aide sur un sujet, un bug ou une réponse IA ? Créez un ticket ou contactez un responsable sur WhatsApp."
                : "Need help with syllabus content, a bug, or an AI answer? Open a ticket or message us on WhatsApp."
            }
            action={
              <button
                type="button"
                onClick={() => setShowNew(true)}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isFr ? "Ouvrir un ticket" : "Create Ticket"}
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {state.supportTickets.map((t) => (
              <MindoraCard
                key={t.id}
                onClick={() => navigate(`/support/${t.id}`)}
                className="flex items-center justify-between gap-4 p-4"
              >
                <div className="flex items-center gap-3">
                  <LifeBuoy className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {t.subject}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.category} · {t.replies.length} {isFr ? "messages" : "replies"} · {t.updatedAt}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {t.status}
                </span>
              </MindoraCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const TicketDetailView: React.FC<{ ticketId: string }> = ({ ticketId }) => {
  const { state, goBack, replySupportTicket } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const ticket = state.supportTickets.find((t) => t.id === ticketId);
  const [reply, setReply] = useState("");

  if (!ticket) return <PageHeader title="Ticket not found" onBack={goBack} />;

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    replySupportTicket(ticket.id, reply);
    setReply("");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={ticket.subject}
        subtitle={`${ticket.category} · ${ticket.status}`}
        onBack={goBack}
      />

      <div className="space-y-3">
        {ticket.replies.map((r) => (
          <MindoraCard
            key={r.id}
            className={
              r.isStaff
                ? "border-indigo-200 bg-indigo-50/40 dark:border-indigo-800 dark:bg-indigo-950/20"
                : ""
            }
          >
            <p className="text-xs font-semibold text-slate-500">
              {r.author} · {r.createdAt}
            </p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">
              {r.message}
            </p>
          </MindoraCard>
        ))}
      </div>

      <form onSubmit={handleReply} className="flex flex-wrap gap-2 sm:flex-nowrap">
        <input
          type="text"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder={isFr ? "Ajouter une réponse..." : "Write a reply..."}
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <button
          type="submit"
          className="min-h-[44px] w-full shrink-0 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:w-auto"
        >
          {isFr ? "Envoyer" : "Reply"}
        </button>
      </form>
    </div>
  );
};
