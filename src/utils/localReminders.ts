import { LocalNotifications } from "@capacitor/local-notifications";
import { Preferences } from "@capacitor/preferences";
import { isCapacitorNative } from "./apiBase";
import { isPluginAvailable } from "./capacitorSafe";

export const DAILY_REMINDER_NOTIFICATION_ID = 10042;
const TEST_REMINDER_NOTIFICATION_ID = 10043;
const CHANNEL_ID = "mindora_study_reminders";
const PREFS_KEY = "mindora_local_reminder_prefs_v1";
const LAST_IN_APP_DATE_KEY = "mindora_local_reminder_last_date_v1";
const PERMISSION_ASKED_KEY = "mindora_notif_permission_asked_v1";

export type NotificationPermissionState = "granted" | "denied" | "prompt" | "in_app";

export function markNotificationPermissionAsked(): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(PERMISSION_ASKED_KEY, "1");
    }
  } catch {
    // Ignore storage error
  }
}

export function wasNotificationPermissionAsked(): boolean {
  try {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(PERMISSION_ASKED_KEY) === "1";
    }
  } catch {
    // Ignore
  }
  return false;
}

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  if (isCapacitorNative() && isPluginAvailable("LocalNotifications")) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === "granted") return "granted";
      if (perm.display === "denied") return "denied";
      return "prompt";
    } catch {
      return "in_app";
    }
  }
  if (typeof window !== "undefined" && typeof Notification !== "undefined") {
    if (Notification.permission === "granted") return "granted";
    if (Notification.permission === "denied") return "denied";
    return "prompt";
  }
  return "in_app";
}

export function getOsNotificationSettingsGuide(isFr: boolean): {
  platform: "android" | "ios" | "web";
  title: string;
  summary: string;
  steps: string[];
  buttonLabel: string;
} {
  if (isCapacitorNative()) {
    const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const isIos = /iPad|iPhone|iPod/i.test(userAgent);
    if (isIos) {
      return {
        platform: "ios",
        title: isFr ? "Réactiver les notifications (iOS)" : "Re-enable Notifications (iOS)",
        summary: isFr
          ? "Les notifications sont bloquées dans les Réglages de votre iPhone/iPad. MINDORA ne vous redemandera pas la permission en boucle."
          : "Notifications are blocked in your iPhone/iPad Settings. MINDORA will not keep prompting you.",
        steps: isFr
          ? [
              "Ouvrez l'app Réglages de votre appareil iOS.",
              "Faites défiler jusqu'à « MINDORA ».",
              "Touchez « Notifications ».",
              "Activez « Autoriser les notifications » puis revenez dans MINDORA.",
            ]
          : [
              "Open the iOS Settings app on your device.",
              "Scroll down and tap \"MINDORA\".",
              "Tap \"Notifications\".",
              "Enable \"Allow Notifications\", then return to MINDORA.",
            ],
        buttonLabel: isFr ? "Ouvrir les paramètres" : "Open Settings",
      };
    }
    return {
      platform: "android",
      title: isFr ? "Réactiver les notifications (Android)" : "Re-enable Notifications (Android)",
      summary: isFr
        ? "Les notifications sont désactivées dans les paramètres Android (13+). MINDORA ne vous redemandera pas l'autorisation en boucle."
        : "Notifications are disabled in Android (13+) settings. MINDORA will not keep prompting you.",
      steps: isFr
        ? [
            "Ouvrez les Paramètres de votre téléphone Android.",
            "Allez dans « Applications » → « MINDORA ».",
            "Touchez « Notifications ».",
            "Activez « Toutes les notifications MINDORA » puis revenez dans l'app.",
          ]
        : [
            "Open your Android device Settings.",
            "Go to \"Apps\" → \"MINDORA\".",
            "Tap \"Notifications\".",
            "Toggle on \"All MINDORA notifications\", then return to the app.",
          ],
      buttonLabel: isFr ? "Ouvrir les paramètres" : "Open Settings",
    };
  }
  return {
    platform: "web",
    title: isFr ? "Réactiver les notifications (Navigateur)" : "Re-enable Notifications (Browser)",
    summary: isFr
      ? "Votre navigateur bloque actuellement les notifications pour MINDORA. Nous ne vous redemanderons plus automatiquement."
      : "Your browser currently blocks notifications for MINDORA. We will not prompt you again automatically.",
    steps: isFr
      ? [
          "Cliquez sur l'icône de cadenas ou de paramètres à gauche de la barre d'adresse.",
          "Repérez la ligne « Notifications ».",
          "Sélectionnez « Autoriser ».",
          "Actualisez ensuite la page pour appliquer le changement.",
        ]
      : [
          "Click the lock or site-settings icon next to the address bar.",
          "Find the \"Notifications\" permission.",
          "Switch it to \"Allow\".",
          "Refresh this page to apply the change.",
        ],
    buttonLabel: isFr ? "Ouvrir les paramètres" : "Open Settings",
  };
}

