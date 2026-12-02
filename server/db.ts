import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  AppLanguage,
  AppTheme,
  ExamStatus,
  SessionStatus,
  Sm2Engine,
  isAdminRole,
  type AboutMetadata,
  type AiConversation,
  type AiMessage,
  type AppNotification,
  type BattleQuestion,
  type BattleStatus,
  type BattleRecord,
  type ChatMessageType,
  type ContactSubmission,
  type CustomSubject,
  type DirectConversation,
  type DirectMessage,
  type DocumentRecord,
  type FaqEntry,
  type FlashcardDeck,
  type FollowerSummary,
  type GroupMemberSummary,
  type GroupMessage,
  type GroupRole,
  type LeaderboardEntry,
  type MockExam,
  type NewsletterSubscriber,
  type NotificationPrefs,
  type NotificationType,
  type PeerProfileSummary,
  type ProgressSummary,
  type PublicProfilePayload,
  type PublicReviewRecord,
  type PublicUserProfile,
  type PublicUserStats,
  type ReplyQuote,
  type SharedChatSnapshot,
  type StudyGroup,
  type StudyPlan,
  type SubjectReadiness,
  type SupportContact,
  type SupportTicket,
  type UserAchievement,
  type UserActivityItem,
  type UserProfile,
} from "../src/types/mindora";
import {
  ACHIEVEMENTS_CATALOG,
  DEFAULT_ABOUT_METADATA,
  DEFAULT_FAQ_ENTRIES,
  DEFAULT_SUPPORT_CONTACTS,
} from "./catalog";
import {
  DEFAULT_NOTIFICATION_PREFS,
  isWithinQuietHours,
  sendFcmPush,
  shouldDeliverNotification,
} from "./push";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "mindora-db.json");
const SECRET_FILE = path.join(DATA_DIR, "otp-secret.key");
const SECURITY_AUDIT_LOG = path.join(DATA_DIR, "security-audit.log");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function getOtpSecret(): string {
  const envSecret = process.env.OTP_SECRET?.trim();
  if (envSecret) return envSecret;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, "utf8").trim();
  }
  const generated = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

export interface ServerUser extends UserProfile {
  passwordHash: string;
  totpSecret?: string;
  totpEnabled?: boolean;
  activityDates: string[];
  lastActivityAt?: string;
  createdAt: string;
  aiMessageCount?: number;
  flashcardsReviewedCount?: number;
  dmsSentCount?: number;
}

export interface SessionRecord {
  token: string;
  userId: string;
  expiresAt: number;
}

export interface OtpChallengeRecord {
  key: string;
  userId: string;
  email: string;
  purpose: "verify_email" | "change_email";
  codeHash: string;
  salt: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
}

export interface GroupMemberRecord {
  userId: string;
  role: GroupRole;
  joinedAt: string;
  lastReadAt?: string;
  notificationPref: "all" | "mentions" | "muted";
}

export interface StoredGroupMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderInitials: string;
  senderAvatarUrl?: string;
  content: string;
  messageType: ChatMessageType;
  mediaUrl?: string;
  mediaName?: string;
  mediaMime?: string;
  mediaDurationSec?: number;
  replyToId?: string;
  replyPreview?: ReplyQuote;
  editedAt?: string;
  deletedAt?: string;
  readBy: string[];
  timestamp: string;
}

export interface StoredStudyGroup {
  id: string;
  name: string;
  subject: string;
  level: string;
  language: AppLanguage;
  description: string;
  coverImageUrl?: string;
  rules?: string;
  visibility: "public" | "private";
  isOfficial: boolean;
  inviteCode?: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  deletedAt?: string;
  memberIds: string[];
  members: Record<string, GroupMemberRecord>;
  bannedUserIds: string[];
  messages: StoredGroupMessage[];
}

export interface StoredDirectConversation {
  id: string;
  participantIds: [string, string];
  createdAt: string;
  lastMessageAt: string;
}

export interface StoredDirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderInitials: string;
  senderAvatarUrl?: string;
  content: string;
  messageType: ChatMessageType;
  mediaUrl?: string;
  mediaName?: string;
  mediaMime?: string;
  mediaDurationSec?: number;
  replyToId?: string;
  replyPreview?: ReplyQuote;
  editedAt?: string;
  deletedAt?: string;
  readAt?: string;
  timestamp: string;
}

export interface StoredBattleQuestion extends BattleQuestion {
  correctAnswer: string;
  explanation: string;
}

export interface StoredBattle {
  id: string;
  challengerId: string;
  challengerName: string;
  challengerInitials: string;
  opponentId: string;
  opponentName: string;
  opponentInitials: string;
  subject: string;
  level: string;
  status: BattleStatus;
  durationSeconds: number;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  questions: StoredBattleQuestion[];
  challengerAnswers: Record<string, string>;
  opponentAnswers: Record<string, string>;
  challengerFinished?: boolean;
  opponentFinished?: boolean;
  challengerScore: number;
  opponentScore: number;
  winnerId?: string | null;
}

export interface FollowerRecord {
  followerId: string;
  followedId: string;
  createdAt: string;
}

export interface DeviceTokenRecord {
  userId: string;
  token: string;
  platform: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  event: string;
  actorId?: string;
  actorEmail?: string;
  ip?: string;
  details?: string;
}

export interface MindoraDatabase {
  users: Record<string, ServerUser>;
  sessions: Record<string, SessionRecord>;
  otpChallenges: Record<string, OtpChallengeRecord>;
  followers: FollowerRecord[];
  customSubjects: Array<CustomSubject & { userId: string }>;
  studyPlans: Array<StudyPlan & { userId: string }>;
  decks: Array<FlashcardDeck & { userId: string }>;
  mockExams: Array<MockExam & { userId: string }>;
  documents: Array<DocumentRecord & { userId: string }>;
  conversations: Array<AiConversation & { userId: string }>;
  sharedChats: Record<string, SharedChatSnapshot & { ownerId?: string }>;
  studyGroups: StoredStudyGroup[];
  directConversations: StoredDirectConversation[];
  directMessages: StoredDirectMessage[];
  userAchievements: Record<string, UserAchievement[]>;
  battles: StoredBattle[];
  notifications: Array<AppNotification & { userId: string }>;
  notificationPrefs: Record<string, NotificationPrefs>;
  deviceTokens: DeviceTokenRecord[];
  auditLogs: AuditLogEntry[];
  supportTickets: Array<SupportTicket & { userId: string }>;
  supportContacts: SupportContact[];
  faqEntries: FaqEntry[];
  aboutMetadata: AboutMetadata;
  reviews: PublicReviewRecord[];
  contactMessages: ContactSubmission[];
  newsletterSubscribers: NewsletterSubscriber[];
  downloadedPaperIds: Record<string, string[]>;
}

