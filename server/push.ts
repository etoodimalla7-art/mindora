import fs from "node:fs";
import path from "node:path";
import type { NotificationPrefs, NotificationType } from "../src/types/mindora";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const DEV_PUSH_LOG = path.join(DATA_DIR, "dev-push.log");

export interface SendPushOptions {
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface SendPushResult {
  deliveredVia: "fcm" | "dev_log" | "skipped";
  tokenCount: number;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  studyReminders: true,
  flashcardDueAlerts: true,
  examCountdown: true,
  groupMessages: true,
  productUpdates: false,
  streakProtection: true,
  achievementAlerts: true,
  battleChallenges: true,
  dmMessages: true,
  weeklyReport: true,
  quietHoursEnabled: false,
  quietHoursStart: "22:00",
  quietHoursEnd: "07:00",
};

function parseTimeToMinutes(hhmm: string | undefined, fallbackMinutes: number): number {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return fallbackMinutes;
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return fallbackMinutes;
  }
  return h * 60 + m;
}

export function isWithinQuietHours(prefs: NotificationPrefs, now: Date = new Date()): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const startMin = parseTimeToMinutes(prefs.quietHoursStart, 22 * 60);
  const endMin = parseTimeToMinutes(prefs.quietHoursEnd, 7 * 60);
  if (startMin === endMin) return false;
  const curMin = now.getHours() * 60 + now.getMinutes();
  if (startMin < endMin) {
    return curMin >= startMin && curMin < endMin;
  }
  // Crosses midnight (e.g. 22:00 -> 07:00)
  return curMin >= startMin || curMin < endMin;
}

export function shouldDeliverNotification(prefs: NotificationPrefs, type: NotificationType): boolean {
  switch (type) {
    case "SESSION_REMINDER":
      return prefs.studyReminders !== false;
    case "EXAM_COUNTDOWN":
      return prefs.examCountdown !== false;
    case "STREAK_PROTECTION":
      return prefs.streakProtection !== false;
    case "ACHIEVEMENT_UNLOCKED":
      return prefs.achievementAlerts !== false;
    case "BATTLE_CHALLENGE":
      return prefs.battleChallenges !== false;
    case "GROUP_MESSAGE":
      return prefs.groupMessages !== false;
    case "DM_MESSAGE":
      return prefs.dmMessages !== false;
    case "WEEKLY_REPORT":
      return prefs.weeklyReport !== false;
    case "SYSTEM":
    default:
      return true;
  }
}

export async function sendFcmPush(opts: SendPushOptions): Promise<SendPushResult> {
  const cleanTokens = Array.from(
    new Set(opts.tokens.map((t) => String(t || "").trim()).filter(Boolean))
  );
  if (cleanTokens.length === 0) {
    return { deliveredVia: "skipped", tokenCount: 0 };
  }

  const serverKey = process.env.FIREBASE_SERVER_KEY?.trim();
  if (serverKey) {
    try {
      const resp = await fetch("https://fcm.googleapis.com/fcm/send", {
        method: "POST",
        headers: {
          Authorization: `key=${serverKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          registration_ids: cleanTokens,
          notification: {
            title: opts.title,
            body: opts.body,
          },
          data: opts.data || {},
        }),
      });
      if (resp.ok) {
        return { deliveredVia: "fcm", tokenCount: cleanTokens.length };
      }
      const errText = await resp.text().catch(() => resp.statusText);
      console.warn(`[PUSH][FCM] Delivery returned ${resp.status}: ${errText}`);
    } catch (err) {
      console.warn(
        `[PUSH][FCM] Network error: ${err instanceof Error ? err.message : "unknown"}`
      );
    }
  }

  // Dev fallback when FIREBASE_SERVER_KEY is absent: log server-side only (never sent to client)
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const entry = `[${new Date().toISOString()}] TOKENS=${cleanTokens.length} | TITLE=${JSON.stringify(
    opts.title
  )} | BODY=${JSON.stringify(opts.body)} | DATA=${JSON.stringify(opts.data || {})}\n`;
  fs.appendFileSync(DEV_PUSH_LOG, entry, "utf8");
  return { deliveredVia: "dev_log", tokenCount: cleanTokens.length };
}