export interface LocalReminderPrefs {
  enabled: boolean;
  time: string; // HH:MM
}

export const REMINDER_TIME_OPTIONS: Array<{ value: string; label: string; subtitleEn: string; subtitleFr: string }> = [
  { value: "06:30", label: "06:30", subtitleEn: "Early morning", subtitleFr: "Tôt le matin" },
  { value: "07:00", label: "07:00", subtitleEn: "Morning warm-up", subtitleFr: "Réveil matinal" },
  { value: "08:00", label: "08:00", subtitleEn: "Before classes", subtitleFr: "Avant les cours" },
  { value: "12:30", label: "12:30", subtitleEn: "Midday break", subtitleFr: "Pause déjeuner" },
  { value: "15:00", label: "15:00", subtitleEn: "Afternoon review", subtitleFr: "Après-midi" },
  { value: "17:00", label: "17:00", subtitleEn: "After school", subtitleFr: "Fin des cours" },
  { value: "18:00", label: "18:00", subtitleEn: "Recommended daily slot", subtitleFr: "Créneau recommandé" },
  { value: "18:30", label: "18:30", subtitleEn: "Early evening", subtitleFr: "Début de soirée" },
  { value: "19:00", label: "19:00", subtitleEn: "Evening focus", subtitleFr: "Soirée" },
  { value: "19:30", label: "19:30", subtitleEn: "Evening focus", subtitleFr: "Soirée" },
  { value: "20:00", label: "20:00", subtitleEn: "Night study", subtitleFr: "Révision du soir" },
  { value: "21:00", label: "21:00", subtitleEn: "Before sleep recall", subtitleFr: "Avant de dormir" },
];

