import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { NotificationPrefs, NotificationType } from "../src/types/mindora";
import { readServiceAccountJson } from "./pgStore";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const DEV_PUSH_LOG = path.join(DATA_DIR, "dev-push.log");

export interface SendPushOptions {
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface SendPushResult {
  deliveredVia: "fcm_v1" | "dev_log" | "skipped";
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
  dailyStudyReminderEnabled: true,
  dailyStudyReminderTime: "18:00",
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

let cachedAccessToken: { token: string; expiresAtMs: number } | null = null;

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function getFcmV1AccessToken(serviceAccount: {
  client_email: string;
  private_key: string;
}): Promise<string> {
  const now = Date.now();
  if (cachedAccessToken && cachedAccessToken.expiresAtMs - 60_000 > now) {
    return cachedAccessToken.token;
  }

  const iat = Math.floor(now / 1000);
  const exp = iat + 3600;
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat,
      exp,
    })
  );

  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(
    signer.sign(serviceAccount.private_key.replace(/\\n/g, "\n"))
  );
  const assertion = `${signingInput}.${signature}`;

  const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!tokenResp.ok) {
    const errBody = await tokenResp.text().catch(() => tokenResp.statusText);
    throw new Error(`OAuth2 token exchange failed (${tokenResp.status}): ${errBody}`);
  }
  const tokenJson = (await tokenResp.json()) as { access_token?: string; expires_in?: number };
  if (!tokenJson.access_token) {
    throw new Error("OAuth2 response missing access_token.");
  }
  cachedAccessToken = {
    token: tokenJson.access_token,
    expiresAtMs: now + (tokenJson.expires_in || 3600) * 1000,
  };
  return tokenJson.access_token;
}

export function isFcmV1Configured(): boolean {
  const sa = readServiceAccountJson();
  const projectId = process.env.FCM_PROJECT_ID?.trim() || sa?.project_id?.trim();
  return Boolean(projectId && sa?.client_email && sa?.private_key);
}

export async function sendFcmPush(opts: SendPushOptions): Promise<SendPushResult> {
  const cleanTokens = Array.from(
    new Set(opts.tokens.map((t) => String(t || "").trim()).filter(Boolean))
  );
  if (cleanTokens.length === 0) {
    return { deliveredVia: "skipped", tokenCount: 0 };
  }

  const sa = readServiceAccountJson();
  const projectId = process.env.FCM_PROJECT_ID?.trim() || sa?.project_id?.trim();

  if (projectId && sa?.client_email && sa?.private_key) {
    try {
      const accessToken = await getFcmV1AccessToken({
        client_email: sa.client_email,
        private_key: sa.private_key,
      });
      const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`;
      let successCount = 0;

      for (const token of cleanTokens) {
        const resp = await fetch(endpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: {
              token,
              notification: {
                title: opts.title,
                body: opts.body,
              },
              data: opts.data || {},
              android: {
                priority: "HIGH",
                notification: {
                  sound: "default",
                  channel_id: "mindora_study_alerts",
                },
              },
            },
          }),
        });
        if (resp.ok) {
          successCount++;
        } else {
          const errText = await resp.text().catch(() => resp.statusText);
          console.warn(`[PUSH][FCMv1] Delivery returned ${resp.status}: ${errText}`);
        }
      }

      if (successCount > 0) {
        return { deliveredVia: "fcm_v1", tokenCount: successCount };
      }
    } catch (err) {
      console.warn(
        `[PUSH][FCMv1] Error: ${err instanceof Error ? err.message : "unknown"}`
      );
    }
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const entry = `[${new Date().toISOString()}] TOKENS=${cleanTokens.length} | TITLE=${JSON.stringify(
    opts.title
  )} | BODY=${JSON.stringify(opts.body)} | DATA=${JSON.stringify(opts.data || {})}\n`;
  fs.appendFileSync(DEV_PUSH_LOG, entry, "utf8");
  return { deliveredVia: "dev_log", tokenCount: cleanTokens.length };
}