const DEFAULT_DB: MindoraDatabase = {
  users: {},
  sessions: {},
  otpChallenges: {},
  followers: [],
  customSubjects: [],
  studyPlans: [],
  decks: [],
  mockExams: [],
  documents: [],
  conversations: [],
  sharedChats: {},
  studyGroups: [],
  directConversations: [],
  directMessages: [],
  userAchievements: {},
  battles: [],
  notifications: [],
  notificationPrefs: {},
  deviceTokens: [],
  auditLogs: [],
  supportTickets: [],
  supportContacts: structuredClone(DEFAULT_SUPPORT_CONTACTS),
  faqEntries: structuredClone(DEFAULT_FAQ_ENTRIES),
  aboutMetadata: structuredClone(DEFAULT_ABOUT_METADATA),
  reviews: [],
  contactMessages: [],
  newsletterSubscribers: [],
  downloadedPaperIds: {},
};

function readDb(): MindoraDatabase {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    return structuredClone(DEFAULT_DB);
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<MindoraDatabase>;
    const merged: MindoraDatabase = {
      ...structuredClone(DEFAULT_DB),
      ...parsed,
    };
    // Migrate older users/groups/Phase R schemas gracefully
    if (!Array.isArray(merged.followers)) merged.followers = [];
    if (!Array.isArray(merged.supportContacts) || merged.supportContacts.length === 0) {
      merged.supportContacts = structuredClone(DEFAULT_SUPPORT_CONTACTS);
    }
    if (!Array.isArray(merged.faqEntries) || merged.faqEntries.length === 0) {
      merged.faqEntries = structuredClone(DEFAULT_FAQ_ENTRIES);
    }
    if (!merged.aboutMetadata || !merged.aboutMetadata.version) {
      merged.aboutMetadata = structuredClone(DEFAULT_ABOUT_METADATA);
    }
    if (!Array.isArray(merged.reviews)) merged.reviews = [];
    if (!Array.isArray(merged.contactMessages)) merged.contactMessages = [];
    if (!Array.isArray(merged.newsletterSubscribers)) merged.newsletterSubscribers = [];
    if (!Array.isArray(merged.deviceTokens)) merged.deviceTokens = [];
    if (!Array.isArray(merged.auditLogs)) merged.auditLogs = [];
    for (const user of Object.values(merged.users)) {
      if (!user.role) user.role = "student";
      if (!Array.isArray(user.friendIds)) user.friendIds = [];
      if (typeof user.xp !== "number") user.xp = 0;
      if (typeof user.battlesWon !== "number") user.battlesWon = 0;
      if (typeof user.school !== "string") user.school = "";
      if (typeof user.fieldOfStudy !== "string") user.fieldOfStudy = "";
      if (typeof user.publicProfile !== "boolean") user.publicProfile = true;
    }
    for (const doc of merged.documents) {
      if (!doc.authorId) doc.authorId = doc.userId;
      if (!doc.authorName) doc.authorName = merged.users[doc.userId]?.name || "Student";
      if (!Array.isArray(doc.tags)) doc.tags = [];
      if (typeof doc.creditsPotential !== "number") doc.creditsPotential = doc.creditsAwarded || 5;
    }
    for (const grp of merged.studyGroups) {
      if (!grp.language) grp.language = AppLanguage.EN;
      if (!grp.visibility) grp.visibility = "public";
      if (typeof grp.isOfficial !== "boolean") grp.isOfficial = false;
      if (!grp.members) grp.members = {};
      if (!Array.isArray(grp.bannedUserIds)) grp.bannedUserIds = [];
      for (const uid of grp.memberIds || []) {
        if (!grp.members[uid]) {
          grp.members[uid] = {
            userId: uid,
            role: uid === grp.createdBy ? "owner" : "member",
            joinedAt: grp.createdAt || todayIsoDate(),
            notificationPref: "all",
          };
        }
      }
      for (const m of grp.messages || []) {
        if (!m.messageType) m.messageType = "text";
        if (!Array.isArray(m.readBy)) m.readBy = m.senderId ? [m.senderId] : [];
      }
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

let lastLoadedMtimeMs = 0;
let dbCache: MindoraDatabase = readDb();
try {
  if (fs.existsSync(DB_FILE)) {
    lastLoadedMtimeMs = fs.statSync(DB_FILE).mtimeMs;
  }
} catch {
  lastLoadedMtimeMs = 0;
}

export function getDb(): MindoraDatabase {
  try {
    if (fs.existsSync(DB_FILE)) {
      const mtime = fs.statSync(DB_FILE).mtimeMs;
      if (mtime !== lastLoadedMtimeMs) {
        dbCache = readDb();
        lastLoadedMtimeMs = mtime;
      }
    }
  } catch {
    // Keep existing in-memory cache on transient stat errors
  }
  return dbCache;
}

export function reloadDbFromDisk(): MindoraDatabase {
  dbCache = readDb();
  try {
    if (fs.existsSync(DB_FILE)) {
      lastLoadedMtimeMs = fs.statSync(DB_FILE).mtimeMs;
    }
  } catch {
    lastLoadedMtimeMs = 0;
  }
  return dbCache;
}

export function saveDb(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(dbCache, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
  try {
    lastLoadedMtimeMs = fs.statSync(DB_FILE).mtimeMs;
  } catch {
    lastLoadedMtimeMs = Date.now();
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function hashOtp(code: string, salt: string): string {
  return crypto.createHmac("sha256", getOtpSecret()).update(`${salt}:${code}`).digest("hex");
}

export function verifyOtpHash(code: string, salt: string, expectedHex: string): boolean {
  const actualBuf = Buffer.from(hashOtp(code, salt), "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "ST"
  );
}

export function computeStreakDays(activityDates: string[]): number {
  if (!activityDates || activityDates.length === 0) return 0;
  const uniqueSet = new Set(activityDates);
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  let cursor = new Date(today);
  if (!uniqueSet.has(todayStr)) {
    if (!uniqueSet.has(yesterdayStr)) return 0;
    cursor = yesterday;
  }

  let streak = 0;
  while (uniqueSet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function recordUserActivity(user: ServerUser, dateIso: string = todayIsoDate()): void {
  if (!Array.isArray(user.activityDates)) user.activityDates = [];
  if (!user.activityDates.includes(dateIso)) {
    user.activityDates.push(dateIso);
  }
  user.lastActivityAt = new Date().toISOString();
  user.streakDays = computeStreakDays(user.activityDates);
}

export function getUserNotificationPrefs(userId: string): NotificationPrefs {
  const db = getDb();
  return {
    ...DEFAULT_NOTIFICATION_PREFS,
    ...(db.notificationPrefs[userId] || {}),
  };
}

export function appendSecurityAuditLog(entry: Omit<AuditLogEntry, "id" | "timestamp">): void {
  const db = getDb();
  const full: AuditLogEntry = {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    event: entry.event,
    actorId: entry.actorId,
    actorEmail: entry.actorEmail,
    ip: entry.ip,
    details: entry.details,
  };
  db.auditLogs.unshift(full);
  if (db.auditLogs.length > 1000) {
    db.auditLogs = db.auditLogs.slice(0, 1000);
  }
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFileSync(SECURITY_AUDIT_LOG, `${JSON.stringify(full)}\n`, "utf8");
  } catch {
    // Non-fatal file log error
  }
}

export function createUserNotificationAndPush(params: {
  userId: string;
  type: NotificationType;
  category: AppNotification["category"];
  title: string;
  titleFr: string;
  body: string;
  bodyFr: string;
  targetRoute?: string;
  data?: Record<string, string>;
  dedupeKey?: string;
}): (AppNotification & { userId: string }) | null {
  const db = getDb();
  const user = db.users[params.userId];
  if (!user) return null;

  const prefs = getUserNotificationPrefs(params.userId);
  if (!shouldDeliverNotification(prefs, params.type)) {
    return null;
  }

  if (params.dedupeKey) {
    const exists = db.notifications.some(
      (n) => n.userId === params.userId && n.data?.dedupeKey === params.dedupeKey
    );
    if (exists) return null;
  }

  const notif: AppNotification & { userId: string } = {
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: params.userId,
    type: params.type,
    title: params.title,
    titleFr: params.titleFr,
    body: params.body,
    bodyFr: params.bodyFr,
    category: params.category,
    createdAt: todayIsoDate(),
    read: false,
    targetRoute: params.targetRoute,
    data: {
      ...(params.data || {}),
      ...(params.dedupeKey ? { dedupeKey: params.dedupeKey } : {}),
    },
  };
  db.notifications.unshift(notif);

  // Dispatch FCM push asynchronously when not inside quiet hours
  if (!isWithinQuietHours(prefs)) {
    const tokens = db.deviceTokens
      .filter((t) => t.userId === params.userId)
      .map((t) => t.token);
    if (tokens.length > 0) {
      const isFr = user.language === AppLanguage.FR;
      void sendFcmPush({
        tokens,
        title: isFr ? notif.titleFr : notif.title,
        body: isFr ? notif.bodyFr : notif.body,
        data: {
          type: params.type,
          targetRoute: params.targetRoute || "/notifications",
          notificationId: notif.id,
        },
      });
    }
  }

  return notif;
}

export function evaluateScheduledNotificationsForUser(
  userId: string,
  options?: { forceWeeklyReport?: boolean; now?: Date }
): Array<AppNotification & { userId: string }> {
  const db = getDb();
  const user = db.users[userId];
  if (!user) return [];

  const now = options?.now || new Date();
  const today = now.toISOString().slice(0, 10);
  const created: Array<AppNotification & { userId: string }> = [];

  // 1. SESSION_REMINDER — 15 min window before scheduled sessions today
  const curMinutes = now.getHours() * 60 + now.getMinutes();
  for (const plan of db.studyPlans) {
    if (plan.userId !== userId) continue;
    for (const sess of plan.sessions) {
      if (sess.status !== SessionStatus.SCHEDULED || sess.scheduledDate !== today) continue;
      const [hh, mm] = String(sess.scheduledTime || "17:00").split(":").map(Number);
      if (!Number.isFinite(hh) || !Number.isFinite(mm)) continue;
      const sessMin = hh * 60 + mm;
      const diff = sessMin - curMinutes;
      if (diff >= -5 && diff <= 20) {
        const n = createUserNotificationAndPush({
          userId,
          type: "SESSION_REMINDER",
          category: "PLANNER",
          title: `Study session in ${Math.max(1, diff)} min: ${sess.subject}`,
          titleFr: `Séance dans ${Math.max(1, diff)} min : ${sess.subject}`,
          body: `${sess.topic} (${sess.durationMinutes} min) starts at ${sess.scheduledTime}.`,
          bodyFr: `${sess.topic} (${sess.durationMinutes} min) commence à ${sess.scheduledTime}.`,
          targetRoute: `/session/${sess.id}`,
          dedupeKey: `sess:${sess.id}:${today}`,
        });
        if (n) created.push(n);
      }
    }
  }

  // 2. EXAM_COUNTDOWN — J-7, J-3, J-1 before targetExamDate
  if (user.targetExamDate) {
    const targetMs = Date.parse(`${user.targetExamDate}T00:00:00Z`);
    const todayMs = Date.parse(`${today}T00:00:00Z`);
    if (Number.isFinite(targetMs) && Number.isFinite(todayMs)) {
      const daysLeft = Math.round((targetMs - todayMs) / (24 * 60 * 60 * 1000));
      if (daysLeft === 7 || daysLeft === 3 || daysLeft === 1) {
        const n = createUserNotificationAndPush({
          userId,
          type: "EXAM_COUNTDOWN",
          category: "EXAM",
          title: `Exam in J-${daysLeft}!`,
          titleFr: `Examen dans J-${daysLeft} !`,
          body: `Your ${user.level || "target"} exam is ${daysLeft} day(s) away. Take a timed mock exam today.`,
          bodyFr: `Votre examen (${user.level || "cible"}) est dans ${daysLeft} jour(s). Lancez un examen blanc chronométré.`,
          targetRoute: "/mock-exams",
          dedupeKey: `exam:${user.targetExamDate}:J-${daysLeft}`,
        });
        if (n) created.push(n);
      }
    }
  }

  // 3. STREAK_PROTECTION — 23h without activity
  const lastActivityMs = user.lastActivityAt
    ? Date.parse(user.lastActivityAt)
    : user.activityDates.length > 0
      ? Date.parse(`${user.activityDates[user.activityDates.length - 1]}T00:00:00Z`)
      : NaN;
  const streak = computeStreakDays(user.activityDates);
  if (
    streak > 0 &&
    !user.activityDates.includes(today) &&
    Number.isFinite(lastActivityMs) &&
    now.getTime() - lastActivityMs >= 23 * 60 * 60 * 1000
  ) {
    const n = createUserNotificationAndPush({
      userId,
      type: "STREAK_PROTECTION",
      category: "PLANNER",
      title: `Protect your ${streak}-day study streak!`,
      titleFr: `Protégez votre série de ${streak} jours !`,
      body: "Complete a quick 5-card flashcard review or ask the AI Tutor before midnight.",
      bodyFr: "Révisez 5 flashcards ou posez une question au Tuteur IA avant minuit.",
      targetRoute: "/flashcards",
      dedupeKey: `streak:${today}`,
    });
    if (n) created.push(n);
  }

  // 4. WEEKLY_REPORT — Sunday evening (UTC/local >= 18:00) or explicit dispatch check
  const isSundayEvening = now.getDay() === 0 && now.getHours() >= 18;
  if (isSundayEvening || options?.forceWeeklyReport) {
    const progress = computeUserProgress(userId);
    const weekNumber = Math.floor(now.getTime() / (7 * 24 * 60 * 60 * 1000));
    const n = createUserNotificationAndPush({
      userId,
      type: "WEEKLY_REPORT",
      category: "SYSTEM",
      title: `Weekly Study Report: ${progress.readinessPercent}% readiness`,
      titleFr: `Bilan hebdomadaire : ${progress.readinessPercent}% de préparation`,
      body: `${progress.completedSessions} sessions completed · ${progress.totalMinutesStudied} min studied · ${user.xp || 0} XP.`,
      bodyFr: `${progress.completedSessions} séances terminées · ${progress.totalMinutesStudied} min étudiées · ${user.xp || 0} XP.`,
      targetRoute: "/progress",
      dedupeKey: options?.forceWeeklyReport ? `weekly:${today}` : `weekly:${weekNumber}`,
    });
    if (n) created.push(n);
  }

  if (created.length > 0) {
    saveDb();
  }
  return created;
}

export function computeUserProgress(userId: string): ProgressSummary {
  const db = getDb();
  const user = db.users[userId];
  if (!user) {
    return {
      streakDays: 0,
      totalMinutesStudied: 0,
      readinessPercent: 0,
      averageExamScore: null,
      completedSessions: 0,
      totalSessions: 0,
      dueFlashcards: 0,
      totalFlashcards: 0,
      subjectReadinessList: [],
    };
  }

  const plans = db.studyPlans.filter((p) => p.userId === userId);
  const allSessions = plans.flatMap((p) => p.sessions);
  const completedSessions = allSessions.filter((s) => s.status === SessionStatus.COMPLETED).length;
  const totalSessions = allSessions.length;

  const decks = db.decks.filter((d) => d.userId === userId);
  const now = Date.now();
  let dueFlashcards = 0;
  let totalFlashcards = 0;
  for (const deck of decks) {
    totalFlashcards += deck.cards.length;
    dueFlashcards += deck.cards.filter((c) => Sm2Engine.isDue(c, now)).length;
  }

  const exams = db.mockExams.filter((e) => e.userId === userId);
  const submittedExams = exams.filter(
    (e) => e.status === ExamStatus.SUBMITTED && typeof e.scorePercent === "number"
  );
  const averageExamScore =
    submittedExams.length > 0
      ? Math.round(
          submittedExams.reduce((acc, e) => acc + (e.scorePercent || 0), 0) / submittedExams.length
        )
      : null;

  const subjects = user.subjects || [];
  const subjectReadinessList: SubjectReadiness[] = subjects.map((subject) => {
    const subSessions = allSessions.filter((s) => s.subject === subject);
    const done = subSessions.filter((s) => s.status === SessionStatus.COMPLETED).length;
    const subExams = submittedExams.filter((e) => e.subject === subject);
    const avgExam =
      subExams.length > 0
        ? Math.round(subExams.reduce((a, b) => a + (b.scorePercent || 0), 0) / subExams.length)
        : undefined;

    let progressPercent = 0;
    if (subSessions.length > 0 && avgExam !== undefined) {
      progressPercent = Math.round(((done / subSessions.length) * 100) * 0.4 + avgExam * 0.6);
    } else if (subSessions.length > 0) {
      progressPercent = Math.round((done / subSessions.length) * 100);
    } else if (avgExam !== undefined) {
      progressPercent = avgExam;
    }

    return {
      subject,
      progressPercent: Math.min(100, Math.max(0, progressPercent)),
      sessionsDone: done,
      sessionsTotal: subSessions.length,
      averageExamScore: avgExam,
    };
  });

  let readinessPercent = 0;
  const activeMetrics = subjectReadinessList.filter(
    (s) => s.sessionsTotal > 0 || s.averageExamScore !== undefined
  );
  if (activeMetrics.length > 0) {
    readinessPercent = Math.round(
      activeMetrics.reduce((acc, s) => acc + s.progressPercent, 0) / activeMetrics.length
    );
  } else if (averageExamScore !== null) {
    readinessPercent = averageExamScore;
  } else if (totalSessions > 0) {
    readinessPercent = Math.round((completedSessions / totalSessions) * 100);
  }

  const streakDays = computeStreakDays(user.activityDates);
  user.streakDays = streakDays;

  return {
    streakDays,
    totalMinutesStudied: user.totalMinutesStudied || 0,
    readinessPercent,
    averageExamScore,
    completedSessions,
    totalSessions,
    dueFlashcards,
    totalFlashcards,
    subjectReadinessList,
  };
}

export function countUserFollowers(userId: string): {
  followersCount: number;
  followingCount: number;
} {
  const db = getDb();
  const followersCount = db.followers.filter((f) => f.followedId === userId).length;
  const followingCount = db.followers.filter((f) => f.followerId === userId).length;
  return { followersCount, followingCount };
}

export function sanitizeUser(user: ServerUser): UserProfile {
  const {
    passwordHash: _pw,
    totpSecret: _ts,
    activityDates: _ad,
    createdAt: _ca,
    aiMessageCount: _am,
    flashcardsReviewedCount: _fr,
    dmsSentCount: _dm,
    ...clean
  } = user;
  const { followersCount, followingCount } = countUserFollowers(user.id);
  return {
    ...clean,
    school: user.school || "",
    fieldOfStudy: user.fieldOfStudy || "",
    publicProfile: typeof user.publicProfile === "boolean" ? user.publicProfile : true,
    followersCount,
    followingCount,
    role: user.role || "student",
    totpEnabled: Boolean(user.totpEnabled),
    friendIds: Array.isArray(user.friendIds) ? user.friendIds : [],
    xp: user.xp || 0,
    battlesWon: user.battlesWon || 0,
    streakDays: computeStreakDays(user.activityDates),
  };
}

// Strict privacy summary: NEVER expose phone or email!
export function toPeerSummary(
  user: ServerUser,
  viewerFriendIds: string[] = [],
  viewerId?: string
): PeerProfileSummary {
  const db = getDb();
  const { followersCount } = countUserFollowers(user.id);
  const isFollowing = viewerId
    ? db.followers.some((f) => f.followerId === viewerId && f.followedId === user.id)
    : false;
  return {
    id: user.id,
    name: user.name,
    initials: getInitials(user.name),
    avatarUrl: user.avatarUrl,
    bio: user.bio || "",
    level: user.level || "",
    school: user.school || "",
    educationSystem: user.educationSystem || "",
    country: user.country || "",
    followersCount,
    isFriend: viewerFriendIds.includes(user.id),
    isFollowing,
  };
}

export function buildUserStats(userId: string): PublicUserStats {
  const db = getDb();
  const user = db.users[userId];
  const progress = computeUserProgress(userId);
  const { followersCount, followingCount } = countUserFollowers(userId);
  const achievementsCount = (db.userAchievements[userId] || []).length;
  const groupsCount = db.studyGroups.filter(
    (g) => !g.deletedAt && g.memberIds.includes(userId)
  ).length;
  const documentsCount = db.documents.filter(
    (d) => d.userId === userId && (d.status === "APPROVED" || d.status === "INDEXED")
  ).length;
  return {
    streak: progress.streakDays,
    readiness: progress.readinessPercent,
    achievements_count: achievementsCount,
    battles_won: user?.battlesWon || 0,
    groups_count: groupsCount,
    documents_count: documentsCount,
    xp: user?.xp || 0,
    followers_count: followersCount,
    following_count: followingCount,
  };
}

export function buildUserActivities(userId: string): UserActivityItem[] {
  const db = getDb();
  const items: UserActivityItem[] = [];

  for (const plan of db.studyPlans) {
    if (plan.userId !== userId) continue;
    for (const sess of plan.sessions) {
      if (sess.status === SessionStatus.COMPLETED) {
        items.push({
          id: `act-sess-${sess.id}`,
          type: "session",
          title: `Completed ${sess.subject} study session`,
          titleFr: `Séance terminée : ${sess.subject}`,
          subtitle: `${sess.topic} · ${sess.durationMinutes} min`,
          date: sess.completedAt || sess.scheduledDate,
          targetRoute: `/planner/detail/${plan.id}`,
        });
      }
    }
  }

  for (const exam of db.mockExams) {
    if (exam.userId === userId && exam.status === ExamStatus.SUBMITTED) {
      items.push({
        id: `act-exam-${exam.id}`,
        type: "exam",
        title: `Scored ${exam.scorePercent ?? 0}% in ${exam.subject}`,
        titleFr: `Score de ${exam.scorePercent ?? 0}% en ${exam.subject}`,
        subtitle: exam.title,
        date: exam.submittedAt || exam.startedAt,
        targetRoute: `/mock-exams/results/${exam.id}`,
      });
    }
  }

  for (const ua of db.userAchievements[userId] || []) {
    const ach = ACHIEVEMENTS_CATALOG.find((a) => a.id === ua.achievementId);
    if (ach) {
      items.push({
        id: `act-ach-${ua.achievementId}`,
        type: "achievement",
        title: `Unlocked "${ach.nameEn}"`,
        titleFr: `Succès débloqué : « ${ach.nameFr} »`,
        subtitle: `+${ach.xpReward} XP`,
        date: ua.unlockedAt,
        targetRoute: "/achievements",
      });
    }
  }

  for (const doc of db.documents) {
    if (doc.userId === userId && (doc.status === "APPROVED" || doc.status === "INDEXED")) {
      items.push({
        id: `act-doc-${doc.id}`,
        type: "document",
        title: `Shared "${doc.title}"`,
        titleFr: `Document partagé : « ${doc.title} »`,
        subtitle: `${doc.subject} · +${doc.creditsAwarded} credits`,
        date: doc.uploadedAt,
        targetRoute: `/contribute/${doc.id}`,
      });
    }
  }

  for (const battle of db.battles) {
    if (
      battle.status === "finished" &&
      (battle.challengerId === userId || battle.opponentId === userId)
    ) {
      const won = battle.winnerId === userId;
      const oppName =
        battle.challengerId === userId ? battle.opponentName : battle.challengerName;
      items.push({
        id: `act-btl-${battle.id}`,
        type: "battle",
        title: won
          ? `Won ${battle.subject} battle vs ${oppName}`
          : `${battle.subject} battle vs ${oppName}`,
        titleFr: won
          ? `Victoire en duel ${battle.subject} vs ${oppName}`
          : `Duel ${battle.subject} vs ${oppName}`,
        subtitle: `${battle.challengerScore} - ${battle.opponentScore}`,
        date: (battle.finishedAt || battle.createdAt).slice(0, 10),
        targetRoute: `/battles/${battle.id}`,
      });
    }
  }

  return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20);
}

export function buildPublicUserProfile(
  targetId: string,
  viewerId: string
): PublicProfilePayload | null {
  const db = getDb();
  const target = db.users[targetId];
  if (!target) return null;

  const isOwner = target.id === viewerId;
  const isPublic = typeof target.publicProfile === "boolean" ? target.publicProfile : true;
  const { followersCount, followingCount } = countUserFollowers(target.id);
  const isFollowing = db.followers.some(
    (f) => f.followerId === viewerId && f.followedId === target.id
  );

  const profile: PublicUserProfile = {
    id: target.id,
    name: target.name,
    initials: getInitials(target.name),
    avatarUrl: target.avatarUrl,
    coverUrl: target.coverUrl,
    bio: isPublic || isOwner ? target.bio || "" : "",
    city: isPublic || isOwner ? target.city || "" : "",
    country: target.country || "",
    school: isPublic || isOwner ? target.school || "" : "",
    fieldOfStudy: isPublic || isOwner ? target.fieldOfStudy || "" : "",
    educationSystem: target.educationSystem || "",
    level: target.level || "",
    specialty: isPublic || isOwner ? target.specialty || "" : "",
    subjects: isPublic || isOwner ? target.subjects || [] : [],
    targetExamDate: isPublic || isOwner ? target.targetExamDate || "" : undefined,
    publicProfile: isPublic,
    followersCount,
    followingCount,
    xp: target.xp || 0,
    battlesWon: target.battlesWon || 0,
    streakDays: computeStreakDays(target.activityDates),
    role: target.role || "student",
    ...(isOwner
      ? {
          email: target.email,
          phone: target.phone,
          dateOfBirth: target.dateOfBirth,
        }
      : {}),
  };

  const stats = buildUserStats(target.id);
  const activities = isPublic || isOwner ? buildUserActivities(target.id) : [];
  const achievements =
    isPublic || isOwner
      ? (db.userAchievements[target.id] || [])
          .map((ua) => {
            const cat = ACHIEVEMENTS_CATALOG.find((a) => a.id === ua.achievementId);
            return cat ? { ...cat, unlockedAt: ua.unlockedAt } : null;
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
      : [];

  const battles =
    isPublic || isOwner
      ? db.battles
          .filter(
            (b) =>
              b.status === "finished" &&
              (b.challengerId === target.id || b.opponentId === target.id)
          )
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 15)
          .map((b) => toBattleDto(b, viewerId))
      : [];

  const groups =
    isPublic || isOwner
      ? db.studyGroups
          .filter(
            (g) =>
              !g.deletedAt &&
              g.memberIds.includes(target.id) &&
              (g.visibility !== "private" || g.memberIds.includes(viewerId) || isOwner)
          )
          .map((g) => ({
            id: g.id,
            name: g.name,
            subject: g.subject,
            level: g.level,
            memberCount: g.memberIds.length,
            coverImageUrl: g.coverImageUrl,
            isOfficial: g.isOfficial,
          }))
      : [];

  return {
    profile,
    isOwner,
    isFollowing,
    stats,
    activities,
    achievements,
    battles,
    groups,
  };
}

export function toFollowerSummary(user: ServerUser, viewerId: string, followedAt?: string): FollowerSummary {
  const db = getDb();
  const isFollowing = db.followers.some(
    (f) => f.followerId === viewerId && f.followedId === user.id
  );
  return {
    id: user.id,
    name: user.name,
    initials: getInitials(user.name),
    avatarUrl: user.avatarUrl,
    level: user.level || "",
    school: user.school || "",
    city: user.city || "",
    isFollowing,
    followedAt,
  };
}

export function toGroupMessageDto(m: StoredGroupMessage, viewerId: string): GroupMessage {
  const db = getDb();
  const sender = db.users[m.senderId];
  return {
    id: m.id,
    senderId: m.senderId,
    senderName: sender?.name || m.senderName,
    senderInitials: sender ? getInitials(sender.name) : m.senderInitials,
    senderAvatarUrl: sender?.avatarUrl || m.senderAvatarUrl,
    content: m.deletedAt ? "" : m.content,
    messageType: m.messageType || "text",
    mediaUrl: m.deletedAt ? undefined : m.mediaUrl,
    mediaName: m.deletedAt ? undefined : m.mediaName,
    mediaMime: m.deletedAt ? undefined : m.mediaMime,
    mediaDurationSec: m.deletedAt ? undefined : m.mediaDurationSec,
    replyToId: m.replyToId,
    replyPreview: m.replyPreview,
    editedAt: m.editedAt,
    deletedAt: m.deletedAt,
    readBy: Array.isArray(m.readBy) ? m.readBy : [m.senderId],
    timestamp: m.timestamp,
    isMe: m.senderId === viewerId,
  };
}

export function toStudyGroupDto(
  group: StoredStudyGroup,
  viewerId: string,
  includeMembers: boolean = false
): StudyGroup {
  const db = getDb();
  const viewer = db.users[viewerId];
  const isSiteAdmin = isAdminRole(viewer?.role);
  const joined = group.memberIds.includes(viewerId);
  const myMember = group.members?.[viewerId];
  const canSeeInvite = joined || isSiteAdmin || group.visibility === "public";
  const canModerate = myMember?.role === "owner" || myMember?.role === "admin" || isSiteAdmin;

  let members: GroupMemberSummary[] | undefined;
  if (includeMembers) {
    members = group.memberIds
      .map((uid) => {
        const u = db.users[uid];
        const mRec = group.members?.[uid];
        if (!u) return null;
        return {
          userId: uid,
          name: u.name,
          initials: getInitials(u.name),
          avatarUrl: u.avatarUrl,
          role: mRec?.role || (uid === group.createdBy ? "owner" : "member"),
          joinedAt: mRec?.joinedAt || group.createdAt,
          lastReadAt: mRec?.lastReadAt,
          notificationPref: mRec?.notificationPref || "all",
        } as GroupMemberSummary;
      })
      .filter((x): x is GroupMemberSummary => Boolean(x));
  }

  return {
    id: group.id,
    name: group.name,
    subject: group.subject,
    level: group.level,
    language: group.language || AppLanguage.EN,
    description: group.description,
    coverImageUrl: group.coverImageUrl,
    rules: group.rules,
    visibility: group.visibility || "public",
    isOfficial: Boolean(group.isOfficial),
    inviteCode: canSeeInvite ? group.inviteCode : undefined,
    createdBy: group.createdBy,
    createdByName: group.createdByName || db.users[group.createdBy]?.name || "MINDORA",
    createdAt: group.createdAt,
    memberCount: group.memberIds.length,
    joined,
    myRole: myMember?.role,
    myNotificationPref: myMember?.notificationPref || "all",
    members,
    bannedUserIds: canModerate ? group.bannedUserIds || [] : undefined,
    messages: (group.messages || []).map((m) => toGroupMessageDto(m, viewerId)),
  };
}

export function toDirectMessageDto(m: StoredDirectMessage, viewerId: string): DirectMessage {
  const db = getDb();
  const sender = db.users[m.senderId];
  return {
    id: m.id,
    conversationId: m.conversationId,
    senderId: m.senderId,
    senderName: sender?.name || m.senderName,
    senderInitials: sender ? getInitials(sender.name) : m.senderInitials,
    senderAvatarUrl: sender?.avatarUrl || m.senderAvatarUrl,
    content: m.deletedAt ? "" : m.content,
    messageType: m.messageType || "text",
    mediaUrl: m.deletedAt ? undefined : m.mediaUrl,
    mediaName: m.deletedAt ? undefined : m.mediaName,
    mediaMime: m.deletedAt ? undefined : m.mediaMime,
    mediaDurationSec: m.deletedAt ? undefined : m.mediaDurationSec,
    replyToId: m.replyToId,
    replyPreview: m.replyPreview,
    editedAt: m.editedAt,
    deletedAt: m.deletedAt,
    readAt: m.readAt,
    timestamp: m.timestamp,
    isMe: m.senderId === viewerId,
  };
}

export function toDirectConversationDto(
  conv: StoredDirectConversation,
  viewerId: string
): DirectConversation | null {
  const db = getDb();
  const viewer = db.users[viewerId];
  const peerId = conv.participantIds.find((id) => id !== viewerId);
  if (!peerId || !viewer) return null;
  const peerUser = db.users[peerId];
  if (!peerUser) return null;

  const msgs = db.directMessages.filter((m) => m.conversationId === conv.id);
  const lastRaw = msgs[msgs.length - 1];
  const unreadCount = msgs.filter(
    (m) => m.senderId !== viewerId && !m.readAt && !m.deletedAt
  ).length;

  return {
    id: conv.id,
    peer: toPeerSummary(peerUser, viewer.friendIds || []),
    lastMessage: lastRaw ? toDirectMessageDto(lastRaw, viewerId) : undefined,
    lastMessageAt: conv.lastMessageAt,
    unreadCount,
  };
}

export function toBattleDto(battle: StoredBattle, viewerId: string): BattleRecord {
  const hideSolutions = battle.status !== "finished";
  const questions: BattleQuestion[] = battle.questions.map((q) => ({
    id: q.id,
    prompt: q.prompt,
    options: q.options,
    topic: q.topic,
    marks: q.marks,
    ...(hideSolutions
      ? {}
      : {
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
        }),
  }));

  const viewerIsChallenger = battle.challengerId === viewerId;
  return {
    id: battle.id,
    challengerId: battle.challengerId,
    challengerName: battle.challengerName,
    challengerInitials: battle.challengerInitials,
    opponentId: battle.opponentId,
    opponentName: battle.opponentName,
    opponentInitials: battle.opponentInitials,
    subject: battle.subject,
    level: battle.level,
    status: battle.status,
    durationSeconds: battle.durationSeconds,
    createdAt: battle.createdAt,
    startedAt: battle.startedAt,
    finishedAt: battle.finishedAt,
    questions,
    challengerAnswers:
      hideSolutions && !viewerIsChallenger ? {} : battle.challengerAnswers,
    opponentAnswers:
      hideSolutions && viewerIsChallenger ? {} : battle.opponentAnswers,
    challengerFinished: battle.challengerFinished,
    opponentFinished: battle.opponentFinished,
    challengerScore: battle.challengerScore,
    opponentScore: battle.opponentScore,
    winnerId: battle.winnerId,
  };
}

export function evaluateAndUnlockAchievements(userId: string): {
  newlyUnlocked: Array<(typeof ACHIEVEMENTS_CATALOG)[number] & { unlockedAt: string }>;
  allUserAchievements: UserAchievement[];
} {
  const db = getDb();
  const user = db.users[userId];
  if (!user) return { newlyUnlocked: [], allUserAchievements: [] };

  const existing = db.userAchievements[userId] || [];
  const unlockedSet = new Set(existing.map((a) => a.achievementId));

  const completedSessions = db.studyPlans
    .filter((p) => p.userId === userId)
    .flatMap((p) => p.sessions)
    .filter((s) => s.status === SessionStatus.COMPLETED).length;
  const streakDays = computeStreakDays(user.activityDates);
  const highestExamScore = db.mockExams
    .filter((e) => e.userId === userId && e.status === ExamStatus.SUBMITTED)
    .reduce((max, e) => Math.max(max, e.scorePercent || 0), 0);
  const flashcardsReviewed = user.flashcardsReviewedCount || 0;
  const documentsContributed = db.documents.filter(
    (d) => d.userId === userId && (d.status === "APPROVED" || d.status === "INDEXED")
  ).length;
  const groupsJoined = db.studyGroups.filter(
    (g) => !g.deletedAt && g.memberIds.includes(userId)
  ).length;
  const dmsSent = user.dmsSentCount || 0;
  const aiMessages = user.aiMessageCount || 0;
  const battlesCompleted = db.battles.filter(
    (b) => b.status === "finished" && (b.challengerId === userId || b.opponentId === userId)
  ).length;
  const battlesWon = user.battlesWon || 0;

  const metricMap: Record<(typeof ACHIEVEMENTS_CATALOG)[number]["conditionType"], number> = {
    sessions_completed: completedSessions,
    streak_days: streakDays,
    exam_score: highestExamScore,
    flashcards_reviewed: flashcardsReviewed,
    documents_contributed: documentsContributed,
    groups_joined: groupsJoined,
    dms_sent: dmsSent,
    ai_messages: aiMessages,
    battles_completed: battlesCompleted,
    battles_won: battlesWon,
  };

  const newlyUnlocked: Array<(typeof ACHIEVEMENTS_CATALOG)[number] & { unlockedAt: string }> = [];
  const nowIso = new Date().toISOString();

  for (const item of ACHIEVEMENTS_CATALOG) {
    if (unlockedSet.has(item.id)) continue;
    if ((metricMap[item.conditionType] || 0) >= item.conditionValue) {
      const rec: UserAchievement = {
        achievementId: item.id,
        unlockedAt: nowIso.slice(0, 10),
      };
      existing.push(rec);
      unlockedSet.add(item.id);
      user.xp = (user.xp || 0) + item.xpReward;
      newlyUnlocked.push({ ...item, unlockedAt: rec.unlockedAt });

      db.userAchievements[userId] = existing;
      createUserNotificationAndPush({
        userId,
        type: "ACHIEVEMENT_UNLOCKED",
        category: "ACHIEVEMENT",
        title: `Achievement Unlocked: ${item.nameEn} (+${item.xpReward} XP)`,
        titleFr: `Succès débloqué : ${item.nameFr} (+${item.xpReward} XP)`,
        body: item.descriptionEn,
        bodyFr: item.descriptionFr,
        targetRoute: "/achievements",
        data: { achievementId: item.id },
      });
    }
  }

  db.userAchievements[userId] = existing;
  return { newlyUnlocked, allUserAchievements: existing };
}

export function computeLeaderboard(params: {
  viewerId: string;
  scope: "global" | "level" | "subject";
  filterValue?: string;
}): LeaderboardEntry[] {
  const db = getDb();
  const viewer = db.users[params.viewerId];
  const rows = Object.values(db.users)
    .filter((u) => {
      if (!u.emailVerified) return false;
      if (params.scope === "level") {
        const targetLevel = (params.filterValue || viewer?.level || "").toLowerCase();
        return !targetLevel || u.level.toLowerCase() === targetLevel;
      }
      if (params.scope === "subject") {
        const targetSubject = (
          params.filterValue ||
          viewer?.subjects?.[0] ||
          ""
        ).toLowerCase();
        return (
          !targetSubject ||
          (u.subjects || []).some((sub) => sub.toLowerCase() === targetSubject)
        );
      }
      return true;
    })
    .map((u) => ({
      user: u,
      xp: u.xp || 0,
      streakDays: computeStreakDays(u.activityDates),
      battlesWon: u.battlesWon || 0,
      achievementsCount: (db.userAchievements[u.id] || []).length,
    }))
    .sort((a, b) => b.xp - a.xp || b.battlesWon - a.battlesWon || b.streakDays - a.streakDays);

  return rows.map((row, idx) => ({
    rank: idx + 1,
    userId: row.user.id,
    name: row.user.name,
    initials: getInitials(row.user.name),
    avatarUrl: row.user.avatarUrl,
    level: row.user.level || "",
    educationSystem: row.user.educationSystem || "",
    xp: row.xp,
    streakDays: row.streakDays,
    battlesWon: row.battlesWon,
    achievementsCount: row.achievementsCount,
    isMe: row.user.id === params.viewerId,
  }));
}

export function createNewUserRecord(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): ServerUser {
  const id = `usr-${crypto.randomUUID().slice(0, 12)}`;
  const nowIso = new Date().toISOString();
  const cleanEmail = input.email.trim().toLowerCase();
  const adminEmail = process.env.MINDORA_ADMIN_EMAIL?.trim().toLowerCase();
  return {
    id,
    name: input.name.trim() || cleanEmail.split("@")[0],
    email: cleanEmail,
    phone: input.phone.trim(),
    bio: "",
    dateOfBirth: "",
    city: "",
    school: "",
    fieldOfStudy: "",
    publicProfile: true,
    followersCount: 0,
    followingCount: 0,
    role: adminEmail && adminEmail === cleanEmail ? "admin" : "student",
    friendIds: [],
    emailVerified: false,
    country: "Cameroon",
    educationSystem: "Anglophone",
    level: "Upper Sixth",
    specialty: "Sciences",
    subjects: [],
    studyGoal: "",
    targetExamDate: "",
    aiStyle: "Socratic",
    language: AppLanguage.EN,
    theme: AppTheme.SYSTEM,
    preferences: {
      dailyHours: 2,
      preferredSlot: "Evening",
      remindersEnabled: true,
    },
    onboardingCompleted: false,
    credits: 0,
    subscriptionTier: "Starter",
    streakDays: 0,
    totalMinutesStudied: 0,
    xp: 0,
    battlesWon: 0,
    aiMessageCount: 0,
    flashcardsReviewedCount: 0,
    dmsSentCount: 0,
    passwordHash: hashPassword(input.password),
    activityDates: [],
    createdAt: nowIso,
  };
}

export function createSessionForUser(userId: string): SessionRecord {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("hex");
  const session: SessionRecord = {
    token,
    userId,
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
  };
  db.sessions[token] = session;
  saveDb();
  return session;
}

export function sanitizeMessagesForShare(messages: AiMessage[]): AiMessage[] {
  return messages
    .filter((m) => !m.isStreaming && !m.isError)
    .map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
      toolUsed: m.toolUsed,
      mode: m.mode,
      citations: m.citations,
      citationDocs: m.citationDocs,
    }));
}