export function normalizeReminderTime(raw?: string): string {
  if (!raw || !/^\d{2}:\d{2}$/.test(raw.trim())) return "18:00";
  const [hStr, mStr] = raw.trim().split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return "18:00";
  }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function buildStudyReminderCopy(params: {
  dueFlashcards: number;
  pendingMistakes: number;
  todaySessions: number;
  isFr: boolean;
}): { title: string; body: string; targetRoute: string } {
  const { dueFlashcards, pendingMistakes, todaySessions, isFr } = params;
  const targetRoute = dueFlashcards > 0 ? "/flashcards" : pendingMistakes > 0 ? "/mistakes" : "/planner";

  if (dueFlashcards > 0 && pendingMistakes > 0) {
    return {
      title: isFr ? "MINDORA · Rappel de révision" : "MINDORA · Study Reminder",
      body: isFr
        ? `Tu as ${dueFlashcards} carte${dueFlashcards > 1 ? "s" : ""} à revoir et ${pendingMistakes} erreur${pendingMistakes > 1 ? "s" : ""} à corriger aujourd'hui.`
        : `You have ${dueFlashcards} card${dueFlashcards > 1 ? "s" : ""} due and ${pendingMistakes} mistake${pendingMistakes > 1 ? "s" : ""} to review today.`,
      targetRoute,
    };
  }
  if (dueFlashcards > 0) {
    return {
      title: isFr ? "MINDORA · Flashcards à revoir" : "MINDORA · Flashcards Due",
      body: isFr
        ? `Tu as ${dueFlashcards} carte${dueFlashcards > 1 ? "s" : ""} à revoir aujourd'hui.`
        : `You have ${dueFlashcards} card${dueFlashcards > 1 ? "s" : ""} to review today.`,
      targetRoute: "/flashcards",
    };
  }
  if (pendingMistakes > 0) {
    return {
      title: isFr ? "MINDORA · Carnet d'erreurs" : "MINDORA · Mistake Notebook",
      body: isFr
        ? `Tu as ${pendingMistakes} question${pendingMistakes > 1 ? "s" : ""} ratée${pendingMistakes > 1 ? "s" : ""} prête${pendingMistakes > 1 ? "s" : ""} pour une révision ciblée.`
        : `You have ${pendingMistakes} missed question${pendingMistakes > 1 ? "s" : ""} ready to master today.`,
      targetRoute: "/mistakes",
    };
  }
  if (todaySessions > 0) {
    return {
      title: isFr ? "MINDORA · Séance du jour" : "MINDORA · Today's Session",
      body: isFr
        ? `Tu as ${todaySessions} séance${todaySessions > 1 ? "s" : ""} planifiée${todaySessions > 1 ? "s" : ""} aujourd'hui. Garde ta série active !`
        : `You have ${todaySessions} study session${todaySessions > 1 ? "s" : ""} scheduled today. Keep your streak alive!`,
      targetRoute: "/planner",
    };
  }
  return {
    title: isFr ? "MINDORA · Rappel quotidien" : "MINDORA · Daily Study Check-in",
    body: isFr
      ? "C'est l'heure de ta révision quotidienne. 10 minutes suffisent pour progresser !"
      : "Time for your daily study check-in. 10 minutes keeps your exam readiness sharp!",
    targetRoute: "/home",
  };
}

export async function loadLocalReminderPrefs(): Promise<LocalReminderPrefs> {
  const fallback: LocalReminderPrefs = { enabled: true, time: "18:00" };
  try {
    if (isCapacitorNative() && isPluginAvailable("Preferences")) {
      const { value } = await Preferences.get({ key: PREFS_KEY });
      if (value) {
        const parsed = JSON.parse(value) as Partial<LocalReminderPrefs>;
        return {
          enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : true,
          time: normalizeReminderTime(parsed.time),
        };
      }
    }
  } catch {
    // Fallback to localStorage below
  }
  try {
    if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalReminderPrefs>;
        return {
          enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : true,
          time: normalizeReminderTime(parsed.time),
        };
      }
    }
  } catch {
    // Ignore storage error
  }
  return fallback;
}

export async function saveLocalReminderPrefs(prefs: LocalReminderPrefs): Promise<void> {
  const payload = JSON.stringify({
    enabled: Boolean(prefs.enabled),
    time: normalizeReminderTime(prefs.time),
  });
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(PREFS_KEY, payload);
    }
  } catch {
    // Ignore localStorage error
  }
  try {
    if (isCapacitorNative() && isPluginAvailable("Preferences")) {
      await Preferences.set({ key: PREFS_KEY, value: payload });
    }
  } catch {
    // Ignore Preferences error
  }
}

export function markInAppReminderShownToday(dateIso: string = new Date().toISOString().slice(0, 10)): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LAST_IN_APP_DATE_KEY, dateIso);
    }
  } catch {
    // Ignore storage error
  }
}

export function wasInAppReminderShownToday(dateIso: string = new Date().toISOString().slice(0, 10)): boolean {
  try {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(LAST_IN_APP_DATE_KEY) === dateIso;
    }
  } catch {
    // Ignore
  }
  return false;
}

