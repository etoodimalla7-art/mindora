import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import express, { type NextFunction, type Request, type Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";
import { WebSocket, WebSocketServer } from "ws";
import {
  ACHIEVEMENTS_CATALOG,
  AI_STYLES,
  COUNTRIES_CATALOG,
  EDUCATION_LEVELS_CATALOG,
  EDUCATION_SYSTEMS_CATALOG,
  OFFICIAL_PAST_PAPERS_CATALOG,
  OFFICIAL_SUBJECTS,
  SPECIALTIES_CATALOG,
  STUDY_GOALS,
  SUBJECT_TOPICS,
  SUBSCRIPTION_PLANS_CATALOG,
  SHOWCASE_QA_CATEGORIES,
  analyzeShowcaseQaGraph,
  buildFallbackBattleQuestions,
  CAMEROON_CITIES,
} from "./server/catalog";
import { parseMultipartRequest } from "./server/multipart";
import cors from "cors";
import {
  UPLOADS_DIR,
  appendSecurityAuditLog,
  buildAdminAnalyticsCsv,
  buildAdminGroupsSummary,
  buildAdminUserActivity,
  buildAdminUserSummary,
  buildPublicUserProfile,
  buildUserStats,
  checkQuotaEligibility,
  collectAdminMessages,
  computeAdminAnalyticsEngagement,
  computeAdminAnalyticsFunnel,
  computeAdminAnalyticsOverview,
  computeAdminAnalyticsRetention,
  computeAdminMetrics,
  computeAdminOverview,
  computeLeaderboard,
  computeStreakDays,
  computeStreakShieldStatus,
  computeUserProgress,
  consumeQuotaUsage,
  countUserFollowers,
  createNewUserRecord,
  createSessionForUser,
  createUserNotificationAndPush,
  evaluateAndUnlockAchievements,
  evaluateScheduledNotificationsForUser,
  getDb,
  getInitials,
  getSessionPublicId,
  getUserNotificationPrefs,
  getUserQuotaSummary,
  hashOtp,
  hashPassword,
  hydrateDbFromPostgres,
  isoAddDaysServer,
  isValidAnalyticsEventName,
  parseAnalyticsPeriod,
  pushAdminActivityEvent,
  recordAnalyticsEvent,
  recordUserActivity,
  registerAdminActivityListener,
  registerPresenceChecker,
  reloadDbFromDisk,
  sanitizeMessagesForShare,
  sanitizeUser,
  saveDb,
  stripHtmlBrackets,
  toBattleDto,
  toCommunityPostDto,
  toDirectConversationDto,
  toDirectMessageDto,
  toFollowerSummary,
  toFriendScoreSummary,
  toGroupMessageDto,
  toPeerSummary,
  toSessionSummary,
  toStudyGroupDto,
  todayIsoDate,
  verifyOtpHash,
  verifyPassword,
  type ServerUser,
  type StoredBattle,
  type StoredBattleQuestion,
  type StoredCommunityPost,
  type StoredDirectMessage,
  type StoredGroupMessage,
  type StoredStudyGroup,
} from "./server/db";
import { sendEmail } from "./server/mailer";
import { DEFAULT_NOTIFICATION_PREFS, isFcmV1Configured, sendFcmPush } from "./server/push";
import {
  closePgPool,
  deleteOtpChallenge,
  fetchFromR2IfConfigured,
  flushPendingPgSave,
  getOtpChallenge,
  getStorageStatusSummary,
  initRedis,
  setOtpChallenge,
  uploadToR2IfConfigured,
} from "./server/pgStore";
import {
  attachSentryErrorHandler,
  captureException,
  initSentry,
  isSentryEnabled,
} from "./server/sentry";
import { buildOtpAuthUri, generateBase32Secret, verifyTotpCode } from "./server/totp";
import {
  ADMIN_ROLE_METADATA,
  ADMIN_ROLE_PERMISSIONS,
  ALL_USER_ROLES,
  AppLanguage,
  AppTheme,
  ExamStatus,
  QuestionType,
  SessionStatus,
  Sm2Engine,
  TicketStatus,
  hasAdminPermission,
  CHAT_REACTION_EMOJIS,
  isAdminRole,
  type AboutMetadata,
  type NewsArticle,
  type ShowcaseQaCategory,
  type ShowcaseQaEntry,
  type ShowcaseSettings,
  type TestimonialEntry,
  type AdminPermission,
  type AiCitationDoc,
  type AiConversation,
  type AiFeedbackRecord,
  type AiMessage,
  type AiMessageFeedback,
  type AiTutorMode,
  type AuditLogCategory,
  type BetaFeedbackDeviceInfo,
  type BetaFeedbackItem,
  type BetaFeedbackStatus,
  type BetaFeedbackType,
  type AdminBattleSummary,
  type AppNotification,
  type ChatMessageType,
  type CommunityResourceType,
  type ContentReport,
  type DirectConversation,
  type DocumentRecord,
  type MessageReactionEntry,
  type ExamQuestion,
  type FaqCategory,
  type FaqEntry,
  type Flashcard,
  type FlashcardDeck,
  type MistakeEntry,
  type MockExam,
  type OfficialFlashcardDeck,
  type OfficialMockExam,
  type PastPaper,
  type PaymentProvider,
  type PaymentStatus,
  type PaymentTransaction,
  type QuizDifficulty,
  type QuotaConfig,
  type RbacRoleMatrixRow,
  type ReplyQuote,
  type ReportTargetType,
  type StudyGroup,
  type StudyPlan,
  type StudySession,
  type SupportContact,
  type SupportTicket,
  type UserProfile,
  type UserRole,
} from "./src/types/mindora";
import { mergeMistakesFromExam, sortMistakesList } from "./src/utils/mistakes";
import { getPasswordPolicyError } from "./src/utils/passwordPolicy";
import { buildExpressRevisionData } from "./src/utils/expressRevision";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || process.env.APP_PORT || 3000);
const MODEL_NAME = (process.env.AI_DEFAULT_MODEL || "gemini-3.1-flash-lite").trim();
const SESSION_COOKIE = "mindora_sid";
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_TTL_SECONDS = 600;
const OTP_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const MAX_STUDENT_GROUPS = 5;
const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const MAX_COVER_BYTES = 5 * 1024 * 1024;
const MAX_CONTRIBUTE_BYTES = 10 * 1024 * 1024;
const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_RATE_LIMIT_MAX_ATTEMPTS = 5;

const loginAttemptsMap = new Map<string, { count: number; resetAt: number }>();
const genericRateLimitStore = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return fwd || req.ip || req.socket.remoteAddress || "unknown";
}

function getClientUa(req: Request): string {
  return String(req.headers["user-agent"] || "").trim().slice(0, 220);
}

function logAuditEvent(
  req: Request | AuthedRequest,
  opts: {
    event: string;
    category?: AuditLogCategory;
    actor?: ServerUser | null;
    actorEmail?: string;
    targetType?: string;
    targetId?: string;
    targetLabel?: string;
    details?: string;
  }
): void {
  const actor = opts.actor !== undefined ? opts.actor : (req as AuthedRequest).user || null;
  appendSecurityAuditLog({
    event: opts.event,
    category: opts.category,
    actorId: actor?.id,
    actorEmail: opts.actorEmail || actor?.email,
    actorName: actor?.name,
    actorRole: actor?.role,
    targetType: opts.targetType,
    targetId: opts.targetId,
    targetLabel: opts.targetLabel,
    ip: getClientIp(req),
    userAgent: getClientUa(req) || undefined,
    details: opts.details,
  });
}

function createRateLimiter(options: {
  name: string;
  windowMs: number;
  max: number;
  keyFn?: (req: Request) => string;
  message?: string;
}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    if (genericRateLimitStore.size > 5000) {
      for (const [k, v] of genericRateLimitStore.entries()) {
        if (v.resetAt <= now) genericRateLimitStore.delete(k);
      }
    }
    const subKey = options.keyFn
      ? options.keyFn(req)
      : (req as AuthedRequest).user?.id || getClientIp(req);
    const key = `${options.name}:${subKey}`;
    const existing = genericRateLimitStore.get(key);
    if (!existing || existing.resetAt <= now) {
      genericRateLimitStore.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }
    if (existing.count >= options.max) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      logAuditEvent(req, {
        event: "RATE_LIMIT_EXCEEDED",
        category: "auth",
        details: `limiter=${options.name} max=${options.max} retry=${retrySec}s`,
      });
      saveDb();
      res.setHeader("Retry-After", String(retrySec));
      res.status(429).json({
        error:
          options.message ||
          `Too many requests. Please try again in ${retrySec} seconds.`,
        retryAfterSeconds: retrySec,
      });
      return;
    }
    existing.count += 1;
    genericRateLimitStore.set(key, existing);
    next();
  };
}

const rateLimitRegister = createRateLimiter({
  name: "auth_register",
  windowMs: 15 * 60 * 1000,
  max: 12,
});
const rateLimitOtpSend = createRateLimiter({
  name: "auth_send_otp",
  windowMs: 15 * 60 * 1000,
  max: 10,
});
const rateLimitOtpVerify = createRateLimiter({
  name: "auth_verify_otp",
  windowMs: 15 * 60 * 1000,
  max: 15,
});
const rateLimitForgotPassword = createRateLimiter({
  name: "auth_forgot_password",
  windowMs: 15 * 60 * 1000,
  max: 10,
});
const rateLimitResetPassword = createRateLimiter({
  name: "auth_reset_password",
  windowMs: 15 * 60 * 1000,
  max: 10,
});
const rateLimitPasswordChange = createRateLimiter({
  name: "users_change_password",
  windowMs: 15 * 60 * 1000,
  max: 8,
});
const rateLimitAiEndpoint = createRateLimiter({
  name: "ai_requests",
  windowMs: 5 * 60 * 1000,
  max: 35,
});
const rateLimitPaymentsEndpoint = createRateLimiter({
  name: "payments_requests",
  windowMs: 10 * 60 * 1000,
  max: 15,
});
const rateLimitAssistantSearch = createRateLimiter({
  name: "showcase_assistant_search",
  windowMs: 60 * 1000,
  max: 45,
});
const rateLimitAssistantTrack = createRateLimiter({
  name: "showcase_assistant_track",
  windowMs: 60 * 1000,
  max: 60,
});

function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("https://wa.me/") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
      const host = parsed.hostname.toLowerCase();
      if (
        host === "localhost" ||
        host === "0.0.0.0" ||
        host === "::1" ||
        host.endsWith(".local") ||
        host.endsWith(".internal") ||
        /^127\./.test(host) ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^169\.254\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host)
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

interface AuthedRequest extends Request {
  user?: ServerUser;
  sessionToken?: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function parseCookiesFromHeader(rawCookie: string | undefined): Record<string, string> {
  const raw = rawCookie || "";
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure ||
    String(req.headers["x-forwarded-proto"] || "").toLowerCase().includes("https");
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    `Max-Age=${30 * 24 * 60 * 60}`,
  ];
  if (isHttps) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure ||
    String(req.headers["x-forwarded-proto"] || "").toLowerCase().includes("https");
  const parts = [`${SESSION_COOKIE}=`, "Path=/", "HttpOnly", "Max-Age=0"];
  if (isHttps) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

function getAuthenticatedUserFromIncoming(
  req: http.IncomingMessage,
  queryToken?: string
): { user: ServerUser; token: string } | null {
  const cookies = parseCookiesFromHeader(req.headers.cookie);
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const token = bearer || queryToken || cookies[SESSION_COOKIE] || "";
  if (!token) return null;
  let db = getDb();
  let sess = db.sessions[token];
  if (!sess) {
    // Allow CLI tools like scripts/seed_admin.mjs edits to be noticed cleanly on miss if needed
    db = reloadDbFromDisk();
    sess = db.sessions[token];
    if (!sess) return null;
  }
  if (sess.expiresAt < Date.now()) {
    if (!sess.refreshExpiresAt || sess.refreshExpiresAt < Date.now()) {
      delete db.sessions[token];
      saveDb();
    }
    return null;
  }
  const user = db.users[sess.userId];
  if (!user) return null;
  const nowMs = Date.now();
  const prevActiveMs = sess.lastActiveAt ? Date.parse(sess.lastActiveAt) : 0;
  if (!prevActiveMs || nowMs - prevActiveMs > 60_000) {
    sess.lastActiveAt = new Date(nowMs).toISOString();
  }
  return { user, token };
}

function getAuthenticatedUser(req: Request): { user: ServerUser; token: string } | null {
  return getAuthenticatedUserFromIncoming(req);
}

function getAllowedCorsOrigins(): string[] {
  const defaults = [
    "https://localhost",
    "http://localhost",
    "http://localhost:3000",
    "http://localhost:5173",
    "capacitor://localhost",
    "https://mindora-w3jv.onrender.com",
    "https://mindora.dev",
    "https://www.mindora.dev",
  ];
  const extra = `${process.env.ALLOWED_ORIGINS || ""},${process.env.CORS_ALLOWED_ORIGINS || ""},${process.env.APP_BASE_URL || ""}`
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return Array.from(new Set([...defaults, ...extra]));
}

function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  const clean = origin.trim().replace(/\/+$/, "");
  if (getAllowedCorsOrigins().includes(clean)) return true;
  try {
    const parsed = new URL(clean);
    if (
      parsed.hostname.endsWith(".run.app") ||
      parsed.hostname.endsWith(".vercel.app") ||
      parsed.hostname.endsWith(".aistudio.google.com")
    ) {
      return parsed.protocol === "https:";
    }
  } catch {
    return false;
  }
  return false;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  // Basic Origin CSRF check for browser mutating requests (allow Capacitor & configured CORS origins)
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const origin = req.headers.origin;
    const host = req.headers.host;
    const forwardedHost = String(req.headers["x-forwarded-host"] || "")
      .split(",")[0]
      .trim();
    if (origin && (host || forwardedHost)) {
      try {
        const originHost = new URL(origin).host;
        const isSameHost = originHost === host || originHost === forwardedHost;
        const hasRequestedWith = Boolean(req.headers["x-requested-with"] || req.headers.authorization);
        if (!isSameHost && !(isOriginAllowed(origin) && hasRequestedWith)) {
          res.status(403).json({ error: "Cross-origin request rejected." });
          return;
        }
      } catch {
        res.status(403).json({ error: "Invalid origin header." });
        return;
      }
    }
  }
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  if (auth.user.suspended) {
    res.status(403).json({ error: "Your account has been suspended by an administrator." });
    return;
  }
  req.user = auth.user;
  req.sessionToken = auth.token;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user || !isAdminRole(req.user.role)) {
    res.status(403).json({ error: "Administrator access required." });
    return;
  }
  next();
}

function requireAdminPermission(permission: AdminPermission) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !isAdminRole(req.user.role)) {
      res.status(403).json({ error: "Administrator access required." });
      return;
    }
    if (!hasAdminPermission(req.user.role, permission)) {
      res.status(403).json({
        error: `Insufficient permissions (${permission} required).`,
        requiredPermission: permission,
      });
      return;
    }
    next();
  };
}

function inspectVerifiedApk(filePath: string): {
  valid: boolean;
  sizeBytes: number;
  hasManifest: boolean;
  hasDex: boolean;
  hasSignature: boolean;
} {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size < 65536) {
      return { valid: false, sizeBytes: stat.size, hasManifest: false, hasDex: false, hasSignature: false };
    }
    const buf = fs.readFileSync(filePath);
    const isZip = buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
    if (!isZip) {
      return { valid: false, sizeBytes: stat.size, hasManifest: false, hasDex: false, hasSignature: false };
    }
    const hasManifest = buf.includes(Buffer.from("AndroidManifest.xml", "latin1"));
    const hasDex = buf.includes(Buffer.from("classes.dex", "latin1"));
    const hasV2Sig = buf.includes(Buffer.from("APK Sig Block 42", "latin1"));
    const hasV1Sig =
      buf.includes(Buffer.from("META-INF/", "latin1")) &&
      (buf.includes(Buffer.from(".RSA", "latin1")) ||
        buf.includes(Buffer.from(".DSA", "latin1")) ||
        buf.includes(Buffer.from(".EC", "latin1")) ||
        buf.includes(Buffer.from(".SF", "latin1")));
    const hasSignature = hasV2Sig || hasV1Sig;
    return {
      valid: hasManifest && hasDex && hasSignature,
      sizeBytes: stat.size,
      hasManifest,
      hasDex,
      hasSignature,
    };
  } catch {
    return { valid: false, sizeBytes: 0, hasManifest: false, hasDex: false, hasSignature: false };
  }
}

function resolveVerifiedNativeApk(): { path: string; sizeBytes: number } | null {
  const candidates = [
    path.resolve(process.cwd(), "android/app/build/outputs/apk/release/app-release.apk"),
    path.resolve(process.cwd(), ".build-outputs/app-release.apk"),
    path.resolve(process.cwd(), "public/app-release.apk"),
    path.resolve(process.cwd(), "app-release.apk"),
    path.resolve(process.cwd(), "android/app/build/outputs/apk/debug/app-debug.apk"),
    path.resolve(process.cwd(), ".build-outputs/app-debug.apk"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const check = inspectVerifiedApk(candidate);
      if (check.valid) {
        return { path: candidate, sizeBytes: check.sizeBytes };
      }
    }
  }
  return null;
}

function normalizeMime(mime: string, filename: string): string {
  const clean = mime.trim().toLowerCase().split(";")[0];
  if (clean === "image/jpg") return "image/jpeg";
  if (clean && clean !== "application/octet-stream") return clean;
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".txt") return "text/plain";
  return clean;
}

function validateMagicBytes(mimeType: string, buf: Buffer): boolean {
  if (buf.length === 0) return false;
  if (mimeType === "image/png") {
    return buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === "application/pdf") {
    return buf.length >= 4 && buf.subarray(0, 4).toString("latin1") === "%PDF";
  }
  if (mimeType === "text/plain") {
    return !buf.subarray(0, 512).includes(0);
  }
  return false;
}

function saveValidatedUpload(params: {
  filename: string;
  mimeType: string;
  buffer: Buffer;
  allowedMimes: string[];
}): { url: string; fileSizeKb: number; storedName: string; mimeType: string } {
  const normMime = normalizeMime(params.mimeType, params.filename);
  if (!params.allowedMimes.includes(normMime)) {
    throw new Error(`Unsupported file format (${normMime || "unknown"}).`);
  }
  if (!validateMagicBytes(normMime, params.buffer)) {
    throw new Error("File signature does not match the declared file type.");
  }
  const extMap: Record<string, string> = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "application/pdf": ".pdf",
    "text/plain": ".txt",
  };
  const safeExt = extMap[normMime] || ".bin";
  const resolvedRoot = path.resolve(UPLOADS_DIR);
  fs.mkdirSync(resolvedRoot, { recursive: true });
  const storedName = `${crypto.randomUUID()}${safeExt}`;
  const targetPath = path.resolve(resolvedRoot, storedName);
  if (!targetPath.startsWith(resolvedRoot + path.sep)) {
    throw new Error("Invalid upload path.");
  }
  fs.writeFileSync(targetPath, params.buffer);
  void uploadToR2IfConfigured({
    key: `uploads/${storedName}`,
    buffer: params.buffer,
    contentType: normMime,
  });
  return {
    url: `/api/uploads/${storedName}`,
    fileSizeKb: Math.max(1, Math.round(params.buffer.length / 1024)),
    storedName,
    mimeType: normMime,
  };
}

async function extractUploadedFile(
  req: Request,
  options: { maxBytes: number; fieldNames: string[] }
): Promise<{
  fields: Record<string, string>;
  file: { filename: string; mimeType: string; buffer: Buffer } | null;
}> {
  const ct = String(req.headers["content-type"] || "").toLowerCase();
  if (ct.includes("multipart/form-data")) {
    const parsed = await parseMultipartRequest(req, options.maxBytes + 512 * 1024);
    const fileList = Object.values(parsed.files);
    const chosen =
      fileList.find((f) => options.fieldNames.includes(f.fieldName)) || fileList[0];
    if (!chosen) {
      return { fields: parsed.fields, file: null };
    }
    if (chosen.buffer.length > options.maxBytes) {
      throw new Error(`File exceeds maximum size of ${Math.round(options.maxBytes / (1024 * 1024))} MB.`);
    }
    return {
      fields: parsed.fields,
      file: {
        filename: chosen.filename,
        mimeType: chosen.mimeType,
        buffer: chosen.buffer,
      },
    };
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const fields: Record<string, string> = {};
  for (const [k, v] of Object.entries(body)) {
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      fields[k] = String(v);
    }
  }
  const rawData = typeof body.dataBase64 === "string" ? body.dataBase64.trim() : "";
  if (!rawData) {
    return { fields, file: null };
  }
  let mimeType = typeof body.mimeType === "string" ? body.mimeType : "";
  let base64Body = rawData;
  const prefix = /^data:([^;]+);base64,(.+)$/.exec(rawData);
  if (prefix) {
    mimeType = mimeType || prefix[1];
    base64Body = prefix[2];
  }
  const buffer = Buffer.from(base64Body, "base64");
  if (buffer.length > options.maxBytes) {
    throw new Error(`File exceeds maximum size of ${Math.round(options.maxBytes / (1024 * 1024))} MB.`);
  }
  return {
    fields,
    file: {
      filename: typeof body.filename === "string" && body.filename.trim() ? body.filename.trim() : "upload",
      mimeType,
      buffer,
    },
  };
}

function countPdfPages(buf: Buffer): number | undefined {
  const text = buf.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
  if (matches && matches.length > 0) return matches.length;
  return undefined;
}

function computeContributionCredits(
  mimeType: string,
  buf: Buffer
): { pageCount?: number; creditsPotential: number } {
  if (mimeType === "image/png" || mimeType === "image/jpeg") {
    return { pageCount: 1, creditsPotential: 2 };
  }
  if (mimeType === "application/pdf") {
    const pageCount = countPdfPages(buf);
    if (typeof pageCount === "number") {
      if (pageCount < 5) return { pageCount, creditsPotential: 3 };
      if (pageCount <= 20) return { pageCount, creditsPotential: 5 };
      return { pageCount, creditsPotential: 10 };
    }
    return { pageCount: undefined, creditsPotential: 5 };
  }
  const lines = buf.toString("utf8").split("\n").length;
  const estPages = Math.max(1, Math.ceil(lines / 45));
  return {
    pageCount: estPages,
    creditsPotential: estPages < 5 ? 3 : estPages <= 20 ? 5 : 10,
  };
}

function isoDateAdd(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function currentTimeHHMM(): string {
  return new Date().toISOString().slice(11, 16);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string): boolean {
  if (!phone.trim()) return true;
  return /^\+?[0-9\s\-()]{7,20}$/.test(phone.trim());
}

async function issueAndDispatchOtp(params: {
  userId: string;
  email: string;
  purpose: "verify_email" | "change_email" | "reset_password";
  language: AppLanguage;
}): Promise<{ cooldownRemainingSec: number; deliveredVia: string }> {
  const db = getDb();
  const key = `${params.purpose}:${params.email.toLowerCase()}`;
  const existing = await getOtpChallenge(key, db.otpChallenges);
  const now = Date.now();
  if (existing && now - existing.lastSentAt < OTP_COOLDOWN_MS) {
    const remaining = Math.ceil((OTP_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
    return { cooldownRemainingSec: remaining, deliveredVia: "cooldown" };
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString("hex");
  const record = {
    key,
    userId: params.userId,
    email: params.email.toLowerCase(),
    purpose: params.purpose,
    codeHash: hashOtp(code, salt),
    salt,
    expiresAt: now + OTP_TTL_MS,
    lastSentAt: now,
    attempts: 0,
  };
  await setOtpChallenge(key, record, OTP_TTL_SECONDS, db.otpChallenges);
  saveDb();

  const isFr = params.language === AppLanguage.FR;
  const isReset = params.purpose === "reset_password";
  const subject = isReset
    ? isFr
      ? "MINDORA — Réinitialisation de votre mot de passe"
      : "MINDORA — Reset your password"
    : isFr
      ? "MINDORA — Votre code de vérification"
      : "MINDORA — Your verification code";
  const text = isReset
    ? isFr
      ? `Bonjour,\n\nVotre code à 6 chiffres pour réinitialiser votre mot de passe MINDORA est : ${code}\nCe code expire dans 10 minutes.\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`
      : `Hello,\n\nYour 6-digit code to reset your MINDORA password is: ${code}\nThis code expires in 10 minutes.\n\nIf you did not request this, you can safely ignore this email.`
    : isFr
      ? `Bonjour,\n\nVotre code de vérification MINDORA à 6 chiffres est : ${code}\nCe code expire dans 10 minutes.\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`
      : `Hello,\n\nYour 6-digit MINDORA verification code is: ${code}\nThis code expires in 10 minutes.\n\nIf you did not request this, you can safely ignore this email.`;

  const res = await sendEmail({
    to: params.email,
    subject,
    text,
  });

  return { cooldownRemainingSec: 0, deliveredVia: res.deliveredVia };
}

function buildPublicSettings(userId?: string) {
  const db = getDb();
  const customSubjects = userId
    ? db.customSubjects.filter((s) => s.userId === userId).map(({ userId: _u, ...rest }) => rest)
    : [];
  const mergedSet = new Set<string>([
    ...OFFICIAL_SUBJECTS,
    ...customSubjects.map((s) => s.name),
  ]);
  return {
    countries: COUNTRIES_CATALOG,
    educationSystems: EDUCATION_SYSTEMS_CATALOG,
    educationLevels: EDUCATION_LEVELS_CATALOG,
    specialties: SPECIALTIES_CATALOG,
    officialSubjects: OFFICIAL_SUBJECTS,
    customSubjects,
    mergedSubjects: Array.from(mergedSet),
    studyGoals: STUDY_GOALS,
    aiStyles: AI_STYLES,
    subscriptionPlans: SUBSCRIPTION_PLANS_CATALOG,
    cameroonCities: CAMEROON_CITIES,
    betaFreeMode: Boolean(db.quotaConfig?.betaFreeMode ?? true),
    quotaConfig: db.quotaConfig,
  };
}

function buildWorkspacePayload(user: ServerUser) {
  evaluateScheduledNotificationsForUser(user.id);
  const db = getDb();
  const downloadedIds = new Set(db.downloadedPaperIds[user.id] || []);
  const pastPapersSource =
    Array.isArray(db.officialPastPapers) && db.officialPastPapers.length > 0
      ? db.officialPastPapers
      : OFFICIAL_PAST_PAPERS_CATALOG;
  const pastPapers = pastPapersSource.map((p) => ({
    ...p,
    isDownloaded: downloadedIds.has(p.id),
  }));
  const officialDecks = (db.officialDecks || []).filter((d) => d.isPublished);
  const officialMockExams = (db.officialMockExams || []).filter((e) => e.isPublished);
  const paymentTransactions = (db.paymentTransactions || [])
    .filter((t) => t.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const prefs = getUserNotificationPrefs(user.id);
  const visibleGroups = db.studyGroups
    .filter(
      (g) =>
        !g.deletedAt &&
        (g.visibility !== "private" || g.memberIds.includes(user.id) || isAdminRole(user.role))
    )
    .map((g) => toStudyGroupDto(g, user.id));

  const directConversations = db.directConversations
    .filter((c) => c.participantIds.includes(user.id))
    .map((c) => toDirectConversationDto(c, user.id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));

  const battles = db.battles
    .filter((b) => b.challengerId === user.id || b.opponentId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((b) => toBattleDto(b, user.id));

  return {
    user: sanitizeUser(user),
    progress: computeUserProgress(user.id),
    settings: buildPublicSettings(user.id),
    studyPlans: db.studyPlans.filter((p) => p.userId === user.id).map(({ userId: _u, ...p }) => p),
    decks: db.decks.filter((d) => d.userId === user.id).map(({ userId: _u, ...d }) => d),
    officialDecks,
    mockExams: db.mockExams.filter((e) => e.userId === user.id).map(({ userId: _u, ...e }) => e),
    officialMockExams,
    paymentTransactions,
    mistakes: sortMistakesList(
      (db.mistakes || [])
        .filter((m) => m.userId === user.id)
        .map(({ userId: _u, ...m }) => m)
    ),
    documents: db.documents.filter((d) => d.userId === user.id).map(({ userId: _u, ...d }) => d),
    conversations: db.conversations
      .filter((c) => c.userId === user.id)
      .map(({ userId: _u, ...c }) => ({
        ...c,
        lastMessagePreview:
          c.lastMessagePreview ||
          c.messages?.[c.messages.length - 1]?.content?.replace(/\s+/g, " ").trim().slice(0, 80) ||
          "",
      })),
    pastPapers,
    studyGroups: visibleGroups,
    directConversations,
    achievementsCatalog: ACHIEVEMENTS_CATALOG,
    userAchievements: db.userAchievements[user.id] || [],
    battles,
    friends: (Array.isArray(user.friendIds) ? user.friendIds : [])
      .map((fid) => db.users[fid])
      .filter((u): u is ServerUser => Boolean(u))
      .map(toFriendScoreSummary),
    notifications: db.notifications.filter((n) => n.userId === user.id).map(({ userId: _u, ...n }) => n),
    notificationPrefs: prefs,
    supportTickets: db.supportTickets.filter((t) => t.userId === user.id).map(({ userId: _u, ...t }) => t),
    supportContacts: db.supportContacts
      .filter((c) => c.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder),
    faqEntries: db.faqEntries
      .filter((f) => f.isPublished)
      .sort((a, b) => a.displayOrder - b.displayOrder),
    aboutMetadata: db.aboutMetadata,
    maintenance: {
      enabled: false,
      messageEn: "MINDORA is undergoing scheduled maintenance. Please check back shortly.",
      messageFr: "MINDORA est en maintenance planifiée. Merci de réessayer dans quelques instants.",
    },
  };
}

interface WsClientMeta {
  ws: WebSocket;
  userId: string;
  userName: string;
  room: string;
}

const wsRooms = new Map<string, Set<WsClientMeta>>();
const userPresenceSockets = new Map<string, Set<WebSocket>>();
const userHeartbeatMs = new Map<string, number>();
const HEARTBEAT_ONLINE_WINDOW_MS = 90_000;
const ALLOWED_REACTION_EMOJIS = new Set<string>(CHAT_REACTION_EMOJIS);

function isUserOnline(userId: string): boolean {
  const sockets = userPresenceSockets.get(userId);
  if (sockets && sockets.size > 0) return true;
  const lastHb = userHeartbeatMs.get(userId) || 0;
  return Date.now() - lastHb < HEARTBEAT_ONLINE_WINDOW_MS;
}

registerPresenceChecker(isUserOnline);

function touchUserPresence(userId: string, persist = false): string {
  const nowIso = new Date().toISOString();
  userHeartbeatMs.set(userId, Date.now());
  try {
    const db = getDb();
    const u = db.users[userId];
    if (u) {
      u.lastSeenAt = nowIso;
      if (persist) saveDb();
    }
  } catch {
    // Non-fatal
  }
  return nowIso;
}

function broadcastPresenceAcrossRooms(userId: string, isOnline: boolean, lastSeenAt: string): void {
  const serialized = JSON.stringify({
    event: "presence:update",
    payload: { userId, isOnline, lastSeenAt },
  });
  for (const clients of wsRooms.values()) {
    for (const c of clients) {
      if (c.ws.readyState === WebSocket.OPEN) {
        c.ws.send(serialized);
      }
    }
  }
}

function toggleReactionList(
  existing: MessageReactionEntry[] | undefined,
  emoji: string,
  userId: string,
  userName: string
): MessageReactionEntry[] {
  const list = Array.isArray(existing) ? [...existing] : [];
  const idx = list.findIndex((r) => r.emoji === emoji && r.userId === userId);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push({ emoji, userId, userName: stripHtmlBrackets(userName) });
  }
  return list;
}

function broadcastRoom(
  room: string,
  event: string,
  payload: unknown,
  excludeUserId?: string
): void {
  const clients = wsRooms.get(room);
  if (!clients || clients.size === 0) return;
  const serialized = JSON.stringify({ event, payload });
  for (const client of clients) {
    if (excludeUserId && client.userId === excludeUserId) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}

async function generateBattleQuestions(
  subject: string,
  level: string,
  lang: AppLanguage,
  questionCount: number = 10
): Promise<StoredBattleQuestion[]> {
  const safeCount = questionCount === 5 || questionCount === 15 ? questionCount : 10;
  try {
    const ai = getAiClient();
    const langLabel = lang === AppLanguage.FR ? "French" : "English";
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Generate ${safeCount} fast-paced quiz battle MCQ questions in ${langLabel} for level "${level}" on subject "${subject}". Each question must have 4 short distinct options, 1 exact correctAnswer matching one option verbatim, a concise 1-sentence explanation, and a topic label.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              prompt: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswer: { type: Type.STRING },
              explanation: { type: Type.STRING },
              topic: { type: Type.STRING },
            },
            required: ["prompt", "options", "correctAnswer", "explanation", "topic"],
          },
        },
      },
    });
    const parsed = JSON.parse((response.text || "[]").trim()) as Array<{
      prompt: string;
      options: string[];
      correctAnswer: string;
      explanation: string;
      topic: string;
    }>;
    if (Array.isArray(parsed) && parsed.length >= safeCount) {
      return parsed.slice(0, safeCount).map((q) => ({
        id: `bq-${crypto.randomUUID().slice(0, 8)}`,
        prompt: q.prompt,
        options: q.options.slice(0, 4),
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        topic: q.topic || subject,
        marks: 10,
      }));
    }
  } catch {
    // Fallback to deterministic curriculum bank when Gemini key is unavailable
  }
  return buildFallbackBattleQuestions(subject, safeCount).map((q) => ({
    id: `bq-${crypto.randomUUID().slice(0, 8)}`,
    prompt: q.prompt,
    options: q.options,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    topic: q.topic,
    marks: 10,
  }));
}

async function startServer() {
  initSentry();
  await hydrateDbFromPostgres();
  await initRedis();
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  const httpServer = http.createServer(app);

  const corsMiddleware = cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    maxAge: 86400,
  });
  app.use(corsMiddleware);
  app.options("*", corsMiddleware);

  app.use(express.json({ limit: "14mb" }));
  registerAdminActivityListener((ev) => broadcastRoom("admin:feed", "activity:created", ev));

  // OWASP A05 Security Headers (iframe-compatible CSP for AI Studio workspace)
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "geolocation=(), camera=(self), microphone=(self)");
    res.setHeader(
      "Content-Security-Policy",
      "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com; object-src 'none'; base-uri 'self'"
    );
    if (req.path.startsWith("/api/")) {
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("Cache-Control", "no-store");
    }
    next();
  });

  const buildHealthPayload = () => ({
    status: "ok",
    service: "mindora-api",
    sentryEnabled: isSentryEnabled(),
    uptimeSeconds: Math.round(process.uptime()),
    ...getStorageStatusSummary(),
    fcmV1Enabled: isFcmV1Configured(),
    model: MODEL_NAME,
  });

  const buildReadyPayload = () => {
    const db = getDb();
    return {
      status: "ready",
      service: "mindora-api",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      usersLoaded: Object.keys(db.users).length,
      sentryEnabled: isSentryEnabled(),
      ...getStorageStatusSummary(),
      fcmV1Enabled: isFcmV1Configured(),
      model: MODEL_NAME,
    };
  };

  const registerHealthEndpoint = (
    routePath: string,
    payloadFactory: () => Record<string, unknown>
  ) => {
    app
      .route(routePath)
      .get((_req: Request, res: Response) => {
        res.setHeader("Allow", "GET, HEAD");
        res.status(200).json(payloadFactory());
      })
      .head((_req: Request, res: Response) => {
        payloadFactory();
        res.setHeader("Allow", "GET, HEAD");
        res.status(200).type("application/json; charset=utf-8").end();
      })
      .all((_req: Request, res: Response) => {
        res.setHeader("Allow", "GET, HEAD");
        res.status(405).json({ error: "Method Not Allowed", allow: ["GET", "HEAD"] });
      });
  };

  registerHealthEndpoint("/api/health", buildHealthPayload);
  registerHealthEndpoint("/api/v1/health", buildHealthPayload);
  registerHealthEndpoint("/api/v1/health/ready", buildReadyPayload);

  // X1: Closed-list User Analytics Events Persistence
  app.post("/api/analytics/events", (req: Request, res: Response) => {
    const auth = getAuthenticatedUser(req);
    const body = (req.body || {}) as {
      event?: unknown;
      properties?: Record<string, unknown>;
      sessionId?: unknown;
      anonymousId?: unknown;
    };
    if (!isValidAnalyticsEventName(body.event)) {
      res.status(400).json({ error: "Unknown or disallowed analytics event name." });
      return;
    }
    const record = recordAnalyticsEvent({
      event: body.event,
      userId: auth?.user.id || null,
      userName: auth?.user.name,
      sessionId: typeof body.sessionId === "string" ? body.sessionId : undefined,
      anonymousId: typeof body.anonymousId === "string" ? body.anonymousId : undefined,
      source: "client",
      properties: body.properties,
    });
    saveDb();
    res.status(201).json({ ok: true, event: record });
  });

  // Public Settings & Education Levels (P4 + P5)
  app.get("/api/settings/public", (req: Request, res: Response) => {
    const auth = getAuthenticatedUser(req);
    res.json(buildPublicSettings(auth?.user.id));
  });

  // Public Shared AI Conversation View (P7 + Q5)
  app.get("/api/ai/shared/:shareId", (req: Request, res: Response) => {
    const db = getDb();
    const snapshot = db.sharedChats[req.params.shareId];
    if (!snapshot) {
      res.status(404).json({ error: "Shared conversation not found." });
      return;
    }
    const { ownerId: _o, ...publicSnapshot } = snapshot;
    res.json({ snapshot: publicSnapshot });
  });

  function sendBufferWithRange(
    req: Request,
    res: Response,
    buffer: Buffer,
    contentType: string
  ): void {
    const total = buffer.length;
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Type", contentType);
    const rangeHeader = req.headers.range;
    if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
      const [startStr, endStr] = rangeHeader.replace(/^bytes=/, "").split("-");
      let start = startStr ? Number(startStr) : 0;
      let end = endStr ? Number(endStr) : total - 1;
      if (!startStr && endStr) {
        start = Math.max(0, total - Number(endStr));
        end = total - 1;
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start >= total || end < start) {
        res.status(416).setHeader("Content-Range", `bytes */${total}`).end();
        return;
      }
      end = Math.min(end, total - 1);
      const chunk = buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
      res.setHeader("Content-Length", String(chunk.length));
      res.send(chunk);
      return;
    }
    res.setHeader("Content-Length", String(total));
    res.send(buffer);
  }

  function guessUploadContentType(safeName: string): string {
    const ext = path.extname(safeName).toLowerCase();
    if (ext === ".pdf") return "application/pdf";
    if (ext === ".png") return "image/png";
    if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
    if (ext === ".webp") return "image/webp";
    if (ext === ".txt") return "text/plain; charset=utf-8";
    if (ext === ".webm") return "audio/webm";
    if (ext === ".mp3") return "audio/mpeg";
    return "application/octet-stream";
  }

  // Media Uploads Serve (Q3/Q4/R1/R3 + R2 fallback + HTTP Range Resume)
  app.get("/api/uploads/:filename", async (req: Request, res: Response) => {
    const safeName = path.basename(req.params.filename || "");
    if (!/^[a-zA-Z0-9._-]+$/.test(safeName)) {
      res.status(400).json({ error: "Invalid filename." });
      return;
    }
    const resolvedRoot = path.resolve(UPLOADS_DIR);
    const filePath = path.resolve(resolvedRoot, safeName);
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (filePath.startsWith(resolvedRoot + path.sep) && fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      sendBufferWithRange(req, res, buf, guessUploadContentType(safeName));
      return;
    }
    const r2Obj = await fetchFromR2IfConfigured(`uploads/${safeName}`);
    if (r2Obj) {
      sendBufferWithRange(
        req,
        res,
        r2Obj.buffer,
        r2Obj.contentType || guessUploadContentType(safeName)
      );
      return;
    }
    res.status(404).json({ error: "Media file not found." });
  });

  app.post("/api/media/upload", requireAuth, async (req: AuthedRequest, res: Response) => {
    const { filename = "attachment", mimeType = "", dataBase64 = "" } = (req.body || {}) as {
      filename?: string;
      mimeType?: string;
      dataBase64?: string;
    };

    let cleanMime = mimeType.trim().toLowerCase();
    let base64Body = dataBase64.trim();
    const dataPrefix = /^data:([^;]+);base64,(.+)$/.exec(base64Body);
    if (dataPrefix) {
      cleanMime = cleanMime || dataPrefix[1].toLowerCase();
      base64Body = dataPrefix[2];
    }

    const allowed =
      cleanMime.startsWith("image/") ||
      cleanMime.startsWith("audio/") ||
      cleanMime === "application/pdf" ||
      cleanMime === "text/plain";
    if (!allowed) {
      res.status(400).json({ error: "Unsupported media type. Use image, audio, or PDF/text." });
      return;
    }

    const buf = Buffer.from(base64Body, "base64");
    if (buf.length === 0 || buf.length > MAX_MEDIA_BYTES) {
      res.status(400).json({ error: "File must be non-empty and under 8 MB." });
      return;
    }

    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const rawExt = path.extname(filename).replace(/[^a-zA-Z0-9.]/g, "").slice(0, 10);
    const fallbackExt = cleanMime.startsWith("image/")
      ? `.${cleanMime.split("/")[1]?.split("+")[0] || "png"}`
      : cleanMime.startsWith("audio/")
        ? `.${cleanMime.split("/")[1]?.split(";")[0] || "webm"}`
        : cleanMime === "application/pdf"
          ? ".pdf"
          : ".txt";
    const storedName = `${crypto.randomUUID()}${rawExt || fallbackExt}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, storedName), buf);
    await uploadToR2IfConfigured({
      key: `uploads/${storedName}`,
      buffer: buf,
      contentType: cleanMime,
    });

    res.status(201).json({
      url: `/api/uploads/${storedName}`,
      mediaName: filename.slice(0, 120),
      mediaMime: cleanMime,
      sizeBytes: buf.length,
    });
  });

  // --- Auth & OTP Endpoints (P2) ---
  app.post("/api/auth/register", rateLimitRegister, async (req: Request, res: Response) => {
    const { name = "", email = "", phone = "", password = "", language = "EN" } = (req.body || {}) as {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
      language?: "EN" | "FR";
    };
    const cleanEmail = email.trim().toLowerCase();
    const reqLang = language === "FR" ? AppLanguage.FR : AppLanguage.EN;
    if (/[<>]/.test(name)) {
      res.status(400).json({ error: "Name cannot contain HTML characters (< or >)." });
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: "Please provide a valid email address." });
      return;
    }
    const pwdErr = getPasswordPolicyError(password, reqLang);
    if (pwdErr) {
      res.status(400).json({ error: pwdErr });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: "Invalid phone number format." });
      return;
    }

    const db = getDb();
    const existing = Object.values(db.users).find((u) => u.email === cleanEmail);
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const user = createNewUserRecord({ name: stripHtmlBrackets(name), email: cleanEmail, phone, password });
    user.language = reqLang;
    db.users[user.id] = user;
    pushAdminActivityEvent({
      type: "auth_register",
      actorId: user.id,
      actorName: user.name,
      summary: `${user.name} registered a new account`,
      summaryFr: `${user.name} a créé un nouveau compte`,
    });
    logAuditEvent(req, {
      event: "REGISTER_SUCCESS",
      category: "auth",
      actor: user,
      details: `language=${user.language}`,
    });
    saveDb();

    try {
      await issueAndDispatchOtp({
        userId: user.id,
        email: user.email,
        purpose: "verify_email",
        language: user.language,
      });
      res.status(201).json({
        status: "verification_sent",
        email: user.email,
        cooldownSeconds: 60,
        message: "Verification code dispatched to your email.",
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to dispatch verification email.",
      });
    }
  });

  app.post("/api/auth/send-otp", rateLimitOtpSend, async (req: Request, res: Response) => {
    const { email = "", language = "EN" } = (req.body || {}) as {
      email?: string;
      language?: "EN" | "FR";
    };
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: "Valid email address is required." });
      return;
    }
    const db = getDb();
    const user = Object.values(db.users).find((u) => u.email === cleanEmail);
    if (!user) {
      res.status(404).json({ error: "No account found for this email address." });
      return;
    }

    try {
      const dispatch = await issueAndDispatchOtp({
        userId: user.id,
        email: user.email,
        purpose: "verify_email",
        language: language === "FR" ? AppLanguage.FR : user.language,
      });
      if (dispatch.cooldownRemainingSec > 0) {
        res.status(429).json({
          error: `Please wait ${dispatch.cooldownRemainingSec}s before requesting another code.`,
          cooldownSeconds: dispatch.cooldownRemainingSec,
        });
        return;
      }
      res.json({
        status: "verification_sent",
        email: user.email,
        cooldownSeconds: 60,
        message: "Verification code sent to your email.",
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to send verification email.",
      });
    }
  });

  app.post("/api/auth/verify-otp", rateLimitOtpVerify, async (req: Request, res: Response) => {
    const { email = "", code = "" } = (req.body || {}) as { email?: string; code?: string };
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();
    if (!isValidEmail(cleanEmail) || !/^\d{6}$/.test(cleanCode)) {
      res.status(400).json({ error: "Valid email and 6-digit code are required." });
      return;
    }

    const db = getDb();
    const key = `verify_email:${cleanEmail}`;
    const challenge = await getOtpChallenge(key, db.otpChallenges);
    if (!challenge) {
      res.status(401).json({ error: "Invalid or expired verification code." });
      return;
    }
    if (challenge.expiresAt < Date.now()) {
      await deleteOtpChallenge(key, db.otpChallenges);
      saveDb();
      res.status(401).json({ error: "Verification code has expired. Please request a new one." });
      return;
    }
    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      await deleteOtpChallenge(key, db.otpChallenges);
      saveDb();
      res.status(401).json({ error: "Too many invalid attempts. Please request a new code." });
      return;
    }

    const ok = verifyOtpHash(cleanCode, challenge.salt, challenge.codeHash);
    if (!ok) {
      challenge.attempts += 1;
      await setOtpChallenge(key, challenge, OTP_TTL_SECONDS, db.otpChallenges);
      saveDb();
      res.status(401).json({ error: "Incorrect verification code." });
      return;
    }

    const user = db.users[challenge.userId];
    if (!user) {
      res.status(404).json({ error: "Account not found." });
      return;
    }

    user.emailVerified = true;
    await deleteOtpChallenge(key, db.otpChallenges);
    logAuditEvent(req, {
      event: "EMAIL_VERIFIED",
      category: "auth",
      actor: user,
    });
    saveDb();

    const session = createSessionForUser(user.id, {
      ip: getClientIp(req),
      userAgent: getClientUa(req),
    });
    setSessionCookie(req, res, session.token);

    res.json({
      verified: true,
      token: session.token,
      accessToken: session.token,
      refreshToken: session.refreshToken,
      workspace: buildWorkspacePayload(user),
    });
  });

  app.post("/api/auth/forgot-password", rateLimitForgotPassword, async (req: Request, res: Response) => {
    const { email = "", language = "EN" } = (req.body || {}) as {
      email?: string;
      language?: "EN" | "FR";
    };
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: "Please provide a valid email address." });
      return;
    }
    const db = getDb();
    const user = Object.values(db.users).find((u) => u.email === cleanEmail);
    if (!user) {
      res.json({
        status: "reset_sent_if_exists",
        email: cleanEmail,
        cooldownSeconds: 60,
        message: "If an account exists for this email, a 6-digit reset code has been sent.",
      });
      return;
    }
    try {
      const dispatch = await issueAndDispatchOtp({
        userId: user.id,
        email: user.email,
        purpose: "reset_password",
        language: language === "FR" ? AppLanguage.FR : user.language,
      });
      if (dispatch.cooldownRemainingSec > 0) {
        res.status(429).json({
          error: `Please wait ${dispatch.cooldownRemainingSec}s before requesting another reset code.`,
          cooldownSeconds: dispatch.cooldownRemainingSec,
        });
        return;
      }
      res.json({
        status: "reset_sent",
        email: user.email,
        cooldownSeconds: 60,
        message: "Password reset code dispatched to your email.",
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to dispatch reset code.",
      });
    }
  });

  app.post("/api/auth/reset-password", rateLimitResetPassword, async (req: Request, res: Response) => {
    const { email = "", code = "", newPassword = "" } = (req.body || {}) as {
      email?: string;
      code?: string;
      newPassword?: string;
    };
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();
    if (!isValidEmail(cleanEmail) || !/^\d{6}$/.test(cleanCode)) {
      res.status(400).json({ error: "Valid email and 6-digit reset code are required." });
      return;
    }
    const db = getDb();
    const targetCandidate = Object.values(db.users).find((u) => u.email === cleanEmail);
    const pwdErr = getPasswordPolicyError(String(newPassword), targetCandidate?.language || AppLanguage.EN);
    if (pwdErr) {
      res.status(400).json({ error: pwdErr });
      return;
    }
    const key = `reset_password:${cleanEmail}`;
    const challenge = await getOtpChallenge(key, db.otpChallenges);
    if (!challenge) {
      res.status(401).json({ error: "Invalid or expired password reset code." });
      return;
    }
    if (challenge.expiresAt < Date.now()) {
      await deleteOtpChallenge(key, db.otpChallenges);
      saveDb();
      res.status(401).json({ error: "Reset code has expired. Please request a new one." });
      return;
    }
    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      await deleteOtpChallenge(key, db.otpChallenges);
      saveDb();
      res.status(401).json({ error: "Too many invalid attempts. Please request a new code." });
      return;
    }
    if (!verifyOtpHash(cleanCode, challenge.salt, challenge.codeHash)) {
      challenge.attempts += 1;
      await setOtpChallenge(key, challenge, OTP_TTL_SECONDS, db.otpChallenges);
      saveDb();
      res.status(401).json({ error: "Incorrect reset code." });
      return;
    }
    const user = db.users[challenge.userId];
    if (!user) {
      res.status(404).json({ error: "Account not found." });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    user.emailVerified = true;
    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
    await deleteOtpChallenge(key, db.otpChallenges);
    // Revoke existing sessions on password reset
    for (const [tok, sess] of Object.entries(db.sessions)) {
      if (sess.userId === user.id) delete db.sessions[tok];
    }
    logAuditEvent(req, {
      event: "PASSWORD_RESET",
      category: "auth",
      actor: user,
      details: "Password reset completed via 6-digit OTP; all sessions revoked",
    });
    saveDb();
    res.json({ ok: true, message: "Password updated successfully." });
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    const { email = "", password = "", totpCode = "" } = (req.body || {}) as {
      email?: string;
      password?: string;
      totpCode?: string;
    };
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail) || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }

    const clientIp = getClientIp(req);
    const rateKey = `${clientIp}:${cleanEmail}`;
    const now = Date.now();
    let db = getDb();
    let user = Object.values(db.users).find((u) => u.email === cleanEmail);
    if (!user) {
      db = reloadDbFromDisk();
      user = Object.values(db.users).find((u) => u.email === cleanEmail);
    }

    const attemptEntry = loginAttemptsMap.get(rateKey);
    const ipLockedUntil =
      attemptEntry && attemptEntry.resetAt > now && attemptEntry.count >= LOGIN_RATE_LIMIT_MAX_ATTEMPTS
        ? attemptEntry.resetAt
        : 0;
    const userLockedUntil =
      user && user.lockedUntil && user.lockedUntil > now ? user.lockedUntil : 0;
    const activeLockUntil = Math.max(ipLockedUntil, userLockedUntil);

    if (activeLockUntil > now) {
      const retrySec = Math.max(1, Math.ceil((activeLockUntil - now) / 1000));
      logAuditEvent(req, {
        event: "LOGIN_RATE_LIMITED",
        category: "auth",
        actor: user || null,
        actorEmail: cleanEmail,
        details: `Account/IP locked after failed attempts (retry in ${retrySec}s)`,
      });
      saveDb();
      res.setHeader("Retry-After", String(retrySec));
      res.status(429).json({
        error: `Too many failed login attempts. Account temporarily locked — retry in ${Math.ceil(retrySec / 60)} min.`,
        retryAfterSeconds: retrySec,
        lockedUntil: new Date(activeLockUntil).toISOString(),
      });
      return;
    }

    const recordFailedAttempt = (reason: string): number => {
      const current = loginAttemptsMap.get(rateKey);
      let nextCount = 1;
      if (!current || current.resetAt <= now) {
        loginAttemptsMap.set(rateKey, { count: 1, resetAt: now + LOGIN_RATE_LIMIT_WINDOW_MS });
      } else {
        current.count += 1;
        nextCount = current.count;
        loginAttemptsMap.set(rateKey, current);
      }
      if (user) {
        if (user.lockedUntil && user.lockedUntil <= now) {
          user.failedLoginAttempts = 0;
          user.lockedUntil = undefined;
        }
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= LOGIN_RATE_LIMIT_MAX_ATTEMPTS) {
          user.lockedUntil = now + LOGIN_RATE_LIMIT_WINDOW_MS;
          logAuditEvent(req, {
            event: "ACCOUNT_LOCKED",
            category: "auth",
            actor: user,
            details: `Locked for 15 minutes after ${user.failedLoginAttempts} failed attempts`,
          });
        }
      }
      logAuditEvent(req, {
        event: "LOGIN_FAILED",
        category: "auth",
        actor: user || null,
        actorEmail: cleanEmail,
        details: `${reason} (attempt ${nextCount}/${LOGIN_RATE_LIMIT_MAX_ATTEMPTS})`,
      });
      saveDb();
      return Math.max(0, LOGIN_RATE_LIMIT_MAX_ATTEMPTS - nextCount);
    };

    if (!user || !verifyPassword(password, user.passwordHash)) {
      const remaining = recordFailedAttempt("Invalid email or password");
      res.status(401).json({
        error:
          remaining === 0
            ? "Invalid email or password. Maximum attempts reached — next attempt is locked for 15 minutes."
            : `Invalid email or password. ${remaining} attempt(s) remaining before 15-minute lockout.`,
        attemptsRemaining: remaining,
      });
      return;
    }
    if (user.suspended) {
      res.status(403).json({ error: "Your account has been suspended by an administrator." });
      return;
    }

    if (!user.emailVerified) {
      try {
        await issueAndDispatchOtp({
          userId: user.id,
          email: user.email,
          purpose: "verify_email",
          language: user.language,
        });
      } catch {
        // Ignore resend cooldown error if code was sent recently
      }
      res.status(403).json({
        error: "Please verify your email address before signing in.",
        needsVerification: true,
        email: user.email,
      });
      return;
    }

    if (user.totpEnabled && user.totpSecret) {
      const cleanTotp = String(totpCode || "").trim();
      if (!cleanTotp) {
        res.status(403).json({
          error: "Two-factor authentication code is required.",
          needsTotp: true,
          email: user.email,
        });
        return;
      }
      if (!verifyTotpCode(user.totpSecret, cleanTotp)) {
        const remaining = recordFailedAttempt("Invalid 2FA TOTP code");
        res.status(401).json({
          error: "Invalid 6-digit authenticator code.",
          needsTotp: true,
          email: user.email,
          attemptsRemaining: remaining,
        });
        return;
      }
    }

    loginAttemptsMap.delete(rateKey);
    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
    user.lastActivityAt = new Date().toISOString();
    pushAdminActivityEvent({
      type: "auth_login",
      actorId: user.id,
      actorName: user.name,
      summary: `${user.name} signed in`,
      summaryFr: `${user.name} s'est connecté`,
    });
    logAuditEvent(req, {
      event: "LOGIN_SUCCESS",
      category: "auth",
      actor: user,
      details: `role=${user.role}`,
    });
    const session = createSessionForUser(user.id, {
      ip: clientIp,
      userAgent: getClientUa(req),
    });
    setSessionCookie(req, res, session.token);
    res.json({
      token: session.token,
      accessToken: session.token,
      refreshToken: session.refreshToken,
      workspace: buildWorkspacePayload(user),
    });
  });

  app.post("/api/auth/refresh", (req: Request, res: Response) => {
    const body = (req.body || {}) as { refreshToken?: string };
    const providedRefresh = String(body.refreshToken || "").trim();
    const cookies = parseCookiesFromHeader(req.headers.cookie);
    const cookieSid = cookies[SESSION_COOKIE] || "";
    const db = getDb();

    let foundEntry: [string, (typeof db.sessions)[string]] | undefined;
    if (providedRefresh) {
      foundEntry = Object.entries(db.sessions).find(
        ([, s]) => Boolean(s.refreshToken) && s.refreshToken === providedRefresh
      );
    } else if (cookieSid && db.sessions[cookieSid]) {
      foundEntry = [cookieSid, db.sessions[cookieSid]];
    }

    if (!foundEntry) {
      res.status(401).json({ error: "Invalid or expired refresh token." });
      return;
    }

    const [oldToken, oldSess] = foundEntry;
    const refreshDeadline = oldSess.refreshExpiresAt ?? oldSess.expiresAt;
    if (refreshDeadline < Date.now()) {
      delete db.sessions[oldToken];
      saveDb();
      clearSessionCookie(req, res);
      res.status(401).json({ error: "Refresh token has expired." });
      return;
    }

    const user = db.users[oldSess.userId];
    if (!user) {
      delete db.sessions[oldToken];
      saveDb();
      res.status(401).json({ error: "Account no longer exists." });
      return;
    }

    delete db.sessions[oldToken];
    const nextSession = createSessionForUser(user.id, {
      ip: getClientIp(req),
      userAgent: getClientUa(req),
    });
    setSessionCookie(req, res, nextSession.token);
    res.json({
      token: nextSession.token,
      accessToken: nextSession.token,
      refreshToken: nextSession.refreshToken,
      user: sanitizeUser(user),
    });
  });

  app.post("/api/auth/2fa/enable", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { code = "", rotate = false } = (req.body || {}) as {
      code?: string;
      rotate?: boolean;
    };

    if (!user.totpSecret || rotate) {
      user.totpSecret = generateBase32Secret();
      if (rotate) {
        user.totpEnabled = false;
      }
      saveDb();
    }

    const otpauthUrl = buildOtpAuthUri({
      secret: user.totpSecret,
      email: user.email,
      issuer: "MINDORA",
    });

    const cleanCode = String(code || "").trim();
    if (!cleanCode) {
      res.json({
        totpEnabled: Boolean(user.totpEnabled),
        secret: user.totpSecret,
        otpauthUrl,
      });
      return;
    }

    if (!verifyTotpCode(user.totpSecret, cleanCode)) {
      res.status(400).json({ error: "Invalid 6-digit authenticator code. Check device clock and retry." });
      return;
    }

    user.totpEnabled = true;
    logAuditEvent(req, { event: "TWO_FA_ENABLED", category: "auth", actor: user });
    saveDb();
    res.json({
      totpEnabled: true,
      secret: user.totpSecret,
      otpauthUrl,
      user: sanitizeUser(user),
    });
  });

  app.post("/api/auth/2fa/disable", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { password = "", code = "" } = (req.body || {}) as {
      password?: string;
      code?: string;
    };
    const validPass = Boolean(password) && verifyPassword(password, user.passwordHash);
    const validTotp = Boolean(user.totpSecret) && Boolean(code) && verifyTotpCode(user.totpSecret!, code);
    if (!validPass && !validTotp) {
      res.status(401).json({ error: "Current password or valid 2FA code is required to disable 2FA." });
      return;
    }
    user.totpEnabled = false;
    logAuditEvent(req, { event: "TWO_FA_DISABLED", category: "auth", actor: user });
    saveDb();
    res.json({ totpEnabled: false, user: sanitizeUser(user) });
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    const auth = getAuthenticatedUser(req);
    const db = getDb();
    let changed = false;
    if (auth) {
      delete db.sessions[auth.token];
      logAuditEvent(req, { event: "LOGOUT", category: "session", actor: auth.user });
      changed = true;
    }
    const refreshTok = String((req.body as { refreshToken?: string } | undefined)?.refreshToken || "").trim();
    if (refreshTok) {
      for (const [tok, s] of Object.entries(db.sessions)) {
        if (s.refreshToken === refreshTok) {
          delete db.sessions[tok];
          changed = true;
        }
      }
    }
    if (changed) saveDb();
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get("/api/auth/me", requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: sanitizeUser(req.user!) });
  });

  // --- Full Workspace & Progress & Credits (P3) ---
  app.get("/api/workspace", requireAuth, (req: AuthedRequest, res: Response) => {
    res.json(buildWorkspacePayload(req.user!));
  });

  app.get("/api/credits/balance", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    res.json({
      credits: user.credits,
      subscriptionTier: user.subscriptionTier,
      subscriptionExpiresAt: user.subscriptionExpiresAt || null,
    });
  });

  app.get("/api/progress/me", requireAuth, (req: AuthedRequest, res: Response) => {
    res.json(computeUserProgress(req.user!.id));
  });

  // --- Profile Update & Email Change OTP (P6) ---
  app.patch("/api/users/me", requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const patch = (req.body || {}) as Partial<UserProfile> & { email?: string };

    if (typeof patch.name === "string") {
      if (/[<>]/.test(patch.name)) {
        res.status(400).json({ error: "Full name cannot contain HTML characters (< or >)." });
        return;
      }
      const trimmed = patch.name.trim();
      if (!trimmed) {
        res.status(400).json({ error: "Full name cannot be empty." });
        return;
      }
      user.name = trimmed.slice(0, 80);
    }
    if (typeof patch.phone === "string") {
      if (!isValidPhone(patch.phone)) {
        res.status(400).json({ error: "Invalid phone number format." });
        return;
      }
      user.phone = patch.phone.trim();
    }
    if (typeof patch.bio === "string") {
      if (/[<>]/.test(patch.bio)) {
        res.status(400).json({ error: "Bio cannot contain HTML characters (< or >)." });
        return;
      }
      if (patch.bio.length > 200) {
        res.status(400).json({ error: "Bio cannot exceed 200 characters." });
        return;
      }
      user.bio = patch.bio.trim();
    }
    if (typeof patch.dateOfBirth === "string") user.dateOfBirth = patch.dateOfBirth.trim();
    if (typeof patch.city === "string") {
      if (/[<>]/.test(patch.city)) {
        res.status(400).json({ error: "City cannot contain HTML characters (< or >)." });
        return;
      }
      user.city = patch.city.trim().slice(0, 100);
    }
    if (typeof patch.country === "string" && patch.country.trim()) user.country = patch.country.trim().slice(0, 100);
    if (typeof patch.school === "string") {
      if (/[<>]/.test(patch.school)) {
        res.status(400).json({ error: "School cannot contain HTML characters (< or >)." });
        return;
      }
      user.school = patch.school.trim().slice(0, 200);
    }
    if (typeof patch.fieldOfStudy === "string") {
      if (/[<>]/.test(patch.fieldOfStudy)) {
        res.status(400).json({ error: "Field of study cannot contain HTML characters (< or >)." });
        return;
      }
      user.fieldOfStudy = patch.fieldOfStudy.trim().slice(0, 200);
    }
    if (typeof patch.publicProfile === "boolean") user.publicProfile = patch.publicProfile;
    if (typeof patch.educationSystem === "string" && patch.educationSystem.trim()) {
      user.educationSystem = patch.educationSystem.trim();
    }
    if (typeof patch.level === "string" && patch.level.trim()) user.level = patch.level.trim();
    if (typeof patch.specialty === "string") user.specialty = patch.specialty.trim();
    if (Array.isArray(patch.subjects)) {
      user.subjects = Array.from(
        new Set<string>(patch.subjects.map((s: unknown) => String(s).trim()).filter(Boolean))
      ).slice(0, 24);
    }
    if (typeof patch.studyGoal === "string") user.studyGoal = patch.studyGoal;
    if (typeof patch.targetExamDate === "string") user.targetExamDate = patch.targetExamDate;
    if (typeof patch.aiStyle === "string" && patch.aiStyle.trim()) user.aiStyle = patch.aiStyle;
    if (patch.language === AppLanguage.EN || patch.language === AppLanguage.FR) {
      user.language = patch.language;
    }
    if (patch.theme === AppTheme.SYSTEM || patch.theme === AppTheme.LIGHT || patch.theme === AppTheme.DARK) {
      user.theme = patch.theme;
    }
    if (patch.preferences && typeof patch.preferences === "object") {
      user.preferences = {
        dailyHours: Math.max(0.5, Math.min(12, Number(patch.preferences.dailyHours || user.preferences.dailyHours))),
        preferredSlot: patch.preferences.preferredSlot || user.preferences.preferredSlot,
        remindersEnabled: Boolean(patch.preferences.remindersEnabled),
      };
    }
    if (typeof patch.avatarUrl === "string") {
      if (patch.avatarUrl.length > 2_800_000) {
        res.status(400).json({ error: "Avatar image is too large." });
        return;
      }
      user.avatarUrl = patch.avatarUrl;
    }
    if (typeof patch.coverUrl === "string") {
      if (patch.coverUrl.length > 6_800_000) {
        res.status(400).json({ error: "Cover image is too large." });
        return;
      }
      user.coverUrl = patch.coverUrl;
    }
    if (typeof patch.onboardingCompleted === "boolean") {
      user.onboardingCompleted = patch.onboardingCompleted;
    }
    if (typeof patch.aiConsentGivenAt === "string") {
      user.aiConsentGivenAt = patch.aiConsentGivenAt.trim() || undefined;
    } else if (patch.aiConsentGivenAt === null) {
      user.aiConsentGivenAt = undefined;
    }
    if (typeof patch.aiConsentProvider === "string") {
      user.aiConsentProvider = patch.aiConsentProvider.trim().slice(0, 80) || undefined;
    }

    let emailVerificationRequired = false;
    let pendingEmail: string | undefined;
    if (typeof patch.email === "string") {
      const nextEmail = patch.email.trim().toLowerCase();
      if (nextEmail && nextEmail !== user.email) {
        if (!isValidEmail(nextEmail)) {
          res.status(400).json({ error: "Invalid email address." });
          return;
        }
        const conflict = Object.values(db.users).find(
          (u) => u.id !== user.id && u.email === nextEmail
        );
        if (conflict) {
          res.status(409).json({ error: "This email address is already in use." });
          return;
        }
        user.pendingNewEmail = nextEmail;
        pendingEmail = nextEmail;
        emailVerificationRequired = true;
        saveDb();
        await issueAndDispatchOtp({
          userId: user.id,
          email: nextEmail,
          purpose: "change_email",
          language: user.language,
        });
      }
    }

    saveDb();
    res.json({
      user: sanitizeUser(user),
      emailVerificationRequired,
      pendingEmail,
    });
  });

  // --- Active Sessions Management & Password Change (Lot 2) ---
  app.get("/api/users/me/sessions", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    const currentToken = req.sessionToken || "";
    const sessions = Object.values(db.sessions)
      .filter((s) => s.userId === user.id && s.expiresAt >= Date.now())
      .map((s) => toSessionSummary(s, currentToken))
      .sort((a, b) => {
        if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
        return b.lastActiveAt.localeCompare(a.lastActiveAt);
      });
    res.json({ sessions });
  });

  app.delete("/api/users/me/sessions/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    const targetId = String(req.params.id || "").trim();
    const currentToken = req.sessionToken || "";
    let removedToken: string | null = null;
    let removedDevice = "";

    for (const [tok, sess] of Object.entries(db.sessions)) {
      if (sess.userId !== user.id) continue;
      if (getSessionPublicId(sess) === targetId) {
        removedToken = tok;
        removedDevice = sess.deviceLabel || "device";
        delete db.sessions[tok];
        break;
      }
    }
    if (!removedToken) {
      res.status(404).json({ error: "Active session not found." });
      return;
    }
    const revokedCurrent = removedToken === currentToken;
    logAuditEvent(req, {
      event: "SESSION_REVOKED",
      category: "session",
      actor: user,
      targetType: "session",
      targetId,
      targetLabel: removedDevice,
      details: revokedCurrent ? "Current session revoked" : `Revoked ${removedDevice}`,
    });
    saveDb();
    if (revokedCurrent) clearSessionCookie(req, res);
    res.json({ ok: true, revokedCurrent });
  });

  app.delete("/api/users/me/sessions", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    const currentToken = req.sessionToken || "";
    const includeCurrent =
      req.query.includeCurrent === "true" ||
      Boolean((req.body as { includeCurrent?: boolean } | undefined)?.includeCurrent);
    let revokedCount = 0;

    for (const [tok, sess] of Object.entries(db.sessions)) {
      if (sess.userId !== user.id) continue;
      if (!includeCurrent && tok === currentToken) continue;
      delete db.sessions[tok];
      revokedCount += 1;
    }

    logAuditEvent(req, {
      event: "SESSIONS_REVOKED_ALL",
      category: "session",
      actor: user,
      details: `revokedCount=${revokedCount} includeCurrent=${includeCurrent}`,
    });
    saveDb();
    if (includeCurrent) clearSessionCookie(req, res);
    res.json({ ok: true, revokedCount, includeCurrent });
  });

  app.post(
    "/api/users/me/change-password",
    requireAuth,
    rateLimitPasswordChange,
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const user = req.user!;
      const body = (req.body || {}) as {
        currentPassword?: string;
        newPassword?: string;
        revokeOtherSessions?: boolean;
      };
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");

      if (!currentPassword || !verifyPassword(currentPassword, user.passwordHash)) {
        res.status(401).json({ error: "Current password is incorrect." });
        return;
      }
      if (currentPassword === newPassword) {
        res.status(400).json({ error: "New password must differ from current password." });
        return;
      }
      const pwdErr = getPasswordPolicyError(newPassword, user.language);
      if (pwdErr) {
        res.status(400).json({ error: pwdErr });
        return;
      }

      user.passwordHash = hashPassword(newPassword);
      let revokedOtherCount = 0;
      if (body.revokeOtherSessions !== false) {
        for (const [tok, sess] of Object.entries(db.sessions)) {
          if (sess.userId === user.id && tok !== req.sessionToken) {
            delete db.sessions[tok];
            revokedOtherCount += 1;
          }
        }
      }
      logAuditEvent(req, {
        event: "PASSWORD_CHANGED",
        category: "auth",
        actor: user,
        details: `revokedOtherSessions=${revokedOtherCount}`,
      });
      saveDb();
      res.json({ ok: true, revokedOtherCount });
    }
  );

  app.get("/api/users/me/export", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { followersCount, followingCount } = countUserFollowers(user.id);
    const currentToken = req.sessionToken || "";
    const activeSessions = Object.values(db.sessions)
      .filter((s) => s.userId === user.id && s.expiresAt >= Date.now())
      .map((s) => toSessionSummary(s, currentToken));
    const userConvs = db.conversations.filter((c) => c.userId === user.id);
    const payments = (db.paymentTransactions || []).filter((p) => p.userId === user.id);
    const feedbacks = (db.feedbacks || []).filter((f) => f.userId === user.id);
    const submittedReports = (db.reports || []).filter((r) => r.reporterId === user.id);
    const downloadedPaperIds = db.downloadedPaperIds[user.id] || [];

    const payload = {
      exportedAt: new Date().toISOString(),
      gdprNotice: {
        controller: "MINDORA Education Platform",
        articlesCovered: ["Art. 15 Access", "Art. 20 Data Portability"],
        excludedSecrets: ["passwordHash", "totpSecret", "sessionTokens"],
      },
      profile: sanitizeUser(user),
      socialGraph: {
        followersCount,
        followingCount,
        friendIds: user.friendIds || [],
        blockedUserIds: user.blockedUserIds || [],
        favoriteIds: user.favoriteIds || [],
      },
      studyPlans: db.studyPlans.filter((p) => p.userId === user.id),
      flashcardDecks: db.decks.filter((d) => d.userId === user.id),
      mockExams: db.mockExams.filter((e) => e.userId === user.id),
      mistakes: (db.mistakes || []).filter((m) => m.userId === user.id),
      documents: db.documents.filter((d) => d.userId === user.id),
      downloadedPaperIds,
      aiConversations: userConvs,
      aiFeedbacks: (db.aiFeedbacks || []).filter((f) => f.userId === user.id),
      notifications: db.notifications.filter((n) => n.userId === user.id),
      notificationPreferences: getUserNotificationPrefs(user.id),
      achievements: db.userAchievements[user.id] || [],
      supportTickets: db.supportTickets.filter((t) => t.userId === user.id),
      feedbacks,
      submittedReports,
      paymentTransactions: payments,
      activeSessions,
      joinedGroupIds: db.studyGroups.filter((g) => !g.deletedAt && g.memberIds.includes(user.id)).map((g) => g.id),
    };
    logAuditEvent(req, {
      event: "GDPR_EXPORT_DOWNLOADED",
      category: "rgpd",
      actor: user,
      details: `plans=${payload.studyPlans.length} decks=${payload.flashcardDecks.length} chats=${userConvs.length} payments=${payments.length}`,
    });
    saveDb();
    res.setHeader("Content-Disposition", `attachment; filename="mindora-data-${user.id}.json"`);
    res.json(payload);
  });

  app.delete("/api/users/me", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { password = "" } = (req.body || {}) as { password?: string };
    if (!password || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Valid current password is required to delete your account." });
      return;
    }

    const db = getDb();
    const uid = user.id;
    const email = user.email;
    const userConvIds = new Set(
      db.conversations.filter((c) => c.userId === uid).map((c) => c.id)
    );

    for (const [tok, sess] of Object.entries(db.sessions)) {
      if (sess.userId === uid) delete db.sessions[tok];
    }
    db.followers = db.followers.filter((f) => f.followerId !== uid && f.followedId !== uid);
    for (const other of Object.values(db.users)) {
      if (other.id === uid) continue;
      if (Array.isArray(other.friendIds)) other.friendIds = other.friendIds.filter((id) => id !== uid);
      if (Array.isArray(other.blockedUserIds)) other.blockedUserIds = other.blockedUserIds.filter((id) => id !== uid);
    }
    db.customSubjects = db.customSubjects.filter((s) => s.userId !== uid);
    db.studyPlans = db.studyPlans.filter((p) => p.userId !== uid);
    db.decks = db.decks.filter((d) => d.userId !== uid);
    db.mockExams = db.mockExams.filter((e) => e.userId !== uid);
    db.mistakes = (db.mistakes || []).filter((m) => m.userId !== uid);
    db.documents = db.documents.filter((d) => d.userId !== uid);
    db.conversations = db.conversations.filter((c) => c.userId !== uid);
    for (const [shareId, snap] of Object.entries(db.sharedChats || {})) {
      const convRef = (snap as { conversationId?: string }).conversationId;
      if (snap.ownerId === uid || (convRef && userConvIds.has(convRef))) {
        delete db.sharedChats[shareId];
      }
    }
    db.notifications = db.notifications.filter((n) => n.userId !== uid);
    delete db.notificationPrefs[uid];
    db.deviceTokens = db.deviceTokens.filter((t) => t.userId !== uid);
    delete db.userAchievements[uid];
    db.supportTickets = db.supportTickets.filter((t) => t.userId !== uid);
    db.feedbacks = db.feedbacks.filter((f) => f.userId !== uid);
    db.reviews = db.reviews.filter((r) => r.userId !== uid);
    delete db.downloadedPaperIds[uid];
    for (const grp of db.studyGroups) {
      grp.memberIds = grp.memberIds.filter((id) => id !== uid);
      grp.bannedUserIds = (grp.bannedUserIds || []).filter((id) => id !== uid);
      if (grp.members) delete grp.members[uid];
      for (const msg of grp.messages || []) {
        if (msg.senderId === uid) {
          msg.senderName = "Deleted User";
          msg.senderInitials = "DU";
          msg.senderAvatarUrl = undefined;
        }
      }
    }
    const removedDmConvIds = new Set(
      db.directConversations
        .filter((c) => c.participantIds.includes(uid))
        .map((c) => c.id)
    );
    db.directConversations = db.directConversations.filter((c) => !removedDmConvIds.has(c.id));
    db.directMessages = db.directMessages.filter(
      (m) => !removedDmConvIds.has(m.conversationId) && m.senderId !== uid
    );
    for (const tx of db.paymentTransactions || []) {
      if (tx.userId === uid) {
        tx.userId = `anon-${uid.slice(-6)}`;
        tx.userName = "Deleted User";
        tx.userEmail = "deleted@privacy.local";
        tx.phoneNumber = undefined;
      }
    }
    for (const rep of db.reports || []) {
      if (rep.reporterId === uid) rep.reporterName = "Deleted User";
      if (rep.reportedUserId === uid) rep.reportedUserName = "Deleted User";
    }
    for (const ev of db.analyticsEvents || []) {
      if (ev.userId === uid) {
        ev.userId = null;
        ev.userName = undefined;
      }
    }
    delete db.users[uid];

    logAuditEvent(req, {
      event: "ACCOUNT_DELETED",
      category: "rgpd",
      actor: null,
      actorEmail: email,
      targetType: "user",
      targetId: uid,
      details: "Self-service GDPR deletion completed (PII purged/anonymized)",
    });

    saveDb();
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post("/api/users/me/verify-email-change", requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { code = "" } = (req.body || {}) as { code?: string };
    const cleanCode = code.trim();
    const pendingEmail = user.pendingNewEmail;
    if (!pendingEmail) {
      res.status(400).json({ error: "No pending email change found." });
      return;
    }
    if (!/^\d{6}$/.test(cleanCode)) {
      res.status(400).json({ error: "A 6-digit verification code is required." });
      return;
    }

    const key = `change_email:${pendingEmail}`;
    const challenge = await getOtpChallenge(key, db.otpChallenges);
    if (!challenge || challenge.userId !== user.id || challenge.expiresAt < Date.now()) {
      await deleteOtpChallenge(key, db.otpChallenges);
      res.status(401).json({ error: "Invalid or expired verification code." });
      return;
    }
    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      await deleteOtpChallenge(key, db.otpChallenges);
      saveDb();
      res.status(401).json({ error: "Too many invalid attempts. Request a new code." });
      return;
    }
    if (!verifyOtpHash(cleanCode, challenge.salt, challenge.codeHash)) {
      challenge.attempts += 1;
      await setOtpChallenge(key, challenge, OTP_TTL_SECONDS, db.otpChallenges);
      saveDb();
      res.status(401).json({ error: "Incorrect verification code." });
      return;
    }

    user.email = pendingEmail;
    delete user.pendingNewEmail;
    await deleteOtpChallenge(key, db.otpChallenges);
    saveDb();
    res.json({ user: sanitizeUser(user) });
  });

  app.post("/api/users/me/avatar", requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const user = req.user!;
      const { file } = await extractUploadedFile(req, {
        maxBytes: MAX_AVATAR_BYTES,
        fieldNames: ["avatar", "file"],
      });
      if (!file) {
        res.status(400).json({ error: "Avatar image file (JPG or PNG, max 2 MB) is required." });
        return;
      }
      const saved = saveValidatedUpload({
        filename: file.filename,
        mimeType: file.mimeType,
        buffer: file.buffer,
        allowedMimes: ["image/jpeg", "image/png"],
      });
      user.avatarUrl = saved.url;
      saveDb();
      res.json({ url: saved.url, avatarUrl: saved.url, user: sanitizeUser(user) });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to upload avatar.",
      });
    }
  });

  app.post("/api/users/me/cover", requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const user = req.user!;
      const { file } = await extractUploadedFile(req, {
        maxBytes: MAX_COVER_BYTES,
        fieldNames: ["cover", "file"],
      });
      if (!file) {
        res.status(400).json({ error: "Cover image file (JPG or PNG, max 5 MB) is required." });
        return;
      }
      const saved = saveValidatedUpload({
        filename: file.filename,
        mimeType: file.mimeType,
        buffer: file.buffer,
        allowedMimes: ["image/jpeg", "image/png"],
      });
      user.coverUrl = saved.url;
      saveDb();
      res.json({ url: saved.url, coverUrl: saved.url, user: sanitizeUser(user) });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to upload cover image.",
      });
    }
  });

  // --- Custom Subjects (P5) ---
  app.get("/api/users/me/custom-subjects", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const subjects = db.customSubjects
      .filter((s) => s.userId === req.user!.id)
      .map(({ userId: _u, ...rest }) => rest);
    res.json({ subjects });
  });

  app.post("/api/users/me/custom-subjects", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { name = "", level } = (req.body || {}) as { name?: string; level?: string };
    const cleanName = name.trim();
    if (cleanName.length < 2 || cleanName.length > 60) {
      res.status(400).json({ error: "Subject name must be between 2 and 60 characters." });
      return;
    }

    const existsCustom = db.customSubjects.find(
      (s) => s.userId === user.id && s.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (existsCustom) {
      res.status(200).json({
        subject: {
          id: existsCustom.id,
          name: existsCustom.name,
          level: existsCustom.level,
          createdAt: existsCustom.createdAt,
        },
        settings: buildPublicSettings(user.id),
      });
      return;
    }

    const created = {
      id: `csub-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      name: cleanName,
      level: level?.trim() || user.level,
      createdAt: todayIsoDate(),
    };
    db.customSubjects.push(created);
    if (!user.subjects.includes(cleanName)) {
      user.subjects.push(cleanName);
    }
    saveDb();

    const { userId: _u, ...publicSubject } = created;
    res.status(201).json({
      subject: publicSubject,
      user: sanitizeUser(user),
      settings: buildPublicSettings(user.id),
    });
  });

  app.delete("/api/users/me/custom-subjects/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const idx = db.customSubjects.findIndex(
      (s) => s.id === req.params.id && s.userId === user.id
    );
    if (idx === -1) {
      res.status(404).json({ error: "Custom subject not found." });
      return;
    }
    const [removed] = db.customSubjects.splice(idx, 1);
    user.subjects = user.subjects.filter((sub) => sub !== removed.name);
    saveDb();
    res.json({ user: sanitizeUser(user), settings: buildPublicSettings(user.id) });
  });

  // --- Study Plans & Sessions ---
  app.post("/api/plans", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const {
      title = "",
      examName = "",
      examDate = "",
      subjects = [],
      dailyMinutes = 90,
    } = (req.body || {}) as {
      title?: string;
      examName?: string;
      examDate?: string;
      subjects?: string[];
      dailyMinutes?: number;
    };

    const chosenSubjects =
      Array.isArray(subjects) && subjects.length > 0
        ? subjects
        : user.subjects.length > 0
          ? user.subjects
          : ["Mathematics"];
    const slots = ["17:00", "18:30", "19:30", "09:00", "16:00"];
    const totalDays = 7;
    const planId = `plan-${crypto.randomUUID().slice(0, 8)}`;
    const sessions: StudySession[] = [];

    for (let day = 0; day < totalDays; day++) {
      const subject = chosenSubjects[day % chosenSubjects.length];
      const topicPool = SUBJECT_TOPICS[subject] || [`${subject} Core Syllabus Review`];
      const topic = topicPool[Math.floor(day / chosenSubjects.length) % topicPool.length];
      sessions.push({
        id: `sess-${crypto.randomUUID().slice(0, 8)}`,
        planId,
        subject,
        topic,
        scheduledDate: isoDateAdd(day),
        scheduledTime: slots[day % slots.length],
        durationMinutes: Math.max(25, Math.min(90, Math.round(Number(dailyMinutes || 90) / 2))),
        status: SessionStatus.SCHEDULED,
      });
    }

    const plan: StudyPlan & { userId: string } = {
      id: planId,
      userId: user.id,
      title: title.trim() || `${examName.trim() || "Target Exam"} Plan`,
      examName: examName.trim() || user.level || "Target Exam",
      examDate: examDate || user.targetExamDate || isoDateAdd(30),
      subjects: chosenSubjects,
      dailyMinutes: Number(dailyMinutes || 90),
      totalSessions: sessions.length,
      completedSessions: 0,
      createdAt: todayIsoDate(),
      sessions,
    };

    db.studyPlans.unshift(plan);
    saveDb();
    const { userId: _u, ...dto } = plan;
    res.status(201).json({ plan: dto, progress: computeUserProgress(user.id) });
  });

  app.delete("/api/plans/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.studyPlans.findIndex(
      (p) => p.id === req.params.id && p.userId === req.user!.id
    );
    if (idx === -1) {
      res.status(404).json({ error: "Study plan not found." });
      return;
    }
    db.studyPlans.splice(idx, 1);
    saveDb();
    res.json({ ok: true, progress: computeUserProgress(req.user!.id) });
  });

  app.get("/api/plans/stats", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const today = todayIsoDate();
    const start7 = isoDateAdd(-6);
    const start30 = isoDateAdd(-29);
    const allSessions = db.studyPlans
      .filter((p) => p.userId === user.id)
      .flatMap((p) => p.sessions || []);

    const calc = (rows: StudySession[]) => {
      let completed = 0;
      let missed = 0;
      let cancelled = 0;
      let scheduled = 0;
      for (const s of rows) {
        if (s.status === SessionStatus.COMPLETED) completed += 1;
        else if (s.status === SessionStatus.MISSED) missed += 1;
        else if (s.status === SessionStatus.CANCELLED) cancelled += 1;
        else scheduled += 1;
      }
      const planned = completed + missed + scheduled;
      const ratePercent = planned > 0 ? Math.round((completed / planned) * 100) : 0;
      return { planned, completed, missed, cancelled, scheduled, ratePercent };
    };

    const completedDates = new Set<string>();
    for (const s of allSessions) {
      if (s.status === SessionStatus.COMPLETED) {
        completedDates.add((s.completedAt || s.scheduledDate || "").slice(0, 10));
      }
    }
    let streakDays = 0;
    let offset = completedDates.has(today) ? 0 : -1;
    while (completedDates.has(isoDateAdd(offset)) && streakDays < 3650) {
      streakDays += 1;
      offset -= 1;
    }

    res.json({
      today,
      days7: calc(allSessions.filter((s) => s.scheduledDate >= start7 && s.scheduledDate <= today)),
      days30: calc(allSessions.filter((s) => s.scheduledDate >= start30 && s.scheduledDate <= today)),
      all: calc(allSessions),
      streakDays,
    });
  });

  app.post("/api/users/me/streak-shield", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const user = db.users[req.user!.id];
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    const status = computeStreakShieldStatus(user);
    if (!status.available) {
      res.status(409).json({
        error:
          user.language === AppLanguage.FR
            ? `Bouclier déjà utilisé. Prochain bouclier disponible le ${status.nextAvailableAt}.`
            : `Streak shield already used. Next shield unlocks on ${status.nextAvailableAt}.`,
        streakShield: status,
      });
      return;
    }

    const today = todayIsoDate();
    const yesterday = isoAddDaysServer(today, -1);
    const dayBeforeYesterday = isoAddDaysServer(today, -2);
    const activitySet = new Set(user.activityDates || []);
    if (!Array.isArray(user.streakProtectedDates)) {
      user.streakProtectedDates = [];
    }

    // If yesterday was missed while day-before-yesterday had activity (or existing protected), rescue yesterday; otherwise arm today.
    const protectDate =
      !activitySet.has(yesterday) &&
      (activitySet.has(dayBeforeYesterday) || user.streakProtectedDates.includes(dayBeforeYesterday))
        ? yesterday
        : today;

    if (!user.streakProtectedDates.includes(protectDate)) {
      user.streakProtectedDates.push(protectDate);
    }
    user.streakShieldUsedAt = today;
    user.streakDays = computeStreakDays(user.activityDates, user.streakProtectedDates);

    appendSecurityAuditLog({
      event: "STREAK_SHIELD_USED",
      category: "session",
      actorId: user.id,
      actorEmail: user.email,
      actorName: user.name,
      actorRole: user.role,
      ip: req.ip,
      details: `Protected date ${protectDate} (streakDays=${user.streakDays})`,
    });
    saveDb();

    const nextStatus = computeStreakShieldStatus(user);
    res.json({
      protectedDate: protectDate,
      streakShield: nextStatus,
      user: sanitizeUser(user),
    });
  });

  app.post("/api/sessions", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const {
      planId,
      subject = "",
      topic = "",
      scheduledDate = "",
      scheduledTime = "18:00",
      durationMinutes = 45,
      notes = "",
      source = "manual",
    } = (req.body || {}) as {
      planId?: string;
      subject?: string;
      topic?: string;
      scheduledDate?: string;
      scheduledTime?: string;
      durationMinutes?: number;
      notes?: string;
      source?: "plan" | "manual" | "mistakes";
    };

    const cleanSubject = String(subject || user.subjects[0] || "Revision").trim().slice(0, 80);
    const cleanTopic = String(topic || `${cleanSubject} Targeted Review`).trim().slice(0, 140);
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(scheduledDate).trim())
      ? String(scheduledDate).trim()
      : todayIsoDate();
    const cleanTime = /^\d{2}:\d{2}$/.test(String(scheduledTime).trim())
      ? String(scheduledTime).trim()
      : "18:00";
    const cleanDuration = Math.max(15, Math.min(240, Math.round(Number(durationMinutes) || 45)));
    const cleanSource: "plan" | "manual" | "mistakes" =
      source === "mistakes" || source === "plan" ? source : "manual";

    let targetPlan = planId
      ? db.studyPlans.find((p) => p.id === planId && p.userId === user.id)
      : undefined;
    if (!targetPlan) {
      targetPlan = db.studyPlans.find(
        (p) => p.userId === user.id && p.examName === "Targeted Revision"
      );
    }
    let createdPlan = false;
    if (!targetPlan) {
      const newPlanId = `plan-${crypto.randomUUID().slice(0, 8)}`;
      targetPlan = {
        id: newPlanId,
        userId: user.id,
        title: cleanSource === "mistakes" ? "Révisions ciblées (Erreurs)" : "Séances libres",
        examName: "Targeted Revision",
        examDate: user.targetExamDate || isoDateAdd(30),
        subjects: [cleanSubject],
        dailyMinutes: cleanDuration,
        totalSessions: 0,
        completedSessions: 0,
        createdAt: todayIsoDate(),
        sessions: [],
      };
      db.studyPlans.unshift(targetPlan);
      createdPlan = true;
    }

    const session: StudySession = {
      id: `sess-${crypto.randomUUID().slice(0, 8)}`,
      planId: targetPlan.id,
      subject: cleanSubject,
      topic: cleanTopic,
      scheduledDate: cleanDate,
      scheduledTime: cleanTime,
      durationMinutes: cleanDuration,
      status: SessionStatus.SCHEDULED,
      notes: String(notes || "").trim().slice(0, 600) || undefined,
      source: cleanSource,
      updatedAt: new Date().toISOString(),
    };

    targetPlan.sessions.push(session);
    targetPlan.sessions.sort((a, b) =>
      `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(`${b.scheduledDate} ${b.scheduledTime}`)
    );
    if (!targetPlan.subjects.includes(cleanSubject)) {
      targetPlan.subjects.push(cleanSubject);
    }
    targetPlan.totalSessions = targetPlan.sessions.length;
    targetPlan.completedSessions = targetPlan.sessions.filter(
      (x) => x.status === SessionStatus.COMPLETED
    ).length;

    saveDb();
    const { userId: _u, ...planDto } = targetPlan;
    res.status(201).json({
      session,
      plan: planDto,
      createdPlan,
      progress: computeUserProgress(user.id),
    });
  });

  app.delete("/api/sessions/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    let deleted = false;
    let updatedPlanId: string | null = null;
    for (const plan of db.studyPlans) {
      if (plan.userId !== user.id) continue;
      const idx = plan.sessions.findIndex((s) => s.id === req.params.id);
      if (idx === -1) continue;
      plan.sessions.splice(idx, 1);
      plan.totalSessions = plan.sessions.length;
      plan.completedSessions = plan.sessions.filter(
        (x) => x.status === SessionStatus.COMPLETED
      ).length;
      deleted = true;
      updatedPlanId = plan.id;
      break;
    }
    if (!deleted) {
      res.status(404).json({ error: "Study session not found." });
      return;
    }
    saveDb();
    res.json({ ok: true, planId: updatedPlanId, progress: computeUserProgress(user.id) });
  });

  app.patch("/api/sessions/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const {
      status,
      notes,
      scheduledDate,
      scheduledTime,
      durationMinutes,
      topic,
      subject,
      updatedAt,
    } = (req.body || {}) as {
      status?: SessionStatus;
      notes?: string;
      scheduledDate?: string;
      scheduledTime?: string;
      durationMinutes?: number;
      topic?: string;
      subject?: string;
      updatedAt?: string;
    };

    const allowedStatuses = new Set<string>([
      SessionStatus.SCHEDULED,
      SessionStatus.COMPLETED,
      SessionStatus.MISSED,
      SessionStatus.CANCELLED,
    ]);

    let foundSession: StudySession | null = null;
    let ignoredStaleWrite = false;
    for (const plan of db.studyPlans) {
      if (plan.userId !== user.id) continue;
      const sess = plan.sessions.find((s) => s.id === req.params.id);
      if (!sess) continue;

      // Last-write-wins conflict strategy: ignore stale offline writes older than current updatedAt
      if (
        updatedAt &&
        sess.updatedAt &&
        Date.parse(updatedAt) > 0 &&
        Date.parse(sess.updatedAt) > Date.parse(updatedAt)
      ) {
        foundSession = sess;
        ignoredStaleWrite = true;
        break;
      }

      const wasCompleted = sess.status === SessionStatus.COMPLETED;
      if (status && allowedStatuses.has(status)) sess.status = status;
      if (typeof notes === "string") sess.notes = notes.slice(0, 600);
      if (typeof scheduledDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(scheduledDate.trim())) {
        sess.scheduledDate = scheduledDate.trim();
      }
      if (typeof scheduledTime === "string" && /^\d{2}:\d{2}$/.test(scheduledTime.trim())) {
        sess.scheduledTime = scheduledTime.trim();
      }
      if (durationMinutes !== undefined && Number.isFinite(Number(durationMinutes))) {
        sess.durationMinutes = Math.max(15, Math.min(240, Math.round(Number(durationMinutes))));
      }
      if (typeof topic === "string" && topic.trim()) {
        sess.topic = topic.trim().slice(0, 140);
      }
      if (typeof subject === "string" && subject.trim()) {
        sess.subject = subject.trim().slice(0, 80);
      }

      if (status === SessionStatus.COMPLETED && !wasCompleted) {
        sess.completedAt = todayIsoDate();
        user.totalMinutesStudied += sess.durationMinutes;
        user.xp = (user.xp || 0) + 15;
        recordUserActivity(user, todayIsoDate());
      } else if (status && status !== SessionStatus.COMPLETED && wasCompleted) {
        sess.completedAt = undefined;
      }
      sess.updatedAt = updatedAt && Date.parse(updatedAt) > 0 ? updatedAt : new Date().toISOString();

      plan.totalSessions = plan.sessions.length;
      plan.completedSessions = plan.sessions.filter(
        (x) => x.status === SessionStatus.COMPLETED
      ).length;
      foundSession = sess;
      break;
    }

    if (!foundSession) {
      res.status(404).json({ error: "Study session not found." });
      return;
    }
    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    saveDb();
    res.json({
      session: foundSession,
      ignoredStaleWrite,
      user: sanitizeUser(user),
      progress: computeUserProgress(user.id),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  // --- Past Papers & Documents ---
  function buildPastPaperPdfBuffer(paper: Omit<PastPaper, "isDownloaded"> & { isDownloaded?: boolean }): Buffer {
    const safeAscii = (s: string) =>
      String(s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^\x20-\x7e]/g, " ")
        .replace(/[()\\]/g, " ")
        .slice(0, 88);

    const lines: string[] = [
      "MINDORA OFFICIAL PAST PAPER ARCHIVE",
      `${safeAscii(paper.title)} (${paper.year})`,
      `Subject: ${safeAscii(paper.subject)} | Country: ${safeAscii(paper.country)} | Level: ${safeAscii(paper.level)}`,
      `Session: ${safeAscii(paper.session)} | Duration: ${paper.durationMinutes} min`,
      "------------------------------------------------------------",
      safeAscii(paper.summary || ""),
      "",
      "QUESTIONS:",
      ...(paper.sampleQuestions || []).slice(0, 14).map((q, idx) => `${idx + 1}. ${safeAscii(q)}`),
      ...(paper.hasMarkScheme && paper.markSchemeHighlights?.length
        ? ["", "MARK SCHEME / CORRIGE:", ...paper.markSchemeHighlights.slice(0, 10).map((m) => `- ${safeAscii(m)}`)]
        : []),
    ];

    const streamOps = [
      "BT",
      "/F1 11 Tf",
      "44 770 Td",
      "15 TL",
      ...lines.map((l, idx) => (idx === 0 ? `(${l}) Tj` : `T* (${l}) Tj`)),
      "ET",
    ].join("\n");

    const objects = [
      "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
      "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
      "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
      `4 0 obj << /Length ${Buffer.byteLength(streamOps, "latin1")} >> stream\n${streamOps}\nendstream endobj\n`,
      "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    ];

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(Buffer.byteLength(pdf, "latin1"));
      pdf += obj;
    }
    const xrefOffset = Buffer.byteLength(pdf, "latin1");
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    return Buffer.from(pdf, "latin1");
  }

  app.get("/api/past-papers/:id/pdf", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const papersSource =
      Array.isArray(db.officialPastPapers) && db.officialPastPapers.length > 0
        ? db.officialPastPapers
        : OFFICIAL_PAST_PAPERS_CATALOG;
    const paper = papersSource.find((p) => p.id === req.params.id);
    if (!paper) {
      res.status(404).json({ error: "Past paper not found." });
      return;
    }
    const buf = buildPastPaperPdfBuffer(paper);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${paper.id.replace(/[^a-zA-Z0-9._-]/g, "_")}.pdf"`
    );
    sendBufferWithRange(req, res, buf, "application/pdf");
  });

  app.post("/api/past-papers/:id/toggle-download", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const papersSource =
      Array.isArray(db.officialPastPapers) && db.officialPastPapers.length > 0
        ? db.officialPastPapers
        : OFFICIAL_PAST_PAPERS_CATALOG;
    const paper = papersSource.find((p) => p.id === req.params.id);
    if (!paper) {
      res.status(404).json({ error: "Past paper not found." });
      return;
    }
    const list = db.downloadedPaperIds[user.id] || [];
    const exists = list.includes(paper.id);
    db.downloadedPaperIds[user.id] = exists
      ? list.filter((id) => id !== paper.id)
      : [...list, paper.id];
    saveDb();
    res.json({ isDownloaded: !exists });
  });

  app.post("/api/documents", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const {
      title = "",
      subject = "Mathematics",
      level = user.level || "Upper Sixth",
      country = user.country || "Cameroon",
      year,
      fileType = "PDF",
      fileSizeKb = 100,
      excerpt = "",
    } = (req.body || {}) as Partial<DocumentRecord>;

    if (!title.trim() || !excerpt.trim()) {
      res.status(400).json({ error: "Document title and content excerpt are required." });
      return;
    }

    const doc: DocumentRecord & { userId: string } = {
      id: `doc-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      title: title.trim(),
      subject: subject.trim(),
      level: level.trim(),
      country: country.trim(),
      year: year ? Number(year) : new Date().getFullYear(),
      fileType: String(fileType).toUpperCase(),
      fileSizeKb: Math.max(1, Number(fileSizeKb || 50)),
      status: "INDEXED",
      creditsAwarded: 15,
      excerpt: excerpt.trim(),
      uploadedAt: todayIsoDate(),
    };
    db.documents.unshift(doc);
    user.credits += 15;
    user.xp = (user.xp || 0) + 20;
    recordUserActivity(user, todayIsoDate());

    const notif = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      title: `Document Indexed (+15 Credits)`,
      titleFr: `Document indexé (+15 crédits)`,
      body: `"${doc.title}" is now ready for single-document AI RAG.`,
      bodyFr: `« ${doc.title} » est prêt pour le Tuteur IA RAG.`,
      category: "SYSTEM" as const,
      createdAt: todayIsoDate(),
      read: false,
      targetRoute: "/documents",
    };
    db.notifications.unshift(notif);
    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    saveDb();

    const { userId: _u, ...docDto } = doc;
    const { userId: _nu, ...notifDto } = notif;
    res.status(201).json({
      document: docDto,
      notification: notifDto,
      user: sanitizeUser(user),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  // --- R3: Moderated Document Contributions & Credits ---
  app.post("/api/contribute/upload", requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const user = req.user!;
      const db = getDb();
      const { fields, file } = await extractUploadedFile(req, {
        maxBytes: MAX_CONTRIBUTE_BYTES,
        fieldNames: ["file", "document"],
      });
      if (!file) {
        res.status(400).json({ error: "Document file (PDF, JPG, PNG, or TXT, max 10 MB) is required." });
        return;
      }
      const title = (fields.title || "").trim();
      const subject = (fields.subject || "").trim() || user.subjects[0] || "Mathematics";
      if (!title) {
        res.status(400).json({ error: "Document title is required." });
        return;
      }
      const saved = saveValidatedUpload({
        filename: file.filename,
        mimeType: file.mimeType,
        buffer: file.buffer,
        allowedMimes: ["application/pdf", "image/jpeg", "image/png", "text/plain"],
      });
      const { pageCount, creditsPotential } = computeContributionCredits(saved.mimeType, file.buffer);
      const description = (fields.description || "").trim().slice(0, 600);
      const tags = (fields.tags || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8);
      const rawYear = Number(fields.year || new Date().getFullYear());
      const level = (fields.level || user.level || "Upper Sixth").trim();
      const country = (fields.country || user.country || "Cameroon").trim();
      const excerpt =
        saved.mimeType === "text/plain"
          ? file.buffer.toString("utf8").trim().slice(0, 3500) || description || title
          : description || `${title} · ${subject} (${level})`;

      const fileTypeLabel =
        saved.mimeType === "application/pdf"
          ? "PDF"
          : saved.mimeType === "image/png"
            ? "PNG"
            : saved.mimeType === "image/jpeg"
              ? "JPG"
              : "TXT";

      const doc: DocumentRecord & { userId: string } = {
        id: `doc-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        authorId: user.id,
        authorName: user.name,
        title: title.slice(0, 140),
        description,
        subject,
        level,
        country,
        year: Number.isFinite(rawYear) && rawYear > 1990 ? rawYear : new Date().getFullYear(),
        fileType: fileTypeLabel,
        mimeType: saved.mimeType,
        fileUrl: saved.url,
        fileSizeKb: saved.fileSizeKb,
        pageCount,
        tags,
        status: "PENDING",
        creditsPotential,
        creditsAwarded: 0,
        excerpt,
        uploadedAt: todayIsoDate(),
      };

      db.documents.unshift(doc);
      db.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        title: `Contribution submitted for review`,
        titleFr: `Contribution envoyée pour validation`,
        body: `"${doc.title}" is pending moderation (+${creditsPotential} potential credits).`,
        bodyFr: `« ${doc.title} » est en attente de modération (+${creditsPotential} crédits potentiels).`,
        category: "SYSTEM",
        createdAt: todayIsoDate(),
        read: false,
        targetRoute: `/contribute/${doc.id}`,
      });
      saveDb();

      const { userId: _u, ...docDto } = doc;
      res.status(201).json({
        id: doc.id,
        status: "pending",
        credits_potential: creditsPotential,
        document: docDto,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to upload contribution.",
      });
    }
  });

  app.get("/api/contribute/my-contributions", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const docs = db.documents
      .filter((d) => d.userId === req.user!.id)
      .map(({ userId: _u, ...dto }) => dto);
    res.json({ documents: docs });
  });

  app.get("/api/contribute/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const doc = db.documents.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: "Contribution not found." });
      return;
    }
    if (doc.userId !== req.user!.id && !isAdminRole(req.user!.role)) {
      res.status(403).json({ error: "Access denied to this contribution." });
      return;
    }
    const { userId: _u, ...dto } = doc;
    res.json({ document: dto });
  });

  app.get(
    "/api/admin/contributions",
    requireAuth,
    requireAdminPermission("contributions.manage"),
    (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const statusFilter = String(req.query.status || "all").trim().toUpperCase();
    const items = db.documents
      .filter((d) => {
        if (!statusFilter || statusFilter === "ALL") return true;
        return d.status.toUpperCase() === statusFilter;
      })
      .map(({ userId, ...dto }) => ({
        ...dto,
        authorId: dto.authorId || userId,
        authorName: dto.authorName || db.users[userId]?.name || "Student",
        authorEmail: db.users[userId]?.email || "",
      }));
    res.json({ documents: items });
  });

  app.patch(
    "/api/admin/contributions/:id/approve",
    requireAuth,
    requireAdminPermission("contributions.manage"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const admin = req.user!;
      const doc = db.documents.find((d) => d.id === req.params.id);
      if (!doc) {
        res.status(404).json({ error: "Contribution not found." });
        return;
      }
      const author = db.users[doc.userId];
      if (doc.status === "APPROVED") {
        const { userId: _u, ...dto } = doc;
        res.json({
          document: dto,
          credits_awarded: doc.creditsAwarded,
          user: author ? sanitizeUser(author) : undefined,
        });
        return;
      }

      const rawOverride = (req.body as { creditsOverride?: number } | undefined)?.creditsOverride;
      const creditsToAward =
        typeof rawOverride === "number" && Number.isFinite(rawOverride) && rawOverride > 0
          ? Math.min(50, Math.round(rawOverride))
          : doc.creditsPotential || 5;

      doc.status = "APPROVED";
      doc.creditsAwarded = creditsToAward;
      doc.rejectionReason = undefined;
      doc.reviewedBy = admin.id;
      doc.reviewedAt = new Date().toISOString();

      if (author) {
        author.credits += creditsToAward;
        author.xp = (author.xp || 0) + 25;
        recordUserActivity(author, todayIsoDate());
        evaluateAndUnlockAchievements(author.id);
        recordAnalyticsEvent({
          event: "contribution_approved",
          userId: author.id,
          userName: author.name,
          source: "server",
          properties: {
            documentId: doc.id,
            subject: doc.subject,
            creditsAwarded: creditsToAward,
          },
        });
        createUserNotificationAndPush({
          userId: author.id,
          type: "SYSTEM",
          category: "SYSTEM",
          title: `Contribution Approved (+${creditsToAward} Credits)`,
          titleFr: `Contribution approuvée (+${creditsToAward} crédits)`,
          body: `"${doc.title}" was approved! +${creditsToAward} AI credits added to your account.`,
          bodyFr: `« ${doc.title} » a été approuvé ! +${creditsToAward} crédits IA ajoutés à votre compte.`,
          targetRoute: `/contribute/${doc.id}?celebrate=1`,
        });
      }
      appendSecurityAuditLog({
        event: "ADMIN_APPROVE_CONTRIBUTION",
        actorId: admin.id,
        actorEmail: admin.email,
        ip: getClientIp(req),
        details: `doc=${doc.id} credits=${creditsToAward}`,
      });
      saveDb();

      const { userId: _u, ...dto } = doc;
      res.json({
        document: dto,
        credits_awarded: creditsToAward,
        user: author ? sanitizeUser(author) : undefined,
      });
    }
  );

  app.patch(
    "/api/admin/contributions/:id/reject",
    requireAuth,
    requireAdminPermission("contributions.manage"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const admin = req.user!;
      const doc = db.documents.find((d) => d.id === req.params.id);
      if (!doc) {
        res.status(404).json({ error: "Contribution not found." });
        return;
      }
      const reason = String((req.body as { rejectionReason?: string })?.rejectionReason || "").trim();
      if (!reason) {
        res.status(400).json({ error: "A rejection reason is required." });
        return;
      }

      doc.status = "REJECTED";
      doc.rejectionReason = reason.slice(0, 400);
      doc.reviewedBy = admin.id;
      doc.reviewedAt = new Date().toISOString();

      const author = db.users[doc.userId];
      if (author) {
        createUserNotificationAndPush({
          userId: author.id,
          type: "SYSTEM",
          category: "SYSTEM",
          title: `Contribution Needs Changes`,
          titleFr: `Contribution refusée — ajustement requis`,
          body: `"${doc.title}" was rejected: ${doc.rejectionReason}`,
          bodyFr: `« ${doc.title} » a été refusé : ${doc.rejectionReason}`,
          targetRoute: `/contribute/${doc.id}`,
        });
      }
      logAuditEvent(req, {
        event: "ADMIN_REJECT_CONTRIBUTION",
        category: "moderation",
        actor: admin,
        targetType: "document",
        targetId: doc.id,
        targetLabel: doc.title,
        details: `reason=${doc.rejectionReason.slice(0, 120)}`,
      });
      saveDb();

      const { userId: _u, ...dto } = doc;
      res.json({ document: dto });
    }
  );

  // --- Flashcards & SM-2 ---
  app.post("/api/flashcards/decks", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { title = "", subject = "Mathematics", description = "" } = (req.body || {}) as {
      title?: string;
      subject?: string;
      description?: string;
    };
    if (!title.trim()) {
      res.status(400).json({ error: "Deck title is required." });
      return;
    }
    const deck: FlashcardDeck & { userId: string } = {
      id: `deck-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      title: title.trim(),
      subject: subject.trim(),
      description: description.trim() || `${subject} spaced repetition deck`,
      createdAt: todayIsoDate(),
      cards: [],
    };
    db.decks.unshift(deck);
    saveDb();
    const { userId: _u, ...dto } = deck;
    res.status(201).json({ deck: dto });
  });

  app.patch("/api/flashcards/decks/:deckId", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const deck = db.decks.find((d) => d.id === req.params.deckId && d.userId === user.id);
    if (!deck) {
      res.status(404).json({ error: "Flashcard deck not found." });
      return;
    }
    const { title, subject, description } = (req.body || {}) as {
      title?: string;
      subject?: string;
      description?: string;
    };
    if (typeof title === "string" && title.trim()) deck.title = title.trim().slice(0, 120);
    if (typeof subject === "string" && subject.trim()) deck.subject = subject.trim().slice(0, 80);
    if (typeof description === "string") deck.description = description.trim().slice(0, 300);
    saveDb();
    const { userId: _u, ...dto } = deck;
    res.json({ deck: dto });
  });

  app.delete("/api/flashcards/decks/:deckId", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const idx = db.decks.findIndex((d) => d.id === req.params.deckId && d.userId === user.id);
    if (idx === -1) {
      res.status(404).json({ error: "Flashcard deck not found." });
      return;
    }
    db.decks.splice(idx, 1);
    saveDb();
    res.json({ ok: true, progress: computeUserProgress(user.id) });
  });

  app.post("/api/flashcards/decks/:deckId/cards", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const deck = db.decks.find((d) => d.id === req.params.deckId && d.userId === user.id);
    if (!deck) {
      res.status(404).json({ error: "Flashcard deck not found." });
      return;
    }
    const { front = "", back = "", hint } = (req.body || {}) as {
      front?: string;
      back?: string;
      hint?: string;
    };
    if (!front.trim() || !back.trim()) {
      res.status(400).json({ error: "Card front and back are required." });
      return;
    }
    const card: Flashcard = {
      id: `fc-${crypto.randomUUID().slice(0, 8)}`,
      deckId: deck.id,
      front: front.trim(),
      back: back.trim(),
      hint: hint?.trim() || undefined,
      repetitions: 0,
      intervalDays: 1,
      easeFactor: 2.5,
      nextReviewAt: Date.now() - 1000,
    };
    deck.cards.push(card);
    saveDb();
    res.status(201).json({ card, progress: computeUserProgress(user.id) });
  });

  app.patch(
    "/api/flashcards/decks/:deckId/cards/:cardId",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const deck = db.decks.find((d) => d.id === req.params.deckId && d.userId === user.id);
      if (!deck) {
        res.status(404).json({ error: "Flashcard deck not found." });
        return;
      }
      const card = deck.cards.find((c) => c.id === req.params.cardId);
      if (!card) {
        res.status(404).json({ error: "Flashcard not found." });
        return;
      }
      const { front, back, hint } = (req.body || {}) as {
        front?: string;
        back?: string;
        hint?: string;
      };
      if (typeof front === "string" && front.trim()) card.front = front.trim();
      if (typeof back === "string" && back.trim()) card.back = back.trim();
      if (typeof hint === "string") card.hint = hint.trim() || undefined;
      saveDb();
      res.json({ card });
    }
  );

  app.delete(
    "/api/flashcards/decks/:deckId/cards/:cardId",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const deck = db.decks.find((d) => d.id === req.params.deckId && d.userId === req.user!.id);
      if (!deck) {
        res.status(404).json({ error: "Flashcard deck not found." });
        return;
      }
      deck.cards = deck.cards.filter((c) => c.id !== req.params.cardId);
      saveDb();
      res.json({ ok: true, progress: computeUserProgress(req.user!.id) });
    }
  );

  app.post(
    "/api/flashcards/decks/:deckId/cards/:cardId/review",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const deck = db.decks.find((d) => d.id === req.params.deckId && d.userId === user.id);
      if (!deck) {
        res.status(404).json({ error: "Flashcard deck not found." });
        return;
      }
      const idx = deck.cards.findIndex((c) => c.id === req.params.cardId);
      if (idx === -1) {
        res.status(404).json({ error: "Flashcard not found." });
        return;
      }
      const quality = Number((req.body as { quality?: number })?.quality ?? 3);
      deck.cards[idx] = Sm2Engine.update(deck.cards[idx], quality);
      user.flashcardsReviewedCount = (user.flashcardsReviewedCount || 0) + 1;
      user.xp = (user.xp || 0) + 3;
      recordUserActivity(user, todayIsoDate());
      const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
      saveDb();
      res.json({
        card: deck.cards[idx],
        user: sanitizeUser(user),
        progress: computeUserProgress(user.id),
        newlyUnlockedAchievements: newlyUnlocked,
        userAchievements: allUserAchievements,
      });
    }
  );

  app.post("/api/ai/flashcards", requireAuth, rateLimitAiEndpoint, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { deckId, subject = "Mathematics", topic = "Core Concepts", count = 5, language } =
      (req.body || {}) as {
        deckId?: string;
        subject?: string;
        topic?: string;
        count?: number;
        language?: "EN" | "FR";
      };
    const langLabel = (language || user.language) === "FR" ? "French" : "English";
    const safeCount = Math.max(2, Math.min(12, Number(count || 5)));

    const quotaCheck = checkQuotaEligibility(user, "flashcards", 2);
    if (!quotaCheck.allowed) {
      res.status(402).json({
        error: (language || user.language) === "FR" ? quotaCheck.errorFr : quotaCheck.error,
        code: quotaCheck.code,
        quotaType: "flashcards",
        quotaSummary: quotaCheck.quotaSummary,
      });
      return;
    }

    try {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate ${safeCount} high-yield exam study flashcards in ${langLabel} for student level "${user.level}" in subject "${subject}" focusing on "${topic}". Each card should test recall clearly with a concise question front, accurate answer back, and short memory hint.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING },
                hint: { type: Type.STRING },
              },
              required: ["front", "back", "hint"],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || "[]").trim()) as Array<{
        front: string;
        back: string;
        hint?: string;
      }>;
      const cardsPayload = Array.isArray(parsed) ? parsed : [];

      if (deckId) {
        const deck = db.decks.find((d) => d.id === deckId && d.userId === user.id);
        if (deck) {
          const createdCards: Flashcard[] = cardsPayload.map((item) => ({
            id: `fc-ai-${crypto.randomUUID().slice(0, 8)}`,
            deckId: deck.id,
            front: item.front,
            back: item.back,
            hint: item.hint,
            repetitions: 0,
            intervalDays: 1,
            easeFactor: 2.5,
            nextReviewAt: Date.now() - 1000,
          }));
          deck.cards.push(...createdCards);
          const updatedQuota = consumeQuotaUsage(user, "flashcards", 2);
          saveDb();
          res.json({
            cards: createdCards,
            user: sanitizeUser(user),
            quotaSummary: updatedQuota,
            progress: computeUserProgress(user.id),
          });
          return;
        }
      }

      const updatedQuota = consumeQuotaUsage(user, "flashcards", 2);
      res.json({ cards: cardsPayload, user: sanitizeUser(user), quotaSummary: updatedQuota });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Failed to generate flashcards.";
      res.status(500).json({ error: errorMessage });
    }
  });

  app.post("/api/ai/flashcards/from-document", requireAuth, rateLimitAiEndpoint, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    try {
      const { fields, file } = await extractUploadedFile(req, {
        maxBytes: MAX_CONTRIBUTE_BYTES,
        fieldNames: ["file", "document"],
      });
      if (!file) {
        res.status(400).json({ error: "Please attach a PDF or TXT course document (max 10 MB)." });
        return;
      }
      const normMime = normalizeMime(file.mimeType, file.filename);
      if (!["application/pdf", "text/plain", "image/jpeg", "image/png"].includes(normMime)) {
        res.status(400).json({ error: "Unsupported document type. Use PDF, TXT, JPG, or PNG." });
        return;
      }
      if (!validateMagicBytes(normMime, file.buffer)) {
        res.status(400).json({ error: "File signature does not match declared file type." });
        return;
      }

      const subject = (fields.subject || user.subjects[0] || "Mathematics").trim();
      const deckId = (fields.deckId || "").trim();
      const count = Math.max(3, Math.min(15, Number(fields.count || 6)));
      const langLabel = (fields.language || user.language) === "FR" ? "French" : "English";

      const quotaCheck = checkQuotaEligibility(user, "flashcards", 2);
      if (!quotaCheck.allowed) {
        res.status(402).json({
          error: (fields.language || user.language) === "FR" ? quotaCheck.errorFr : quotaCheck.error,
          code: quotaCheck.code,
          quotaType: "flashcards",
          quotaSummary: quotaCheck.quotaSummary,
        });
        return;
      }

      const ai = getAiClient();
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      if (normMime === "text/plain") {
        parts.push({
          text: `Course text excerpt:\n${file.buffer.toString("utf8").slice(0, 18000)}`,
        });
      } else {
        parts.push({
          inlineData: {
            mimeType: normMime,
            data: file.buffer.toString("base64"),
          },
        });
      }
      parts.push({
        text: `Analyze this uploaded course document (${file.filename}) and generate ${count} exam-focused flashcards AND 4 multiple-choice quiz questions in ${langLabel} for student level "${user.level}" in subject "${subject}". Return valid JSON matching the schema.`,
      });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              cards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    hint: { type: Type.STRING },
                  },
                  required: ["front", "back", "hint"],
                },
              },
              quizQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctAnswer: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ["prompt", "options", "correctAnswer", "explanation"],
                },
              },
            },
            required: ["title", "cards"],
          },
        },
      });

      const parsed = JSON.parse((response.text || "{}").trim()) as {
        title?: string;
        cards?: Array<{ front: string; back: string; hint?: string }>;
        quizQuestions?: Array<{
          prompt: string;
          options: string[];
          correctAnswer: string;
          explanation: string;
        }>;
      };
      const cardsPayload = Array.isArray(parsed.cards) ? parsed.cards : [];

      let targetDeck = deckId ? db.decks.find((d) => d.id === deckId && d.userId === user.id) : undefined;
      if (!targetDeck) {
        targetDeck = {
          id: `deck-${crypto.randomUUID().slice(0, 8)}`,
          userId: user.id,
          title: (parsed.title || file.filename.replace(/\.[^.]+$/, "")).slice(0, 80),
          subject,
          description: `Generated from ${file.filename}`,
          createdAt: todayIsoDate(),
          cards: [],
        };
        db.decks.unshift(targetDeck);
      }

      const createdCards: Flashcard[] = cardsPayload.map((item) => ({
        id: `fc-pdf-${crypto.randomUUID().slice(0, 8)}`,
        deckId: targetDeck!.id,
        front: item.front,
        back: item.back,
        hint: item.hint,
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: Date.now() - 1000,
      }));
      targetDeck.cards.push(...createdCards);
      const updatedQuota = consumeQuotaUsage(user, "flashcards", 2);
      saveDb();
      const { userId: _u, ...deckDto } = targetDeck;
      res.status(201).json({
        deck: deckDto,
        cards: createdCards,
        quizQuestions: Array.isArray(parsed.quizQuestions) ? parsed.quizQuestions : [],
        user: sanitizeUser(user),
        quotaSummary: updatedQuota,
        progress: computeUserProgress(user.id),
      });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Failed to generate flashcards from PDF.";
      res.status(500).json({ error: errorMessage });
    }
  });

  // --- Mock Exams ---
  app.post("/api/mock-exams", requireAuth, rateLimitAiEndpoint, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const {
      title = "",
      subject = "Mathematics",
      difficulty = "Standard",
      durationMinutes = 15,
      count = 5,
      useAi = true,
      language,
    } = (req.body || {}) as {
      title?: string;
      subject?: string;
      difficulty?: "Foundation" | "Standard" | "Challenge";
      durationMinutes?: number;
      count?: number;
      useAi?: boolean;
      language?: "EN" | "FR";
    };

    const safeCount = Math.max(3, Math.min(10, Number(count || 5)));
    const lang = language || user.language;
    const langLabel = lang === "FR" ? "French" : "English";
    let questions: ExamQuestion[] = [];
    let usedAi = false;

    const buildCurriculumFallback = (): ExamQuestion[] => {
      const topics = SUBJECT_TOPICS[subject] || [`${subject} Fundamentals`];
      return Array.from({ length: safeCount }).map((_, idx) => {
        const topic = topics[idx % topics.length];
        return {
          id: `q-cur-${crypto.randomUUID().slice(0, 8)}`,
          prompt:
            lang === AppLanguage.FR
              ? `[${subject}] Question ${idx + 1} sur « ${topic} » : quelle méthode répond le mieux au barème officiel ?`
              : `[${subject}] Question ${idx + 1} on "${topic}": which approach satisfies the official mark scheme?`,
          type: QuestionType.MCQ,
          options:
            lang === AppLanguage.FR
              ? [
                  `Énoncer la loi fondamentale, poser l'application numérique et vérifier les unités pour ${topic}`,
                  "Donner uniquement un résultat arrondi sans justification",
                  "Supposer l'hypothèse sans démonstration",
                  "Aucune de ces réponses",
                ]
              : [
                  `State the governing principle, substitute SI values, and verify units for ${topic}`,
                  "Skip definitions and state only a rounded numerical figure",
                  "Assume conditions hold without justification",
                  "None of the above",
                ],
          correctAnswer:
            lang === AppLanguage.FR
              ? `Énoncer la loi fondamentale, poser l'application numérique et vérifier les unités pour ${topic}`
              : `State the governing principle, substitute SI values, and verify units for ${topic}`,
          explanation:
            lang === AppLanguage.FR
              ? `Le barème officiel attribue l'intégralité des points lorsque le principe, l'application numérique et les unités pour ${topic} sont détaillés.`
              : `Examiners award full marks when the governing law, substitution, and units for ${topic} are shown explicitly.`,
          topic,
          marks: 2,
        };
      });
    };

    if (useAi) {
      const quotaCheck = checkQuotaEligibility(user, "mock_exam_ai", 3);
      if (!quotaCheck.allowed) {
        res.status(402).json({
          error: lang === "FR" ? quotaCheck.errorFr : quotaCheck.error,
          code: quotaCheck.code,
          quotaType: "mock_exam_ai",
          quotaSummary: quotaCheck.quotaSummary,
        });
        return;
      }
      try {
        const ai = getAiClient();
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Create ${safeCount} ${difficulty} level multiple-choice exam questions in ${langLabel} tailored to student level "${user.level}" for subject "${subject}". Every question must have exactly 4 distinct options, one exact correctAnswer matching one of the options verbatim, a clear worked explanation, a topic label, and marks (1 to 3).`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  prompt: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswer: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  topic: { type: Type.STRING },
                  marks: { type: Type.INTEGER },
                },
                required: ["prompt", "options", "correctAnswer", "explanation", "topic", "marks"],
              },
            },
          },
        });
        const parsed = JSON.parse((response.text || "[]").trim()) as Array<{
          prompt: string;
          options: string[];
          correctAnswer: string;
          explanation: string;
          topic: string;
          marks: number;
        }>;
        const mapped = (Array.isArray(parsed) ? parsed : []).map((q) => ({
          id: `q-ai-${crypto.randomUUID().slice(0, 8)}`,
          prompt: q.prompt,
          type: QuestionType.MCQ,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          topic: q.topic || subject,
          marks: Number(q.marks || 2),
        }));
        if (mapped.length > 0) {
          questions = mapped;
          usedAi = true;
        } else {
          questions = buildCurriculumFallback();
        }
      } catch (err) {
        console.warn("[MockExam AI fallback]", err instanceof Error ? err.message : err);
        questions = buildCurriculumFallback();
      }
    } else {
      questions = buildCurriculumFallback();
    }

    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
    const exam: MockExam & { userId: string } = {
      id: `exam-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      title: title.trim() || `${subject} ${difficulty} Mock`,
      subject,
      difficulty,
      durationMinutes: Number(durationMinutes || 15),
      status: ExamStatus.IN_PROGRESS,
      totalMarks,
      startedAt: todayIsoDate(),
      questions,
    };

    db.mockExams.unshift(exam);
    if (usedAi) {
      consumeQuotaUsage(user, "mock_exam_ai", 3);
    } else {
      saveDb();
    }

    const { userId: _u, ...dto } = exam;
    res.status(201).json({ exam: dto, user: sanitizeUser(user) });
  });

  // --- W6: Quiz Generator (by Subject OR Uploaded Document) ---
  app.post("/api/quiz/generate", requireAuth, rateLimitAiEndpoint, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const body = (req.body || {}) as {
      source?: "subject" | "document";
      subjectId?: string;
      documentId?: string;
      difficulty?: QuizDifficulty;
      count?: number;
    };

    const source = body.source === "document" ? "document" : "subject";
    const difficulty: QuizDifficulty =
      body.difficulty === "easy" || body.difficulty === "hard" ? body.difficulty : "medium";
    const safeCount = Math.max(3, Math.min(10, Number(body.count || 5)));
    const examDifficulty: MockExam["difficulty"] =
      difficulty === "easy" ? "Foundation" : difficulty === "hard" ? "Challenge" : "Standard";
    const langLabel = user.language === AppLanguage.FR ? "French" : "English";

    let subjectName = (body.subjectId || user.subjects[0] || "Mathematics").trim();
    let title = "";
    let questions: ExamQuestion[] = [];

    if (source === "document") {
      const docId = String(body.documentId || "").trim();
      const doc = db.documents.find((d) => d.id === docId && d.userId === user.id);
      if (!doc) {
        res.status(404).json({ error: "Selected document not found." });
        return;
      }
      subjectName = doc.subject || subjectName;
      title = `${doc.title} — Quiz`;

      let docContext = String(doc.excerpt || "").trim();
      if (doc.fileUrl && doc.fileUrl.startsWith("/api/uploads/")) {
        const storedName = path.basename(doc.fileUrl);
        const absFile = path.join(UPLOADS_DIR, storedName);
        if (fs.existsSync(absFile) && (doc.mimeType === "text/plain" || doc.fileType === "TXT")) {
          const fileText = fs.readFileSync(absFile, "utf8").trim();
          if (fileText.length > docContext.length) {
            docContext = fileText.slice(0, 6000);
          }
        }
      }
      if (!docContext || docContext.length < 12) {
        res.status(400).json({ error: "Uploaded document has no readable text content to generate a quiz from." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            user.language === AppLanguage.FR
              ? "GEMINI_API_KEY est requise côté serveur pour générer un quiz à partir d'un document importé."
              : "GEMINI_API_KEY is required on the server to generate questions from an uploaded document.",
        });
        return;
      }

      const quotaCheck = checkQuotaEligibility(user, "mock_exam_ai", 1);
      if (!quotaCheck.allowed) {
        res.status(402).json({
          error: user.language === AppLanguage.FR ? quotaCheck.errorFr : quotaCheck.error,
          code: quotaCheck.code,
          quotaType: "mock_exam_ai",
          quotaSummary: quotaCheck.quotaSummary,
        });
        return;
      }

      try {
        const ai = getAiClient();
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents:
            `Create exactly ${safeCount} ${difficulty} multiple-choice quiz questions in ${langLabel} strictly grounded in the uploaded document below.\n` +
            `Document Title: ${doc.title} (Subject: ${subjectName})\n` +
            `Document Content:\n${docContext.slice(0, 5000)}\n\n` +
            `Each question must have 4 distinct options, one exact correctAnswer matching an option verbatim, a concise explanation citing the document concept, a topic tag, and marks (1-3).`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  prompt: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswer: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  topic: { type: Type.STRING },
                  marks: { type: Type.INTEGER },
                },
                required: ["prompt", "options", "correctAnswer", "explanation", "topic", "marks"],
              },
            },
          },
        });
        const parsed = JSON.parse((response.text || "[]").trim()) as Array<{
          prompt: string;
          options: string[];
          correctAnswer: string;
          explanation: string;
          topic: string;
          marks: number;
        }>;
        questions = (Array.isArray(parsed) ? parsed : []).slice(0, safeCount).map((q) => ({
          id: `q-doc-${crypto.randomUUID().slice(0, 8)}`,
          prompt: q.prompt,
          type: QuestionType.MCQ,
          options: (q.options || []).slice(0, 4),
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          topic: q.topic || doc.title,
          marks: Math.max(1, Math.min(3, Number(q.marks || 2))),
        }));
      } catch (err: unknown) {
        res.status(502).json({
          error: err instanceof Error ? err.message : "Failed to generate document quiz via AI.",
        });
        return;
      }
    } else {
      title =
        user.language === AppLanguage.FR
          ? `Quiz ${subjectName} (${difficulty})`
          : `${subjectName} Quiz (${difficulty})`;

      if (process.env.GEMINI_API_KEY) {
        try {
          const ai = getAiClient();
          const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: `Create exactly ${safeCount} ${difficulty} level multiple-choice quiz questions in ${langLabel} for student level "${user.level}" on subject "${subjectName}". Each question must have 4 distinct options, 1 exact correctAnswer matching an option verbatim, a clear explanation, topic, and marks (1 to 3).`,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctAnswer: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    topic: { type: Type.STRING },
                    marks: { type: Type.INTEGER },
                  },
                  required: ["prompt", "options", "correctAnswer", "explanation", "topic", "marks"],
                },
              },
            },
          });
          const parsed = JSON.parse((response.text || "[]").trim()) as Array<{
            prompt: string;
            options: string[];
            correctAnswer: string;
            explanation: string;
            topic: string;
            marks: number;
          }>;
          questions = (Array.isArray(parsed) ? parsed : []).slice(0, safeCount).map((q) => ({
            id: `q-sub-${crypto.randomUUID().slice(0, 8)}`,
            prompt: q.prompt,
            type: QuestionType.MCQ,
            options: (q.options || []).slice(0, 4),
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            topic: q.topic || subjectName,
            marks: Math.max(1, Math.min(3, Number(q.marks || 2))),
          }));
        } catch {
          // Fall back cleanly to curated curriculum bank below
        }
      }

      if (questions.length === 0) {
        const bank = buildFallbackBattleQuestions(subjectName, safeCount);
        questions = bank.map((q) => ({
          id: `q-bank-${crypto.randomUUID().slice(0, 8)}`,
          prompt: q.prompt,
          type: QuestionType.MCQ,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          topic: q.topic,
          marks: 2,
        }));
      }
    }

    if (questions.length === 0) {
      res.status(500).json({ error: "No quiz questions could be prepared." });
      return;
    }

    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
    const exam: MockExam & { userId: string } = {
      id: `quiz-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      title,
      subject: subjectName,
      difficulty: examDifficulty,
      durationMinutes: Math.max(5, questions.length * 2),
      status: ExamStatus.IN_PROGRESS,
      totalMarks,
      startedAt: todayIsoDate(),
      questions,
    };
    db.mockExams.unshift(exam);
    if (process.env.GEMINI_API_KEY) {
      consumeQuotaUsage(user, "mock_exam_ai", 1);
    }
    recordUserActivity(user, todayIsoDate());
    pushAdminActivityEvent({
      type: "quiz_generated",
      actorId: user.id,
      actorName: user.name,
      targetId: exam.id,
      targetLabel: exam.title,
      summary: `${user.name} generated a ${difficulty} ${source} quiz (${subjectName})`,
      summaryFr: `${user.name} a généré un quiz ${difficulty} (${subjectName})`,
    });
    saveDb();

    const { userId: _u, ...dto } = exam;
    res.status(201).json({
      quizId: exam.id,
      examId: exam.id,
      exam: dto,
      questions: dto.questions,
      user: sanitizeUser(user),
    });
  });

  app.patch("/api/mock-exams/:id/answers", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const exam = db.mockExams.find((e) => e.id === req.params.id && e.userId === req.user!.id);
    if (!exam) {
      res.status(404).json({ error: "Mock exam not found." });
      return;
    }
    const { questionId, answer } = (req.body || {}) as { questionId?: string; answer?: string };
    const q = exam.questions.find((item) => item.id === questionId);
    if (!q) {
      res.status(404).json({ error: "Question not found." });
      return;
    }
    q.userAnswer = answer;
    saveDb();
    res.json({ ok: true });
  });

  app.post("/api/mock-exams/:id/submit", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const exam = db.mockExams.find((e) => e.id === req.params.id && e.userId === user.id);
    if (!exam) {
      res.status(404).json({ error: "Mock exam not found." });
      return;
    }
    const { timeSpentSeconds = 0, answers } = (req.body || {}) as {
      timeSpentSeconds?: number;
      answers?: Record<string, string>;
    };
    if (answers && typeof answers === "object") {
      for (const q of exam.questions) {
        if (typeof answers[q.id] === "string") {
          q.userAnswer = answers[q.id];
        }
      }
    }
    const earnedMarks = exam.questions.reduce(
      (sum, q) =>
        sum +
        (q.userAnswer?.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase() ? q.marks : 0),
      0
    );
    const scorePercent = exam.totalMarks > 0 ? Math.round((earnedMarks / exam.totalMarks) * 100) : 0;

    exam.status = ExamStatus.SUBMITTED;
    exam.earnedMarks = earnedMarks;
    exam.scorePercent = scorePercent;
    exam.submittedAt = todayIsoDate();
    exam.timeSpentSeconds = Number(timeSpentSeconds || 0);

    if (!Array.isArray(db.mistakes)) db.mistakes = [];
    const userMistakesBefore = db.mistakes
      .filter((m) => m.userId === user.id)
      .map(({ userId: _u, ...m }) => m);
    const mergedUserMistakes = mergeMistakesFromExam(userMistakesBefore, exam);
    db.mistakes = [
      ...db.mistakes.filter((m) => m.userId !== user.id),
      ...mergedUserMistakes.map((m) => ({ ...m, userId: user.id })),
    ];

    user.totalMinutesStudied += Math.max(1, Math.round(Number(timeSpentSeconds || 0) / 60));
    user.xp = (user.xp || 0) + 25 + Math.round(scorePercent / 4);
    recordUserActivity(user, todayIsoDate());
    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    pushAdminActivityEvent({
      type: "exam_submitted",
      actorId: user.id,
      actorName: user.name,
      targetId: exam.id,
      targetLabel: exam.title,
      summary: `${user.name} submitted ${exam.title} (${scorePercent}%)`,
      summaryFr: `${user.name} a terminé ${exam.title} (${scorePercent}%)`,
    });
    saveDb();

    const { userId: _u, ...dto } = exam;
    res.json({
      exam: dto,
      mistakes: mergedUserMistakes,
      user: sanitizeUser(user),
      progress: computeUserProgress(user.id),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  app.get("/api/users/me/mistakes", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    if (!Array.isArray(db.mistakes)) db.mistakes = [];

    const subjectQ = String(req.query.subject || "").trim().toLowerCase();
    const sourceTypeQ = String(req.query.sourceType || "").trim();
    const statusQ = String(req.query.status || "").trim();

    const allMine: MistakeEntry[] = sortMistakesList(
      db.mistakes.filter((m) => m.userId === user.id).map(({ userId: _u, ...m }) => m)
    );
    const filtered = allMine.filter((m) => {
      if (subjectQ && subjectQ !== "all" && m.subject.toLowerCase() !== subjectQ) return false;
      if (sourceTypeQ && sourceTypeQ !== "all" && m.sourceType !== sourceTypeQ) return false;
      if (statusQ && statusQ !== "all" && m.status !== statusQ) return false;
      return true;
    });

    const pendingCount = allMine.filter((m) => m.status === "pending").length;
    const masteredCount = allMine.filter((m) => m.status === "mastered").length;

    res.json({
      mistakes: filtered,
      summary: {
        total: allMine.length,
        pending: pendingCount,
        mastered: masteredCount,
      },
    });
  });

  app.post("/api/users/me/mistakes/:id/review", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    if (!Array.isArray(db.mistakes)) db.mistakes = [];
    const target = db.mistakes.find((m) => m.id === req.params.id && m.userId === user.id);
    if (!target) {
      res.status(404).json({ error: "Mistake entry not found." });
      return;
    }

    const { selectedAnswer, isCorrect: explicitCorrect } = (req.body || {}) as {
      selectedAnswer?: string;
      isCorrect?: boolean;
    };
    const computedCorrect =
      typeof selectedAnswer === "string"
        ? selectedAnswer.trim().toLowerCase() === target.correctAnswer.trim().toLowerCase()
        : Boolean(explicitCorrect);

    const nowIso = new Date().toISOString();
    target.reviewCount = (target.reviewCount || 0) + 1;
    target.lastReviewedAt = nowIso;
    if (typeof selectedAnswer === "string") {
      target.userAnswer = selectedAnswer;
    }

    if (computedCorrect) {
      target.status = "mastered";
      user.xp = (user.xp || 0) + 5;
    } else {
      target.status = "pending";
      target.errorCount = (target.errorCount || 1) + 1;
      target.lastMissedAt = nowIso;
    }

    recordUserActivity(user, todayIsoDate());
    saveDb();

    const { userId: _u, ...dto } = target;
    res.json({
      mistake: dto,
      isCorrect: computedCorrect,
      user: sanitizeUser(user),
    });
  });

  // --- Q1 & Q2 & Q3: Study Groups, Moderation, Invite Codes & WhatsApp Messaging ---
  app.get("/api/study-groups", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    const subjectQ = String(req.query.subject || "").trim().toLowerCase();
    const levelQ = String(req.query.level || "").trim().toLowerCase();
    const languageQ = String(req.query.language || "").trim().toUpperCase();
    const textQ = String(req.query.q || "").trim().toLowerCase();
    const officialOnly = req.query.officialOnly === "true";

    const filtered = db.studyGroups
      .filter((g) => {
        if (g.deletedAt) return false;
        if (
          g.visibility === "private" &&
          !g.memberIds.includes(user.id) &&
          !isAdminRole(user.role)
        ) {
          return false;
        }
        if (officialOnly && !g.isOfficial) return false;
        if (subjectQ && g.subject.toLowerCase() !== subjectQ) return false;
        if (levelQ && g.level.toLowerCase() !== levelQ) return false;
        if ((languageQ === "EN" || languageQ === "FR") && g.language !== languageQ) return false;
        if (textQ) {
          const hay = `${g.name} ${g.subject} ${g.level} ${g.description}`.toLowerCase();
          if (!hay.includes(textQ)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.isOfficial) - Number(a.isOfficial));

    res.json({
      groups: filtered.map((g) => toStudyGroupDto(g, user.id)),
    });
  });

  app.get("/api/study-groups/recommended", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    const userSubjects = new Set((user.subjects || []).map((s) => s.toLowerCase()));
    const userLevel = (user.level || "").toLowerCase();

    const scored = db.studyGroups
      .filter((g) => !g.deletedAt && g.visibility !== "private" && !g.bannedUserIds?.includes(user.id))
      .map((g) => {
        let score = 0;
        if (g.isOfficial) score += 3;
        if (userSubjects.has(g.subject.toLowerCase())) score += 5;
        if (userLevel && g.level.toLowerCase() === userLevel) score += 4;
        if (g.language === user.language) score += 2;
        return { g, score };
      })
      .filter((x) => x.score > 0 || x.g.isOfficial)
      .sort((a, b) => b.score - a.score || b.g.memberIds.length - a.g.memberIds.length)
      .slice(0, 10)
      .map((x) => toStudyGroupDto(x.g, user.id));

    res.json({ groups: scored });
  });

  app.post("/api/study-groups/join-by-code", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const code = String((req.body as { inviteCode?: string })?.inviteCode || "")
      .trim()
      .toUpperCase();
    if (!code) {
      res.status(400).json({ error: "Invite code is required." });
      return;
    }
    const group = db.studyGroups.find(
      (g) => !g.deletedAt && g.inviteCode?.toUpperCase() === code
    );
    if (!group) {
      res.status(404).json({ error: "Invalid or expired group invite code." });
      return;
    }
    if (group.bannedUserIds?.includes(user.id)) {
      res.status(403).json({ error: "You cannot join this study group." });
      return;
    }
    if (!group.memberIds.includes(user.id)) {
      group.memberIds.push(user.id);
      group.members[user.id] = {
        userId: user.id,
        role: "member",
        joinedAt: todayIsoDate(),
        notificationPref: "all",
      };
    }
    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    saveDb();
    res.json({
      group: toStudyGroupDto(group, user.id, true),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  app.post("/api/study-groups", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const body = (req.body || {}) as {
      name?: string;
      subject?: string;
      level?: string;
      language?: AppLanguage;
      description?: string;
      rules?: string;
      visibility?: "public" | "private";
      coverImageUrl?: string;
      isOfficial?: boolean;
    };

    const cleanName = (body.name || "").trim();
    if (cleanName.length < 3 || cleanName.length > 80) {
      res.status(400).json({ error: "Group name must be between 3 and 80 characters." });
      return;
    }

    const isSiteAdmin = isAdminRole(user.role);
    if (body.isOfficial === true && !isSiteAdmin) {
      res.status(403).json({ error: "Only administrators can create official study groups." });
      return;
    }

    if (!isSiteAdmin) {
      const ownActiveGroups = db.studyGroups.filter(
        (g) => !g.deletedAt && !g.isOfficial && g.createdBy === user.id
      ).length;
      if (ownActiveGroups >= MAX_STUDENT_GROUPS) {
        res.status(400).json({
          error: `Anti-spam limit reached: you can create up to ${MAX_STUDENT_GROUPS} active study groups.`,
        });
        return;
      }
    }

    const isOfficial = isSiteAdmin ? body.isOfficial !== false : false;
    const inviteCode = `MIND-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const group: StoredStudyGroup = {
      id: `grp-${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      subject: (body.subject || user.subjects[0] || "Mathematics").trim(),
      level: (body.level || user.level || "General").trim(),
      language: body.language === AppLanguage.FR ? AppLanguage.FR : user.language || AppLanguage.EN,
      description: (body.description || "").trim() || `${body.subject || "Study"} peer group`,
      coverImageUrl: body.coverImageUrl?.trim() || undefined,
      rules: body.rules?.trim() || undefined,
      visibility: body.visibility === "private" ? "private" : "public",
      isOfficial,
      inviteCode,
      createdBy: user.id,
      createdByName: user.name,
      createdAt: todayIsoDate(),
      memberIds: [user.id],
      members: {
        [user.id]: {
          userId: user.id,
          role: "owner",
          joinedAt: todayIsoDate(),
          notificationPref: "all",
        },
      },
      bannedUserIds: [],
      messages: [],
    };
    db.studyGroups.unshift(group);
    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    saveDb();
    res.status(201).json({
      group: toStudyGroupDto(group, user.id, true),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  app.get("/api/study-groups/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    if (group.bannedUserIds?.includes(user.id)) {
      res.status(403).json({ error: "You do not have access to this study group." });
      return;
    }
    if (
      group.visibility === "private" &&
      !group.memberIds.includes(user.id) &&
      !isAdminRole(user.role)
    ) {
      res.status(403).json({ error: "This is a private study group. Join with an invite code." });
      return;
    }
    res.json({ group: toStudyGroupDto(group, user.id, true) });
  });

  app.patch("/api/study-groups/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    const memberRole = group.members?.[user.id]?.role;
    const canManage = isAdminRole(user.role) || memberRole === "owner" || memberRole === "admin";
    if (!canManage) {
      res.status(403).json({ error: "Only group admins or moderators can update this group." });
      return;
    }

    const body = (req.body || {}) as Partial<StoredStudyGroup>;
    if (typeof body.name === "string" && body.name.trim().length >= 3) {
      group.name = body.name.trim().slice(0, 80);
    }
    if (typeof body.subject === "string" && body.subject.trim()) {
      group.subject = body.subject.trim();
    }
    if (typeof body.level === "string" && body.level.trim()) {
      group.level = body.level.trim();
    }
    if (body.language === AppLanguage.EN || body.language === AppLanguage.FR) {
      group.language = body.language;
    }
    if (typeof body.description === "string") {
      group.description = body.description.trim();
    }
    if (typeof body.rules === "string") {
      group.rules = body.rules.trim();
    }
    if (body.visibility === "public" || body.visibility === "private") {
      group.visibility = body.visibility;
    }
    if (typeof body.coverImageUrl === "string") {
      group.coverImageUrl = body.coverImageUrl.trim() || undefined;
    }
    saveDb();
    const dto = toStudyGroupDto(group, user.id, true);
    broadcastRoom(`group:${group.id}`, "group:updated", { groupId: group.id });
    res.json({ group: dto });
  });

  app.delete("/api/study-groups/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    const memberRole = group.members?.[user.id]?.role;
    if (!isAdminRole(user.role) && memberRole !== "owner") {
      res.status(403).json({ error: "Only the group owner or a site administrator can delete this group." });
      return;
    }
    group.deletedAt = new Date().toISOString();
    saveDb();
    broadcastRoom(`group:${group.id}`, "group:deleted", { groupId: group.id });
    res.json({ ok: true, id: group.id });
  });

  app.post("/api/study-groups/:id/join", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    if (group.suspended) {
      res.status(403).json({ error: "This study group has been suspended by an administrator." });
      return;
    }
    if (group.bannedUserIds?.includes(user.id)) {
      res.status(403).json({ error: "You were removed from this study group." });
      return;
    }
    if (group.visibility === "private" && !group.memberIds.includes(user.id) && !isAdminRole(user.role)) {
      res.status(403).json({ error: "Private groups require an invite code to join." });
      return;
    }
    if (!group.memberIds.includes(user.id)) {
      group.memberIds.push(user.id);
      group.members[user.id] = {
        userId: user.id,
        role: "member",
        joinedAt: todayIsoDate(),
        notificationPref: "all",
      };
    }
    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    saveDb();
    res.json({
      group: toStudyGroupDto(group, user.id, true),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  app.post("/api/study-groups/:id/leave", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    group.memberIds = group.memberIds.filter((id) => id !== user.id);
    delete group.members[user.id];
    saveDb();
    res.json({ group: toStudyGroupDto(group, user.id, true) });
  });

  app.post("/api/study-groups/:id/toggle-join", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    if (group.memberIds.includes(user.id)) {
      group.memberIds = group.memberIds.filter((id) => id !== user.id);
      delete group.members[user.id];
    } else {
      if (group.bannedUserIds?.includes(user.id)) {
        res.status(403).json({ error: "You were removed from this study group." });
        return;
      }
      if (group.visibility === "private" && !isAdminRole(user.role)) {
        res.status(403).json({ error: "Private groups require an invite code." });
        return;
      }
      group.memberIds.push(user.id);
      group.members[user.id] = {
        userId: user.id,
        role: "member",
        joinedAt: todayIsoDate(),
        notificationPref: "all",
      };
    }
    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    saveDb();
    res.json({
      group: toStudyGroupDto(group, user.id, true),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  app.post("/api/study-groups/:id/invite", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    if (!group.memberIds.includes(user.id) && !isAdminRole(user.role)) {
      res.status(403).json({ error: "Join the group before creating an invite link." });
      return;
    }
    const regenerate = Boolean((req.body as { regenerate?: boolean })?.regenerate);
    const memberRole = group.members?.[user.id]?.role;
    if ((regenerate && (memberRole === "owner" || memberRole === "admin" || isAdminRole(user.role))) || !group.inviteCode) {
      group.inviteCode = `MIND-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      saveDb();
    }
    res.json({
      inviteCode: group.inviteCode,
      inviteHashUrl: `#/groups?code=${group.inviteCode}`,
      group: toStudyGroupDto(group, user.id, true),
    });
  });

  app.patch("/api/study-groups/:id/preferences", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group || !group.memberIds.includes(user.id)) {
      res.status(404).json({ error: "Study group membership not found." });
      return;
    }
    const pref = (req.body as { notificationPref?: "all" | "mentions" | "muted" })?.notificationPref;
    if (pref === "all" || pref === "mentions" || pref === "muted") {
      group.members[user.id].notificationPref = pref;
      saveDb();
    }
    res.json({ group: toStudyGroupDto(group, user.id, true) });
  });

  app.post(
    "/api/study-groups/:id/members/:targetId/promote",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
      if (!group) {
        res.status(404).json({ error: "Study group not found." });
        return;
      }
      const actorRole = group.members?.[user.id]?.role;
      if (!isAdminRole(user.role) && actorRole !== "owner" && actorRole !== "admin") {
        res.status(403).json({ error: "Insufficient permissions." });
        return;
      }
      const targetId = req.params.targetId;
      const targetMember = group.members?.[targetId];
      if (!targetMember) {
        res.status(404).json({ error: "Target user is not a member." });
        return;
      }
      if (targetMember.role === "owner") {
        res.status(400).json({ error: "Cannot change group owner role." });
        return;
      }
      const nextRole = (req.body as { role?: "admin" | "member" })?.role === "member" ? "member" : "admin";
      targetMember.role = nextRole;
      saveDb();
      res.json({ group: toStudyGroupDto(group, user.id, true) });
    }
  );

  app.post(
    "/api/study-groups/:id/members/:targetId/ban",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
      if (!group) {
        res.status(404).json({ error: "Study group not found." });
        return;
      }
      const actorRole = group.members?.[user.id]?.role;
      if (!isAdminRole(user.role) && actorRole !== "owner" && actorRole !== "admin") {
        res.status(403).json({ error: "Insufficient permissions." });
        return;
      }
      const targetId = req.params.targetId;
      if (targetId === group.createdBy) {
        res.status(400).json({ error: "Cannot ban the group owner." });
        return;
      }
      if (!group.bannedUserIds.includes(targetId)) {
        group.bannedUserIds.push(targetId);
      }
      group.memberIds = group.memberIds.filter((id) => id !== targetId);
      delete group.members[targetId];
      saveDb();
      broadcastRoom(`group:${group.id}`, "group:member_removed", { groupId: group.id, userId: targetId });
      res.json({ group: toStudyGroupDto(group, user.id, true) });
    }
  );

  app.get("/api/study-groups/:id/messages", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    const viewerBlocked = new Set(Array.isArray(user.blockedUserIds) ? user.blockedUserIds : []);
    const q = String(req.query.q || "").trim().toLowerCase();
    const senderQ = String(req.query.sender || "").trim().toLowerCase();
    const dateFilter = String(req.query.date || "").trim();
    const filter = String(req.query.filter || "all").trim();
    const beforeId = String(req.query.before || "").trim();
    const limitRaw = Number(req.query.limit || 50);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(10, Math.floor(limitRaw)), 100) : 50;

    let items = (group.messages || []).filter((m) => !viewerBlocked.has(m.senderId));
    if (q) {
      items = items.filter((m) => {
        if (m.deletedAt) return false;
        const hay = `${m.content} ${m.mediaName || ""} ${m.senderName}`.toLowerCase();
        return hay.includes(q);
      });
    }
    if (senderQ) {
      items = items.filter((m) => m.senderName.toLowerCase().includes(senderQ));
    }
    if (dateFilter) {
      items = items.filter(
        (m) => (m.timestamp || "").includes(dateFilter) || (m.editedAt || "").includes(dateFilter)
      );
    }
    if (filter === "media") {
      items = items.filter((m) => !m.deletedAt && Boolean(m.mediaUrl));
    } else if (filter === "unread") {
      items = items.filter(
        (m) =>
          !m.deletedAt &&
          m.senderId !== user.id &&
          !(Array.isArray(m.readBy) && m.readBy.includes(user.id))
      );
    }

    const totalCount = items.length;
    let endIdx = items.length;
    if (beforeId) {
      const foundIdx = items.findIndex((m) => m.id === beforeId);
      if (foundIdx >= 0) endIdx = foundIdx;
    }
    const startIdx = Math.max(0, endIdx - limit);
    const pageSlice = items.slice(startIdx, endIdx).map((m) => toGroupMessageDto(m, user.id));
    const hasMore = startIdx > 0;
    const nextBefore = hasMore && pageSlice.length > 0 ? pageSlice[0].id : undefined;

    res.json({
      group: toStudyGroupDto(group, user.id, true),
      messages: pageSlice,
      hasMore,
      nextBefore,
      totalCount,
    });
  });

  app.post("/api/study-groups/:id/messages", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    if (group.suspended) {
      res.status(403).json({ error: "This study group has been suspended by an administrator." });
      return;
    }
    if (group.bannedUserIds?.includes(user.id)) {
      res.status(403).json({ error: "You are banned from posting in this group." });
      return;
    }
    const body = (req.body || {}) as {
      content?: string;
      messageType?: ChatMessageType;
      mediaUrl?: string;
      mediaName?: string;
      mediaMime?: string;
      mediaDurationSec?: number;
      replyToId?: string;
    };
    const content = String(body.content || "").trim();
    const messageType: ChatMessageType = body.messageType || "text";
    if (!content && !body.mediaUrl) {
      res.status(400).json({ error: "Message content or attachment is required." });
      return;
    }
    if (
      body.mediaUrl &&
      !String(body.mediaUrl).startsWith("/api/uploads/") &&
      !String(body.mediaUrl).startsWith("/api/past-papers/")
    ) {
      res.status(400).json({ error: "Invalid attachment URL." });
      return;
    }

    if (!group.memberIds.includes(user.id)) {
      group.memberIds.push(user.id);
      group.members[user.id] = {
        userId: user.id,
        role: "member",
        joinedAt: todayIsoDate(),
        notificationPref: "all",
      };
    }

    let replyPreview: ReplyQuote | undefined;
    if (body.replyToId) {
      const refMsg = group.messages.find((m) => m.id === body.replyToId);
      if (refMsg) {
        replyPreview = {
          id: refMsg.id,
          senderName: refMsg.senderName,
          content: refMsg.deletedAt ? "(deleted)" : refMsg.content || refMsg.mediaName || refMsg.messageType,
          messageType: refMsg.messageType || "text",
        };
      }
    }

    const msg: StoredGroupMessage = {
      id: `gm-${crypto.randomUUID().slice(0, 8)}`,
      senderId: user.id,
      senderName: user.name,
      senderInitials: getInitials(user.name),
      senderAvatarUrl: user.avatarUrl,
      content,
      messageType,
      mediaUrl: body.mediaUrl,
      mediaName: body.mediaName,
      mediaMime: body.mediaMime,
      mediaDurationSec: body.mediaDurationSec,
      replyToId: body.replyToId,
      replyPreview,
      readBy: [user.id],
      timestamp: currentTimeHHMM(),
    };
    group.messages.push(msg);

    // Notify unmuted members (respecting preferences & quiet hours + FCM push)
    for (const memberId of group.memberIds) {
      if (memberId === user.id) continue;
      const memberPref = group.members[memberId]?.notificationPref || "all";
      if (memberPref === "muted") continue;
      createUserNotificationAndPush({
        userId: memberId,
        type: "GROUP_MESSAGE",
        category: "COMMUNITY",
        title: `${group.name}: ${user.name}`,
        titleFr: `${group.name} : ${user.name}`,
        body: content || `[${messageType}]`,
        bodyFr: content || `[${messageType}]`,
        targetRoute: `/groups/${group.id}`,
        data: { groupId: group.id },
      });
    }

    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    recordUserActivity(user, todayIsoDate());
    pushAdminActivityEvent({
      type: "group_message",
      actorId: user.id,
      actorName: user.name,
      targetId: group.id,
      targetLabel: group.name,
      summary: `${user.name} posted in ${group.name}`,
      summaryFr: `${user.name} a envoyé un message dans ${group.name}`,
    });
    saveDb();

    broadcastRoom(`group:${group.id}`, "message:created", {
      groupId: group.id,
      message: toGroupMessageDto(msg, "__ws__"),
    });

    res.status(201).json({
      message: toGroupMessageDto(msg, user.id),
      group: toStudyGroupDto(group, user.id, true),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  app.patch(
    "/api/study-groups/:id/messages/:msgId",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
      const msg = group?.messages.find((m) => m.id === req.params.msgId && !m.deletedAt);
      if (!group || !msg) {
        res.status(404).json({ error: "Message not found." });
        return;
      }
      if (msg.senderId !== user.id) {
        res.status(403).json({ error: "You can only edit your own messages." });
        return;
      }
      const nextContent = String((req.body as { content?: string })?.content || "").trim();
      if (!nextContent) {
        res.status(400).json({ error: "Message content cannot be empty." });
        return;
      }
      msg.content = nextContent;
      msg.editedAt = currentTimeHHMM();
      saveDb();
      broadcastRoom(`group:${group.id}`, "message:updated", {
        groupId: group.id,
        message: toGroupMessageDto(msg, "__ws__"),
      });
      res.json({
        message: toGroupMessageDto(msg, user.id),
        group: toStudyGroupDto(group, user.id, true),
      });
    }
  );

  app.delete(
    "/api/study-groups/:id/messages/:msgId",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
      const msg = group?.messages.find((m) => m.id === req.params.msgId);
      if (!group || !msg) {
        res.status(404).json({ error: "Message not found." });
        return;
      }
      const actorRole = group.members?.[user.id]?.role;
      const canDelete =
        msg.senderId === user.id || isAdminRole(user.role) || actorRole === "owner" || actorRole === "admin";
      if (!canDelete) {
        res.status(403).json({ error: "Insufficient permissions to delete this message." });
        return;
      }
      msg.deletedAt = new Date().toISOString();
      msg.content = "";
      saveDb();
      broadcastRoom(`group:${group.id}`, "message:deleted", {
        groupId: group.id,
        messageId: msg.id,
        deletedAt: msg.deletedAt,
      });
      res.json({ ok: true, group: toStudyGroupDto(group, user.id, true) });
    }
  );

  app.post(
    "/api/study-groups/:id/messages/:msgId/reactions",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const emoji = String((req.body as { emoji?: string })?.emoji || "").trim();
      if (!ALLOWED_REACTION_EMOJIS.has(emoji)) {
        res.status(400).json({ error: "Unsupported reaction emoji." });
        return;
      }
      const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
      const msg = group?.messages.find((m) => m.id === req.params.msgId && !m.deletedAt);
      if (!group || !msg) {
        res.status(404).json({ error: "Message not found." });
        return;
      }
      if (group.bannedUserIds?.includes(user.id)) {
        res.status(403).json({ error: "Banned from group." });
        return;
      }
      msg.reactions = toggleReactionList(msg.reactions, emoji, user.id, user.name);
      saveDb();
      broadcastRoom(`group:${group.id}`, "message:reaction", {
        groupId: group.id,
        messageId: msg.id,
        reactions: msg.reactions,
      });
      res.json({ messageId: msg.id, reactions: msg.reactions });
    }
  );

  app.post(
    "/api/study-groups/:id/messages/:msgId/read",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
      if (!group) {
        res.status(404).json({ error: "Study group not found." });
        return;
      }
      const msg = group.messages.find((m) => m.id === req.params.msgId);
      if (!msg) {
        res.status(404).json({ error: "Message not found." });
        return;
      }
      if (!msg.readBy.includes(user.id)) {
        msg.readBy.push(user.id);
      }
      if (group.members?.[user.id]) {
        group.members[user.id].lastReadAt = new Date().toISOString();
      }
      saveDb();
      broadcastRoom(`group:${group.id}`, "message:read", {
        groupId: group.id,
        messageId: msg.id,
        userId: user.id,
        readBy: msg.readBy,
      });
      res.json({ readBy: msg.readBy });
    }
  );

  app.post("/api/study-groups/:id/read-all", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    let changed = false;
    for (const msg of group.messages) {
      if (!msg.readBy.includes(user.id)) {
        msg.readBy.push(user.id);
        changed = true;
      }
    }
    if (group.members?.[user.id]) {
      group.members[user.id].lastReadAt = new Date().toISOString();
    }
    if (changed) {
      saveDb();
      broadcastRoom(`group:${group.id}`, "group:read_all", {
        groupId: group.id,
        userId: user.id,
      });
    }
    res.json({ ok: true });
  });

  // --- Q4 + R1: Peer Search, Followers Graph & Public Profile ---
  app.get("/api/users/search", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const q = String(req.query.q || "").trim().toLowerCase();
    const friendIds = user.friendIds || [];
    const blockedSet = new Set(Array.isArray(user.blockedUserIds) ? user.blockedUserIds : []);
    const results = Object.values(db.users)
      .filter((u) => {
        if (u.id === user.id || !u.emailVerified || blockedSet.has(u.id)) return false;
        if (Array.isArray(u.blockedUserIds) && u.blockedUserIds.includes(user.id)) return false;
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          u.level.toLowerCase().includes(q) ||
          (u.school || "").toLowerCase().includes(q) ||
          (u.city || "").toLowerCase().includes(q)
        );
      })
      .slice(0, 30)
      .map((u) => toPeerSummary(u, friendIds, user.id));

    res.json({ users: results });
  });

  app.post("/api/users/me/ai-consent", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const body = (req.body || {}) as { accepted?: boolean; provider?: string };
    if (body.accepted === false) {
      user.aiConsentGivenAt = undefined;
      user.aiConsentProvider = undefined;
    } else {
      user.aiConsentGivenAt = new Date().toISOString();
      user.aiConsentProvider =
        typeof body.provider === "string" && body.provider.trim()
          ? body.provider.trim().slice(0, 80)
          : "Google Gemini";
    }
    saveDb();
    res.json({ user: sanitizeUser(user) });
  });

  app.get("/api/users/me/blocked", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const ids = Array.isArray(user.blockedUserIds) ? user.blockedUserIds : [];
    const blockedUsers = ids
      .map((id) => db.users[id])
      .filter((u): u is ServerUser => Boolean(u))
      .map((u) => toPeerSummary(u, user.friendIds || [], user.id));
    res.json({ blockedUserIds: ids, blockedUsers });
  });

  app.post("/api/users/me/block/:targetId", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const targetId = String(req.params.targetId || "").trim();
    const target = db.users[targetId];
    if (!target || target.id === user.id) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    if (!Array.isArray(user.blockedUserIds)) user.blockedUserIds = [];
    if (!user.blockedUserIds.includes(targetId)) {
      user.blockedUserIds.push(targetId);
    }
    user.friendIds = (user.friendIds || []).filter((id) => id !== targetId);
    db.followers = db.followers.filter(
      (f) => !(f.followerId === user.id && f.followedId === targetId)
    );
    saveDb();
    const blockedUsers = user.blockedUserIds
      .map((id) => db.users[id])
      .filter((u): u is ServerUser => Boolean(u))
      .map((u) => toPeerSummary(u, user.friendIds || [], user.id));
    res.json({
      blockedUserIds: user.blockedUserIds,
      blockedUsers,
      user: sanitizeUser(user),
    });
  });

  app.delete("/api/users/me/block/:targetId", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const targetId = String(req.params.targetId || "").trim();
    user.blockedUserIds = (user.blockedUserIds || []).filter((id) => id !== targetId);
    saveDb();
    const blockedUsers = user.blockedUserIds
      .map((id) => db.users[id])
      .filter((u): u is ServerUser => Boolean(u))
      .map((u) => toPeerSummary(u, user.friendIds || [], user.id));
    res.json({
      blockedUserIds: user.blockedUserIds,
      blockedUsers,
      user: sanitizeUser(user),
    });
  });

  app.get("/api/users/me/friends", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const friends = (Array.isArray(user.friendIds) ? user.friendIds : [])
      .map((fid) => db.users[fid])
      .filter((u): u is ServerUser => Boolean(u))
      .map(toFriendScoreSummary);
    res.json({ friends });
  });

  app.post("/api/users/me/friends/:targetId", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const target = db.users[req.params.targetId];
    if (!target || target.id === user.id) {
      res.status(404).json({ error: "Peer not found." });
      return;
    }
    if (!Array.isArray(user.friendIds)) user.friendIds = [];
    const exists = user.friendIds.includes(target.id);
    user.friendIds = exists
      ? user.friendIds.filter((id) => id !== target.id)
      : [...user.friendIds, target.id];
    saveDb();
    const friends = user.friendIds
      .map((fid) => db.users[fid])
      .filter((u): u is ServerUser => Boolean(u))
      .map(toFriendScoreSummary);
    res.json({ isFriend: !exists, friends, user: sanitizeUser(user) });
  });

  app.post("/api/users/me/favorites/toggle", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { itemId } = (req.body || {}) as { itemId?: string };
    const cleanId = typeof itemId === "string" ? itemId.trim().slice(0, 120) : "";
    if (!cleanId) {
      res.status(400).json({ error: "Invalid favorite itemId." });
      return;
    }
    if (!Array.isArray(user.favoriteIds)) user.favoriteIds = [];
    const exists = user.favoriteIds.includes(cleanId);
    user.favoriteIds = exists
      ? user.favoriteIds.filter((id) => id !== cleanId)
      : [...user.favoriteIds, cleanId];
    saveDb();
    res.json({
      isFavorite: !exists,
      favoriteIds: user.favoriteIds,
      user: sanitizeUser(user),
    });
  });

  app.put("/api/users/me/favorites", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { favoriteIds } = (req.body || {}) as { favoriteIds?: unknown };
    if (!Array.isArray(favoriteIds)) {
      res.status(400).json({ error: "favoriteIds array required." });
      return;
    }
    user.favoriteIds = Array.from(
      new Set(
        favoriteIds
          .filter((id): id is string => typeof id === "string")
          .map((id) => id.trim().slice(0, 120))
          .filter(Boolean)
      )
    ).slice(0, 500);
    saveDb();
    res.json({
      favoriteIds: user.favoriteIds,
      user: sanitizeUser(user),
    });
  });

  app.post("/api/users/:id/follow", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const target = db.users[req.params.id];
    if (!target || target.id === user.id) {
      res.status(404).json({ error: "User not found or cannot follow yourself." });
      return;
    }
    const existing = db.followers.find(
      (f) => f.followerId === user.id && f.followedId === target.id
    );
    if (existing) {
      const counts = countUserFollowers(target.id);
      res.status(200).json({
        following: true,
        followersCount: counts.followersCount,
        followingCount: counts.followingCount,
        user: sanitizeUser(user),
      });
      return;
    }
    db.followers.push({
      followerId: user.id,
      followedId: target.id,
      createdAt: new Date().toISOString(),
    });
    createUserNotificationAndPush({
      userId: target.id,
      type: "SYSTEM",
      category: "SOCIAL",
      title: `${user.name} started following you`,
      titleFr: `${user.name} vous suit désormais`,
      body: "View their student profile or send a quick study message.",
      bodyFr: "Consultez son profil étudiant ou envoyez un message.",
      targetRoute: `/users/${user.id}`,
    });
    saveDb();
    const counts = countUserFollowers(target.id);
    res.status(201).json({
      following: true,
      followersCount: counts.followersCount,
      followingCount: counts.followingCount,
      user: sanitizeUser(user),
    });
  });

  app.delete("/api/users/:id/follow", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const target = db.users[req.params.id];
    if (!target) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    db.followers = db.followers.filter(
      (f) => !(f.followerId === user.id && f.followedId === target.id)
    );
    saveDb();
    res.status(204).end();
  });

  app.get("/api/users/:id/followers", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const target = db.users[req.params.id];
    if (!target) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Math.min(50, Number(req.query.limit || 20)));
    const rels = db.followers
      .filter((f) => f.followedId === target.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const total = rels.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = rels.slice((page - 1) * limit, page * limit);
    const items = slice
      .map((r) => {
        const u = db.users[r.followerId];
        return u ? toFollowerSummary(u, req.user!.id, r.createdAt) : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    res.json({ items, total, page, limit, totalPages });
  });

  app.get("/api/users/:id/following", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const target = db.users[req.params.id];
    if (!target) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Math.min(50, Number(req.query.limit || 20)));
    const rels = db.followers
      .filter((f) => f.followerId === target.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const total = rels.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = rels.slice((page - 1) * limit, page * limit);
    const items = slice
      .map((r) => {
        const u = db.users[r.followedId];
        return u ? toFollowerSummary(u, req.user!.id, r.createdAt) : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    res.json({ items, total, page, limit, totalPages });
  });

  app.get("/api/users/:id/stats", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const target = db.users[req.params.id];
    if (!target) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    res.json(buildUserStats(target.id));
  });

  app.get("/api/users/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const payload = buildPublicUserProfile(req.params.id, req.user!.id);
    if (!payload) {
      res.status(404).json({ error: "User profile not found." });
      return;
    }
    res.json(payload);
  });

  app.get("/api/dm/conversations", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const conversations = db.directConversations
      .filter((c) => c.participantIds.includes(user.id))
      .map((c) => toDirectConversationDto(c, user.id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
    res.json({ conversations });
  });

  app.post("/api/dm/conversations", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const recipientId = String((req.body as { recipientId?: string })?.recipientId || "").trim();
    const recipient = db.users[recipientId];
    if (!recipient || recipient.id === user.id || !recipient.emailVerified) {
      res.status(404).json({ error: "Recipient student not found." });
      return;
    }
    if (
      user.blockedUserIds?.includes(recipientId) ||
      recipient.blockedUserIds?.includes(user.id)
    ) {
      res.status(403).json({ error: "Messaging is blocked between these users." });
      return;
    }
    let conv = db.directConversations.find(
      (c) => c.participantIds.includes(user.id) && c.participantIds.includes(recipientId)
    );
    if (!conv) {
      conv = {
        id: `dm-${crypto.randomUUID().slice(0, 8)}`,
        participantIds: [user.id, recipientId],
        createdAt: todayIsoDate(),
        lastMessageAt: new Date().toISOString(),
      };
      db.directConversations.unshift(conv);
      saveDb();
    }
    res.status(201).json({ conversation: toDirectConversationDto(conv, user.id) });
  });

  app.get("/api/dm/conversations/:id/messages", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const conv = db.directConversations.find(
      (c) => c.id === req.params.id && c.participantIds.includes(user.id)
    );
    if (!conv) {
      res.status(404).json({ error: "Direct conversation not found." });
      return;
    }

    const nowIso = new Date().toISOString();
    let deliveredChanged = false;
    for (const m of db.directMessages) {
      if (m.conversationId === conv.id && m.senderId !== user.id && !m.deliveredAt) {
        m.deliveredAt = nowIso;
        deliveredChanged = true;
      }
    }
    if (deliveredChanged) {
      saveDb();
      broadcastRoom(`dm:${conv.id}`, "dm:delivered", {
        conversationId: conv.id,
        recipientId: user.id,
        deliveredAt: nowIso,
      });
    }

    const deletedCutoff = conv.deletedAtBy?.[user.id];
    const q = String(req.query.q || "").trim().toLowerCase();
    const senderQ = String(req.query.sender || "").trim().toLowerCase();
    const dateFilter = String(req.query.date || "").trim();
    const filter = String(req.query.filter || "all").trim();
    const beforeId = String(req.query.before || "").trim();
    const limitRaw = Number(req.query.limit || 50);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(10, Math.floor(limitRaw)), 100) : 50;

    let items = db.directMessages.filter(
      (m) =>
        m.conversationId === conv.id &&
        (!deletedCutoff || (m.createdAtIso || "") > deletedCutoff)
    );
    if (q) {
      items = items.filter((m) => {
        if (m.deletedAt) return false;
        const hay = `${m.content} ${m.mediaName || ""} ${m.senderName}`.toLowerCase();
        return hay.includes(q);
      });
    }
    if (senderQ) {
      items = items.filter((m) => m.senderName.toLowerCase().includes(senderQ));
    }
    if (dateFilter) {
      items = items.filter(
        (m) => (m.createdAtIso || "").startsWith(dateFilter) || (m.timestamp || "").includes(dateFilter)
      );
    }
    if (filter === "media") {
      items = items.filter((m) => !m.deletedAt && Boolean(m.mediaUrl));
    } else if (filter === "unread") {
      items = items.filter((m) => !m.deletedAt && m.senderId !== user.id && !m.readAt);
    }

    const totalCount = items.length;
    let endIdx = items.length;
    if (beforeId) {
      const foundIdx = items.findIndex((m) => m.id === beforeId);
      if (foundIdx >= 0) endIdx = foundIdx;
    }
    const startIdx = Math.max(0, endIdx - limit);
    const messages = items.slice(startIdx, endIdx).map((m) => toDirectMessageDto(m, user.id));
    const hasMore = startIdx > 0;
    const nextBefore = hasMore && messages.length > 0 ? messages[0].id : undefined;

    res.json({
      conversation: toDirectConversationDto(conv, user.id),
      messages,
      hasMore,
      nextBefore,
      totalCount,
    });
  });

  app.post("/api/dm/conversations/:id/messages", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const conv = db.directConversations.find(
      (c) => c.id === req.params.id && c.participantIds.includes(user.id)
    );
    if (!conv) {
      res.status(404).json({ error: "Direct conversation not found." });
      return;
    }

    const peerId = conv.participantIds.find((id) => id !== user.id);
    const peerUser = peerId ? db.users[peerId] : undefined;
    if (
      peerId &&
      (user.blockedUserIds?.includes(peerId) || peerUser?.blockedUserIds?.includes(user.id))
    ) {
      res.status(403).json({ error: "Messaging is blocked between these users." });
      return;
    }

    const body = (req.body || {}) as {
      content?: string;
      messageType?: ChatMessageType;
      mediaUrl?: string;
      mediaName?: string;
      mediaMime?: string;
      mediaDurationSec?: number;
      replyToId?: string;
    };
    const content = String(body.content || "").trim();
    const messageType: ChatMessageType = body.messageType || "text";
    if (!content && !body.mediaUrl) {
      res.status(400).json({ error: "Message content or attachment is required." });
      return;
    }
    if (
      body.mediaUrl &&
      !String(body.mediaUrl).startsWith("/api/uploads/") &&
      !String(body.mediaUrl).startsWith("/api/past-papers/")
    ) {
      res.status(400).json({ error: "Invalid attachment URL." });
      return;
    }

    let replyPreview: ReplyQuote | undefined;
    if (body.replyToId) {
      const ref = db.directMessages.find(
        (m) => m.id === body.replyToId && m.conversationId === conv.id
      );
      if (ref) {
        replyPreview = {
          id: ref.id,
          senderName: ref.senderName,
          content: ref.deletedAt ? "(deleted)" : ref.content || ref.mediaName || ref.messageType,
          messageType: ref.messageType || "text",
        };
      }
    }

    const msg: StoredDirectMessage = {
      id: `dmm-${crypto.randomUUID().slice(0, 8)}`,
      conversationId: conv.id,
      senderId: user.id,
      senderName: user.name,
      senderInitials: getInitials(user.name),
      senderAvatarUrl: user.avatarUrl,
      content,
      messageType,
      mediaUrl: body.mediaUrl,
      mediaName: body.mediaName,
      mediaMime: body.mediaMime,
      mediaDurationSec: body.mediaDurationSec,
      replyToId: body.replyToId,
      replyPreview,
      createdAtIso: new Date().toISOString(),
      deliveredAt:
        peerId && isUserOnline(peerId) ? new Date().toISOString() : undefined,
      timestamp: currentTimeHHMM(),
    };
    db.directMessages.push(msg);
    conv.lastMessageAt = new Date().toISOString();
    user.dmsSentCount = (user.dmsSentCount || 0) + 1;

    const recipientId = conv.participantIds.find((id) => id !== user.id);
    if (recipientId) {
      createUserNotificationAndPush({
        userId: recipientId,
        type: "DM_MESSAGE",
        category: "SOCIAL",
        title: `New message from ${user.name}`,
        titleFr: `Nouveau message de ${user.name}`,
        body: content || `[${messageType}]`,
        bodyFr: content || `[${messageType}]`,
        targetRoute: `/messages/${conv.id}`,
        data: { conversationId: conv.id },
      });
    }

    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    recordUserActivity(user, todayIsoDate());
    pushAdminActivityEvent({
      type: "dm_message",
      actorId: user.id,
      actorName: user.name,
      targetId: conv.id,
      summary: `${user.name} sent a direct message`,
      summaryFr: `${user.name} a envoyé un message privé`,
    });
    saveDb();

    broadcastRoom(`dm:${conv.id}`, "dm:created", {
      conversationId: conv.id,
      message: toDirectMessageDto(msg, "__ws__"),
    });

    res.status(201).json({
      message: toDirectMessageDto(msg, user.id),
      conversation: toDirectConversationDto(conv, user.id),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  // Lot 3 — Share Document, Past Paper, or Flashcard Deck to Friends / Study Groups
  app.post("/api/share/resource", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const body = (req.body || {}) as {
      resourceType?: "document" | "past_paper" | "flashcard_deck";
      resourceId?: string;
      friendIds?: string[];
      groupIds?: string[];
      note?: string;
    };

    const resourceType = body.resourceType;
    const resourceId = String(body.resourceId || "").trim();
    const note = String(body.note || "").trim().slice(0, 400);
    const targetFriendIds = Array.from(
      new Set((Array.isArray(body.friendIds) ? body.friendIds : []).filter((id) => typeof id === "string" && id.trim() && id !== user.id))
    ).slice(0, 15);
    const targetGroupIds = Array.from(
      new Set((Array.isArray(body.groupIds) ? body.groupIds : []).filter((id) => typeof id === "string" && id.trim()))
    ).slice(0, 15);

    if (
      !resourceId ||
      (resourceType !== "document" && resourceType !== "past_paper" && resourceType !== "flashcard_deck")
    ) {
      res.status(400).json({ error: "Valid resourceType and resourceId are required." });
      return;
    }
    if (targetFriendIds.length === 0 && targetGroupIds.length === 0) {
      res.status(400).json({ error: "Select at least one friend or study group." });
      return;
    }

    let shareContent = "";
    let mediaUrl: string | undefined;
    let mediaName: string | undefined;
    let mediaMime: string | undefined;
    let messageType: ChatMessageType = "text";

    if (resourceType === "document") {
      const doc = db.documents.find((d) => d.id === resourceId);
      if (!doc) {
        res.status(404).json({ error: "Document not found." });
        return;
      }
      if (doc.status === "REJECTED") {
        res.status(403).json({ error: "Rejected content cannot be shared." });
        return;
      }
      if (doc.userId !== user.id && doc.status !== "APPROVED" && doc.status !== "INDEXED") {
        res.status(403).json({ error: "Unapproved community document cannot be shared." });
        return;
      }
      const header = `[Document] ${doc.title} (${doc.subject} · ${doc.fileType})`;
      shareContent = note ? `${header}\n${note}` : header;
      if (doc.fileUrl && doc.fileUrl.startsWith("/api/uploads/")) {
        messageType = doc.mimeType?.startsWith("image/") ? "image" : "document";
        mediaUrl = doc.fileUrl;
        mediaName = `${doc.title}.${(doc.fileType || "pdf").toLowerCase()}`;
        mediaMime = doc.mimeType || "application/pdf";
      }
    } else if (resourceType === "past_paper") {
      const papersSource =
        Array.isArray(db.officialPastPapers) && db.officialPastPapers.length > 0
          ? db.officialPastPapers
          : OFFICIAL_PAST_PAPERS_CATALOG;
      const paper = papersSource.find((p) => p.id === resourceId);
      if (!paper) {
        res.status(404).json({ error: "Past paper not found." });
        return;
      }
      const header = `[Annale] ${paper.title} (${paper.subject} · ${paper.year})`;
      shareContent = note ? `${header}\n${note}` : header;
      messageType = "document";
      mediaUrl = `/api/past-papers/${paper.id}/pdf`;
      mediaName = `${paper.subject}_${paper.year}.pdf`;
      mediaMime = "application/pdf";
    } else {
      const userDeck = (db.decks || []).find((d) => d.id === resourceId);
      const officialDeck = (db.officialDecks || []).find((d) => d.id === resourceId && d.isPublished);
      const deck = userDeck || officialDeck;
      if (!deck) {
        res.status(404).json({ error: "Flashcard deck not found." });
        return;
      }
      if (userDeck && userDeck.userId !== user.id) {
        res.status(403).json({ error: "Access denied to this flashcard deck." });
        return;
      }
      const sampleFront = deck.cards
        .slice(0, 3)
        .map((c, idx) => `${idx + 1}. ${c.front}`)
        .join("\n");
      const header = `[Flashcards] ${deck.title} (${deck.subject} · ${deck.cards.length} fiches)`;
      shareContent = [header, note, sampleFront ? `Aperçu:\n${sampleFront}` : ""].filter(Boolean).join("\n");
    }

    let sentFriends = 0;
    let sentGroups = 0;
    let skippedBlocked = 0;
    const updatedConvs: DirectConversation[] = [];
    const updatedGroups: StudyGroup[] = [];

    for (const friendId of targetFriendIds) {
      const recipient = db.users[friendId];
      if (!recipient || !recipient.emailVerified) continue;
      if (
        user.blockedUserIds?.includes(friendId) ||
        recipient.blockedUserIds?.includes(user.id)
      ) {
        skippedBlocked += 1;
        continue;
      }
      let conv = db.directConversations.find(
        (c) => c.participantIds.includes(user.id) && c.participantIds.includes(friendId)
      );
      if (!conv) {
        conv = {
          id: `dm-${crypto.randomUUID().slice(0, 8)}`,
          participantIds: [user.id, friendId],
          createdAt: todayIsoDate(),
          lastMessageAt: new Date().toISOString(),
        };
        db.directConversations.unshift(conv);
      }
      const msg: StoredDirectMessage = {
        id: `dmm-${crypto.randomUUID().slice(0, 8)}`,
        conversationId: conv.id,
        senderId: user.id,
        senderName: user.name,
        senderInitials: getInitials(user.name),
        senderAvatarUrl: user.avatarUrl,
        content: shareContent,
        messageType,
        mediaUrl,
        mediaName,
        mediaMime,
        timestamp: currentTimeHHMM(),
      };
      db.directMessages.push(msg);
      conv.lastMessageAt = new Date().toISOString();
      user.dmsSentCount = (user.dmsSentCount || 0) + 1;
      sentFriends += 1;

      createUserNotificationAndPush({
        userId: friendId,
        type: "DM_MESSAGE",
        category: "SOCIAL",
        title: `${user.name} shared a study resource`,
        titleFr: `${user.name} a partagé une ressource d'étude`,
        body: shareContent.split("\n")[0] || "Shared resource",
        bodyFr: shareContent.split("\n")[0] || "Ressource partagée",
        targetRoute: `/messages/${conv.id}`,
        data: { conversationId: conv.id },
      });

      broadcastRoom(`dm:${conv.id}`, "dm:created", {
        conversationId: conv.id,
        message: toDirectMessageDto(msg, "__ws__"),
      });

      const dto = toDirectConversationDto(conv, user.id);
      if (dto) updatedConvs.push(dto);
    }

    for (const groupId of targetGroupIds) {
      const group = db.studyGroups.find((g) => g.id === groupId && !g.deletedAt);
      if (!group) continue;
      if (group.suspended || group.bannedUserIds?.includes(user.id)) {
        skippedBlocked += 1;
        continue;
      }
      if (!group.memberIds.includes(user.id)) {
        continue;
      }
      const msg: StoredGroupMessage = {
        id: `gm-${crypto.randomUUID().slice(0, 8)}`,
        senderId: user.id,
        senderName: user.name,
        senderInitials: getInitials(user.name),
        senderAvatarUrl: user.avatarUrl,
        content: shareContent,
        messageType,
        mediaUrl,
        mediaName,
        mediaMime,
        readBy: [user.id],
        timestamp: currentTimeHHMM(),
      };
      group.messages.push(msg);
      sentGroups += 1;

      for (const memberId of group.memberIds) {
        if (memberId === user.id) continue;
        const memberPref = group.members[memberId]?.notificationPref || "all";
        if (memberPref === "muted") continue;
        createUserNotificationAndPush({
          userId: memberId,
          type: "GROUP_MESSAGE",
          category: "COMMUNITY",
          title: `${group.name}: ${user.name} shared a resource`,
          titleFr: `${group.name} : ${user.name} a partagé une ressource`,
          body: shareContent.split("\n")[0] || "Shared resource",
          bodyFr: shareContent.split("\n")[0] || "Ressource partagée",
          targetRoute: `/groups/${group.id}`,
          data: { groupId: group.id },
        });
      }

      broadcastRoom(`group:${group.id}`, "message:created", {
        groupId: group.id,
        message: toGroupMessageDto(msg, "__ws__"),
      });

      updatedGroups.push(toStudyGroupDto(group, user.id, true));
    }

    if (sentFriends === 0 && sentGroups === 0) {
      res.status(403).json({
        error:
          skippedBlocked > 0
            ? "Sharing blocked due to user block or group moderation restrictions."
            : "No eligible friend or study group target found.",
      });
      return;
    }

    recordUserActivity(user, todayIsoDate());
    saveDb();

    res.status(201).json({
      sentFriends,
      sentGroups,
      skippedBlocked,
      directConversations: updatedConvs,
      studyGroups: updatedGroups,
    });
  });

  app.patch(
    "/api/dm/conversations/:id/messages/:msgId",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const conv = db.directConversations.find(
        (c) => c.id === req.params.id && c.participantIds.includes(user.id)
      );
      const msg = db.directMessages.find(
        (m) => m.id === req.params.msgId && m.conversationId === req.params.id && !m.deletedAt
      );
      if (!conv || !msg) {
        res.status(404).json({ error: "Direct message not found." });
        return;
      }
      if (msg.senderId !== user.id) {
        res.status(403).json({ error: "You can only edit your own messages." });
        return;
      }
      const nextContent = String((req.body as { content?: string })?.content || "").trim();
      if (!nextContent) {
        res.status(400).json({ error: "Message content cannot be empty." });
        return;
      }
      msg.content = nextContent;
      msg.editedAt = currentTimeHHMM();
      saveDb();
      broadcastRoom(`dm:${conv.id}`, "dm:updated", {
        conversationId: conv.id,
        message: toDirectMessageDto(msg, "__ws__"),
      });
      res.json({ message: toDirectMessageDto(msg, user.id) });
    }
  );

  app.delete(
    "/api/dm/conversations/:id/messages/:msgId",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const conv = db.directConversations.find(
        (c) => c.id === req.params.id && c.participantIds.includes(user.id)
      );
      const msg = db.directMessages.find(
        (m) => m.id === req.params.msgId && m.conversationId === req.params.id
      );
      if (!conv || !msg) {
        res.status(404).json({ error: "Direct message not found." });
        return;
      }
      if (msg.senderId !== user.id) {
        res.status(403).json({ error: "You can only delete your own messages." });
        return;
      }
      msg.deletedAt = new Date().toISOString();
      msg.content = "";
      saveDb();
      broadcastRoom(`dm:${conv.id}`, "dm:deleted", {
        conversationId: conv.id,
        messageId: msg.id,
        deletedAt: msg.deletedAt,
      });
      res.json({ ok: true });
    }
  );

  app.post("/api/dm/conversations/:id/read", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const conv = db.directConversations.find(
      (c) => c.id === req.params.id && c.participantIds.includes(user.id)
    );
    if (!conv) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    const readAt = new Date().toISOString();
    let changed = false;
    for (const msg of db.directMessages) {
      if (msg.conversationId === conv.id && msg.senderId !== user.id && !msg.readAt) {
        msg.readAt = readAt;
        changed = true;
      }
    }
    if (changed) {
      saveDb();
      broadcastRoom(`dm:${conv.id}`, "dm:read", {
        conversationId: conv.id,
        readerId: user.id,
        readAt,
      });
    }
    res.json({ ok: true, readAt });
  });

  app.post("/api/dm/conversations/:id/archive", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const conv = db.directConversations.find(
      (c) => c.id === req.params.id && c.participantIds.includes(user.id)
    );
    if (!conv) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    const archived = Boolean((req.body as { archived?: boolean })?.archived);
    if (!Array.isArray(conv.archivedBy)) conv.archivedBy = [];
    if (archived) {
      if (!conv.archivedBy.includes(user.id)) conv.archivedBy.push(user.id);
    } else {
      conv.archivedBy = conv.archivedBy.filter((uid) => uid !== user.id);
    }
    saveDb();
    res.json({ ok: true, archived, conversation: toDirectConversationDto(conv, user.id) });
  });

  app.delete("/api/dm/conversations/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const conv = db.directConversations.find(
      (c) => c.id === req.params.id && c.participantIds.includes(user.id)
    );
    if (!conv) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    if (!conv.deletedAtBy) conv.deletedAtBy = {};
    conv.deletedAtBy[user.id] = new Date().toISOString();
    if (Array.isArray(conv.archivedBy)) {
      conv.archivedBy = conv.archivedBy.filter((uid) => uid !== user.id);
    }
    saveDb();
    res.json({ ok: true, deletedId: conv.id });
  });

  app.post(
    "/api/dm/conversations/:id/messages/:msgId/reactions",
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const db = getDb();
      const emoji = String((req.body as { emoji?: string })?.emoji || "").trim();
      if (!ALLOWED_REACTION_EMOJIS.has(emoji)) {
        res.status(400).json({ error: "Unsupported reaction emoji." });
        return;
      }
      const conv = db.directConversations.find(
        (c) => c.id === req.params.id && c.participantIds.includes(user.id)
      );
      const msg = db.directMessages.find(
        (m) => m.id === req.params.msgId && m.conversationId === req.params.id && !m.deletedAt
      );
      if (!conv || !msg) {
        res.status(404).json({ error: "Direct message not found." });
        return;
      }
      msg.reactions = toggleReactionList(msg.reactions, emoji, user.id, user.name);
      saveDb();
      broadcastRoom(`dm:${conv.id}`, "dm:reaction", {
        conversationId: conv.id,
        messageId: msg.id,
        reactions: msg.reactions,
      });
      res.json({ messageId: msg.id, reactions: msg.reactions });
    }
  );

  // --- Lot 6: Presence Heartbeat & Lookup ---
  app.post("/api/presence/heartbeat", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const lastSeenAt = touchUserPresence(user.id, false);
    broadcastPresenceAcrossRooms(user.id, true, lastSeenAt);
    res.json({ ok: true, isOnline: true, lastSeenAt });
  });

  app.get("/api/presence", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const rawIds = String(req.query.ids || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 100);
    const presence: Record<string, { isOnline: boolean; lastSeenAt?: string }> = {};
    for (const id of rawIds) {
      const u = db.users[id];
      if (!u) continue;
      presence[id] = {
        isOnline: isUserOnline(id),
        lastSeenAt: u.lastSeenAt || u.lastActivityAt,
      };
    }
    res.json({ presence });
  });

  // --- Lot 6: Community Feed (Shared Decks, Plans, Documents, Notes) ---
  app.get("/api/community/posts", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const blocked = new Set(Array.isArray(user.blockedUserIds) ? user.blockedUserIds : []);
    const typeFilter = String(req.query.type || "ALL").trim();
    const subjectFilter = String(req.query.subject || "ALL").trim();
    const q = String(req.query.q || "").trim().toLowerCase();
    const sort = String(req.query.sort || "recent").trim();
    const limitRaw = Number(req.query.limit || 20);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(5, Math.floor(limitRaw)), 50) : 20;
    const pageRaw = Number(req.query.page || 1);
    const page = Number.isFinite(pageRaw) ? Math.max(1, Math.floor(pageRaw)) : 1;

    let posts = (db.communityPosts || []).filter(
      (p) => !p.deletedAt && !blocked.has(p.authorId)
    );
    if (typeFilter !== "ALL") {
      posts = posts.filter((p) => p.resourceType === typeFilter);
    }
    if (subjectFilter !== "ALL") {
      posts = posts.filter((p) => p.subject === subjectFilter);
    }
    if (q) {
      posts = posts.filter((p) =>
        `${p.title} ${p.summary} ${p.subject} ${p.authorName}`.toLowerCase().includes(q)
      );
    }
    if (sort === "popular") {
      posts.sort((a, b) => (b.upvotes?.length || 0) - (a.upvotes?.length || 0));
    } else {
      posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    const total = posts.length;
    const offset = (page - 1) * limit;
    const paged = posts
      .slice(offset, offset + limit)
      .map((p) => toCommunityPostDto(p, user.id));
    res.json({ posts: paged, total, page, limit });
  });

  app.post("/api/community/posts", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const body = (req.body || {}) as {
      resourceType?: CommunityResourceType;
      resourceId?: string;
      subject?: string;
      title?: string;
      summary?: string;
    };
    const allowedTypes: CommunityResourceType[] = ["deck", "plan", "document", "paper", "note"];
    const resourceType: CommunityResourceType =
      body.resourceType && allowedTypes.includes(body.resourceType)
        ? body.resourceType
        : "note";
    const title = stripHtmlBrackets(String(body.title || "").trim()).slice(0, 120);
    const summary = stripHtmlBrackets(String(body.summary || "").trim()).slice(0, 800);
    const subject = stripHtmlBrackets(String(body.subject || "General").trim()).slice(0, 80) || "General";

    if (title.length < 3 || summary.length < 5) {
      res.status(400).json({ error: "Please provide a clear title and description." });
      return;
    }

    const post: StoredCommunityPost = {
      id: `cp-${crypto.randomUUID().slice(0, 8)}`,
      authorId: user.id,
      authorName: stripHtmlBrackets(user.name),
      authorInitials: getInitials(user.name),
      authorAvatarUrl: user.avatarUrl,
      resourceType,
      resourceId: body.resourceId ? String(body.resourceId).trim().slice(0, 80) : undefined,
      subject,
      title,
      summary,
      upvotes: [user.id],
      comments: [],
      createdAt: new Date().toISOString(),
    };

    if (!Array.isArray(db.communityPosts)) db.communityPosts = [];
    db.communityPosts.unshift(post);
    saveDb();
    res.status(201).json({ post: toCommunityPostDto(post, user.id) });
  });

  app.post("/api/community/posts/:id/vote", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const post = (db.communityPosts || []).find((p) => p.id === req.params.id && !p.deletedAt);
    if (!post) {
      res.status(404).json({ error: "Community post not found." });
      return;
    }
    if (!Array.isArray(post.upvotes)) post.upvotes = [];
    if (post.upvotes.includes(user.id)) {
      post.upvotes = post.upvotes.filter((uid) => uid !== user.id);
    } else {
      post.upvotes.push(user.id);
      if (post.authorId && post.authorId !== user.id) {
        createUserNotificationAndPush({
          userId: post.authorId,
          type: "SYSTEM",
          category: "COMMUNITY",
          title: `${user.name} upvoted your post`,
          titleFr: `${user.name} a voté pour votre publication`,
          body: post.title.slice(0, 90),
          bodyFr: post.title.slice(0, 90),
          targetRoute: "/community",
          dedupeKey: `comm:vote:${post.id}:${user.id}`,
        });
      }
    }
    saveDb();
    res.json({ post: toCommunityPostDto(post, user.id) });
  });

  app.post("/api/community/posts/:id/comments", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const post = (db.communityPosts || []).find((p) => p.id === req.params.id && !p.deletedAt);
    if (!post) {
      res.status(404).json({ error: "Community post not found." });
      return;
    }
    const content = stripHtmlBrackets(
      String((req.body as { content?: string })?.content || "").trim()
    ).slice(0, 500);
    if (content.length < 1) {
      res.status(400).json({ error: "Comment cannot be empty." });
      return;
    }
    if (!Array.isArray(post.comments)) post.comments = [];
    post.comments.push({
      id: `cc-${crypto.randomUUID().slice(0, 8)}`,
      authorId: user.id,
      authorName: stripHtmlBrackets(user.name),
      authorInitials: getInitials(user.name),
      authorAvatarUrl: user.avatarUrl,
      content,
      createdAt: new Date().toISOString(),
    });
    if (post.authorId && post.authorId !== user.id) {
      createUserNotificationAndPush({
        userId: post.authorId,
        type: "SYSTEM",
        category: "COMMUNITY",
        title: `${user.name} commented on your post`,
        titleFr: `${user.name} a commenté votre publication`,
        body: content.slice(0, 100),
        bodyFr: content.slice(0, 100),
        targetRoute: "/community",
      });
    }
    saveDb();
    res.status(201).json({ post: toCommunityPostDto(post, user.id) });
  });

  app.delete("/api/community/posts/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const post = (db.communityPosts || []).find((p) => p.id === req.params.id && !p.deletedAt);
    if (!post) {
      res.status(404).json({ error: "Community post not found." });
      return;
    }
    if (post.authorId !== user.id && !isAdminRole(user.role)) {
      res.status(403).json({ error: "You can only delete your own posts." });
      return;
    }
    post.deletedAt = new Date().toISOString();
    saveDb();
    res.json({ ok: true, id: post.id });
  });

  app.get(
    "/api/admin/community/posts",
    requireAuth,
    requireAdminPermission("reports.manage"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const q = String(req.query.q || "").trim().toLowerCase();
      const flaggedOnly = String(req.query.flagged || "") === "true";
      let posts = (db.communityPosts || []).filter((p) => !p.deletedAt);
      if (flaggedOnly) posts = posts.filter((p) => Boolean(p.flagged));
      if (q) {
        posts = posts.filter((p) =>
          `${p.title} ${p.summary} ${p.authorName} ${p.subject}`.toLowerCase().includes(q)
        );
      }
      posts.sort((a, b) => Number(Boolean(b.flagged)) - Number(Boolean(a.flagged)) || b.createdAt.localeCompare(a.createdAt));
      res.json({
        posts: posts.map((p) => toCommunityPostDto(p, req.user!.id)),
      });
    }
  );

  app.delete(
    "/api/admin/community/posts/:id",
    requireAuth,
    requireAdminPermission("reports.manage"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const post = (db.communityPosts || []).find((p) => p.id === req.params.id && !p.deletedAt);
      if (!post) {
        res.status(404).json({ error: "Community post not found." });
        return;
      }
      post.deletedAt = new Date().toISOString();
      logAuditEvent(req, {
        event: "admin_delete_community_post",
        category: "moderation",
        targetType: "community_post",
        targetId: post.id,
        targetLabel: post.title,
        details: `Author: ${post.authorId}`,
      });
      saveDb();
      res.json({ ok: true, id: post.id });
    }
  );

  // --- Q6: Gamification — Achievements, Peer Battles & Real Leaderboard ---
  app.get("/api/achievements", requireAuth, (_req: AuthedRequest, res: Response) => {
    res.json({ catalog: ACHIEVEMENTS_CATALOG });
  });

  app.get("/api/users/me/achievements", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    res.json({
      catalog: ACHIEVEMENTS_CATALOG,
      unlocked: db.userAchievements[req.user!.id] || [],
    });
  });

  app.get("/api/leaderboard", requireAuth, (req: AuthedRequest, res: Response) => {
    const rawScope = String(req.query.scope || "global");
    const scope: "global" | "level" | "subject" =
      rawScope === "level" || rawScope === "subject" ? rawScope : "global";
    const filterValue = String(req.query.filter || "").trim() || undefined;
    const entries = computeLeaderboard({
      viewerId: req.user!.id,
      scope,
      filterValue,
    });
    res.json({ scope, entries });
  });

  app.get("/api/battles", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    const battles = db.battles
      .filter((b) => b.challengerId === user.id || b.opponentId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((b) => toBattleDto(b, user.id));
    res.json({ battles });
  });

  app.post("/api/battles", requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const {
      opponentId = "",
      subject = user.subjects[0] || "Mathematics",
      questionCount = 10,
    } = (req.body || {}) as {
      opponentId?: string;
      subject?: string;
      questionCount?: number;
    };
    const parsedCount = Number(questionCount);
    const safeQuestionCount = parsedCount === 5 || parsedCount === 15 ? parsedCount : 10;
    const durationSeconds =
      safeQuestionCount === 5 ? 180 : safeQuestionCount === 15 ? 450 : 300;
    const opponent = db.users[opponentId.trim()];
    if (!opponent || opponent.id === user.id || !opponent.emailVerified) {
      res.status(404).json({ error: "Select a valid peer student to challenge." });
      return;
    }
    if (
      user.blockedUserIds?.includes(opponent.id) ||
      opponent.blockedUserIds?.includes(user.id)
    ) {
      res.status(403).json({ error: "Cannot challenge a blocked user." });
      return;
    }
    const questions = await generateBattleQuestions(
      subject,
      user.level || "Upper Sixth",
      user.language,
      safeQuestionCount
    );
    const battle: StoredBattle = {
      id: `btl-${crypto.randomUUID().slice(0, 8)}`,
      challengerId: user.id,
      challengerName: user.name,
      challengerInitials: getInitials(user.name),
      opponentId: opponent.id,
      opponentName: opponent.name,
      opponentInitials: getInitials(opponent.name),
      subject: subject.trim(),
      level: user.level || "General",
      status: "pending",
      durationSeconds,
      createdAt: new Date().toISOString(),
      questions,
      challengerAnswers: {},
      opponentAnswers: {},
      challengerFinished: false,
      opponentFinished: false,
      challengerScore: 0,
      opponentScore: 0,
    };
    db.battles.unshift(battle);
    const minsLabel =
      durationSeconds === 180 ? "3 min" : durationSeconds === 450 ? "7m30" : "5 min";
    createUserNotificationAndPush({
      userId: opponent.id,
      type: "BATTLE_CHALLENGE",
      category: "BATTLE",
      title: `Quiz Battle Challenge from ${user.name}`,
      titleFr: `Défi Quiz de ${user.name}`,
      body: `${questions.length} questions in ${battle.subject} (${minsLabel}). Accept to enter the arena!`,
      bodyFr: `${questions.length} questions en ${battle.subject} (${minsLabel}). Acceptez pour entrer dans l'arène !`,
      targetRoute: `/battles/${battle.id}`,
      data: { battleId: battle.id, status: "pending" },
    });
    saveDb();
    res.status(201).json({ battle: toBattleDto(battle, user.id) });
  });

  app.post("/api/battles/:id/rematch", requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const previous = db.battles.find(
      (b) => b.id === req.params.id && (b.challengerId === user.id || b.opponentId === user.id)
    );
    if (!previous) {
      res.status(404).json({ error: "Battle not found." });
      return;
    }
    if (previous.status !== "finished" && previous.status !== "declined") {
      res.status(400).json({ error: "Rematch is only available after a battle ends." });
      return;
    }
    const opponentId =
      previous.challengerId === user.id ? previous.opponentId : previous.challengerId;
    const opponent = db.users[opponentId];
    if (!opponent || !opponent.emailVerified) {
      res.status(404).json({ error: "Opponent is no longer available." });
      return;
    }
    if (
      user.blockedUserIds?.includes(opponent.id) ||
      opponent.blockedUserIds?.includes(user.id)
    ) {
      res.status(403).json({ error: "Cannot challenge a blocked user." });
      return;
    }
    const rawCount = previous.questions?.length || 10;
    const safeQuestionCount = rawCount === 5 || rawCount === 15 ? rawCount : 10;
    const durationSeconds =
      safeQuestionCount === 5 ? 180 : safeQuestionCount === 15 ? 450 : 300;
    const questions = await generateBattleQuestions(
      previous.subject,
      user.level || previous.level || "Upper Sixth",
      user.language,
      safeQuestionCount
    );
    const rematch: StoredBattle = {
      id: `btl-${crypto.randomUUID().slice(0, 8)}`,
      challengerId: user.id,
      challengerName: user.name,
      challengerInitials: getInitials(user.name),
      opponentId: opponent.id,
      opponentName: opponent.name,
      opponentInitials: getInitials(opponent.name),
      subject: previous.subject,
      level: user.level || previous.level || "General",
      status: "pending",
      durationSeconds,
      createdAt: new Date().toISOString(),
      questions,
      challengerAnswers: {},
      opponentAnswers: {},
      challengerFinished: false,
      opponentFinished: false,
      challengerScore: 0,
      opponentScore: 0,
    };
    db.battles.unshift(rematch);
    const minsLabel =
      durationSeconds === 180 ? "3 min" : durationSeconds === 450 ? "7m30" : "5 min";
    createUserNotificationAndPush({
      userId: opponent.id,
      type: "BATTLE_CHALLENGE",
      category: "BATTLE",
      title: `Rematch Challenge from ${user.name}`,
      titleFr: `Revanche proposée par ${user.name}`,
      body: `${questions.length} questions in ${rematch.subject} (${minsLabel}). Accept for a rematch!`,
      bodyFr: `${questions.length} questions en ${rematch.subject} (${minsLabel}). Acceptez la revanche !`,
      targetRoute: `/battles/${rematch.id}`,
      data: { battleId: rematch.id, status: "pending", rematchOf: previous.id },
    });
    saveDb();
    res.status(201).json({ battle: toBattleDto(rematch, user.id) });
  });

  app.get("/api/battles/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const battle = db.battles.find(
      (b) => b.id === req.params.id && (b.challengerId === user.id || b.opponentId === user.id)
    );
    if (!battle) {
      res.status(404).json({ error: "Battle not found." });
      return;
    }
    res.json({ battle: toBattleDto(battle, user.id) });
  });

  app.post("/api/battles/:id/accept", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const battle = db.battles.find((b) => b.id === req.params.id && b.opponentId === user.id);
    if (!battle) {
      res.status(404).json({ error: "Pending battle invitation not found." });
      return;
    }
    if (battle.status !== "pending") {
      res.status(400).json({ error: `Battle is already ${battle.status}.` });
      return;
    }
    battle.status = "active";
    battle.startedAt = new Date().toISOString();
    createUserNotificationAndPush({
      userId: battle.challengerId,
      type: "BATTLE_CHALLENGE",
      category: "BATTLE",
      title: `${user.name} accepted your battle!`,
      titleFr: `${user.name} a accepté votre défi !`,
      body: `Your ${battle.subject} duel (${battle.questions.length} questions) is now live.`,
      bodyFr: `Votre duel en ${battle.subject} (${battle.questions.length} questions) vient de démarrer.`,
      targetRoute: `/battles/${battle.id}`,
      data: { battleId: battle.id, status: "active" },
    });
    saveDb();
    broadcastRoom(`battle:${battle.id}`, "battle:started", { battleId: battle.id });
    res.json({ battle: toBattleDto(battle, user.id) });
  });

  app.post("/api/battles/:id/decline", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const battle = db.battles.find((b) => b.id === req.params.id && b.opponentId === user.id);
    if (!battle) {
      res.status(404).json({ error: "Battle not found." });
      return;
    }
    battle.status = "declined";
    saveDb();
    broadcastRoom(`battle:${battle.id}`, "battle:declined", { battleId: battle.id });
    res.json({ battle: toBattleDto(battle, user.id) });
  });

  app.post("/api/battles/:id/submit-answer", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const battle = db.battles.find(
      (b) => b.id === req.params.id && (b.challengerId === user.id || b.opponentId === user.id)
    );
    if (!battle) {
      res.status(404).json({ error: "Battle not found." });
      return;
    }
    if (battle.status === "declined") {
      res.status(400).json({ error: "This battle was declined." });
      return;
    }

    const body = (req.body || {}) as {
      questionId?: string;
      answer?: string;
      answers?: Record<string, string>;
      finish?: boolean;
    };

    const isChallenger = battle.challengerId === user.id;
    const answerMap = isChallenger ? battle.challengerAnswers : battle.opponentAnswers;
    if (body.questionId && typeof body.answer === "string") {
      answerMap[body.questionId] = body.answer;
    }
    if (body.answers && typeof body.answers === "object") {
      for (const [qid, ans] of Object.entries(body.answers)) {
        answerMap[qid] = String(ans);
      }
    }

    const scoreFor = (answers: Record<string, string>) =>
      battle.questions.reduce(
        (acc, q) =>
          acc +
          (answers[q.id]?.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
            ? q.marks
            : 0),
        0
      );

    battle.challengerScore = scoreFor(battle.challengerAnswers);
    battle.opponentScore = scoreFor(battle.opponentAnswers);

    const answeredAll = Object.keys(answerMap).length >= battle.questions.length;
    if (body.finish || answeredAll) {
      if (isChallenger) battle.challengerFinished = true;
      else battle.opponentFinished = true;
    }

    if (battle.challengerFinished && battle.opponentFinished && battle.status !== "finished") {
      battle.status = "finished";
      battle.finishedAt = new Date().toISOString();
      if (battle.challengerScore > battle.opponentScore) {
        battle.winnerId = battle.challengerId;
      } else if (battle.opponentScore > battle.challengerScore) {
        battle.winnerId = battle.opponentId;
      } else {
        battle.winnerId = null;
      }

      const cUser = db.users[battle.challengerId];
      const oUser = db.users[battle.opponentId];
      if (cUser) {
        cUser.xp = (cUser.xp || 0) + 20 + (battle.winnerId === cUser.id ? 40 : 0);
        if (battle.winnerId === cUser.id) {
          cUser.battlesWon = (cUser.battlesWon || 0) + 1;
          recordAnalyticsEvent({
            event: "battle_won",
            userId: cUser.id,
            userName: cUser.name,
            source: "server",
            properties: { battleId: battle.id, subject: battle.subject, score: battle.challengerScore },
          });
        }
        recordUserActivity(cUser, todayIsoDate());
        evaluateAndUnlockAchievements(cUser.id);
      }
      if (oUser) {
        oUser.xp = (oUser.xp || 0) + 20 + (battle.winnerId === oUser.id ? 40 : 0);
        if (battle.winnerId === oUser.id) {
          oUser.battlesWon = (oUser.battlesWon || 0) + 1;
          recordAnalyticsEvent({
            event: "battle_won",
            userId: oUser.id,
            userName: oUser.name,
            source: "server",
            properties: { battleId: battle.id, subject: battle.subject, score: battle.opponentScore },
          });
        }
        recordUserActivity(oUser, todayIsoDate());
        evaluateAndUnlockAchievements(oUser.id);
      }

      const challengerOutcomeEn =
        battle.winnerId === battle.challengerId
          ? `Victory (${battle.challengerScore}-${battle.opponentScore})! +60 XP`
          : battle.winnerId === null
            ? `Draw (${battle.challengerScore}-${battle.opponentScore})! +20 XP`
            : `Completed (${battle.challengerScore}-${battle.opponentScore}). +20 XP`;
      const challengerOutcomeFr =
        battle.winnerId === battle.challengerId
          ? `Victoire (${battle.challengerScore}-${battle.opponentScore}) ! +60 XP`
          : battle.winnerId === null
            ? `Match nul (${battle.challengerScore}-${battle.opponentScore}) ! +20 XP`
            : `Duel terminé (${battle.challengerScore}-${battle.opponentScore}). +20 XP`;
      const opponentOutcomeEn =
        battle.winnerId === battle.opponentId
          ? `Victory (${battle.opponentScore}-${battle.challengerScore})! +60 XP`
          : battle.winnerId === null
            ? `Draw (${battle.opponentScore}-${battle.challengerScore})! +20 XP`
            : `Completed (${battle.opponentScore}-${battle.challengerScore}). +20 XP`;
      const opponentOutcomeFr =
        battle.winnerId === battle.opponentId
          ? `Victoire (${battle.opponentScore}-${battle.challengerScore}) ! +60 XP`
          : battle.winnerId === null
            ? `Match nul (${battle.opponentScore}-${battle.challengerScore}) ! +20 XP`
            : `Duel terminé (${battle.opponentScore}-${battle.challengerScore}). +20 XP`;

      createUserNotificationAndPush({
        userId: battle.challengerId,
        type: "BATTLE_CHALLENGE",
        category: "BATTLE",
        title: `Battle finished vs ${battle.opponentName}`,
        titleFr: `Duel terminé vs ${battle.opponentName}`,
        body: `${battle.subject} · ${challengerOutcomeEn}`,
        bodyFr: `${battle.subject} · ${challengerOutcomeFr}`,
        targetRoute: `/battles/${battle.id}`,
        data: { battleId: battle.id, status: "finished" },
        dedupeKey: `battle-finish-${battle.id}-${battle.challengerId}`,
      });
      createUserNotificationAndPush({
        userId: battle.opponentId,
        type: "BATTLE_CHALLENGE",
        category: "BATTLE",
        title: `Battle finished vs ${battle.challengerName}`,
        titleFr: `Duel terminé vs ${battle.challengerName}`,
        body: `${battle.subject} · ${opponentOutcomeEn}`,
        bodyFr: `${battle.subject} · ${opponentOutcomeFr}`,
        targetRoute: `/battles/${battle.id}`,
        data: { battleId: battle.id, status: "finished" },
        dedupeKey: `battle-finish-${battle.id}-${battle.opponentId}`,
      });
    }

    const { newlyUnlocked, allUserAchievements } = evaluateAndUnlockAchievements(user.id);
    saveDb();

    broadcastRoom(`battle:${battle.id}`, "battle:updated", {
      battleId: battle.id,
      status: battle.status,
      challengerScore: battle.challengerScore,
      opponentScore: battle.opponentScore,
      winnerId: battle.winnerId,
    });

    res.json({
      battle: toBattleDto(battle, user.id),
      user: sanitizeUser(user),
      newlyUnlockedAchievements: newlyUnlocked,
      userAchievements: allUserAchievements,
    });
  });

  // --- Notifications (V1: FCM Push, Preferences, Quiet Hours, Scheduled Triggers) ---
  app.post("/api/notifications/register-device", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { token = "", platform = "web" } = (req.body || {}) as {
      token?: string;
      platform?: string;
    };
    const cleanToken = String(token).trim();
    if (cleanToken.length < 8 || cleanToken.length > 512) {
      res.status(400).json({ error: "A valid device push token (8-512 chars) is required." });
      return;
    }
    const cleanPlatform = String(platform || "web").trim().slice(0, 32) || "web";
    const existing = db.deviceTokens.find(
      (d) => d.userId === user.id && d.token === cleanToken
    );
    if (existing) {
      existing.platform = cleanPlatform;
      existing.updatedAt = new Date().toISOString();
    } else {
      db.deviceTokens.unshift({
        userId: user.id,
        token: cleanToken,
        platform: cleanPlatform,
        updatedAt: new Date().toISOString(),
      });
    }
    saveDb();
    res.status(201).json({
      registered: true,
      platform: cleanPlatform,
      deviceCount: db.deviceTokens.filter((d) => d.userId === user.id).length,
    });
  });

  app.get("/api/notifications", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    evaluateScheduledNotificationsForUser(user.id);
    const db = getDb();
    const notifications = db.notifications
      .filter((n) => n.userId === user.id)
      .map(({ userId: _u, ...dto }) => dto);
    const unreadCount = notifications.filter((n) => !n.read).length;
    res.json({
      notifications,
      unreadCount,
      notificationPrefs: getUserNotificationPrefs(user.id),
    });
  });

  app.post("/api/notifications/mark-read", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { ids = [], all = false } = (req.body || {}) as {
      ids?: string[];
      all?: boolean;
    };
    const idSet = new Set(Array.isArray(ids) ? ids.map(String) : []);
    let updated = 0;
    for (const n of db.notifications) {
      if (n.userId !== user.id) continue;
      if (all || idSet.size === 0 || idSet.has(n.id)) {
        if (!n.read) {
          n.read = true;
          updated += 1;
        }
      }
    }
    saveDb();
    const unreadCount = db.notifications.filter((n) => n.userId === user.id && !n.read).length;
    res.json({ ok: true, updated, unreadCount });
  });

  app.delete("/api/notifications", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const before = db.notifications.length;
    db.notifications = db.notifications.filter((n) => n.userId !== user.id);
    const deleted = before - db.notifications.length;
    saveDb();
    res.json({ ok: true, deleted, unreadCount: 0 });
  });

  app.post("/api/notifications/:id/read", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const notif = db.notifications.find((n) => n.id === req.params.id && n.userId === req.user!.id);
    if (notif) {
      notif.read = true;
      saveDb();
    }
    res.json({ ok: true });
  });

  app.post("/api/notifications/:id/unread", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const notif = db.notifications.find((n) => n.id === req.params.id && n.userId === req.user!.id);
    if (notif) {
      notif.read = false;
      saveDb();
    }
    res.json({ ok: true });
  });

  app.post("/api/notifications/read-all", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    for (const n of db.notifications) {
      if (n.userId === req.user!.id) n.read = true;
    }
    saveDb();
    res.json({ ok: true });
  });

  app.get("/api/notifications/preferences", requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ notificationPrefs: getUserNotificationPrefs(req.user!.id) });
  });

  const updateNotificationPreferencesHandler = (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const current = getUserNotificationPrefs(req.user!.id);
    const body = (req.body || {}) as Record<string, unknown>;
    const validTime = (val: unknown, fallback: string) =>
      typeof val === "string" && /^\d{2}:\d{2}$/.test(val.trim()) ? val.trim() : fallback;

    db.notificationPrefs[req.user!.id] = {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...current,
      ...(typeof body.studyReminders === "boolean" ? { studyReminders: body.studyReminders } : {}),
      ...(typeof body.flashcardDueAlerts === "boolean" ? { flashcardDueAlerts: body.flashcardDueAlerts } : {}),
      ...(typeof body.examCountdown === "boolean" ? { examCountdown: body.examCountdown } : {}),
      ...(typeof body.groupMessages === "boolean" ? { groupMessages: body.groupMessages } : {}),
      ...(typeof body.productUpdates === "boolean" ? { productUpdates: body.productUpdates } : {}),
      ...(typeof body.streakProtection === "boolean" ? { streakProtection: body.streakProtection } : {}),
      ...(typeof body.achievementAlerts === "boolean" ? { achievementAlerts: body.achievementAlerts } : {}),
      ...(typeof body.battleChallenges === "boolean" ? { battleChallenges: body.battleChallenges } : {}),
      ...(typeof body.dmMessages === "boolean" ? { dmMessages: body.dmMessages } : {}),
      ...(typeof body.weeklyReport === "boolean" ? { weeklyReport: body.weeklyReport } : {}),
      ...(typeof body.quietHoursEnabled === "boolean" ? { quietHoursEnabled: body.quietHoursEnabled } : {}),
      quietHoursStart: validTime(body.quietHoursStart, current.quietHoursStart || "22:00"),
      quietHoursEnd: validTime(body.quietHoursEnd, current.quietHoursEnd || "07:00"),
      ...(typeof body.dailyStudyReminderEnabled === "boolean"
        ? { dailyStudyReminderEnabled: body.dailyStudyReminderEnabled }
        : {}),
      dailyStudyReminderTime: validTime(
        body.dailyStudyReminderTime,
        current.dailyStudyReminderTime || "18:00"
      ),
    };
    saveDb();
    res.json({ notificationPrefs: db.notificationPrefs[req.user!.id] });
  };

  app.put("/api/notifications/preferences", requireAuth, updateNotificationPreferencesHandler);
  app.put("/api/notifications/prefs", requireAuth, updateNotificationPreferencesHandler);

  app.post("/api/notifications/dispatch-check", requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const body = (req.body || {}) as { forceWeeklyReport?: boolean; testPushTitle?: string };
    const created = evaluateScheduledNotificationsForUser(user.id, {
      forceWeeklyReport: Boolean(body.forceWeeklyReport),
    });
    let pushResult: { deliveredVia: string; tokenCount: number } | undefined;
    if (body.testPushTitle) {
      const db = getDb();
      const tokens = db.deviceTokens.filter((d) => d.userId === user.id).map((d) => d.token);
      pushResult = await sendFcmPush({
        tokens,
        title: String(body.testPushTitle).slice(0, 120),
        body: "MINDORA push channel check",
        data: { type: "SYSTEM", targetRoute: "/notifications" },
      });
    }
    const db = getDb();
    const notifications = db.notifications
      .filter((n) => n.userId === user.id)
      .map(({ userId: _u, ...dto }) => dto);
    res.json({
      createdCount: created.length,
      unreadCount: notifications.filter((n) => !n.read).length,
      notifications,
      pushResult,
    });
  });

  app.post("/api/support/tickets", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { subject = "", category = "OTHER", message = "" } = (req.body || {}) as {
      subject?: string;
      category?: SupportTicket["category"];
      message?: string;
    };
    if (!subject.trim() || !message.trim()) {
      res.status(400).json({ error: "Ticket subject and message are required." });
      return;
    }
    const ticket: SupportTicket & { userId: string } = {
      id: `tkt-${crypto.randomUUID().slice(0, 6)}`,
      userId: user.id,
      subject: subject.trim(),
      category,
      status: TicketStatus.OPEN,
      createdAt: todayIsoDate(),
      updatedAt: todayIsoDate(),
      replies: [
        {
          id: `rep-${crypto.randomUUID().slice(0, 8)}`,
          author: user.name,
          isStaff: false,
          message: message.trim(),
          createdAt: todayIsoDate(),
        },
      ],
    };
    db.supportTickets.unshift(ticket);
    saveDb();
    const { userId: _u, ...dto } = ticket;
    res.status(201).json({ ticket: dto });
  });

  app.post("/api/support/tickets/:id/replies", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const ticket = db.supportTickets.find((t) => t.id === req.params.id && t.userId === user.id);
    if (!ticket) {
      res.status(404).json({ error: "Support ticket not found." });
      return;
    }
    const message = String((req.body as { message?: string })?.message || "").trim();
    if (!message) {
      res.status(400).json({ error: "Reply message cannot be empty." });
      return;
    }
    ticket.updatedAt = todayIsoDate();
    ticket.replies.push({
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      author: user.name,
      isStaff: false,
      message,
      createdAt: todayIsoDate(),
    });
    saveDb();
    const { userId: _u, ...dto } = ticket;
    res.status(201).json({ ticket: dto });
  });

  app.get("/api/subscriptions/me", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const transactions = (db.paymentTransactions || [])
      .filter((t) => t.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({
      user: sanitizeUser(user),
      quotaSummary: getUserQuotaSummary(user),
      plans: SUBSCRIPTION_PLANS_CATALOG,
      betaFreeMode: Boolean(db.quotaConfig?.betaFreeMode ?? true),
      transactions,
    });
  });

  app.post("/api/subscriptions/checkout", requireAuth, rateLimitPaymentsEndpoint, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const body = (req.body || {}) as {
      planId?: string;
      provider?: PaymentProvider;
      phoneNumber?: string;
    };
    const planId = String(body.planId || "").trim();
    const provider: PaymentProvider =
      body.provider === "mtn_momo" || body.provider === "orange_money"
        ? body.provider
        : "demo_sandbox";
    const phoneNumber = stripHtmlBrackets(String(body.phoneNumber || "").trim());

    const plan = SUBSCRIPTION_PLANS_CATALOG.find((p) => p.id === planId);
    if (!plan) {
      res.status(404).json({ error: "Subscription plan not found." });
      return;
    }

    if ((provider === "mtn_momo" || provider === "orange_money") && plan.priceMonthlyXaf > 0) {
      const digits = phoneNumber.replace(/\D/g, "");
      if (digits.length < 8 || digits.length > 15) {
        res.status(400).json({
          error:
            user.language === AppLanguage.FR
              ? "Veuillez entrer un numéro Mobile Money valide (ex. 677001122)."
              : "Please enter a valid Mobile Money phone number (e.g. 677001122).",
        });
        return;
      }
    }

    const nowIso = new Date().toISOString();
    const isInstant = provider === "demo_sandbox" || plan.priceMonthlyXaf === 0;
    const expiresAt = plan.priceMonthlyXaf > 0 ? isoDateAdd(30) : undefined;
    const tx: PaymentTransaction = {
      id: `tx-${crypto.randomUUID().slice(0, 10)}`,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      planId: plan.id,
      planName: plan.name,
      amountXaf: plan.priceMonthlyXaf,
      currency: "XAF",
      provider,
      phoneNumber: phoneNumber || undefined,
      status: isInstant ? "succeeded" : "pending",
      reference: `MND-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      createdAt: nowIso,
      updatedAt: nowIso,
      expiresAt,
      note: isInstant
        ? "Sandbox / Demo instant confirmation"
        : `Awaiting ${provider === "mtn_momo" ? "MTN MoMo" : "Orange Money"} sandbox confirmation`,
    };
    db.paymentTransactions.unshift(tx);

    if (isInstant) {
      user.subscriptionTier = plan.name;
      if (plan.creditsMonthly > 0) {
        user.credits = (user.credits || 0) + plan.creditsMonthly;
      }
      user.subscriptionExpiresAt = expiresAt;
      createUserNotificationAndPush({
        userId: user.id,
        type: "SYSTEM",
        category: "SYSTEM",
        title: `Plan activated: ${plan.name}`,
        titleFr: `Forfait activé : ${plan.nameFr}`,
        body: `Your ${plan.name} subscription is active${plan.creditsMonthly > 0 ? ` (+${plan.creditsMonthly} credits)` : ""}.`,
        bodyFr: `Votre abonnement ${plan.nameFr} est actif${plan.creditsMonthly > 0 ? ` (+${plan.creditsMonthly} crédits)` : ""}.`,
        targetRoute: "/subscriptions",
      });
    }

    saveDb();
    res.status(isInstant ? 200 : 201).json({
      transaction: tx,
      user: sanitizeUser(user),
      quotaSummary: getUserQuotaSummary(user),
      pendingConfirmation: !isInstant,
    });
  });

  app.post("/api/subscriptions/transactions/:id/confirm", requireAuth, rateLimitPaymentsEndpoint, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const tx = (db.paymentTransactions || []).find(
      (t) => t.id === req.params.id && (t.userId === user.id || isAdminRole(user.role))
    );
    if (!tx) {
      res.status(404).json({ error: "Payment transaction not found." });
      return;
    }
    if (tx.status !== "pending") {
      res.status(400).json({ error: `Transaction is already ${tx.status}.` });
      return;
    }
    const action = String((req.body as { action?: string })?.action || "confirm");
    tx.updatedAt = new Date().toISOString();
    if (action === "cancel" || action === "fail") {
      tx.status = "failed";
      tx.note = "Cancelled by user in sandbox checkout";
      saveDb();
      res.json({ transaction: tx, user: sanitizeUser(user) });
      return;
    }

    const plan = SUBSCRIPTION_PLANS_CATALOG.find((p) => p.id === tx.planId);
    const targetUser = db.users[tx.userId] || user;
    tx.status = "succeeded";
    tx.note = "Confirmed in sandbox checkout";
    tx.expiresAt = isoDateAdd(30);
    if (plan) {
      targetUser.subscriptionTier = plan.name;
      if (plan.creditsMonthly > 0) {
        targetUser.credits = (targetUser.credits || 0) + plan.creditsMonthly;
      }
      targetUser.subscriptionExpiresAt = tx.expiresAt;
    }
    createUserNotificationAndPush({
      userId: targetUser.id,
      type: "SYSTEM",
      category: "SYSTEM",
      title: `Payment confirmed: ${tx.planName}`,
      titleFr: `Paiement confirmé : ${tx.planName}`,
      body: `Reference ${tx.reference} succeeded. Your plan is now active.`,
      bodyFr: `Référence ${tx.reference} confirmée. Votre abonnement est actif.`,
      targetRoute: "/subscriptions",
    });
    saveDb();
    res.json({
      transaction: tx,
      user: sanitizeUser(targetUser),
      quotaSummary: getUserQuotaSummary(targetUser),
    });
  });

  app.post("/api/subscriptions/activate-demo", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const planId = String((req.body as { planId?: string })?.planId || "");
    const plan = SUBSCRIPTION_PLANS_CATALOG.find((p) => p.id === planId);
    if (!plan) {
      res.status(404).json({ error: "Subscription plan not found." });
      return;
    }
    const nowIso = new Date().toISOString();
    const expiresAt = plan.priceMonthlyXaf > 0 ? isoDateAdd(30) : undefined;
    user.subscriptionTier = plan.name;
    user.credits = Math.max(user.credits || 0, plan.creditsMonthly);
    user.subscriptionExpiresAt = expiresAt;
    const tx: PaymentTransaction = {
      id: `tx-${crypto.randomUUID().slice(0, 10)}`,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      planId: plan.id,
      planName: plan.name,
      amountXaf: plan.priceMonthlyXaf,
      currency: "XAF",
      provider: "demo_sandbox",
      status: "succeeded",
      reference: `DEMO-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      createdAt: nowIso,
      updatedAt: nowIso,
      expiresAt,
      note: "Beta demo activation",
    };
    db.paymentTransactions.unshift(tx);
    saveDb();
    res.json({ user: sanitizeUser(user), transaction: tx });
  });

  // --- Official Flashcards & Official Mock Exams (Student access + Clone/Start) ---
  app.get("/api/flashcards/official", requireAuth, (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    res.json({ decks: (db.officialDecks || []).filter((d) => d.isPublished) });
  });

  app.post("/api/flashcards/official/:id/clone", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const official = (db.officialDecks || []).find((d) => d.id === req.params.id && d.isPublished);
    if (!official) {
      res.status(404).json({ error: "Official flashcard deck not found." });
      return;
    }
    const newDeckId = `deck-${crypto.randomUUID().slice(0, 8)}`;
    const nowMs = Date.now();
    const clonedDeck: FlashcardDeck & { userId: string } = {
      id: newDeckId,
      userId: user.id,
      title: official.title,
      subject: official.subject,
      description: official.description,
      createdAt: todayIsoDate(),
      cards: (official.cards || []).map((c) => ({
        id: `fc-${crypto.randomUUID().slice(0, 8)}`,
        deckId: newDeckId,
        front: c.front,
        back: c.back,
        hint: c.hint,
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: nowMs - 1000,
      })),
    };
    db.decks.unshift(clonedDeck);
    saveDb();
    const { userId: _u, ...dto } = clonedDeck;
    res.status(201).json({ deck: dto, progress: computeUserProgress(user.id) });
  });

  app.get("/api/mock-exams/official", requireAuth, (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    res.json({ exams: (db.officialMockExams || []).filter((e) => e.isPublished) });
  });

  app.post("/api/mock-exams/official/:id/start", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const official = (db.officialMockExams || []).find((e) => e.id === req.params.id && e.isPublished);
    if (!official) {
      res.status(404).json({ error: "Official mock exam not found." });
      return;
    }
    const questions = (official.questions || []).map((q) => ({
      ...q,
      id: `q-off-${crypto.randomUUID().slice(0, 8)}`,
    }));
    const totalMarks = questions.reduce((sum, q) => sum + (q.marks || 2), 0);
    const exam: MockExam & { userId: string } = {
      id: `exam-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      title: official.title,
      subject: official.subject,
      difficulty: official.difficulty,
      durationMinutes: official.durationMinutes,
      status: ExamStatus.IN_PROGRESS,
      totalMarks,
      startedAt: todayIsoDate(),
      questions,
    };
    db.mockExams.unshift(exam);
    saveDb();
    const { userId: _u, ...dto } = exam;
    res.status(201).json({ exam: dto });
  });

  // --- Admin Parity CRUD: Official Content, Quotas/Subscriptions/Payments, Broadcast & Battles ---
  app.get("/api/admin/past-papers", requireAuth, requireAdminPermission("content.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    res.json({ pastPapers: db.officialPastPapers || [] });
  });

  app.post("/api/admin/past-papers", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as Partial<Omit<PastPaper, "isDownloaded">>;
    const title = stripHtmlBrackets(String(body.title || "").trim());
    const subject = stripHtmlBrackets(String(body.subject || "").trim());
    if (!title || !subject) {
      res.status(400).json({ error: "Title and subject are required." });
      return;
    }
    const paper: Omit<PastPaper, "isDownloaded"> = {
      id: `pp-${crypto.randomUUID().slice(0, 8)}`,
      title,
      subject,
      level: stripHtmlBrackets(String(body.level || "Upper Sixth")),
      examBoard: (body.examBoard as PastPaper["examBoard"]) || "GCE",
      country: stripHtmlBrackets(String(body.country || "Cameroon")),
      year: Math.max(1990, Math.min(2035, Number(body.year || 2025))),
      session: stripHtmlBrackets(String(body.session || "June")),
      durationMinutes: Math.max(15, Math.min(360, Number(body.durationMinutes || 120))),
      hasMarkScheme: body.hasMarkScheme !== false,
      summary: stripHtmlBrackets(String(body.summary || "")),
      sampleQuestions: Array.isArray(body.sampleQuestions)
        ? body.sampleQuestions.map((s) => stripHtmlBrackets(String(s))).filter(Boolean)
        : [],
      markSchemeHighlights: Array.isArray(body.markSchemeHighlights)
        ? body.markSchemeHighlights.map((s) => stripHtmlBrackets(String(s))).filter(Boolean)
        : [],
    };
    db.officialPastPapers.unshift(paper);
    logAuditEvent(req, {
      event: "ADMIN_PAST_PAPER_CREATED",
      category: "admin",
      targetType: "past_paper",
      targetId: paper.id,
      targetLabel: paper.title,
    });
    saveDb();
    res.status(201).json({ pastPaper: paper });
  });

  app.patch("/api/admin/past-papers/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const paper = db.officialPastPapers.find((p) => p.id === req.params.id);
    if (!paper) {
      res.status(404).json({ error: "Official past paper not found." });
      return;
    }
    const body = (req.body || {}) as Partial<Omit<PastPaper, "isDownloaded">>;
    if (typeof body.title === "string" && body.title.trim()) paper.title = stripHtmlBrackets(body.title.trim());
    if (typeof body.subject === "string" && body.subject.trim()) paper.subject = stripHtmlBrackets(body.subject.trim());
    if (typeof body.level === "string" && body.level.trim()) paper.level = stripHtmlBrackets(body.level.trim());
    if (typeof body.examBoard === "string") paper.examBoard = body.examBoard as PastPaper["examBoard"];
    if (typeof body.country === "string" && body.country.trim()) paper.country = stripHtmlBrackets(body.country.trim());
    if (typeof body.year === "number") paper.year = body.year;
    if (typeof body.session === "string") paper.session = stripHtmlBrackets(body.session.trim());
    if (typeof body.durationMinutes === "number") paper.durationMinutes = body.durationMinutes;
    if (typeof body.hasMarkScheme === "boolean") paper.hasMarkScheme = body.hasMarkScheme;
    if (typeof body.summary === "string") paper.summary = stripHtmlBrackets(body.summary);
    if (Array.isArray(body.sampleQuestions)) {
      paper.sampleQuestions = body.sampleQuestions.map((s) => stripHtmlBrackets(String(s))).filter(Boolean);
    }
    if (Array.isArray(body.markSchemeHighlights)) {
      paper.markSchemeHighlights = body.markSchemeHighlights.map((s) => stripHtmlBrackets(String(s))).filter(Boolean);
    }
    logAuditEvent(req, {
      event: "ADMIN_PAST_PAPER_UPDATED",
      category: "admin",
      targetType: "past_paper",
      targetId: paper.id,
      targetLabel: paper.title,
    });
    saveDb();
    res.json({ pastPaper: paper });
  });

  app.delete("/api/admin/past-papers/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.officialPastPapers.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Official past paper not found." });
      return;
    }
    const [removed] = db.officialPastPapers.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_PAST_PAPER_DELETED",
      category: "admin",
      targetType: "past_paper",
      targetId: removed?.id || req.params.id,
      targetLabel: removed?.title,
    });
    saveDb();
    res.json({ deleted: true });
  });

  app.get("/api/admin/flashcards", requireAuth, requireAdminPermission("content.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    res.json({ decks: db.officialDecks || [] });
  });

  app.post("/api/admin/flashcards", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as Partial<OfficialFlashcardDeck>;
    const title = stripHtmlBrackets(String(body.title || "").trim());
    const subject = stripHtmlBrackets(String(body.subject || "").trim());
    if (!title || !subject) {
      res.status(400).json({ error: "Deck title and subject are required." });
      return;
    }
    const deckId = `odeck-${crypto.randomUUID().slice(0, 8)}`;
    const cards: Flashcard[] = (Array.isArray(body.cards) ? body.cards : [])
      .filter((c) => c && String(c.front || "").trim() && String(c.back || "").trim())
      .map((c) => ({
        id: `oc-${crypto.randomUUID().slice(0, 8)}`,
        deckId,
        front: stripHtmlBrackets(String(c.front).trim()),
        back: stripHtmlBrackets(String(c.back).trim()),
        hint: c.hint ? stripHtmlBrackets(String(c.hint).trim()) : undefined,
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: 0,
      }));
    const deck: OfficialFlashcardDeck = {
      id: deckId,
      title,
      subject,
      level: stripHtmlBrackets(String(body.level || "Upper Sixth")),
      description: stripHtmlBrackets(String(body.description || "")),
      isPublished: body.isPublished !== false,
      createdAt: todayIsoDate(),
      updatedAt: todayIsoDate(),
      cards,
    };
    db.officialDecks.unshift(deck);
    logAuditEvent(req, {
      event: "ADMIN_DECK_CREATED",
      category: "admin",
      targetType: "flashcard_deck",
      targetId: deck.id,
      targetLabel: deck.title,
    });
    saveDb();
    res.status(201).json({ deck });
  });

  app.patch("/api/admin/flashcards/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const deck = db.officialDecks.find((d) => d.id === req.params.id);
    if (!deck) {
      res.status(404).json({ error: "Official flashcard deck not found." });
      return;
    }
    const body = (req.body || {}) as Partial<OfficialFlashcardDeck>;
    if (typeof body.title === "string" && body.title.trim()) deck.title = stripHtmlBrackets(body.title.trim());
    if (typeof body.subject === "string" && body.subject.trim()) deck.subject = stripHtmlBrackets(body.subject.trim());
    if (typeof body.level === "string" && body.level.trim()) deck.level = stripHtmlBrackets(body.level.trim());
    if (typeof body.description === "string") deck.description = stripHtmlBrackets(body.description);
    if (typeof body.isPublished === "boolean") deck.isPublished = body.isPublished;
    if (Array.isArray(body.cards)) {
      deck.cards = body.cards
        .filter((c) => c && String(c.front || "").trim() && String(c.back || "").trim())
        .map((c) => ({
          id: c.id || `oc-${crypto.randomUUID().slice(0, 8)}`,
          deckId: deck.id,
          front: stripHtmlBrackets(String(c.front).trim()),
          back: stripHtmlBrackets(String(c.back).trim()),
          hint: c.hint ? stripHtmlBrackets(String(c.hint).trim()) : undefined,
          repetitions: 0,
          intervalDays: 1,
          easeFactor: 2.5,
          nextReviewAt: 0,
        }));
    }
    deck.updatedAt = todayIsoDate();
    logAuditEvent(req, {
      event: "ADMIN_DECK_UPDATED",
      category: "admin",
      targetType: "flashcard_deck",
      targetId: deck.id,
      targetLabel: deck.title,
    });
    saveDb();
    res.json({ deck });
  });

  app.delete("/api/admin/flashcards/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.officialDecks.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Official flashcard deck not found." });
      return;
    }
    const [removed] = db.officialDecks.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_DECK_DELETED",
      category: "admin",
      targetType: "flashcard_deck",
      targetId: removed?.id || req.params.id,
      targetLabel: removed?.title,
    });
    saveDb();
    res.json({ deleted: true });
  });

  app.get("/api/admin/mock-exams", requireAuth, requireAdminPermission("content.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    res.json({ exams: db.officialMockExams || [] });
  });

  app.post("/api/admin/mock-exams", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as Partial<OfficialMockExam>;
    const title = stripHtmlBrackets(String(body.title || "").trim());
    const subject = stripHtmlBrackets(String(body.subject || "").trim());
    if (!title || !subject) {
      res.status(400).json({ error: "Exam title and subject are required." });
      return;
    }
    const questions: ExamQuestion[] = (Array.isArray(body.questions) ? body.questions : [])
      .filter((q) => q && String(q.prompt || "").trim())
      .map((q) => ({
        id: `oq-${crypto.randomUUID().slice(0, 8)}`,
        prompt: stripHtmlBrackets(String(q.prompt).trim()),
        type: QuestionType.MCQ,
        options: Array.isArray(q.options) ? q.options.map((o) => stripHtmlBrackets(String(o))) : ["A", "B", "C", "D"],
        correctAnswer: stripHtmlBrackets(String(q.correctAnswer || "")),
        explanation: stripHtmlBrackets(String(q.explanation || "")),
        topic: stripHtmlBrackets(String(q.topic || subject)),
        marks: Math.max(1, Math.min(10, Number(q.marks || 2))),
      }));
    const exam: OfficialMockExam = {
      id: `oexam-${crypto.randomUUID().slice(0, 8)}`,
      title,
      subject,
      level: stripHtmlBrackets(String(body.level || "Upper Sixth")),
      difficulty:
        body.difficulty === "Foundation" || body.difficulty === "Challenge" ? body.difficulty : "Standard",
      durationMinutes: Math.max(5, Math.min(240, Number(body.durationMinutes || 20))),
      questions,
      isPublished: body.isPublished !== false,
      createdAt: todayIsoDate(),
      updatedAt: todayIsoDate(),
    };
    db.officialMockExams.unshift(exam);
    logAuditEvent(req, {
      event: "ADMIN_EXAM_CREATED",
      category: "admin",
      targetType: "mock_exam",
      targetId: exam.id,
      targetLabel: exam.title,
    });
    saveDb();
    res.status(201).json({ exam });
  });

  app.patch("/api/admin/mock-exams/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const exam = db.officialMockExams.find((e) => e.id === req.params.id);
    if (!exam) {
      res.status(404).json({ error: "Official mock exam not found." });
      return;
    }
    const body = (req.body || {}) as Partial<OfficialMockExam>;
    if (typeof body.title === "string" && body.title.trim()) exam.title = stripHtmlBrackets(body.title.trim());
    if (typeof body.subject === "string" && body.subject.trim()) exam.subject = stripHtmlBrackets(body.subject.trim());
    if (typeof body.level === "string" && body.level.trim()) exam.level = stripHtmlBrackets(body.level.trim());
    if (body.difficulty === "Foundation" || body.difficulty === "Standard" || body.difficulty === "Challenge") {
      exam.difficulty = body.difficulty;
    }
    if (typeof body.durationMinutes === "number") exam.durationMinutes = Math.max(5, Math.min(240, body.durationMinutes));
    if (typeof body.isPublished === "boolean") exam.isPublished = body.isPublished;
    if (Array.isArray(body.questions)) {
      exam.questions = body.questions
        .filter((q) => q && String(q.prompt || "").trim())
        .map((q) => ({
          id: q.id || `oq-${crypto.randomUUID().slice(0, 8)}`,
          prompt: stripHtmlBrackets(String(q.prompt).trim()),
          type: QuestionType.MCQ,
          options: Array.isArray(q.options) ? q.options.map((o) => stripHtmlBrackets(String(o))) : ["A", "B", "C", "D"],
          correctAnswer: stripHtmlBrackets(String(q.correctAnswer || "")),
          explanation: stripHtmlBrackets(String(q.explanation || "")),
          topic: stripHtmlBrackets(String(q.topic || exam.subject)),
          marks: Math.max(1, Math.min(10, Number(q.marks || 2))),
        }));
    }
    exam.updatedAt = todayIsoDate();
    logAuditEvent(req, {
      event: "ADMIN_EXAM_UPDATED",
      category: "admin",
      targetType: "mock_exam",
      targetId: exam.id,
      targetLabel: exam.title,
    });
    saveDb();
    res.json({ exam });
  });

  app.delete("/api/admin/mock-exams/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.officialMockExams.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Official mock exam not found." });
      return;
    }
    const [removed] = db.officialMockExams.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_EXAM_DELETED",
      category: "admin",
      targetType: "mock_exam",
      targetId: removed?.id || req.params.id,
      targetLabel: removed?.title,
    });
    saveDb();
    res.json({ deleted: true });
  });

  app.get("/api/admin/subscriptions/overview", requireAuth, requireAdminPermission("billing.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    const transactions = [...(db.paymentTransactions || [])].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const subscribers = Object.values(db.users)
      .map((u) => buildAdminUserSummary(u))
      .sort((a, b) => (b.lastActivityAt || "").localeCompare(a.lastActivityAt || ""));
    res.json({
      quotaConfig: db.quotaConfig,
      plans: SUBSCRIPTION_PLANS_CATALOG,
      transactions,
      subscribers,
    });
  });

  app.patch("/api/admin/subscriptions/quotas", requireAuth, requireAdminPermission("billing.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as Partial<QuotaConfig>;
    if (typeof body.betaFreeMode === "boolean") {
      db.quotaConfig.betaFreeMode = body.betaFreeMode;
    }
    if (body.tiers) {
      for (const tierKey of ["Starter", "Scholar Plus", "Distinction Pro"] as const) {
        const patch = body.tiers[tierKey];
        if (patch) {
          db.quotaConfig.tiers[tierKey] = {
            aiPromptsMonthly: Math.max(0, Number(patch.aiPromptsMonthly ?? db.quotaConfig.tiers[tierKey].aiPromptsMonthly)),
            flashcardGenMonthly: Math.max(0, Number(patch.flashcardGenMonthly ?? db.quotaConfig.tiers[tierKey].flashcardGenMonthly)),
            mockExamAiMonthly: Math.max(0, Number(patch.mockExamAiMonthly ?? db.quotaConfig.tiers[tierKey].mockExamAiMonthly)),
            creditsMonthly: Math.max(0, Number(patch.creditsMonthly ?? db.quotaConfig.tiers[tierKey].creditsMonthly)),
          };
        }
      }
    }
    logAuditEvent(req, {
      event: "ADMIN_QUOTAS_UPDATED",
      category: "billing",
      details: `betaFreeMode=${db.quotaConfig.betaFreeMode}`,
    });
    saveDb();
    res.json({ quotaConfig: db.quotaConfig });
  });

  app.patch("/api/admin/users/:id/subscription", requireAuth, requireAdminPermission("billing.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const target = db.users[req.params.id];
    if (!target) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    const body = (req.body || {}) as {
      subscriptionTier?: "Starter" | "Scholar Plus" | "Distinction Pro";
      credits?: number;
      addCredits?: number;
      subscriptionExpiresAt?: string;
    };
    if (
      body.subscriptionTier === "Starter" ||
      body.subscriptionTier === "Scholar Plus" ||
      body.subscriptionTier === "Distinction Pro"
    ) {
      target.subscriptionTier = body.subscriptionTier;
    }
    if (typeof body.credits === "number" && Number.isFinite(body.credits)) {
      target.credits = Math.max(0, Math.round(body.credits));
    }
    if (typeof body.addCredits === "number" && Number.isFinite(body.addCredits)) {
      target.credits = Math.max(0, (target.credits || 0) + Math.round(body.addCredits));
    }
    if (typeof body.subscriptionExpiresAt === "string") {
      target.subscriptionExpiresAt = body.subscriptionExpiresAt.trim() || undefined;
    }
    const nowIso = new Date().toISOString();
    const plan = SUBSCRIPTION_PLANS_CATALOG.find((p) => p.name === target.subscriptionTier);
    db.paymentTransactions.unshift({
      id: `tx-${crypto.randomUUID().slice(0, 10)}`,
      userId: target.id,
      userName: target.name,
      userEmail: target.email,
      planId: plan?.id || "free",
      planName: target.subscriptionTier || "Starter",
      amountXaf: 0,
      currency: "XAF",
      provider: "admin_grant",
      status: "succeeded",
      reference: `ADM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      createdAt: nowIso,
      updatedAt: nowIso,
      expiresAt: target.subscriptionExpiresAt,
      note: `Updated by admin (${req.user!.name})`,
    });
    createUserNotificationAndPush({
      userId: target.id,
      type: "SYSTEM",
      category: "SYSTEM",
      title: `Account updated: ${target.subscriptionTier}`,
      titleFr: `Compte mis à jour : ${target.subscriptionTier}`,
      body: `An administrator updated your plan (${target.subscriptionTier}, ${target.credits} credits).`,
      bodyFr: `Un administrateur a mis à jour votre forfait (${target.subscriptionTier}, ${target.credits} crédits).`,
      targetRoute: "/subscriptions",
    });
    logAuditEvent(req, {
      event: "ADMIN_SUBSCRIPTION_UPDATED",
      category: "billing",
      targetType: "user",
      targetId: target.id,
      targetLabel: target.email,
      details: `tier=${target.subscriptionTier} credits=${target.credits}`,
    });
    saveDb();
    res.json({ user: sanitizeUser(target) });
  });

  app.patch("/api/admin/payments/:id", requireAuth, requireAdminPermission("billing.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const tx = (db.paymentTransactions || []).find((t) => t.id === req.params.id);
    if (!tx) {
      res.status(404).json({ error: "Transaction not found." });
      return;
    }
    const body = (req.body || {}) as { status?: PaymentStatus; note?: string };
    const nextStatus = body.status;
    if (
      nextStatus &&
      ["pending", "succeeded", "failed", "expired", "refunded"].includes(nextStatus)
    ) {
      const prevStatus = tx.status;
      tx.status = nextStatus;
      tx.updatedAt = new Date().toISOString();
      if (typeof body.note === "string") tx.note = stripHtmlBrackets(body.note.trim());

      const targetUser = db.users[tx.userId];
      if (targetUser && prevStatus !== "succeeded" && nextStatus === "succeeded") {
        const plan = SUBSCRIPTION_PLANS_CATALOG.find((p) => p.id === tx.planId);
        if (plan) {
          targetUser.subscriptionTier = plan.name;
          if (plan.creditsMonthly > 0) {
            targetUser.credits = (targetUser.credits || 0) + plan.creditsMonthly;
          }
          targetUser.subscriptionExpiresAt = isoDateAdd(30);
          tx.expiresAt = targetUser.subscriptionExpiresAt;
          createUserNotificationAndPush({
            userId: targetUser.id,
            type: "SYSTEM",
            category: "SYSTEM",
            title: `Payment approved: ${plan.name}`,
            titleFr: `Paiement validé : ${plan.nameFr}`,
            body: `Your payment (${tx.reference}) has been approved.`,
            bodyFr: `Votre paiement (${tx.reference}) a été validé.`,
            targetRoute: "/subscriptions",
          });
        }
      }
      logAuditEvent(req, {
        event: "ADMIN_PAYMENT_UPDATED",
        category: "billing",
        targetType: "payment",
        targetId: tx.id,
        targetLabel: tx.reference,
        details: `prev=${prevStatus} next=${nextStatus}`,
      });
      saveDb();
    }
    res.json({ transaction: tx });
  });

  app.post("/api/admin/notifications/broadcast", requireAuth, requireAdminPermission("notifications.broadcast"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as {
      title?: string;
      titleFr?: string;
      body?: string;
      bodyFr?: string;
      targetLevel?: string;
      category?: AppNotification["category"];
    };
    const title = stripHtmlBrackets(String(body.title || "").trim());
    const messageBody = stripHtmlBrackets(String(body.body || "").trim());
    if (!title || !messageBody) {
      res.status(400).json({ error: "Notification title and message are required." });
      return;
    }
    const titleFr = stripHtmlBrackets(String(body.titleFr || title).trim());
    const bodyFr = stripHtmlBrackets(String(body.bodyFr || messageBody).trim());
    const targetLevel = String(body.targetLevel || "").trim();
    const category: AppNotification["category"] = body.category || "SYSTEM";

    let sentCount = 0;
    for (const u of Object.values(db.users)) {
      if (u.suspended) continue;
      if (targetLevel && targetLevel !== "ALL" && u.level !== targetLevel) continue;
      createUserNotificationAndPush({
        userId: u.id,
        type: "SYSTEM",
        category,
        title,
        titleFr,
        body: messageBody,
        bodyFr,
        targetRoute: "/notifications",
      });
      sentCount += 1;
    }
    logAuditEvent(req, {
      event: "ADMIN_BROADCAST_NOTIFICATION",
      category: "admin",
      targetLabel: targetLevel || "ALL",
      details: `sentCount=${sentCount} title=${title.slice(0, 60)}`,
    });
    saveDb();
    res.status(201).json({ sentCount });
  });

  app.get("/api/admin/battles", requireAuth, requireAdminPermission("operations.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    const battles: AdminBattleSummary[] = [...(db.battles || [])]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((b) => ({
        id: b.id,
        challengerId: b.challengerId,
        challengerName: b.challengerName,
        opponentId: b.opponentId,
        opponentName: b.opponentName,
        subject: b.subject,
        level: b.level,
        status: b.status,
        challengerScore: b.challengerScore,
        opponentScore: b.opponentScore,
        createdAt: b.createdAt,
        finishedAt: b.finishedAt,
      }));
    res.json({ battles });
  });

  app.delete("/api/admin/battles/:id", requireAuth, requireAdminPermission("operations.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = (db.battles || []).findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Battle not found." });
      return;
    }
    const [removed] = db.battles.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_BATTLE_DELETED",
      category: "moderation",
      targetType: "battle",
      targetId: removed?.id || req.params.id,
      targetLabel: removed ? `${removed.challengerName} vs ${removed.opponentName}` : undefined,
    });
    saveDb();
    res.json({ deleted: true });
  });

  // --- R2: Help & Support Contacts, FAQ & App About (Public + Admin CRUD) ---
  app.get("/api/support/contacts", (_req: Request, res: Response) => {
    const db = getDb();
    const contacts = db.supportContacts
      .filter((c) => c.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({ contacts });
  });

  app.get("/api/support/faq", (req: Request, res: Response) => {
    const db = getDb();
    const cat = String(req.query.category || "").trim();
    const q = String(req.query.q || "").trim().toLowerCase();
    const faqs = db.faqEntries
      .filter((f) => {
        if (!f.isPublished) return false;
        if (cat && cat !== "All" && f.category !== cat) return false;
        if (q) {
          const hay = `${f.questionEn} ${f.questionFr} ${f.answerEn} ${f.answerFr}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({ faqs });
  });

  app.get("/api/about", (_req: Request, res: Response) => {
    const db = getDb();
    res.json({ about: db.aboutMetadata });
  });

  app.get("/api/app/version", (req: Request, res: Response) => {
    const db = getDb();
    const latestVersion = (db.aboutMetadata?.version || "1.0.1").trim();
    const clientVersion =
      typeof req.query.current === "string" && req.query.current.trim()
        ? req.query.current.trim()
        : latestVersion;
    const latestChangelog = db.aboutMetadata?.changelog?.[0];
    const verifiedApk = resolveVerifiedNativeApk();
    let apkSha256: string | null = null;
    if (verifiedApk) {
      try {
        apkSha256 = crypto
          .createHash("sha256")
          .update(fs.readFileSync(verifiedApk.path))
          .digest("hex");
      } catch {
        apkSha256 = null;
      }
    }
    const playStoreUrl =
      (process.env.PLAY_STORE_URL || "").trim() ||
      (db.showcaseSettings?.playStoreUrl || "").trim() ||
      null;
    const appStoreUrl =
      (process.env.APP_STORE_URL || "").trim() ||
      (db.showcaseSettings?.appStoreUrl || "").trim() ||
      null;
    res.json({
      clientVersion,
      latestVersion,
      minSupportedVersion: "1.0.0",
      updateAvailable: clientVersion !== latestVersion,
      hasNativeBinary: Boolean(verifiedApk),
      apkSizeBytes: verifiedApk?.sizeBytes ?? null,
      apkSha256,
      playStoreUrl,
      appStoreUrl,
      releaseNotesEn: latestChangelog?.notesEn || [],
      releaseNotesFr: latestChangelog?.notesFr || [],
      downloadUrl: verifiedApk ? "/app-release.apk" : "/download",
      checkedAt: new Date().toISOString(),
    });
  });

  app.get("/api/admin/support/contacts", requireAuth, requireAdminPermission("support.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    const contacts = [...db.supportContacts].sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({ contacts });
  });

  app.post("/api/admin/support/contacts", requireAuth, requireAdminPermission("support.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as Partial<SupportContact>;
    if (!body.name?.trim()) {
      res.status(400).json({ error: "Contact name is required." });
      return;
    }
    const maxOrder = db.supportContacts.reduce((m, c) => Math.max(m, c.displayOrder), 0);
    const created: SupportContact = {
      id: `sc-${crypto.randomUUID().slice(0, 8)}`,
      name: body.name.trim().slice(0, 100),
      role: (body.role || "Student Help & Support").trim().slice(0, 100),
      roleFr: (body.roleFr || "Support Étudiants").trim().slice(0, 100),
      phone: (body.phone || "").trim().slice(0, 30),
      whatsapp: (body.whatsapp || "").replace(/\D/g, "").slice(0, 24),
      email: (body.email || "").trim().slice(0, 120),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      displayOrder: typeof body.displayOrder === "number" ? body.displayOrder : maxOrder + 1,
    };
    db.supportContacts.push(created);
    logAuditEvent(req, {
      event: "ADMIN_SUPPORT_CONTACT_CREATED",
      category: "admin",
      targetType: "support_contact",
      targetId: created.id,
      targetLabel: created.name,
    });
    saveDb();
    res.status(201).json({ contact: created });
  });

  app.patch("/api/admin/support/contacts/:id", requireAuth, requireAdminPermission("support.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const contact = db.supportContacts.find((c) => c.id === req.params.id);
    if (!contact) {
      res.status(404).json({ error: "Support contact not found." });
      return;
    }
    const patch = (req.body || {}) as Partial<SupportContact>;
    if (typeof patch.name === "string" && patch.name.trim()) contact.name = patch.name.trim().slice(0, 100);
    if (typeof patch.role === "string") contact.role = patch.role.trim().slice(0, 100);
    if (typeof patch.roleFr === "string") contact.roleFr = patch.roleFr.trim().slice(0, 100);
    if (typeof patch.whatsapp === "string") contact.whatsapp = patch.whatsapp.replace(/\D/g, "").slice(0, 24);
    if (typeof patch.phone === "string") contact.phone = patch.phone.trim().slice(0, 30);
    if (typeof patch.email === "string") contact.email = patch.email.trim().slice(0, 120);
    if (typeof patch.isActive === "boolean") contact.isActive = patch.isActive;
    if (typeof patch.displayOrder === "number") contact.displayOrder = patch.displayOrder;
    logAuditEvent(req, {
      event: "ADMIN_SUPPORT_CONTACT_UPDATED",
      category: "admin",
      targetType: "support_contact",
      targetId: contact.id,
      targetLabel: contact.name,
    });
    saveDb();
    res.json({ contact });
  });

  app.delete("/api/admin/support/contacts/:id", requireAuth, requireAdminPermission("support.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.supportContacts.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Support contact not found." });
      return;
    }
    const [removed] = db.supportContacts.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_SUPPORT_CONTACT_DELETED",
      category: "admin",
      targetType: "support_contact",
      targetId: removed?.id || req.params.id,
      targetLabel: removed?.name,
    });
    saveDb();
    res.status(204).end();
  });

  app.post("/api/admin/support/contacts/reorder", requireAuth, requireAdminPermission("support.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const orderedIds = Array.isArray((req.body as { orderedIds?: string[] })?.orderedIds)
      ? (req.body as { orderedIds: string[] }).orderedIds
      : [];
    const rank = new Map(orderedIds.map((id, idx) => [id, idx + 1]));
    for (const contact of db.supportContacts) {
      const r = rank.get(contact.id);
      if (r !== undefined) contact.displayOrder = r;
    }
    db.supportContacts.sort((a, b) => a.displayOrder - b.displayOrder);
    saveDb();
    res.json({ contacts: db.supportContacts });
  });

  app.get("/api/admin/faq", requireAuth, requireAdminPermission("faq.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    const faqs = [...db.faqEntries].sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({ faqs });
  });

  app.post("/api/admin/faq", requireAuth, requireAdminPermission("faq.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as Partial<FaqEntry>;
    const qEn = (body.questionEn || "").trim();
    const qFr = (body.questionFr || "").trim();
    if (!qEn && !qFr) {
      res.status(400).json({ error: "FAQ question is required." });
      return;
    }
    const allowedCats: FaqCategory[] = ["GCE", "Bac", "Account", "AI", "Payments", "Technical", "Offline"];
    const category: FaqCategory = allowedCats.includes(body.category as FaqCategory)
      ? (body.category as FaqCategory)
      : "Account";
    const maxOrder = db.faqEntries.reduce((m, f) => Math.max(m, f.displayOrder), 0);
    const created: FaqEntry = {
      id: `faq-${crypto.randomUUID().slice(0, 8)}`,
      category,
      questionEn: qEn || qFr,
      questionFr: qFr || qEn,
      answerEn: (body.answerEn || body.answerFr || "").trim(),
      answerFr: (body.answerFr || body.answerEn || "").trim(),
      isPublished: body.isPublished !== undefined ? Boolean(body.isPublished) : true,
      displayOrder: typeof body.displayOrder === "number" ? body.displayOrder : maxOrder + 1,
    };
    db.faqEntries.push(created);
    logAuditEvent(req, {
      event: "ADMIN_FAQ_CREATED",
      category: "admin",
      targetType: "faq",
      targetId: created.id,
      targetLabel: created.questionEn.slice(0, 60),
    });
    saveDb();
    res.status(201).json({ faq: created });
  });

  app.patch("/api/admin/faq/:id", requireAuth, requireAdminPermission("faq.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const faq = db.faqEntries.find((f) => f.id === req.params.id);
    if (!faq) {
      res.status(404).json({ error: "FAQ entry not found." });
      return;
    }
    const patch = (req.body || {}) as Partial<FaqEntry>;
    const allowedCats: FaqCategory[] = ["GCE", "Bac", "Account", "AI", "Payments", "Technical", "Offline"];
    if (patch.category && allowedCats.includes(patch.category)) faq.category = patch.category;
    if (typeof patch.questionEn === "string") faq.questionEn = patch.questionEn.trim();
    if (typeof patch.questionFr === "string") faq.questionFr = patch.questionFr.trim();
    if (typeof patch.answerEn === "string") faq.answerEn = patch.answerEn.trim();
    if (typeof patch.answerFr === "string") faq.answerFr = patch.answerFr.trim();
    if (typeof patch.isPublished === "boolean") faq.isPublished = patch.isPublished;
    if (typeof patch.displayOrder === "number") faq.displayOrder = patch.displayOrder;
    logAuditEvent(req, {
      event: "ADMIN_FAQ_UPDATED",
      category: "admin",
      targetType: "faq",
      targetId: faq.id,
      targetLabel: faq.questionEn.slice(0, 60),
    });
    saveDb();
    res.json({ faq });
  });

  app.delete("/api/admin/faq/:id", requireAuth, requireAdminPermission("faq.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.faqEntries.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "FAQ entry not found." });
      return;
    }
    const [removed] = db.faqEntries.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_FAQ_DELETED",
      category: "admin",
      targetType: "faq",
      targetId: removed?.id || req.params.id,
      targetLabel: removed?.questionEn?.slice(0, 60),
    });
    saveDb();
    res.status(204).end();
  });

  app.post("/api/admin/faq/bulk-publish", requireAuth, requireAdminPermission("faq.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const { ids = [], isPublished = true } = (req.body || {}) as {
      ids?: string[];
      isPublished?: boolean;
    };
    const idSet = new Set(ids);
    for (const faq of db.faqEntries) {
      if (idSet.has(faq.id)) {
        faq.isPublished = Boolean(isPublished);
      }
    }
    logAuditEvent(req, {
      event: "ADMIN_FAQ_BULK_PUBLISH",
      category: "admin",
      details: `count=${idSet.size} published=${Boolean(isPublished)}`,
    });
    saveDb();
    res.json({ faqs: [...db.faqEntries].sort((a, b) => a.displayOrder - b.displayOrder) });
  });

  app.get("/api/admin/about", requireAuth, requireAdminPermission("content.manage"), (_req: AuthedRequest, res: Response) => {
    res.json({ about: getDb().aboutMetadata });
  });

  app.patch("/api/admin/about", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const patch = (req.body || {}) as Partial<AboutMetadata>;
    const current = db.aboutMetadata;
    if (patch.socialLinks && typeof patch.socialLinks === "object") {
      for (const [k, rawVal] of Object.entries(patch.socialLinks)) {
        if (typeof rawVal === "string" && rawVal.trim() && !isSafeExternalUrl(rawVal)) {
          res.status(400).json({ error: `Invalid or unsafe URL in socialLinks.${k}.` });
          return;
        }
      }
    }
    db.aboutMetadata = {
      ...current,
      ...(typeof patch.appName === "string" ? { appName: patch.appName.trim() } : {}),
      ...(typeof patch.version === "string" ? { version: patch.version.trim() } : {}),
      ...(typeof patch.taglineEn === "string" ? { taglineEn: patch.taglineEn.trim() } : {}),
      ...(typeof patch.taglineFr === "string" ? { taglineFr: patch.taglineFr.trim() } : {}),
      ...(typeof patch.madeWithLoveEn === "string" ? { madeWithLoveEn: patch.madeWithLoveEn.trim() } : {}),
      ...(typeof patch.madeWithLoveFr === "string" ? { madeWithLoveFr: patch.madeWithLoveFr.trim() } : {}),
      ...(Array.isArray(patch.team) ? { team: patch.team } : {}),
      ...(Array.isArray(patch.changelog) ? { changelog: patch.changelog } : {}),
      ...(patch.socialLinks && typeof patch.socialLinks === "object"
        ? { socialLinks: { ...current.socialLinks, ...patch.socialLinks } }
        : {}),
      ...(patch.legal && typeof patch.legal === "object"
        ? { legal: { ...current.legal, ...patch.legal } }
        : {}),
    };
    logAuditEvent(req, {
      event: "ADMIN_UPDATE_ABOUT",
      category: "admin",
      targetType: "about",
      targetLabel: `v${db.aboutMetadata.version}`,
    });
    saveDb();
    res.json({ about: db.aboutMetadata });
  });

  // --- Phase S: Public Site Endpoints (Reviews, Pricing Plans, Contact, Newsletter, APK) ---
  app.get("/api/reviews/public", (_req: Request, res: Response) => {
    const db = getDb();
    const reviews = db.reviews
      .filter((r) => r.status === "approved")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const totalCount = reviews.length;
    const averageRating =
      totalCount > 0
        ? Math.round((reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / totalCount) * 10) / 10
        : 0;
    res.json({ reviews, totalCount, averageRating });
  });

  app.post("/api/reviews", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { rating, comment = "" } = (req.body || {}) as { rating?: number; comment?: string };
    const cleanRating = Math.round(Number(rating));
    const cleanComment = String(comment).trim();
    if (!Number.isFinite(cleanRating) || cleanRating < 1 || cleanRating > 5) {
      res.status(400).json({ error: "Rating must be between 1 and 5." });
      return;
    }
    if (cleanComment.length < 10 || cleanComment.length > 500) {
      res.status(400).json({ error: "Review comment must be between 10 and 500 characters." });
      return;
    }
    const review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      userName: user.name,
      userInitials: getInitials(user.name),
      userAvatarUrl: user.avatarUrl,
      school: user.school || "",
      city: user.city || "",
      level: user.level || "",
      rating: cleanRating,
      comment: cleanComment,
      status: "pending" as const,
      createdAt: todayIsoDate(),
    };
    db.reviews.unshift(review);
    saveDb();
    res.status(201).json({
      review,
      message: "Review submitted for moderation.",
    });
  });

  app.get("/api/admin/reviews", requireAuth, requireAdminPermission("content.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    res.json({ reviews: db.reviews });
  });

  app.patch("/api/admin/reviews/:id/status", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const review = db.reviews.find((r) => r.id === req.params.id);
    if (!review) {
      res.status(404).json({ error: "Review not found." });
      return;
    }
    const status = String((req.body as { status?: string })?.status || "");
    if (status !== "approved" && status !== "rejected" && status !== "pending") {
      res.status(400).json({ error: "Invalid review status." });
      return;
    }
    review.status = status;
    logAuditEvent(req, {
      event: "ADMIN_REVIEW_STATUS",
      category: "moderation",
      targetType: "review",
      targetId: review.id,
      targetLabel: review.userName,
      details: `status=${status}`,
    });
    saveDb();
    res.json({ review });
  });

  app.get("/api/admin/contact-messages", requireAuth, requireAdminPermission("support.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    res.json({ messages: db.contactMessages });
  });

  app.delete("/api/admin/reviews/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.reviews.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Review not found." });
      return;
    }
    const [removed] = db.reviews.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_REVIEW_DELETE",
      category: "moderation",
      targetType: "review",
      targetId: removed.id,
      targetLabel: removed.userName,
    });
    saveDb();
    res.json({ ok: true, id: removed.id });
  });

  app.patch("/api/admin/contact-messages/:id", requireAuth, requireAdminPermission("support.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const msg = db.contactMessages.find((m) => m.id === req.params.id);
    if (!msg) {
      res.status(404).json({ error: "Contact message not found." });
      return;
    }
    const status = String((req.body as { status?: string })?.status || "");
    if (status !== "new" && status !== "read" && status !== "resolved") {
      res.status(400).json({ error: "Invalid contact message status." });
      return;
    }
    msg.status = status;
    msg.handledAt = status === "new" ? undefined : new Date().toISOString();
    logAuditEvent(req, {
      event: "ADMIN_CONTACT_STATUS",
      category: "admin",
      targetType: "contact_message",
      targetId: msg.id,
      targetLabel: msg.email,
      details: `status=${status}`,
    });
    saveDb();
    res.json({ message: msg });
  });

  app.delete("/api/admin/contact-messages/:id", requireAuth, requireAdminPermission("support.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.contactMessages.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Contact message not found." });
      return;
    }
    const [removed] = db.contactMessages.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_CONTACT_DELETE",
      category: "admin",
      targetType: "contact_message",
      targetId: removed.id,
      targetLabel: removed.email,
    });
    saveDb();
    res.json({ ok: true, id: removed.id });
  });

  // Public Showcase live CMS feed
  app.get("/api/showcase/public", (_req: Request, res: Response) => {
    const db = getDb();
    const approvedReviews = db.reviews.filter((r) => r.status === "approved");
    const reviewCount = approvedReviews.length;
    const averageRating =
      reviewCount > 0
        ? Math.round((approvedReviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviewCount) * 10) / 10
        : 0;
    res.json({
      settings: db.showcaseSettings,
      about: db.aboutMetadata,
      faqs: db.faqEntries.filter((f) => f.isPublished).sort((a, b) => a.displayOrder - b.displayOrder),
      testimonials: db.testimonials
        .filter((t) => t.isPublished)
        .sort((a, b) => a.displayOrder - b.displayOrder || b.createdAt.localeCompare(a.createdAt)),
      news: db.newsArticles
        .filter((n) => n.isPublished)
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
      reviewsSummary: {
        totalCount: reviewCount,
        averageRating,
      },
    });
  });

  // Admin Testimonials CRUD
  app.get("/api/admin/testimonials", requireAuth, requireAdminPermission("content.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    const list = [...db.testimonials].sort((a, b) => a.displayOrder - b.displayOrder || b.createdAt.localeCompare(a.createdAt));
    res.json({ testimonials: list });
  });

  app.post("/api/admin/testimonials", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as Partial<TestimonialEntry>;
    const authorName = stripHtmlBrackets(String(body.authorName || "")).trim().slice(0, 120);
    const quoteFr = stripHtmlBrackets(String(body.quoteFr || "")).trim().slice(0, 600);
    const quoteEn = stripHtmlBrackets(String(body.quoteEn || "")).trim().slice(0, 600);
    if (!authorName || (!quoteFr && !quoteEn)) {
      res.status(400).json({ error: "Author name and at least one quote (FR or EN) are required." });
      return;
    }
    const ratingNum = Math.round(Number(body.rating ?? 5));
    const rating = Number.isFinite(ratingNum) ? Math.min(5, Math.max(1, ratingNum)) : 5;
    const entry: TestimonialEntry = {
      id: `tst-${crypto.randomUUID().slice(0, 8)}`,
      authorName,
      roleOrExam: stripHtmlBrackets(String(body.roleOrExam || "")).trim().slice(0, 120),
      school: stripHtmlBrackets(String(body.school || "")).trim().slice(0, 140),
      city: stripHtmlBrackets(String(body.city || "")).trim().slice(0, 80),
      rating,
      quoteFr: quoteFr || quoteEn,
      quoteEn: quoteEn || quoteFr,
      isPublished: body.isPublished !== false,
      displayOrder: Number.isFinite(Number(body.displayOrder)) ? Math.max(0, Math.round(Number(body.displayOrder))) : db.testimonials.length + 1,
      createdAt: todayIsoDate(),
    };
    db.testimonials.push(entry);
    logAuditEvent(req, {
      event: "ADMIN_TESTIMONIAL_CREATE",
      category: "admin",
      targetType: "testimonial",
      targetId: entry.id,
      targetLabel: entry.authorName,
    });
    saveDb();
    res.status(201).json({ testimonial: entry });
  });

  app.patch("/api/admin/testimonials/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const entry = db.testimonials.find((t) => t.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: "Testimonial not found." });
      return;
    }
    const body = (req.body || {}) as Partial<TestimonialEntry>;
    if (typeof body.authorName === "string") {
      const clean = stripHtmlBrackets(body.authorName).trim().slice(0, 120);
      if (!clean) {
        res.status(400).json({ error: "Author name cannot be empty." });
        return;
      }
      entry.authorName = clean;
    }
    if (typeof body.roleOrExam === "string") entry.roleOrExam = stripHtmlBrackets(body.roleOrExam).trim().slice(0, 120);
    if (typeof body.school === "string") entry.school = stripHtmlBrackets(body.school).trim().slice(0, 140);
    if (typeof body.city === "string") entry.city = stripHtmlBrackets(body.city).trim().slice(0, 80);
    if (body.rating !== undefined) {
      const r = Math.round(Number(body.rating));
      if (!Number.isFinite(r) || r < 1 || r > 5) {
        res.status(400).json({ error: "Rating must be between 1 and 5." });
        return;
      }
      entry.rating = r;
    }
    if (typeof body.quoteFr === "string") entry.quoteFr = stripHtmlBrackets(body.quoteFr).trim().slice(0, 600);
    if (typeof body.quoteEn === "string") entry.quoteEn = stripHtmlBrackets(body.quoteEn).trim().slice(0, 600);
    if (typeof body.isPublished === "boolean") entry.isPublished = body.isPublished;
    if (body.displayOrder !== undefined && Number.isFinite(Number(body.displayOrder))) {
      entry.displayOrder = Math.max(0, Math.round(Number(body.displayOrder)));
    }
    logAuditEvent(req, {
      event: "ADMIN_TESTIMONIAL_UPDATE",
      category: "admin",
      targetType: "testimonial",
      targetId: entry.id,
      targetLabel: entry.authorName,
    });
    saveDb();
    res.json({ testimonial: entry });
  });

  app.delete("/api/admin/testimonials/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.testimonials.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Testimonial not found." });
      return;
    }
    const [removed] = db.testimonials.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_TESTIMONIAL_DELETE",
      category: "admin",
      targetType: "testimonial",
      targetId: removed.id,
      targetLabel: removed.authorName,
    });
    saveDb();
    res.json({ ok: true, id: removed.id });
  });

  // Admin News / Blog CRUD
  const ALLOWED_NEWS_CATEGORIES = new Set<NewsArticle["category"]>(["Release", "Exam", "Community", "Tip"]);
  const toSafeSlug = (raw: string): string =>
    raw
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);

  app.get("/api/admin/news", requireAuth, requireAdminPermission("content.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    const list = [...db.newsArticles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    res.json({ articles: list });
  });

  app.post("/api/admin/news", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as Partial<NewsArticle>;
    const titleFr = stripHtmlBrackets(String(body.titleFr || "")).trim().slice(0, 180);
    const titleEn = stripHtmlBrackets(String(body.titleEn || "")).trim().slice(0, 180);
    if (!titleFr && !titleEn) {
      res.status(400).json({ error: "Article title (FR or EN) is required." });
      return;
    }
    const cat = ALLOWED_NEWS_CATEGORIES.has(body.category as NewsArticle["category"])
      ? (body.category as NewsArticle["category"])
      : "Release";
    const baseSlug = toSafeSlug(String(body.slug || titleFr || titleEn)) || `article-${crypto.randomUUID().slice(0, 6)}`;
    const uniqueSlug = db.newsArticles.some((a) => a.slug === baseSlug)
      ? `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`
      : baseSlug;
    const today = todayIsoDate();
    const article: NewsArticle = {
      id: `news-${crypto.randomUUID().slice(0, 8)}`,
      slug: uniqueSlug,
      titleFr: titleFr || titleEn,
      titleEn: titleEn || titleFr,
      excerptFr: stripHtmlBrackets(String(body.excerptFr || "")).trim().slice(0, 400),
      excerptEn: stripHtmlBrackets(String(body.excerptEn || "")).trim().slice(0, 400),
      contentFr: stripHtmlBrackets(String(body.contentFr || "")).trim().slice(0, 8000),
      contentEn: stripHtmlBrackets(String(body.contentEn || "")).trim().slice(0, 8000),
      category: cat,
      authorName: stripHtmlBrackets(String(body.authorName || req.user?.name || "MINDORA")).trim().slice(0, 100),
      isPublished: Boolean(body.isPublished),
      publishedAt: /^\d{4}-\d{2}-\d{2}$/.test(String(body.publishedAt || "")) ? String(body.publishedAt) : today,
      updatedAt: today,
    };
    db.newsArticles.unshift(article);
    logAuditEvent(req, {
      event: "ADMIN_NEWS_CREATE",
      category: "admin",
      targetType: "news",
      targetId: article.id,
      targetLabel: article.titleFr,
    });
    saveDb();
    res.status(201).json({ article });
  });

  app.patch("/api/admin/news/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const article = db.newsArticles.find((a) => a.id === req.params.id);
    if (!article) {
      res.status(404).json({ error: "Article not found." });
      return;
    }
    const body = (req.body || {}) as Partial<NewsArticle>;
    if (typeof body.titleFr === "string") article.titleFr = stripHtmlBrackets(body.titleFr).trim().slice(0, 180) || article.titleFr;
    if (typeof body.titleEn === "string") article.titleEn = stripHtmlBrackets(body.titleEn).trim().slice(0, 180) || article.titleEn;
    if (typeof body.slug === "string") {
      const cleaned = toSafeSlug(body.slug);
      if (cleaned) article.slug = cleaned;
    }
    if (typeof body.excerptFr === "string") article.excerptFr = stripHtmlBrackets(body.excerptFr).trim().slice(0, 400);
    if (typeof body.excerptEn === "string") article.excerptEn = stripHtmlBrackets(body.excerptEn).trim().slice(0, 400);
    if (typeof body.contentFr === "string") article.contentFr = stripHtmlBrackets(body.contentFr).trim().slice(0, 8000);
    if (typeof body.contentEn === "string") article.contentEn = stripHtmlBrackets(body.contentEn).trim().slice(0, 8000);
    if (body.category && ALLOWED_NEWS_CATEGORIES.has(body.category)) article.category = body.category;
    if (typeof body.authorName === "string") article.authorName = stripHtmlBrackets(body.authorName).trim().slice(0, 100);
    if (typeof body.isPublished === "boolean") article.isPublished = body.isPublished;
    if (typeof body.publishedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.publishedAt)) {
      article.publishedAt = body.publishedAt;
    }
    article.updatedAt = todayIsoDate();
    logAuditEvent(req, {
      event: "ADMIN_NEWS_UPDATE",
      category: "admin",
      targetType: "news",
      targetId: article.id,
      targetLabel: article.titleFr,
    });
    saveDb();
    res.json({ article });
  });

  app.delete("/api/admin/news/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.newsArticles.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Article not found." });
      return;
    }
    const [removed] = db.newsArticles.splice(idx, 1);
    logAuditEvent(req, {
      event: "ADMIN_NEWS_DELETE",
      category: "admin",
      targetType: "news",
      targetId: removed.id,
      targetLabel: removed.titleFr,
    });
    saveDb();
    res.json({ ok: true, id: removed.id });
  });

  // Admin Showcase Settings
  app.get("/api/admin/showcase/settings", requireAuth, requireAdminPermission("content.manage"), (_req: AuthedRequest, res: Response) => {
    res.json({ settings: getDb().showcaseSettings });
  });

  app.patch("/api/admin/showcase/settings", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const current = db.showcaseSettings;
    const patch = (req.body || {}) as Partial<ShowcaseSettings>;
    const urlFields: Array<keyof Pick<ShowcaseSettings, "playStoreUrl" | "appStoreUrl" | "apkDownloadUrl">> = [
      "playStoreUrl",
      "appStoreUrl",
      "apkDownloadUrl",
    ];
    for (const key of urlFields) {
      const val = patch[key];
      if (typeof val === "string" && val.trim() && !isSafeExternalUrl(val)) {
        res.status(400).json({ error: `Invalid or unsafe URL in ${key}.` });
        return;
      }
    }
    if (patch.socialLinks && typeof patch.socialLinks === "object") {
      for (const [k, rawVal] of Object.entries(patch.socialLinks)) {
        if (typeof rawVal === "string" && rawVal.trim() && !isSafeExternalUrl(rawVal)) {
          res.status(400).json({ error: `Invalid or unsafe URL in socialLinks.${k}.` });
          return;
        }
      }
    }
    if (patch.defaultTheme !== undefined && patch.defaultTheme !== "system" && patch.defaultTheme !== "light" && patch.defaultTheme !== "dark") {
      res.status(400).json({ error: "Invalid defaultTheme." });
      return;
    }
    db.showcaseSettings = {
      ...current,
      ...(typeof patch.siteTitleFr === "string" ? { siteTitleFr: stripHtmlBrackets(patch.siteTitleFr).trim().slice(0, 120) } : {}),
      ...(typeof patch.siteTitleEn === "string" ? { siteTitleEn: stripHtmlBrackets(patch.siteTitleEn).trim().slice(0, 120) } : {}),
      ...(typeof patch.siteDescriptionFr === "string" ? { siteDescriptionFr: stripHtmlBrackets(patch.siteDescriptionFr).trim().slice(0, 320) } : {}),
      ...(typeof patch.siteDescriptionEn === "string" ? { siteDescriptionEn: stripHtmlBrackets(patch.siteDescriptionEn).trim().slice(0, 320) } : {}),
      ...(patch.defaultTheme ? { defaultTheme: patch.defaultTheme } : {}),
      ...(typeof patch.playStoreUrl === "string" ? { playStoreUrl: patch.playStoreUrl.trim() } : {}),
      ...(typeof patch.appStoreUrl === "string" ? { appStoreUrl: patch.appStoreUrl.trim() } : {}),
      ...(typeof patch.apkDownloadUrl === "string" ? { apkDownloadUrl: patch.apkDownloadUrl.trim() } : {}),
      ...(typeof patch.supportEmail === "string" ? { supportEmail: stripHtmlBrackets(patch.supportEmail).trim().slice(0, 160) } : {}),
      ...(patch.socialLinks && typeof patch.socialLinks === "object"
        ? {
            socialLinks: {
              whatsapp: typeof patch.socialLinks.whatsapp === "string" ? patch.socialLinks.whatsapp.trim() : current.socialLinks.whatsapp,
              instagram: typeof patch.socialLinks.instagram === "string" ? patch.socialLinks.instagram.trim() : current.socialLinks.instagram,
              youtube: typeof patch.socialLinks.youtube === "string" ? patch.socialLinks.youtube.trim() : current.socialLinks.youtube,
              facebook: typeof patch.socialLinks.facebook === "string" ? patch.socialLinks.facebook.trim() : current.socialLinks.facebook,
              tiktok: typeof patch.socialLinks.tiktok === "string" ? patch.socialLinks.tiktok.trim() : current.socialLinks.tiktok,
              x: typeof patch.socialLinks.x === "string" ? patch.socialLinks.x.trim() : current.socialLinks.x,
            },
          }
        : {}),
      updatedAt: todayIsoDate(),
    };
    logAuditEvent(req, {
      event: "ADMIN_SHOWCASE_SETTINGS_UPDATE",
      category: "admin",
      targetType: "showcase_settings",
      targetLabel: db.showcaseSettings.siteTitleFr || "showcase",
    });
    saveDb();
    res.json({ settings: db.showcaseSettings });
  });

  // =========================================================
  // SHOWCASE ASSISTANT (Deterministic Q/R Tree — NOT an LLM)
  // =========================================================
  const ALLOWED_QA_CATEGORIES = new Set<ShowcaseQaCategory>(SHOWCASE_QA_CATEGORIES);

  const normalizeQaSearchText = (raw: string): string =>
    String(raw || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s'-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const sanitizeQaNextIds = (raw: unknown, selfId?: string): string[] => {
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of raw) {
      if (typeof item !== "string") continue;
      const clean = item.trim().slice(0, 80);
      if (!clean || clean === selfId || seen.has(clean)) continue;
      seen.add(clean);
      out.push(clean);
      if (out.length >= 6) break;
    }
    return out;
  };

  // Public: active Q/R catalog + root IDs
  app.get("/api/showcase/assistant", (_req: Request, res: Response) => {
    const db = getDb();
    const active = [...db.showcaseQaEntries]
      .filter((e) => e.isActive)
      .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
    const activeIds = new Set(active.map((e) => e.id));
    const sanitized = active.map((e) => ({
      id: e.id,
      questionFr: e.questionFr,
      questionEn: e.questionEn,
      answerFr: e.answerFr,
      answerEn: e.answerEn,
      category: e.category,
      nextQuestionIds: (e.nextQuestionIds || []).filter((nid) => nid !== e.id && activeIds.has(nid)),
      order: e.order,
      isRoot: e.isRoot,
      updatedAt: e.updatedAt,
    }));
    const rootIds = sanitized.filter((e) => e.isRoot).map((e) => e.id);
    const updatedAt = sanitized.reduce((max, e) => (e.updatedAt > max ? e.updatedAt : max), "");
    res.json({
      rootIds,
      entries: sanitized,
      categories: SHOWCASE_QA_CATEGORIES,
      updatedAt: updatedAt || todayIsoDate(),
    });
  });

  // Public: deterministic keyword search (no regex from user input, no LLM)
  app.get("/api/showcase/assistant/search", rateLimitAssistantSearch, (req: Request, res: Response) => {
    const rawQuery = stripHtmlBrackets(String(req.query.q || "")).trim().slice(0, 120);
    const db = getDb();
    const active = [...db.showcaseQaEntries]
      .filter((e) => e.isActive)
      .sort((a, b) => a.order - b.order);
    const activeIds = new Set(active.map((e) => e.id));
    const fallbackRootIds = active.filter((e) => e.isRoot).map((e) => e.id);

    const normalizedQuery = normalizeQaSearchText(rawQuery);
    if (!normalizedQuery || normalizedQuery.length < 2) {
      res.json({ query: rawQuery, matches: [], fallbackRootIds });
      return;
    }

    const tokens = normalizedQuery
      .split(" ")
      .filter((t) => t.length >= 2)
      .slice(0, 8);

    const scored: Array<{ entry: ShowcaseQaEntry; score: number }> = [];
    for (const entry of active) {
      const qFr = normalizeQaSearchText(entry.questionFr);
      const qEn = normalizeQaSearchText(entry.questionEn);
      const aFr = normalizeQaSearchText(entry.answerFr);
      const aEn = normalizeQaSearchText(entry.answerEn);
      const cat = normalizeQaSearchText(entry.category);

      let score = 0;
      if (qFr.includes(normalizedQuery) || qEn.includes(normalizedQuery)) score += 12;
      if (aFr.includes(normalizedQuery) || aEn.includes(normalizedQuery)) score += 5;

      for (const tok of tokens) {
        if (qFr.includes(tok) || qEn.includes(tok)) score += 4;
        if (cat.includes(tok)) score += 3;
        if (aFr.includes(tok) || aEn.includes(tok)) score += 1;
      }

      if (score >= 3) {
        scored.push({ entry, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.entry.order - b.entry.order);
    const matches = scored.slice(0, 6).map(({ entry }) => ({
      id: entry.id,
      questionFr: entry.questionFr,
      questionEn: entry.questionEn,
      answerFr: entry.answerFr,
      answerEn: entry.answerEn,
      category: entry.category,
      nextQuestionIds: (entry.nextQuestionIds || []).filter((nid) => nid !== entry.id && activeIds.has(nid)),
      order: entry.order,
      isRoot: entry.isRoot,
      updatedAt: entry.updatedAt,
    }));

    res.json({ query: rawQuery, matches, fallbackRootIds });
  });

  // Public: anonymous view counter (GDPR consent required)
  app.post("/api/showcase/assistant/track", rateLimitAssistantTrack, (req: Request, res: Response) => {
    const body = (req.body || {}) as { id?: unknown; consent?: unknown };
    if (body.consent !== true) {
      res.status(200).json({ ok: true, tracked: false });
      return;
    }
    const id = typeof body.id === "string" ? body.id.trim().slice(0, 80) : "";
    if (!id) {
      res.status(400).json({ error: "Invalid question id." });
      return;
    }
    const db = getDb();
    const entry = db.showcaseQaEntries.find((e) => e.id === id && e.isActive);
    if (!entry) {
      res.status(404).json({ error: "Question not found." });
      return;
    }
    entry.viewCount = (Number(entry.viewCount) || 0) + 1;
    saveDb();
    res.json({ ok: true, tracked: true });
  });

  // Admin: list + graph diagnostics
  app.get("/api/admin/assistant", requireAuth, requireAdminPermission("content.manage"), (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    const entries = [...db.showcaseQaEntries].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
    res.json({
      entries,
      diagnostics: analyzeShowcaseQaGraph(entries),
      categories: SHOWCASE_QA_CATEGORIES,
    });
  });

  // Admin: create Q/R entry
  app.post("/api/admin/assistant", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as Partial<ShowcaseQaEntry>;
    const questionFr = stripHtmlBrackets(String(body.questionFr || "")).trim().slice(0, 220);
    const questionEn = stripHtmlBrackets(String(body.questionEn || "")).trim().slice(0, 220);
    const answerFr = stripHtmlBrackets(String(body.answerFr || "")).trim().slice(0, 2500);
    const answerEn = stripHtmlBrackets(String(body.answerEn || "")).trim().slice(0, 2500);

    if ((!questionFr && !questionEn) || (!answerFr && !answerEn)) {
      res.status(400).json({ error: "Question and answer (FR or EN) are required." });
      return;
    }

    const category = ALLOWED_QA_CATEGORIES.has(body.category as ShowcaseQaCategory)
      ? (body.category as ShowcaseQaCategory)
      : "Fonctionnalités";

    const rawId = `qa-${crypto.randomUUID().slice(0, 8)}`;
    const today = todayIsoDate();
    const orderNum = Number(body.order);
    const entry: ShowcaseQaEntry = {
      id: rawId,
      questionFr: questionFr || questionEn,
      questionEn: questionEn || questionFr,
      answerFr: answerFr || answerEn,
      answerEn: answerEn || answerFr,
      category,
      nextQuestionIds: sanitizeQaNextIds(body.nextQuestionIds, rawId),
      order: Number.isFinite(orderNum) && orderNum >= 0 ? Math.round(orderNum) : db.showcaseQaEntries.length + 1,
      isRoot: Boolean(body.isRoot),
      isActive: body.isActive !== false,
      viewCount: 0,
      createdAt: today,
      updatedAt: today,
    };

    db.showcaseQaEntries.push(entry);
    logAuditEvent(req, {
      event: "ADMIN_ASSISTANT_QA_CREATE",
      category: "admin",
      targetType: "showcase_qa",
      targetId: entry.id,
      targetLabel: entry.questionFr,
    });
    saveDb();
    res.status(201).json({
      entry,
      diagnostics: analyzeShowcaseQaGraph(db.showcaseQaEntries),
    });
  });

  // Admin: reorder Q/R entries
  app.post("/api/admin/assistant/reorder", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = (req.body || {}) as { orderedIds?: unknown };
    if (!Array.isArray(body.orderedIds)) {
      res.status(400).json({ error: "orderedIds array is required." });
      return;
    }
    const orderMap = new Map<string, number>();
    let idx = 1;
    for (const rawId of body.orderedIds) {
      if (typeof rawId === "string" && rawId.trim() && !orderMap.has(rawId.trim())) {
        orderMap.set(rawId.trim(), idx++);
      }
    }
    for (const entry of db.showcaseQaEntries) {
      const assigned = orderMap.get(entry.id);
      if (assigned !== undefined) {
        entry.order = assigned;
      } else {
        entry.order = idx++;
      }
    }
    db.showcaseQaEntries.sort((a, b) => a.order - b.order);
    logAuditEvent(req, {
      event: "ADMIN_ASSISTANT_QA_REORDER",
      category: "admin",
      targetType: "showcase_qa",
      targetLabel: `${orderMap.size} entries`,
    });
    saveDb();
    res.json({
      entries: db.showcaseQaEntries,
      diagnostics: analyzeShowcaseQaGraph(db.showcaseQaEntries),
    });
  });

  // Admin: update Q/R entry
  app.patch("/api/admin/assistant/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const entry = db.showcaseQaEntries.find((e) => e.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: "Q&A entry not found." });
      return;
    }
    const body = (req.body || {}) as Partial<ShowcaseQaEntry>;
    if (typeof body.questionFr === "string") {
      const clean = stripHtmlBrackets(body.questionFr).trim().slice(0, 220);
      if (clean) entry.questionFr = clean;
    }
    if (typeof body.questionEn === "string") {
      const clean = stripHtmlBrackets(body.questionEn).trim().slice(0, 220);
      if (clean) entry.questionEn = clean;
    }
    if (typeof body.answerFr === "string") {
      const clean = stripHtmlBrackets(body.answerFr).trim().slice(0, 2500);
      if (clean) entry.answerFr = clean;
    }
    if (typeof body.answerEn === "string") {
      const clean = stripHtmlBrackets(body.answerEn).trim().slice(0, 2500);
      if (clean) entry.answerEn = clean;
    }
    if (body.category !== undefined && ALLOWED_QA_CATEGORIES.has(body.category as ShowcaseQaCategory)) {
      entry.category = body.category as ShowcaseQaCategory;
    }
    if (Array.isArray(body.nextQuestionIds)) {
      entry.nextQuestionIds = sanitizeQaNextIds(body.nextQuestionIds, entry.id);
    }
    if (body.order !== undefined && Number.isFinite(Number(body.order)) && Number(body.order) >= 0) {
      entry.order = Math.round(Number(body.order));
    }
    if (typeof body.isRoot === "boolean") entry.isRoot = body.isRoot;
    if (typeof body.isActive === "boolean") entry.isActive = body.isActive;
    entry.updatedAt = todayIsoDate();

    logAuditEvent(req, {
      event: "ADMIN_ASSISTANT_QA_UPDATE",
      category: "admin",
      targetType: "showcase_qa",
      targetId: entry.id,
      targetLabel: entry.questionFr,
    });
    saveDb();
    res.json({
      entry,
      diagnostics: analyzeShowcaseQaGraph(db.showcaseQaEntries),
    });
  });

  // Admin: delete Q/R entry + clean dangling references
  app.delete("/api/admin/assistant/:id", requireAuth, requireAdminPermission("content.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const idx = db.showcaseQaEntries.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Q&A entry not found." });
      return;
    }
    const [removed] = db.showcaseQaEntries.splice(idx, 1);
    for (const item of db.showcaseQaEntries) {
      if (Array.isArray(item.nextQuestionIds) && item.nextQuestionIds.includes(removed.id)) {
        item.nextQuestionIds = item.nextQuestionIds.filter((nid) => nid !== removed.id);
      }
    }
    logAuditEvent(req, {
      event: "ADMIN_ASSISTANT_QA_DELETE",
      category: "admin",
      targetType: "showcase_qa",
      targetId: removed.id,
      targetLabel: removed.questionFr,
    });
    saveDb();
    res.json({
      ok: true,
      id: removed.id,
      diagnostics: analyzeShowcaseQaGraph(db.showcaseQaEntries),
    });
  });

  app.get("/api/admin/audit-logs", requireAuth, requireAdminPermission("audit.read"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const q = String(req.query.q || "").trim().toLowerCase();
    const eventFilter = String(req.query.event || "").trim().toUpperCase();
    const categoryFilter = String(req.query.category || "").trim().toLowerCase();
    const actorFilter = String(req.query.actor || "").trim().toLowerCase();
    const targetFilter = String(req.query.target || "").trim().toLowerCase();
    const fromRaw = String(req.query.from || "").trim();
    const toRaw = String(req.query.to || "").trim();
    const fromMs = fromRaw ? Date.parse(`${fromRaw}T00:00:00.000Z`) : NaN;
    const toMs = toRaw ? Date.parse(`${toRaw}T23:59:59.999Z`) : NaN;

    const allLogs = db.auditLogs || [];
    const filtered = allLogs.filter((entry) => {
      if (categoryFilter && categoryFilter !== "all" && (entry.category || "").toLowerCase() !== categoryFilter) {
        return false;
      }
      if (eventFilter && eventFilter !== "ALL" && entry.event.toUpperCase() !== eventFilter) {
        return false;
      }
      if (actorFilter && actorFilter !== "all") {
        const actorHay = `${entry.actorId || ""} ${entry.actorEmail || ""} ${entry.actorName || ""}`.toLowerCase();
        if (!actorHay.includes(actorFilter)) return false;
      }
      if (targetFilter) {
        const targetHay = `${entry.targetType || ""} ${entry.targetId || ""} ${entry.targetLabel || ""}`.toLowerCase();
        if (!targetHay.includes(targetFilter)) return false;
      }
      if (Number.isFinite(fromMs)) {
        const ts = Date.parse(entry.timestamp);
        if (Number.isFinite(ts) && ts < fromMs) return false;
      }
      if (Number.isFinite(toMs)) {
        const ts = Date.parse(entry.timestamp);
        if (Number.isFinite(ts) && ts > toMs) return false;
      }
      if (q) {
        const hay = `${entry.event} ${entry.category || ""} ${entry.actorEmail || ""} ${entry.actorName || ""} ${entry.actorId || ""} ${entry.targetId || ""} ${entry.targetLabel || ""} ${entry.ip || ""} ${entry.details || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const pageSize = Math.max(10, Math.min(200, Number(req.query.pageSize || 25)));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.max(1, Math.min(totalPages, Number(req.query.page || 1)));
    const startIdx = (page - 1) * pageSize;

    const availableEvents = Array.from(new Set(allLogs.map((l) => l.event))).sort();
    const availableActors = Array.from(
      new Set(allLogs.map((l) => l.actorEmail || l.actorName).filter(Boolean) as string[])
    ).slice(0, 60);

    res.json({
      logs: filtered.slice(startIdx, startIdx + pageSize),
      total,
      page,
      pageSize,
      totalPages,
      availableEvents,
      availableActors,
    });
  });

  app.get("/api/admin/roles", requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    const users = Object.values(db.users);
    const roles: RbacRoleMatrixRow[] = ALL_USER_ROLES.map((role) => {
      const meta = ADMIN_ROLE_METADATA[role];
      return {
        role,
        labelEn: meta.labelEn,
        labelFr: meta.labelFr,
        descEn: meta.descEn,
        descFr: meta.descFr,
        permissions: ADMIN_ROLE_PERMISSIONS[role],
        userCount: users.filter((u) => (u.role || "student") === role).length,
      };
    });
    res.json({ roles });
  });

  // --- W9: Admin Total Control (Overview, Live Activity, Groups, Messages, Reports, Users, Metrics) ---
  app.post("/api/reports", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const body = (req.body || {}) as {
      targetType?: ReportTargetType;
      targetId?: string;
      parentId?: string;
      reason?: string;
    };
    const allowedTypes: ReportTargetType[] = [
      "group",
      "group_message",
      "dm_message",
      "document",
      "user",
      "community_post",
    ];
    if (!body.targetType || !allowedTypes.includes(body.targetType) || !body.targetId?.trim()) {
      res.status(400).json({ error: "Valid targetType and targetId are required." });
      return;
    }
    const cleanReason = String(body.reason || "").trim().slice(0, 400);
    if (cleanReason.length < 3) {
      res.status(400).json({ error: "Please provide a reason for the report." });
      return;
    }

    let preview = "";
    let reportedUserId: string | undefined;
    let reportedUserName: string | undefined;

    if (body.targetType === "group") {
      const grp = db.studyGroups.find((g) => g.id === body.targetId);
      if (grp) {
        preview = `${grp.name} (${grp.subject})`;
        reportedUserId = grp.createdBy;
        reportedUserName = grp.createdByName;
      }
    } else if (body.targetType === "group_message") {
      for (const grp of db.studyGroups) {
        const msg = (grp.messages || []).find((m) => m.id === body.targetId);
        if (msg) {
          preview = msg.content || msg.mediaName || "[attachment]";
          reportedUserId = msg.senderId;
          reportedUserName = msg.senderName;
          msg.flagged = true;
          msg.flaggedReason = cleanReason;
          msg.flaggedAt = new Date().toISOString();
          msg.flaggedBy = user.id;
          break;
        }
      }
    } else if (body.targetType === "dm_message") {
      const msg = db.directMessages.find((m) => m.id === body.targetId);
      if (msg) {
        preview = msg.content || msg.mediaName || "[attachment]";
        reportedUserId = msg.senderId;
        reportedUserName = msg.senderName;
        msg.flagged = true;
        msg.flaggedReason = cleanReason;
        msg.flaggedAt = new Date().toISOString();
        msg.flaggedBy = user.id;
      }
    } else if (body.targetType === "document") {
      const doc = db.documents.find((d) => d.id === body.targetId);
      if (doc) {
        preview = `${doc.title} (${doc.subject})`;
        reportedUserId = doc.userId;
        reportedUserName = doc.authorName;
      }
    } else if (body.targetType === "user") {
      const targetUser = db.users[body.targetId];
      if (targetUser) {
        preview = `${targetUser.name} (${targetUser.level})`;
        reportedUserId = targetUser.id;
        reportedUserName = targetUser.name;
      }
    } else if (body.targetType === "community_post") {
      const post = (db.communityPosts || []).find((p) => p.id === body.targetId);
      if (post) {
        preview = `${post.title} (${post.subject})`;
        reportedUserId = post.authorId;
        reportedUserName = post.authorName;
        post.flagged = true;
        post.flaggedReason = cleanReason;
        post.flaggedAt = new Date().toISOString();
      }
    }

    const report: ContentReport = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      targetType: body.targetType,
      targetId: body.targetId.trim(),
      parentId: body.parentId,
      reportedUserId,
      reportedUserName,
      reporterId: user.id,
      reporterName: user.name,
      preview: stripHtmlBrackets(preview).slice(0, 160),
      reason: stripHtmlBrackets(cleanReason),
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    db.reports.unshift(report);
    createUserNotificationAndPush({
      userId: user.id,
      type: "SYSTEM",
      category: "COMMUNITY",
      title: "Report received",
      titleFr: "Signalement enregistré",
      body: `Our moderation team will review your ${body.targetType} report shortly.`,
      bodyFr: `Notre équipe de modération examinera votre signalement (${body.targetType}) rapidement.`,
      targetRoute: "/community",
    });
    for (const candidate of Object.values(db.users)) {
      if (candidate.id !== user.id && hasAdminPermission(candidate.role, "reports.manage")) {
        createUserNotificationAndPush({
          userId: candidate.id,
          type: "SYSTEM",
          category: "COMMUNITY",
          title: `New ${body.targetType} report`,
          titleFr: `Nouveau signalement (${body.targetType})`,
          body: `${user.name}: ${stripHtmlBrackets(cleanReason).slice(0, 80)}`,
          bodyFr: `${user.name} : ${stripHtmlBrackets(cleanReason).slice(0, 80)}`,
          targetRoute: "/admin/reports",
        });
      }
    }
    pushAdminActivityEvent({
      type: "report_created",
      actorId: user.id,
      actorName: user.name,
      targetId: report.id,
      targetLabel: report.targetType,
      summary: `${user.name} submitted a ${report.targetType} report`,
      summaryFr: `${user.name} a envoyé un signalement (${report.targetType})`,
    });
    saveDb();
    res.status(201).json({ report });
  });

  app.get("/api/admin/overview", requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json(computeAdminOverview());
  });

  app.get("/api/admin/activity/feed", requireAuth, requireAdminPermission("audit.read"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const typeFilter = String(req.query.type || "").trim();
    const q = String(req.query.q || "").trim().toLowerCase();
    const events = db.adminActivityFeed.filter((ev) => {
      if (typeFilter && typeFilter !== "all" && ev.type !== typeFilter) return false;
      if (q) {
        const hay = `${ev.actorName} ${ev.summary} ${ev.summaryFr} ${ev.targetLabel || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    res.json({ events: events.slice(0, 200) });
  });

  app.get("/api/admin/groups", requireAuth, requireAdminPermission("groups.moderate"), (_req: AuthedRequest, res: Response) => {
    res.json({ groups: buildAdminGroupsSummary() });
  });

  app.patch(
    "/api/admin/groups/:id/suspend",
    requireAuth,
    requireAdminPermission("groups.moderate"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
      if (!group) {
        res.status(404).json({ error: "Study group not found." });
        return;
      }
      const nextSuspended =
        typeof (req.body as { suspended?: boolean })?.suspended === "boolean"
          ? Boolean((req.body as { suspended?: boolean }).suspended)
          : !Boolean(group.suspended);
      group.suspended = nextSuspended;
      group.suspendedAt = nextSuspended ? new Date().toISOString() : undefined;
      pushAdminActivityEvent({
        type: "group_suspended",
        actorId: req.user!.id,
        actorName: req.user!.name,
        targetId: group.id,
        targetLabel: group.name,
        summary: `Admin ${nextSuspended ? "suspended" : "restored"} group ${group.name}`,
        summaryFr: `Admin a ${nextSuspended ? "suspendu" : "réactivé"} le groupe ${group.name}`,
      });
      logAuditEvent(req, {
        event: nextSuspended ? "ADMIN_GROUP_SUSPENDED" : "ADMIN_GROUP_RESTORED",
        category: "moderation",
        targetType: "group",
        targetId: group.id,
        targetLabel: group.name,
      });
      saveDb();
      res.json({ group: toStudyGroupDto(group, req.user!.id, true), groups: buildAdminGroupsSummary() });
    }
  );

  app.delete("/api/admin/groups/:id", requireAuth, requireAdminPermission("groups.moderate"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
    if (!group) {
      res.status(404).json({ error: "Study group not found." });
      return;
    }
    group.deletedAt = new Date().toISOString();
    pushAdminActivityEvent({
      type: "group_suspended",
      actorId: req.user!.id,
      actorName: req.user!.name,
      targetId: group.id,
      targetLabel: group.name,
      summary: `Admin deleted group ${group.name}`,
      summaryFr: `Admin a supprimé le groupe ${group.name}`,
    });
    logAuditEvent(req, {
      event: "ADMIN_GROUP_DELETED",
      category: "moderation",
      targetType: "group",
      targetId: group.id,
      targetLabel: group.name,
    });
    saveDb();
    broadcastRoom(`group:${group.id}`, "group:deleted", { groupId: group.id });
    res.json({ ok: true, id: group.id });
  });

  app.get(
    "/api/admin/groups/:id/messages",
    requireAuth,
    requireAdminPermission("groups.moderate"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const group = db.studyGroups.find((g) => g.id === req.params.id && !g.deletedAt);
      if (!group) {
        res.status(404).json({ error: "Study group not found." });
        return;
      }
      res.json({
        group: toStudyGroupDto(group, req.user!.id, true),
        messages: (group.messages || []).map((m) => toGroupMessageDto(m, req.user!.id)),
      });
    }
  );

  app.get("/api/admin/messages", requireAuth, requireAdminPermission("messages.moderate"), (req: AuthedRequest, res: Response) => {
    const kind = String(req.query.kind || "all");
    const flaggedOnly = req.query.flagged === "true";
    const q = String(req.query.q || "").trim().toLowerCase();
    const all = collectAdminMessages();
    const filtered = all.filter((m) => {
      if (kind !== "all" && m.kind !== kind) return false;
      if (flaggedOnly && !m.flagged) return false;
      if (q) {
        const hay = `${m.senderName} ${m.containerName} ${m.content}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    res.json({ messages: filtered.slice(0, 250) });
  });

  app.post(
    "/api/admin/messages/:id/flag",
    requireAuth,
    requireAdminPermission("messages.moderate"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const reason = String((req.body as { reason?: string })?.reason || "Flagged by moderator").trim();
      for (const grp of db.studyGroups) {
        const msg = (grp.messages || []).find((m) => m.id === req.params.id);
        if (msg) {
          msg.flagged = !msg.flagged;
          msg.flaggedReason = msg.flagged ? reason.slice(0, 200) : undefined;
          msg.flaggedAt = msg.flagged ? new Date().toISOString() : undefined;
          msg.flaggedBy = msg.flagged ? req.user!.id : undefined;
          logAuditEvent(req, {
            event: msg.flagged ? "ADMIN_MESSAGE_FLAGGED" : "ADMIN_MESSAGE_UNFLAGGED",
            category: "moderation",
            targetType: "group_message",
            targetId: msg.id,
            targetLabel: msg.senderName,
          });
          saveDb();
          res.json({ ok: true, id: msg.id, flagged: msg.flagged });
          return;
        }
      }
      const dm = db.directMessages.find((m) => m.id === req.params.id);
      if (dm) {
        dm.flagged = !dm.flagged;
        dm.flaggedReason = dm.flagged ? reason.slice(0, 200) : undefined;
        dm.flaggedAt = dm.flagged ? new Date().toISOString() : undefined;
        dm.flaggedBy = dm.flagged ? req.user!.id : undefined;
        logAuditEvent(req, {
          event: dm.flagged ? "ADMIN_MESSAGE_FLAGGED" : "ADMIN_MESSAGE_UNFLAGGED",
          category: "moderation",
          targetType: "dm_message",
          targetId: dm.id,
          targetLabel: dm.senderName,
        });
        saveDb();
        res.json({ ok: true, id: dm.id, flagged: dm.flagged });
        return;
      }
      res.status(404).json({ error: "Message not found." });
    }
  );

  app.delete("/api/admin/messages/:id", requireAuth, requireAdminPermission("messages.moderate"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    for (const grp of db.studyGroups) {
      const msg = (grp.messages || []).find((m) => m.id === req.params.id);
      if (msg) {
        msg.deletedAt = new Date().toISOString();
        msg.content = "";
        logAuditEvent(req, {
          event: "ADMIN_MESSAGE_DELETED",
          category: "moderation",
          targetType: "group_message",
          targetId: msg.id,
          targetLabel: msg.senderName,
        });
        saveDb();
        broadcastRoom(`group:${grp.id}`, "message:deleted", {
          groupId: grp.id,
          messageId: msg.id,
          deletedAt: msg.deletedAt,
        });
        res.json({ ok: true, id: msg.id });
        return;
      }
    }
    const dm = db.directMessages.find((m) => m.id === req.params.id);
    if (dm) {
      dm.deletedAt = new Date().toISOString();
      dm.content = "";
      logAuditEvent(req, {
        event: "ADMIN_MESSAGE_DELETED",
        category: "moderation",
        targetType: "dm_message",
        targetId: dm.id,
        targetLabel: dm.senderName,
      });
      saveDb();
      broadcastRoom(`dm:${dm.conversationId}`, "dm:deleted", {
        conversationId: dm.conversationId,
        messageId: dm.id,
        deletedAt: dm.deletedAt,
      });
      res.json({ ok: true, id: dm.id });
      return;
    }
    res.status(404).json({ error: "Message not found." });
  });

  app.get("/api/admin/reports", requireAuth, requireAdminPermission("reports.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const status = String(req.query.status || "all");
    const reports = db.reports.filter((r) => status === "all" || r.status === status);
    res.json({ reports });
  });

  app.patch("/api/admin/reports/:id", requireAuth, requireAdminPermission("reports.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const report = db.reports.find((r) => r.id === req.params.id);
    if (!report) {
      res.status(404).json({ error: "Report not found." });
      return;
    }
    const body = (req.body || {}) as {
      status?: "resolved" | "rejected";
      action?: "dismissed" | "content_deleted" | "user_suspended" | "user_banned" | "group_suspended";
      adminNote?: string;
    };
    const nextStatus = body.status === "rejected" ? "rejected" : "resolved";
    report.status = nextStatus;
    report.resolutionAction = body.action || (nextStatus === "rejected" ? "dismissed" : "content_deleted");
    report.adminNote = body.adminNote ? stripHtmlBrackets(body.adminNote).slice(0, 300) : undefined;
    report.resolvedAt = new Date().toISOString();
    report.resolvedBy = req.user!.id;

    if (nextStatus === "resolved") {
      if (report.resolutionAction === "content_deleted") {
        if (report.targetType === "group_message") {
          for (const grp of db.studyGroups) {
            const msg = (grp.messages || []).find((m) => m.id === report.targetId);
            if (msg) {
              msg.deletedAt = new Date().toISOString();
              msg.content = "";
            }
          }
        } else if (report.targetType === "dm_message") {
          const dm = db.directMessages.find((m) => m.id === report.targetId);
          if (dm) {
            dm.deletedAt = new Date().toISOString();
            dm.content = "";
          }
        } else if (report.targetType === "group") {
          const grp = db.studyGroups.find((g) => g.id === report.targetId);
          if (grp) grp.deletedAt = new Date().toISOString();
        }
      } else if (report.resolutionAction === "group_suspended") {
        const grp = db.studyGroups.find((g) => g.id === report.targetId);
        if (grp) {
          grp.suspended = true;
          grp.suspendedAt = new Date().toISOString();
        }
      } else if (
        (report.resolutionAction === "user_suspended" || report.resolutionAction === "user_banned") &&
        report.reportedUserId
      ) {
        const target = db.users[report.reportedUserId];
        if (target && !isAdminRole(target.role)) {
          target.suspended = true;
          target.suspendedReason = report.adminNote || report.reason;
        }
      }
    }

    pushAdminActivityEvent({
      type: "report_resolved",
      actorId: req.user!.id,
      actorName: req.user!.name,
      targetId: report.id,
      targetLabel: report.resolutionAction,
      summary: `Admin marked report ${report.id} as ${nextStatus}`,
      summaryFr: `Admin a traité le signalement ${report.id} (${nextStatus})`,
    });
    logAuditEvent(req, {
      event: "ADMIN_REPORT_RESOLVED",
      category: "moderation",
      targetType: report.targetType,
      targetId: report.id,
      targetLabel: report.reportedUserName || report.targetId,
      details: `status=${nextStatus} action=${report.resolutionAction}`,
    });
    saveDb();
    res.json({ report });
  });

  app.get("/api/admin/users", requireAuth, requireAdminPermission("users.read"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const q = String(req.query.q || "").trim().toLowerCase();
    const roleFilter = String(req.query.role || "all");
    const statusFilter = String(req.query.status || "all");
    const users = Object.values(db.users)
      .map((u) => buildAdminUserSummary(u))
      .filter((u) => {
        if (roleFilter !== "all" && u.role !== roleFilter) return false;
        if (statusFilter === "suspended" && !u.suspended) return false;
        if (statusFilter === "active" && u.suspended) return false;
        if (q) {
          const hay = `${u.name} ${u.email} ${u.level} ${u.school || ""} ${u.city || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.lastActivityAt || b.createdAt || "").localeCompare(a.lastActivityAt || a.createdAt || ""));
    res.json({ users });
  });

  app.get(
    "/api/admin/users/:id/activity",
    requireAuth,
    requireAdminPermission("users.read"),
    (req: AuthedRequest, res: Response) => {
      const payload = buildAdminUserActivity(req.params.id);
      if (!payload) {
        res.status(404).json({ error: "User not found." });
        return;
      }
      res.json(payload);
    }
  );

  app.patch(
    "/api/admin/users/:id/suspend",
    requireAuth,
    requireAdminPermission("users.moderate"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const target = db.users[req.params.id];
      if (!target) {
        res.status(404).json({ error: "User not found." });
        return;
      }
      if (target.id === req.user!.id) {
        res.status(400).json({ error: "You cannot suspend your own admin account." });
        return;
      }
      if (isAdminRole(target.role) && req.user!.role !== "super_admin") {
        res.status(403).json({ error: "Only Super Admin can suspend or restore staff accounts." });
        return;
      }
      const body = (req.body || {}) as { suspended?: boolean; reason?: string };
      const nextSuspended =
        typeof body.suspended === "boolean" ? body.suspended : !Boolean(target.suspended);
      target.suspended = nextSuspended;
      target.suspendedReason = nextSuspended
        ? stripHtmlBrackets(body.reason || "Suspended by administrator").slice(0, 200)
        : undefined;
      if (nextSuspended) {
        for (const [tok, sess] of Object.entries(db.sessions)) {
          if (sess.userId === target.id) {
            delete db.sessions[tok];
          }
        }
      }
      pushAdminActivityEvent({
        type: "user_suspended",
        actorId: req.user!.id,
        actorName: req.user!.name,
        targetId: target.id,
        targetLabel: target.name,
        summary: `Admin ${nextSuspended ? "suspended" : "restored"} user ${target.name}`,
        summaryFr: `Admin a ${nextSuspended ? "suspendu" : "réactivé"} ${target.name}`,
      });
      logAuditEvent(req, {
        event: nextSuspended ? "ADMIN_USER_SUSPENDED" : "ADMIN_USER_RESTORED",
        category: "moderation",
        targetType: "user",
        targetId: target.id,
        targetLabel: target.email,
        details: nextSuspended ? target.suspendedReason : undefined,
      });
      saveDb();
      res.json({ user: buildAdminUserSummary(target) });
    }
  );

  app.patch(
    "/api/admin/users/:id/role",
    requireAuth,
    requireAdminPermission("roles.manage"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const target = db.users[req.params.id];
      if (!target) {
        res.status(404).json({ error: "User not found." });
        return;
      }
      if (target.id === req.user!.id) {
        res.status(400).json({ error: "You cannot change your own role." });
        return;
      }
      const nextRole = String((req.body as { role?: string })?.role || "").trim() as UserRole;
      if (!ALL_USER_ROLES.includes(nextRole)) {
        res.status(400).json({ error: "Invalid RBAC role." });
        return;
      }
      const prevRole = target.role || "student";
      target.role = nextRole;
      logAuditEvent(req, {
        event: "ADMIN_ROLE_UPDATED",
        category: "admin",
        targetType: "user",
        targetId: target.id,
        targetLabel: target.email,
        details: `prev=${prevRole} next=${nextRole}`,
      });
      saveDb();
      res.json({ user: buildAdminUserSummary(target) });
    }
  );

  app.post(
    "/api/admin/users/:id/revoke-sessions",
    requireAuth,
    requireAdminPermission("roles.manage"),
    (req: AuthedRequest, res: Response) => {
      const db = getDb();
      const target = db.users[req.params.id];
      if (!target) {
        res.status(404).json({ error: "User not found." });
        return;
      }
      let revokedCount = 0;
      for (const [tok, sess] of Object.entries(db.sessions)) {
        if (sess.userId === target.id) {
          delete db.sessions[tok];
          revokedCount += 1;
        }
      }
      logAuditEvent(req, {
        event: "ADMIN_USER_SESSIONS_REVOKED",
        category: "session",
        targetType: "user",
        targetId: target.id,
        targetLabel: target.email,
        details: `revokedCount=${revokedCount}`,
      });
      saveDb();
      res.json({ ok: true, revokedCount });
    }
  );

  app.get("/api/admin/metrics", requireAuth, requireAdminPermission("analytics.read"), (_req: AuthedRequest, res: Response) => {
    res.json(computeAdminMetrics());
  });

  // --- X2: Real-Time Admin Analytics Endpoints ---
  app.get("/api/admin/analytics/overview", requireAuth, requireAdminPermission("analytics.read"), (req: AuthedRequest, res: Response) => {
    const period = parseAnalyticsPeriod(req.query.period);
    res.json(computeAdminAnalyticsOverview(period));
  });

  app.get("/api/admin/analytics/retention", requireAuth, requireAdminPermission("analytics.read"), (req: AuthedRequest, res: Response) => {
    const period = parseAnalyticsPeriod(req.query.period);
    res.json(computeAdminAnalyticsRetention(period));
  });

  app.get("/api/admin/analytics/funnel", requireAuth, requireAdminPermission("analytics.read"), (req: AuthedRequest, res: Response) => {
    const period = parseAnalyticsPeriod(req.query.period);
    res.json(computeAdminAnalyticsFunnel(period));
  });

  app.get("/api/admin/analytics/engagement", requireAuth, requireAdminPermission("analytics.read"), (req: AuthedRequest, res: Response) => {
    const period = parseAnalyticsPeriod(req.query.period);
    res.json(computeAdminAnalyticsEngagement(period));
  });

  app.get("/api/admin/analytics/events", requireAuth, requireAdminPermission("analytics.read"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const typeFilter = typeof req.query.type === "string" ? req.query.type.trim() : "all";
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    const period = parseAnalyticsPeriod(req.query.period || "30d");
    const limit = Math.min(300, Math.max(10, Number(req.query.limit) || 120));
    const days = period === "90d" ? 90 : period === "30d" ? 30 : 7;
    const cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000;

    const events = db.analyticsEvents
      .filter((ev) => {
        const ts = Date.parse(ev.timestamp);
        if (Number.isFinite(ts) && ts < cutoffMs) return false;
        if (typeFilter !== "all" && ev.event !== typeFilter) return false;
        if (q) {
          const hay = `${ev.event} ${ev.userName || ""} ${ev.userId || ""} ${JSON.stringify(ev.properties)}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, limit);

    res.json({ events, totalStored: db.analyticsEvents.length });
  });

  app.get("/api/admin/analytics/export", requireAuth, requireAdminPermission("analytics.read"), (req: AuthedRequest, res: Response) => {
    const kind = req.query.kind === "users" ? "users" : "events";
    const period = parseAnalyticsPeriod(req.query.period || "30d");
    const csv = buildAdminAnalyticsCsv(kind, period);
    logAuditEvent(req, {
      event: "ADMIN_ANALYTICS_EXPORTED",
      category: "admin",
      targetType: "analytics_csv",
      targetLabel: `${kind}-${period}`,
    });
    saveDb();
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="mindora-analytics-${kind}-${period}.csv"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(csv);
  });

  // --- Y3: Integrated Beta Feedback Endpoints (User + Admin) ---
  app.get("/api/feedback", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    const feedbacks = db.feedbacks
      .filter((f) => f.userId === user.id)
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    res.json({ feedbacks });
  });

  app.post("/api/feedback", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    const body = (req.body || {}) as {
      type?: string;
      message?: string;
      screenshotUrl?: string;
      deviceInfo?: Record<string, unknown>;
    };

    const rawType = String(body.type || "general").trim().toLowerCase();
    const type: BetaFeedbackType =
      rawType === "bug" || rawType === "feature" || rawType === "general" ? rawType : "general";
    if (
      body.type !== undefined &&
      rawType !== "bug" &&
      rawType !== "feature" &&
      rawType !== "general"
    ) {
      res.status(400).json({ error: "Feedback type must be 'bug', 'feature', or 'general'." });
      return;
    }

    const cleanMessage = stripHtmlBrackets(String(body.message || "")).trim();
    if (cleanMessage.length < 3 || cleanMessage.length > 4000) {
      res.status(400).json({ error: "Feedback message must be between 3 and 4000 characters." });
      return;
    }

    const rawShot = String(body.screenshotUrl || "").trim();
    let screenshotUrl: string | undefined;
    if (rawShot) {
      if (rawShot.startsWith("/api/uploads/") && /^[a-zA-Z0-9._/-]+$/.test(rawShot)) {
        screenshotUrl = rawShot;
      } else if (isSafeExternalUrl(rawShot)) {
        screenshotUrl = rawShot;
      } else {
        res.status(400).json({ error: "Invalid screenshot URL." });
        return;
      }
    }

    const rawDev = body.deviceInfo && typeof body.deviceInfo === "object" ? body.deviceInfo : {};
    const pickDev = (key: string, max = 160): string | undefined => {
      const val = rawDev[key];
      if (typeof val !== "string") return undefined;
      const cleaned = stripHtmlBrackets(val).trim().slice(0, max);
      return cleaned || undefined;
    };
    const deviceInfo: BetaFeedbackDeviceInfo = {
      platform: pickDev("platform", 80) || "Web",
      osVersion: pickDev("osVersion", 80),
      deviceModel: pickDev("deviceModel", 120),
      appVersion: pickDev("appVersion", 40) || db.aboutMetadata?.version || "1.0.0",
      language: pickDev("language", 20) || user.language,
      viewport: pickDev("viewport", 40),
      userAgent: pickDev("userAgent", 240),
    };

    const now = new Date().toISOString();
    const item: BetaFeedbackItem = {
      id: `fb-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      type,
      message: cleanMessage,
      screenshotUrl,
      deviceInfo,
      status: "open",
      createdAt: now,
      updatedAt: now,
    };

    db.feedbacks.unshift(item);
    pushAdminActivityEvent({
      type: "feedback_submitted",
      actorId: user.id,
      actorName: user.name,
      targetId: item.id,
      targetLabel: type,
      summary: `${user.name} submitted ${type} beta feedback`,
      summaryFr: `${user.name} a envoyé un feedback beta (${type})`,
    });
    saveDb();
    res.status(201).json({ feedback: item });
  });

  app.get("/api/admin/feedback", requireAuth, requireAdminPermission("support.manage"), (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const typeFilter = String(req.query.type || "all").trim().toLowerCase();
    const statusFilter = String(req.query.status || "all").trim().toLowerCase();
    const q = String(req.query.q || "").trim().toLowerCase();

    const all = [...db.feedbacks].sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );
    const counts = {
      total: all.length,
      open: all.filter((f) => f.status === "open").length,
      reviewed: all.filter((f) => f.status === "reviewed").length,
      resolved: all.filter((f) => f.status === "resolved").length,
      bug: all.filter((f) => f.type === "bug").length,
      feature: all.filter((f) => f.type === "feature").length,
      general: all.filter((f) => f.type === "general").length,
    };

    const feedbacks = all.filter((f) => {
      if (typeFilter !== "all" && f.type !== typeFilter) return false;
      if (statusFilter !== "all" && f.status !== statusFilter) return false;
      if (q) {
        const hay = `${f.userName} ${f.userEmail} ${f.message} ${f.deviceInfo?.deviceModel || ""} ${f.deviceInfo?.osVersion || ""} ${f.deviceInfo?.platform || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.json({ feedbacks, counts });
  });

  const handleAdminFeedbackUpdate = (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const admin = req.user!;
    const item = db.feedbacks.find((f) => f.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: "Feedback item not found." });
      return;
    }

    const body = (req.body || {}) as {
      status?: string;
      adminReply?: string;
      message?: string;
      markResolved?: boolean;
    };

    const rawReply =
      typeof body.adminReply === "string"
        ? body.adminReply
        : typeof body.message === "string"
          ? body.message
          : undefined;
    const cleanReply = rawReply !== undefined ? stripHtmlBrackets(rawReply).trim() : undefined;

    if (body.status !== undefined) {
      const nextStatus = String(body.status).trim().toLowerCase();
      if (nextStatus !== "open" && nextStatus !== "reviewed" && nextStatus !== "resolved") {
        res.status(400).json({ error: "Invalid feedback status." });
        return;
      }
      item.status = nextStatus as BetaFeedbackStatus;
    } else if (body.markResolved) {
      item.status = "resolved";
    } else if (cleanReply) {
      item.status = item.status === "open" ? "reviewed" : item.status;
    }

    const now = new Date().toISOString();
    if (item.status === "resolved") {
      item.resolvedAt = item.resolvedAt || now;
    } else {
      item.resolvedAt = undefined;
    }

    let shouldNotify = false;
    if (cleanReply && cleanReply.length > 0) {
      item.adminReply = cleanReply.slice(0, 2000);
      item.adminRepliedAt = now;
      item.adminRepliedBy = admin.name;
      shouldNotify = true;
    } else if (body.status === "resolved" || body.markResolved) {
      shouldNotify = true;
    }

    item.updatedAt = now;

    if (shouldNotify) {
      createUserNotificationAndPush({
        userId: item.userId,
        type: "SYSTEM",
        category: "SYSTEM",
        title: "Response to your Beta Feedback",
        titleFr: "Réponse à ton feedback Beta",
        body: item.adminReply
          ? item.adminReply.slice(0, 180)
          : "Your feedback has been reviewed and marked as resolved. Thank you!",
        bodyFr: item.adminReply
          ? item.adminReply.slice(0, 180)
          : "Ton feedback a été traité et marqué comme résolu. Merci !",
        targetRoute: "/profile/feedback",
        data: { feedbackId: item.id },
      });
    }

    logAuditEvent(req, {
      event: "ADMIN_FEEDBACK_UPDATED",
      category: "admin",
      targetType: "feedback",
      targetId: item.id,
      targetLabel: item.userEmail,
      details: `status=${item.status}`,
    });
    saveDb();
    res.json({ feedback: item });
  };

  app.patch("/api/admin/feedback/:id", requireAuth, requireAdminPermission("support.manage"), handleAdminFeedbackUpdate);
  app.post("/api/admin/feedback/:id/reply", requireAuth, requireAdminPermission("support.manage"), handleAdminFeedbackUpdate);

  app.get("/api/subscriptions/plans/public", (_req: Request, res: Response) => {
    const db = getDb();
    const verifiedApk = resolveVerifiedNativeApk();
    res.json({
      plans: SUBSCRIPTION_PLANS_CATALOG,
      currency: "XAF",
      betaFreeNotice: Boolean(db.quotaConfig?.betaFreeMode ?? true),
      quotaConfig: db.quotaConfig,
      apkDownloadUrl: "/app-release.apk",
      hasNativeBinary: Boolean(verifiedApk),
      apkSizeBytes: verifiedApk?.sizeBytes || 0,
    });
  });

  app.post("/api/contact", async (req: Request, res: Response) => {
    const db = getDb();
    const { name = "", email = "", subject = "", message = "" } = (req.body || {}) as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    };
    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanSubject = String(subject).trim();
    const cleanMessage = String(message).trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      res.status(400).json({ error: "Please enter your name (2–100 characters)." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    if (cleanSubject.length < 2 || cleanSubject.length > 140) {
      res.status(400).json({ error: "Subject must be between 2 and 140 characters." });
      return;
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 2000) {
      res.status(400).json({ error: "Message must be between 10 and 2000 characters." });
      return;
    }

    const entry = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      createdAt: new Date().toISOString(),
    };
    db.contactMessages.unshift(entry);
    saveDb();

    try {
      await sendEmail({
        to: db.supportContacts[0]?.email || "support@mindora.cm",
        subject: `[MINDORA Contact] ${cleanSubject}`,
        text: `From: ${cleanName} <${cleanEmail}>\n\n${cleanMessage}`,
        html: `<p><strong>From:</strong> ${cleanName} (${cleanEmail})</p><p>${cleanMessage.replace(/\n/g, "<br/>")}</p>`,
      });
    } catch {
      // Non-fatal if mail provider is unavailable; persisted in contactMessages
    }

    res.status(201).json({
      ok: true,
      id: entry.id,
      message: "Message received. Our team will respond shortly.",
    });
  });

  app.post("/api/newsletter", (req: Request, res: Response) => {
    const db = getDb();
    const { email = "", language = "FR", source = "footer" } = (req.body || {}) as {
      email?: string;
      language?: string;
      source?: string;
    };
    const cleanEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: "Valid email address is required." });
      return;
    }
    const existing = db.newsletterSubscribers.find((n) => n.email === cleanEmail);
    if (existing) {
      res.status(200).json({ ok: true, alreadySubscribed: true, subscriber: existing });
      return;
    }
    const subscriber = {
      id: `news-${crypto.randomUUID().slice(0, 8)}`,
      email: cleanEmail,
      language: language === "EN" ? AppLanguage.EN : AppLanguage.FR,
      source: String(source || "footer").slice(0, 40),
      createdAt: new Date().toISOString(),
    };
    db.newsletterSubscribers.unshift(subscriber);
    saveDb();
    res.status(201).json({ ok: true, alreadySubscribed: false, subscriber });
  });

  app.get("/app-debug.apk", (_req: Request, res: Response) => {
    res.redirect(302, "/app-release.apk");
  });

  app.get("/app.apk", (_req: Request, res: Response) => {
    res.redirect(302, "/app-release.apk");
  });

  app.get("/app-release.apk", (req: Request, res: Response) => {
    const verifiedApk = resolveVerifiedNativeApk();
    if (verifiedApk) {
      res.setHeader("Content-Type", "application/vnd.android.package-archive");
      res.setHeader("Content-Disposition", 'attachment; filename="mindora-app-release.apk"');
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Cache-Control", "public, max-age=300");
      if (req.method === "HEAD") {
        res.setHeader("Content-Length", String(verifiedApk.sizeBytes));
        res.status(200).end();
        return;
      }
      res.sendFile(verifiedApk.path);
      return;
    }

    // Do NOT serve a corrupt/unsigned minimal ZIP disguised as an .apk (causes Android "Le fichier a un problème")
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.method === "HEAD") {
      res.status(503).end();
      return;
    }
    res.status(503).json({
      error:
        "No signed native Android APK binary is available yet in this environment. Android SDK signing tools are required to compile app-release.apk.",
      code: "APK_BINARY_UNAVAILABLE",
      hasNativeBinary: false,
      expectedPaths: [
        "android/app/build/outputs/apk/release/app-release.apk",
        ".build-outputs/app-release.apk",
        "public/app-release.apk",
      ],
    });
  });

  // --- AI Conversations & ChatGPT-Quality AI Tutor (P7 + W1.4 Dedup) ---
  app.post("/api/ai/conversations", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const { subject = user.subjects[0] || "Mathematics", mode = "standard", attachedDocumentId } =
      (req.body || {}) as {
        subject?: string;
        mode?: AiTutorMode;
        attachedDocumentId?: string;
      };

    // W1.4: Reuse an existing empty conversation so repeated "Nouvelle session" entries do not pile up
    const existingEmpty = db.conversations.find(
      (c) => c.userId === user.id && (!c.messages || c.messages.length === 0)
    );
    if (existingEmpty) {
      existingEmpty.subject = subject;
      existingEmpty.mode = mode;
      existingEmpty.attachedDocumentId = attachedDocumentId;
      existingEmpty.title =
        user.language === AppLanguage.FR ? `Nouvelle session · ${subject}` : `New ${subject} Session`;
      existingEmpty.updatedAt = todayIsoDate();
      saveDb();
      const { userId: _u, ...dto } = existingEmpty;
      res.status(200).json({ conversation: dto, reused: true });
      return;
    }

    const conv: AiConversation & { userId: string } = {
      id: `conv-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      title: user.language === AppLanguage.FR ? `Nouvelle session · ${subject}` : `New ${subject} Session`,
      subject,
      mode,
      attachedDocumentId,
      lastMessagePreview: "",
      updatedAt: todayIsoDate(),
      messages: [],
    };
    db.conversations.unshift(conv);
    saveDb();
    const { userId: _u, ...dto } = conv;
    res.status(201).json({ conversation: dto });
  });

  app.delete("/api/ai/conversations/:id", requireAuth, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const target = db.conversations.find(
      (c) => c.id === req.params.id && c.userId === req.user!.id
    );
    if (target?.shareId && db.sharedChats[target.shareId]?.ownerId === req.user!.id) {
      delete db.sharedChats[target.shareId];
    }
    db.conversations = db.conversations.filter(
      (c) => !(c.id === req.params.id && c.userId === req.user!.id)
    );
    db.aiFeedbacks = (db.aiFeedbacks || []).filter(
      (f) => !(f.conversationId === req.params.id && f.userId === req.user!.id)
    );
    saveDb();
    res.json({ ok: true });
  });

  // Lot 7.5 — RGPD purge of ALL AI conversations, shared links & AI feedback for the authenticated user
  app.delete("/api/ai/conversations", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const removedIds = new Set(
      db.conversations.filter((c) => c.userId === user.id).map((c) => c.id)
    );
    db.conversations = db.conversations.filter((c) => c.userId !== user.id);
    for (const [shareId, snap] of Object.entries(db.sharedChats)) {
      if (snap.ownerId === user.id) delete db.sharedChats[shareId];
    }
    db.aiFeedbacks = (db.aiFeedbacks || []).filter((f) => f.userId !== user.id);
    logAuditEvent(req, {
      event: "ai_history_purged_rgpd",
      category: "rgpd",
      targetType: "user",
      targetId: user.id,
      details: `Removed ${removedIds.size} AI conversations`,
    });
    saveDb();
    res.json({ ok: true, removedCount: removedIds.size });
  });

  // Lot 7.4 — Persist 👍/👎 feedback on an AI response
  app.post("/api/ai/feedback", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const body = (req.body || {}) as {
      conversationId?: string;
      messageId?: string;
      rating?: string;
      comment?: string;
    };
    const conversationId = String(body.conversationId || "").trim();
    const messageId = String(body.messageId || "").trim();
    const rating: AiMessageFeedback | null =
      body.rating === "up" || body.rating === "down" ? body.rating : null;
    const comment =
      typeof body.comment === "string"
        ? body.comment.replace(/[<>]/g, "").trim().slice(0, 400)
        : undefined;

    if (!conversationId || !messageId || !rating) {
      res.status(400).json({ error: "conversationId, messageId, and rating (up|down) are required." });
      return;
    }

    const conv = db.conversations.find((c) => c.id === conversationId && c.userId === user.id);
    if (!conv) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    const msg = conv.messages.find((m) => m.id === messageId && m.role === "assistant");
    if (!msg) {
      res.status(404).json({ error: "AI message not found." });
      return;
    }

    msg.feedback = rating;
    msg.feedbackComment = comment || undefined;

    if (!Array.isArray(db.aiFeedbacks)) db.aiFeedbacks = [];
    const existingIdx = db.aiFeedbacks.findIndex(
      (f) => f.userId === user.id && f.conversationId === conversationId && f.messageId === messageId
    );
    const record: AiFeedbackRecord = {
      id: existingIdx >= 0 ? db.aiFeedbacks[existingIdx].id : `aifb-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      conversationId,
      messageId,
      rating,
      comment: comment || undefined,
      subject: conv.subject,
      createdAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) db.aiFeedbacks[existingIdx] = record;
    else db.aiFeedbacks.unshift(record);

    saveDb();
    res.json({ ok: true, feedback: record });
  });

  // Lot 7.7 — 5-minute Express Revision payload (10 critical cards, 3 key formulas, frequent mistakes)
  app.get("/api/ai/express-revision", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const isFr = String(req.query.lang || user.language) === "FR";
    const preferredSubject =
      typeof req.query.subject === "string" && req.query.subject.trim()
        ? req.query.subject.trim()
        : undefined;
    const payload = buildExpressRevisionData({
      studyPlans: db.studyPlans.filter((p) => p.userId === user.id),
      decks: db.decks.filter((d) => d.userId === user.id),
      mistakes: (db.mistakes || []).filter((m) => m.userId === user.id),
      preferredSubject,
      isFr,
    });
    res.json(payload);
  });

  app.post("/api/ai/conversations/:id/share", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const conv = db.conversations.find((c) => c.id === req.params.id && c.userId === user.id);
    if (!conv) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    const shareId = conv.shareId || crypto.randomBytes(6).toString("hex");
    conv.shareId = shareId;
    db.sharedChats[shareId] = {
      shareId,
      ownerId: user.id,
      title: conv.title,
      subject: conv.subject,
      authorName: user.name,
      level: user.level || "Student",
      sharedAt: todayIsoDate(),
      messages: sanitizeMessagesForShare(conv.messages),
    };
    saveDb();
    const { ownerId: _o, ...publicSnapshot } = db.sharedChats[shareId];
    res.json({
      shareId,
      shareHashUrl: `#/shared/${shareId}`,
      snapshot: publicSnapshot,
    });
  });

  app.delete("/api/ai/shared/:shareId", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const snap = db.sharedChats[req.params.shareId];
    if (!snap) {
      res.status(404).json({ error: "Shared link not found." });
      return;
    }
    const ownsConv = db.conversations.some(
      (c) => c.shareId === req.params.shareId && c.userId === user.id
    );
    if (snap.ownerId !== user.id && !ownsConv && !isAdminRole(user.role)) {
      res.status(403).json({ error: "Only the conversation owner can revoke this share link." });
      return;
    }
    delete db.sharedChats[req.params.shareId];
    for (const c of db.conversations) {
      if (c.shareId === req.params.shareId) {
        delete c.shareId;
      }
    }
    saveDb();
    res.json({ ok: true });
  });

  app.post("/api/ai/shared/:shareId/import", requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const snap = db.sharedChats[req.params.shareId];
    if (!snap) {
      res.status(404).json({ error: "Shared conversation not found or revoked." });
      return;
    }
    const imported: AiConversation & { userId: string } = {
      id: `conv-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      title: `${snap.title} (${snap.authorName})`.slice(0, 60),
      subject: snap.subject || user.subjects[0] || "Mathematics",
      mode: "standard",
      updatedAt: todayIsoDate(),
      messages: snap.messages.map((m) => ({
        ...m,
        id: `msg-imp-${crypto.randomUUID().slice(0, 8)}`,
      })),
    };
    db.conversations.unshift(imported);
    saveDb();
    const { userId: _u, ...dto } = imported;
    res.status(201).json({ conversation: dto });
  });

  app.post("/api/ai/chat", requireAuth, rateLimitAiEndpoint, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const db = getDb();
    const body = (req.body || {}) as {
      conversationId?: string;
      message?: string;
      subject?: string;
      language?: "EN" | "FR";
      aiStyle?: string;
      mode?: AiTutorMode;
      attachedDocumentId?: string;
      imageDataUrl?: string;
      history?: Array<{ role: "user" | "assistant"; content: string }>;
      stream?: boolean;
    };

    const message = (body.message || "").trim();
    const subject = body.subject || "General Studies";
    const language = body.language === "FR" ? "FR" : "EN";
    const aiStyle = body.aiStyle || user.aiStyle || "Socratic";
    const mode: AiTutorMode = body.mode || (body.attachedDocumentId ? "rag_document" : "standard");

    if (!message && !body.imageDataUrl) {
      res.status(400).json({ error: "Message or exercise image is required." });
      return;
    }

    const quotaCheck = checkQuotaEligibility(user, "ai_chat", 1);
    if (!quotaCheck.allowed) {
      res.status(402).json({
        error: language === "FR" ? quotaCheck.errorFr : quotaCheck.error,
        code: quotaCheck.code,
        quotaType: "ai_chat",
        quotaSummary: quotaCheck.quotaSummary,
      });
      return;
    }

    // Resolve strict single-document or contextual RAG
    const userDocs = db.documents.filter((d) => d.userId === user.id);
    const searchableDocs = userDocs.filter(
      (d) => d.status === "INDEXED" || d.status === "APPROVED"
    );
    let selectedDocs: DocumentRecord[] = [];
    if (body.attachedDocumentId) {
      const target = userDocs.find((d) => d.id === body.attachedDocumentId);
      if (!target) {
        res.status(404).json({ error: "Attached document not found." });
        return;
      }
      selectedDocs = [target];
    } else if (mode === "standard" && searchableDocs.length > 0) {
      const tokens = message
        .toLowerCase()
        .split(/[^a-z0-9àâéèêëîïôùûç]+/i)
        .filter((w) => w.length >= 3);
      selectedDocs = searchableDocs
        .map((doc) => {
          let score = doc.subject.toLowerCase() === subject.toLowerCase() ? 2 : 0;
          const hay = `${doc.title} ${doc.subject} ${doc.excerpt}`.toLowerCase();
          for (const t of tokens) {
            if (hay.includes(t)) score += 2;
          }
          return { doc, score };
        })
        .filter((x) => x.score >= 4)
        .sort((a, b) => b.score - a.score)
        .slice(0, 2)
        .map((x) => x.doc);
    }

    const citationDocs: AiCitationDoc[] = selectedDocs.map((d) => ({
      id: d.id,
      title: d.title,
      subject: d.subject,
      excerpt: d.excerpt,
    }));

    let conv = body.conversationId
      ? db.conversations.find((c) => c.id === body.conversationId && c.userId === user.id)
      : undefined;
    if (!conv) {
      conv = {
        id: `conv-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        title: (message || `${subject} Session`).slice(0, 42),
        subject,
        mode,
        attachedDocumentId: body.attachedDocumentId,
        updatedAt: todayIsoDate(),
        messages: [],
      };
      db.conversations.unshift(conv);
    } else {
      conv.subject = subject;
      conv.mode = mode;
      conv.attachedDocumentId = body.attachedDocumentId;
      conv.updatedAt = todayIsoDate();
      if (conv.messages.length === 0 && message) {
        conv.title = message.slice(0, 42);
      }
    }

    const userMsg: AiMessage = {
      id: `msg-u-${crypto.randomUUID().slice(0, 8)}`,
      role: "user",
      content:
        message ||
        (language === "FR" ? "Analyse cette image d'exercice." : "Please analyze this exercise image."),
      timestamp: currentTimeHHMM(),
      imageDataUrl: body.imageDataUrl,
      mode,
      attachedDocumentId: body.attachedDocumentId,
    };

    const historyItems =
      Array.isArray(body.history) && body.history.length > 0
        ? body.history.slice(-10)
        : conv.messages.slice(-10).map((m) => ({ role: m.role, content: m.content }));

    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          code: "AI_KEY_MISSING",
          error:
            language === "FR"
              ? "La clé GEMINI_API_KEY n'est pas configurée sur le serveur. Utilisez le moteur mathématique local ou réessayez plus tard."
              : "GEMINI_API_KEY is not configured on the server. Use the offline math engine or try again later.",
        });
        return;
      }

      const ai = getAiClient();

      // Lot 7.6 — Safe non-sensitive academic context (study plan, mistakes, progress)
      const userPlans = db.studyPlans.filter((p) => p.userId === user.id);
      const nextExamPlan = [...userPlans]
        .filter((p) => p.examDate)
        .sort((a, b) => a.examDate.localeCompare(b.examDate))[0];
      const nextPendingTopic = nextExamPlan?.sessions.find(
        (s) => s.status !== SessionStatus.COMPLETED && s.status !== SessionStatus.CANCELLED
      );
      const completedSessionsCount = userPlans.reduce(
        (acc, p) => acc + p.sessions.filter((s) => s.status === SessionStatus.COMPLETED).length,
        0
      );
      const userDecks = db.decks.filter((d) => d.userId === user.id);
      const dueCardsCount = userDecks.reduce(
        (acc, d) =>
          acc + (d.cards || []).filter((c) => (c.nextReviewAt || 0) <= Date.now()).length,
        0
      );
      const userMistakes = (db.mistakes || [])
        .filter((m) => m.userId === user.id && m.status !== "mastered")
        .slice(0, 3);
      const contextLines: string[] = [];
      if (nextExamPlan) {
        contextLines.push(
          `Active study plan: ${nextExamPlan.examName} (target date: ${nextExamPlan.examDate})${
            nextPendingTopic ? `, next topic: ${nextPendingTopic.subject} - ${nextPendingTopic.topic}` : ""
          }.`
        );
      }
      contextLines.push(
        `Progress snapshot: ${completedSessionsCount} completed study sessions, ${dueCardsCount} flashcards due.`
      );
      if (userMistakes.length > 0) {
        contextLines.push(
          `Recent weak spots to reinforce gently when relevant: ${userMistakes
            .map((m) => `${m.subject} (${m.topic || "General"})`)
            .join(", ")}.`
        );
      }
      const studentContextBlock =
        contextLines.length > 0
          ? `\n\nSTUDENT ACADEMIC CONTEXT (no private personal identifiers; tailor examples & encouragement naturally):\n- ${contextLines.join(
              "\n- "
            )}`
          : "";

      const styleGuide =
        mode === "socratic"
          ? "SOCRATIC MODE: Guide the student step by step. Give a clear intuition nudge and 1-2 short guiding questions rather than dumping the entire solution at once unless they explicitly ask for the full worked answer."
          : aiStyle === "Concise"
            ? "CONCISE EXAM MODE: Keep explanations crisp, structured with clear formulas, marking-scheme keywords, and exact worked steps."
            : aiStyle === "Deep"
              ? "DEEP INTUITIVE MODE: Build crystal-clear intuition and real-world analogies before formal derivations."
              : "NATURAL CHATGPT-GRADE TUTOR MODE: Warm, encouraging, conversational, remarkably clear, structured with clean spacing, bullet steps, and bold key results when solving problems.";

      const ragInstruction =
        mode === "rag_document" && citationDocs.length > 0
          ? `\n\nSTRICT DOCUMENT-ONLY RAG MODE:\nYou MUST answer using ONLY the attached document below. Cite it explicitly as [${citationDocs[0].title}]. If the document does not contain enough information to answer a question, state clearly what is missing from the document instead of inventing details.\n\nAttached Document:\n- [${citationDocs[0].title}] (${citationDocs[0].subject}):\n${citationDocs[0].excerpt}`
          : citationDocs.length > 0
            ? `\n\nRelevant Student Study Notes (cite by exact title in brackets when used):\n${citationDocs
                .map((d) => `- [${d.title}]: ${d.excerpt}`)
                .join("\n")}`
            : "";

      const fewShotExamples =
        language === "FR"
          ? `\n\nExemples de ton naturel attendu :\n- Élève: "salut"\n  Tuteur: "Salut ${user.name.split(" ")[0]} ! 👋 Ravi de te retrouver. On révise quoi aujourd'hui en ${subject} (${user.level || "ton programme"}) ? Tu peux me poser une question, coller un exercice ou joindre un cours."\n- Élève: "résous 2x² - 5x - 3 = 0"\n  Tuteur: Donne la méthode du discriminant (Δ = b² - 4ac = 25 + 24 = 49), calcule √Δ = 7, puis les deux racines x₁ = 3 et x₂ = -1/2 avec une vérification rapide et une question courte pour vérifier si tout est clair.`
          : `\n\nExamples of expected natural conversational tone:\n- Student: "hi" / "hello"\n  Tutor: "Hey ${user.name.split(" ")[0]}! Great to study with you today. What are we tackling in ${subject} (${user.level || "your syllabus"})? Ask any concept, paste an equation, or attach a study document."\n- Student: "solve 2x² - 5x - 3 = 0"\n  Tutor: Walk cleanly through Δ = b² - 4ac = 25 + 24 = 49, √Δ = 7, yielding x₁ = 3 and x₂ = -1/2, verify cleanly, and ask a friendly follow-up.`;

      const systemInstruction =
        `You are MINDORA AI Tutor, a world-class personal academic mentor chatting with ${user.name} ` +
        `(System: ${user.educationSystem || "General"}, Level: ${user.level || "Student"}, Specialty: ${user.specialty || "General"}, Subject focus: ${subject}). ` +
        `Always reply naturally in ${language === "FR" ? "French" : "English"}. ` +
        `Never sound stiff or robotic; adapt to casual greetings warmly and concisely, and give crystal-clear step-by-step explanations with real examples on academic topics. ` +
        `${styleGuide}${studentContextBlock}${fewShotExamples}${ragInstruction}`;

      const historyBlock =
        historyItems.length > 0
          ? `Conversation so far:\n${historyItems
              .map((m) => `${m.role === "user" ? "Student" : "Tutor"}: ${m.content}`)
              .join("\n")}\n\n`
          : "";

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (body.imageDataUrl) {
        const parsed = parseDataUrl(body.imageDataUrl);
        if (parsed) parts.push({ inlineData: parsed });
      }
      parts.push({
        text: `${historyBlock}Student: ${message || "Please solve and explain the attached exercise image step by step."}`,
      });

      const toolUsed = body.imageDataUrl
        ? "Vision Solver"
        : mode === "rag_document"
          ? "Document RAG"
          : mode === "socratic"
            ? "Socratic Mode"
            : citationDocs.length > 0
              ? "Document RAG"
              : "Mindora Tutor";

      const withTimeout = async <T,>(promise: Promise<T>, ms = 45_000): Promise<T> => {
        let timer: NodeJS.Timeout | undefined;
        try {
          return await Promise.race([
            promise,
            new Promise<T>((_, reject) => {
              timer = setTimeout(() => {
                const err = new Error("AI_TIMEOUT");
                reject(err);
              }, ms);
            }),
          ]);
        } finally {
          if (timer) clearTimeout(timer);
        }
      };

      if (body.stream) {
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");

        const streamResp = await withTimeout(
          ai.models.generateContentStream({
            model: MODEL_NAME,
            contents: { parts },
            config: { systemInstruction },
          })
        );

        let accumulated = "";
        for await (const chunk of streamResp) {
          const text = chunk.text || "";
          if (text) {
            accumulated += text;
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        }

        if (!accumulated.trim()) {
          res.write(
            `data: ${JSON.stringify({
              code: "AI_EMPTY_RESPONSE",
              error:
                language === "FR"
                  ? "Le tuteur IA a renvoyé une réponse vide. Réessayez en reformulant votre question."
                  : "The AI Tutor returned an empty response. Please try again or rephrase your prompt.",
            })}\n\n`
          );
          res.end();
          return;
        }

        const assistantMsg: AiMessage = {
          id: `msg-a-${crypto.randomUUID().slice(0, 8)}`,
          role: "assistant",
          content: accumulated,
          timestamp: currentTimeHHMM(),
          toolUsed,
          mode,
          attachedDocumentId: body.attachedDocumentId,
          citations: citationDocs.map((d) => d.title),
          citationDocs,
        };
        conv.messages.push(userMsg, assistantMsg);
        if (conv.messages.length <= 2) {
          conv.title = (message || `${subject} (${toolUsed})`).replace(/\s+/g, " ").trim().slice(0, 42);
        }
        conv.lastMessagePreview = assistantMsg.content.replace(/\s+/g, " ").trim().slice(0, 80);
        conv.updatedAt = todayIsoDate();
        const updatedQuota = consumeQuotaUsage(user, "ai_chat", 1);
        user.aiMessageCount = (user.aiMessageCount || 0) + 1;
        user.xp = (user.xp || 0) + 2;
        recordUserActivity(user, todayIsoDate());
        evaluateAndUnlockAchievements(user.id);
        pushAdminActivityEvent({
          type: "ai_message",
          actorId: user.id,
          actorName: user.name,
          targetId: conv.id,
          targetLabel: subject,
          summary: `${user.name} asked AI Tutor (${subject})`,
          summaryFr: `${user.name} a posé une question au Tuteur IA (${subject})`,
        });
        saveDb();

        const estimatedTokens = Math.max(
          1,
          Math.ceil((message.length + assistantMsg.content.length) / 4)
        );
        res.write(
          `data: ${JSON.stringify({
            done: true,
            conversationId: conv.id,
            title: conv.title,
            lastMessagePreview: conv.lastMessagePreview,
            message: assistantMsg,
            credits: user.credits,
            quotaSummary: updatedQuota,
            tokens: estimatedTokens,
          })}\n\n`
        );
        res.end();
        return;
      }

      const response = await withTimeout(
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: { systemInstruction },
        })
      );

      if (!response.text || !response.text.trim()) {
        res.status(502).json({
          code: "AI_EMPTY_RESPONSE",
          error:
            language === "FR"
              ? "Le tuteur IA a renvoyé une réponse vide. Réessayez."
              : "The AI Tutor returned an empty response. Please retry.",
        });
        return;
      }

      const assistantMsg: AiMessage = {
        id: `msg-a-${crypto.randomUUID().slice(0, 8)}`,
        role: "assistant",
        content: response.text,
        timestamp: currentTimeHHMM(),
        toolUsed,
        mode,
        attachedDocumentId: body.attachedDocumentId,
        citations: citationDocs.map((d) => d.title),
        citationDocs,
      };
      conv.messages.push(userMsg, assistantMsg);
      if (conv.messages.length <= 2) {
        conv.title = (message || `${subject} (${toolUsed})`).replace(/\s+/g, " ").trim().slice(0, 42);
      }
      conv.lastMessagePreview = assistantMsg.content.replace(/\s+/g, " ").trim().slice(0, 80);
      conv.updatedAt = todayIsoDate();
      const updatedQuota = consumeQuotaUsage(user, "ai_chat", 1);
      user.aiMessageCount = (user.aiMessageCount || 0) + 1;
      user.xp = (user.xp || 0) + 2;
      recordUserActivity(user, todayIsoDate());
      evaluateAndUnlockAchievements(user.id);
      pushAdminActivityEvent({
        type: "ai_message",
        actorId: user.id,
        actorName: user.name,
        targetId: conv.id,
        targetLabel: subject,
        summary: `${user.name} asked AI Tutor (${subject})`,
        summaryFr: `${user.name} a posé une question au Tuteur IA (${subject})`,
      });
      saveDb();

      const totalTokens =
        (response as { usageMetadata?: { totalTokenCount?: number } }).usageMetadata?.totalTokenCount ||
        Math.max(1, Math.ceil((message.length + assistantMsg.content.length) / 4));

      res.json({
        conversationId: conv.id,
        title: conv.title,
        lastMessagePreview: conv.lastMessagePreview,
        text: assistantMsg.content,
        citations: citationDocs.map((d) => d.title),
        citationDocs,
        message: assistantMsg,
        credits: user.credits,
        quotaSummary: updatedQuota,
        tokens: totalTokens,
      });
    } catch (err: unknown) {
      captureException(err, { route: "/api/ai/chat", userId: user.id, subject });
      const rawMsg = err instanceof Error ? err.message : "Failed to contact Gemini AI Tutor.";
      const isMissingKey = rawMsg.includes("GEMINI_API_KEY");
      const isTimeout = rawMsg === "AI_TIMEOUT" || /timeout|aborted|deadline/i.test(rawMsg);
      const code = isMissingKey ? "AI_KEY_MISSING" : isTimeout ? "AI_TIMEOUT" : "AI_ERROR";
      const errorMessage = isMissingKey
        ? language === "FR"
          ? "La clé GEMINI_API_KEY n'est pas configurée sur le serveur."
          : "GEMINI_API_KEY is not configured on the server."
        : isTimeout
          ? language === "FR"
            ? "Le délai de réponse de l'IA a expiré. Cliquez sur Réessayer."
            : "The AI Tutor timed out. Please tap Retry."
          : rawMsg;
      const status = isMissingKey ? 503 : isTimeout ? 504 : 500;
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ code, error: errorMessage })}\n\n`);
        res.end();
      } else {
        res.status(status).json({ code, error: errorMessage });
      }
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  attachSentryErrorHandler(app);

  // Real-time WebSocket Hub for Study Groups, Direct Messages, and Peer Battles
  const wss = new WebSocketServer({ noServer: true });
  httpServer.on("upgrade", (req, socket, head) => {
    try {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const pathname = url.pathname;
      const groupMatch = /^\/api\/study-groups\/([^/]+)\/ws$/.exec(pathname);
      const dmMatch = /^\/api\/dm\/([^/]+)\/ws$/.exec(pathname);
      const battleMatch = /^\/api\/battles\/([^/]+)\/ws$/.exec(pathname);
      const adminFeedMatch = pathname === "/api/admin/feed/ws";

      if (!groupMatch && !dmMatch && !battleMatch && !adminFeedMatch) {
        socket.destroy();
        return;
      }

      const auth = getAuthenticatedUserFromIncoming(
        req,
        url.searchParams.get("token") || undefined
      );
      if (!auth) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }
      if (auth.user.suspended) {
        socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
        socket.destroy();
        return;
      }

      const db = getDb();
      let room = "";
      if (adminFeedMatch) {
        if (!isAdminRole(auth.user.role)) {
          socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
          socket.destroy();
          return;
        }
        room = "admin:feed";
      } else if (groupMatch) {
        const groupId = groupMatch[1];
        const grp = db.studyGroups.find((g) => g.id === groupId && !g.deletedAt);
        if (!grp || grp.bannedUserIds?.includes(auth.user.id)) {
          socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
          socket.destroy();
          return;
        }
        if (grp.visibility === "private" && !grp.memberIds.includes(auth.user.id)) {
          socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
          socket.destroy();
          return;
        }
        room = `group:${groupId}`;
      } else if (dmMatch) {
        const convId = dmMatch[1];
        const conv = db.directConversations.find(
          (c) => c.id === convId && c.participantIds.includes(auth.user.id)
        );
        if (!conv) {
          socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
          socket.destroy();
          return;
        }
        room = `dm:${convId}`;
      } else if (battleMatch) {
        const battleId = battleMatch[1];
        const battle = db.battles.find(
          (b) =>
            b.id === battleId &&
            (b.challengerId === auth.user.id || b.opponentId === auth.user.id)
        );
        if (!battle) {
          socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
          socket.destroy();
          return;
        }
        room = `battle:${battleId}`;
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        const meta: WsClientMeta = {
          ws,
          userId: auth.user.id,
          userName: auth.user.name,
          room,
        };
        if (!wsRooms.has(room)) wsRooms.set(room, new Set());
        wsRooms.get(room)!.add(meta);

        // Track live online presence across sockets
        if (!userPresenceSockets.has(auth.user.id)) {
          userPresenceSockets.set(auth.user.id, new Set());
        }
        userPresenceSockets.get(auth.user.id)!.add(ws);
        const connectedAtIso = touchUserPresence(auth.user.id, false);
        broadcastPresenceAcrossRooms(auth.user.id, true, connectedAtIso);

        // Mark pending DMs sent to this user as delivered
        if (dmMatch) {
          const convId = dmMatch[1];
          let delivChanged = false;
          for (const m of db.directMessages) {
            if (m.conversationId === convId && m.senderId !== auth.user.id && !m.deliveredAt) {
              m.deliveredAt = connectedAtIso;
              delivChanged = true;
            }
          }
          if (delivChanged) {
            saveDb();
            broadcastRoom(room, "dm:delivered", {
              conversationId: convId,
              recipientId: auth.user.id,
              deliveredAt: connectedAtIso,
            });
          }
        }

        ws.send(JSON.stringify({ event: "ws:connected", payload: { room, userId: auth.user.id } }));

        ws.on("message", (raw) => {
          try {
            const msg = JSON.parse(String(raw)) as { event?: string };
            if (msg.event === "typing:start" || msg.event === "typing:stop") {
              broadcastRoom(
                room,
                msg.event,
                { userId: meta.userId, userName: meta.userName },
                meta.userId
              );
            } else if (msg.event === "presence:ping") {
              touchUserPresence(meta.userId, false);
            }
          } catch {
            // Ignore malformed client WS frames
          }
        });

        ws.on("close", () => {
          wsRooms.get(room)?.delete(meta);
          if (wsRooms.get(room)?.size === 0) wsRooms.delete(room);
          const uSockets = userPresenceSockets.get(meta.userId);
          if (uSockets) {
            uSockets.delete(ws);
            if (uSockets.size === 0) {
              userPresenceSockets.delete(meta.userId);
              const leftAt = touchUserPresence(meta.userId, false);
              broadcastPresenceAcrossRooms(meta.userId, false, leftAt);
            }
          }
        });
      });
    } catch {
      socket.destroy();
    }
  });

  // Background 60s scheduler evaluating session reminders, exam countdown, streak protection, and weekly reports
  const schedulerInterval = setInterval(() => {
    try {
      const db = getDb();
      for (const user of Object.values(db.users)) {
        if (user.emailVerified) {
          evaluateScheduledNotificationsForUser(user.id);
        }
      }
    } catch {
      // Non-fatal scheduler error
    }
  }, 60_000);
  schedulerInterval.unref();

  let shuttingDown = false;
  const gracefulShutdown = async (signal: NodeJS.Signals) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[SERVER] Received ${signal}, flushing pending PostgreSQL writes...`);
    clearInterval(schedulerInterval);
    try {
      await flushPendingPgSave();
      await closePgPool();
    } catch {
      // Best-effort shutdown flush
    }
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5_000).unref();
  };
  process.once("SIGTERM", () => void gracefulShutdown("SIGTERM"));
  process.once("SIGINT", () => void gracefulShutdown("SIGINT"));

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`MINDORA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  captureException(err, { phase: "startup" });
  console.error("Server failed to start:", err);
  process.exit(1);
});