async function ensureReminderChannel(isFr: boolean): Promise<void> {
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: isFr ? "Rappels de révision MINDORA" : "MINDORA Study Reminders",
      description: isFr
        ? "Notifications quotidiennes locales pour vos flashcards et séances"
        : "Daily offline local reminders for due flashcards and study plans",
      importance: 4,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Channel API only exists on Android 8+
  }
}

export async function syncLocalStudyReminder(params: {
  enabled: boolean;
  time: string;
  dueFlashcards: number;
  pendingMistakes: number;
  todaySessions: number;
  isFr: boolean;
  requestPermission?: boolean;
}): Promise<{
  mode: "native" | "in_app" | "disabled";
  permission: "granted" | "denied" | "prompt" | "in_app";
}> {
  const normalizedTime = normalizeReminderTime(params.time);
  await saveLocalReminderPrefs({ enabled: params.enabled, time: normalizedTime });

  const nativeReady = isCapacitorNative() && isPluginAvailable("LocalNotifications");
  if (!nativeReady) {
    return {
      mode: params.enabled ? "in_app" : "disabled",
      permission: "in_app",
    };
  }

  try {
    await LocalNotifications.cancel({
      notifications: [{ id: DAILY_REMINDER_NOTIFICATION_ID }],
    }).catch(() => {});

    if (!params.enabled) {
      const currentPerm = await LocalNotifications.checkPermissions().catch(() => null);
      const display = currentPerm?.display;
      return {
        mode: "disabled",
        permission: display === "granted" ? "granted" : display === "denied" ? "denied" : "prompt",
      };
    }

    let perm = await LocalNotifications.checkPermissions();
    if (perm.display === "denied") {
      // Never re-prompt in a loop when OS permission is already denied
      return {
        mode: "in_app",
        permission: "denied",
      };
    }
    if (perm.display !== "granted" && params.requestPermission && !wasNotificationPermissionAsked()) {
      markNotificationPermissionAsked();
      perm = await LocalNotifications.requestPermissions();
    }

    if (perm.display !== "granted") {
      return {
        mode: "in_app",
        permission: perm.display === "denied" ? "denied" : "prompt",
      };
    }

    await ensureReminderChannel(params.isFr);
    const [hourStr, minStr] = normalizedTime.split(":");
    const hour = Number(hourStr);
    const minute = Number(minStr);
    const copy = buildStudyReminderCopy(params);

    await LocalNotifications.schedule({
      notifications: [
        {
          id: DAILY_REMINDER_NOTIFICATION_ID,
          title: copy.title,
          body: copy.body,
          channelId: CHANNEL_ID,
          schedule: {
            on: { hour, minute },
            repeats: true,
          },
          extra: {
            targetRoute: copy.targetRoute,
            source: "daily_study_reminder",
          },
        },
      ],
    });

    return { mode: "native", permission: "granted" };
  } catch {
    return {
      mode: params.enabled ? "in_app" : "disabled",
      permission: "in_app",
    };
  }
}

export async function triggerTestStudyReminder(params: {
  dueFlashcards: number;
  pendingMistakes: number;
  todaySessions: number;
  isFr: boolean;
}): Promise<"native_scheduled" | "browser_notification" | "in_app"> {
  const copy = buildStudyReminderCopy(params);
  if (isCapacitorNative() && isPluginAvailable("LocalNotifications")) {
    try {
      let perm = await LocalNotifications.checkPermissions();
      if (perm.display === "denied") {
        // Respect OS denial and fall back quietly to in-app preview
        return "in_app";
      }
      if (perm.display !== "granted") {
        markNotificationPermissionAsked();
        perm = await LocalNotifications.requestPermissions();
      }
      if (perm.display === "granted") {
        await ensureReminderChannel(params.isFr);
        await LocalNotifications.schedule({
          notifications: [
            {
              id: TEST_REMINDER_NOTIFICATION_ID,
              title: copy.title,
              body: copy.body,
              channelId: CHANNEL_ID,
              schedule: {
                at: new Date(Date.now() + 2000),
              },
              extra: {
                targetRoute: copy.targetRoute,
                source: "test_study_reminder",
              },
            },
          ],
        });
        return "native_scheduled";
      }
    } catch {
      // Fallback below
    }
  }

  if (typeof window !== "undefined" && typeof Notification !== "undefined") {
    try {
      let permission = Notification.permission;
      if (permission === "default" && typeof Notification.requestPermission === "function") {
        permission = await Notification.requestPermission();
      }
      if (permission === "granted") {
        new Notification(copy.title, { body: copy.body });
        return "browser_notification";
      }
    } catch {
      // Fallback to in-app
    }
  }

  return "in_app";
}

const SESSION_REMINDER_ID_BASE = 10100;
const SESSION_REMINDER_MAX = 40;

export interface PlannerReminderSessionInput {
  id: string;
  subject: string;
  topic: string;
  scheduledDate: string;
  scheduledTime: string;
  status: string;
}

/**
 * Schedules local device notifications for upcoming SCHEDULED planner sessions
 * (next 7 days). Safe no-op on web browsers (handled by in-app reminder polling).
 */
export async function syncPlannerSessionReminders(params: {
  enabled: boolean;
  sessions: PlannerReminderSessionInput[];
  isFr: boolean;
}): Promise<{ scheduledCount: number; mode: "native" | "in_app" | "disabled" }> {
  const nativeReady = isCapacitorNative() && isPluginAvailable("LocalNotifications");
  const now = Date.now();
  const maxAhead = now + 7 * 86_400_000;

  const upcoming = params.enabled
    ? params.sessions
        .filter((s) => s.status === "SCHEDULED")
        .map((s) => {
          const [y, m, d] = (s.scheduledDate || "").split("-").map(Number);
          const [hh, mm] = normalizeReminderTime(s.scheduledTime).split(":").map(Number);
          if (!y || !m || !d) return null;
          const when = new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
          if (!Number.isFinite(when) || when <= now + 15_000 || when > maxAhead) return null;
          return { session: s, when };
        })
        .filter((x): x is { session: PlannerReminderSessionInput; when: number } => x !== null)
        .sort((a, b) => a.when - b.when)
        .slice(0, SESSION_REMINDER_MAX)
    : [];

  if (!nativeReady) {
    return {
      scheduledCount: upcoming.length,
      mode: params.enabled ? "in_app" : "disabled",
    };
  }

  try {
    const idsToCancel = Array.from({ length: SESSION_REMINDER_MAX }, (_, idx) => ({
      id: SESSION_REMINDER_ID_BASE + idx,
    }));
    await LocalNotifications.cancel({ notifications: idsToCancel }).catch(() => {});

    if (!params.enabled || upcoming.length === 0) {
      return { scheduledCount: 0, mode: params.enabled ? "native" : "disabled" };
    }

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== "granted") {
      return { scheduledCount: upcoming.length, mode: "in_app" };
    }

    await ensureReminderChannel(params.isFr);
    await LocalNotifications.schedule({
      notifications: upcoming.map((item, idx) => ({
        id: SESSION_REMINDER_ID_BASE + idx,
        title: params.isFr
          ? `MINDORA · Séance : ${item.session.subject}`
          : `MINDORA · Session: ${item.session.subject}`,
        body: params.isFr
          ? `${item.session.topic} commence maintenant (${item.session.scheduledTime}).`
          : `${item.session.topic} starts now (${item.session.scheduledTime}).`,
        channelId: CHANNEL_ID,
        schedule: { at: new Date(item.when) },
        extra: {
          targetRoute: `/session/${item.session.id}`,
          source: "planner_session_reminder",
        },
      })),
    });
    return { scheduledCount: upcoming.length, mode: "native" };
  } catch {
    return {
      scheduledCount: upcoming.length,
      mode: params.enabled ? "in_app" : "disabled",
    };
  }
}

