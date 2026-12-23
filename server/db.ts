import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  ANALYTICS_EVENT_NAMES,
  AppLanguage,
  AppTheme,
  ExamStatus,
  SessionStatus,
  Sm2Engine,
  isAdminRole,
  type AboutMetadata,
  type AdminActivityEvent,
  type AdminAnalyticsEngagement,
  type AdminAnalyticsFunnel,
  type AdminAnalyticsOverview,
  type AdminAnalyticsRetention,
  type AdminGroupSummary,
  type AdminMessageRecord,
  type AdminMetricsPayload,
  type AdminOverviewPayload,
  type AdminUserActivityPayload,
  type AdminUserSummary,
  type AiConversation,
  type AiFeedbackRecord,
  type AnalyticsEventName,
  type AnalyticsEventRecord,
  type AnalyticsPeriod,
  type AiMessage,
  type AppNotification,
  type AuditLogCategory,
  type AuditLogEntry,
  type BattleQuestion,
  type BattleStatus,
  type BattleRecord,
  type BetaFeedbackItem,
  type ChatMessageType,
  type ContactSubmission,
  type ContentReport,
  type CustomSubject,
  type DirectConversation,
  type DirectMessage,
  type DocumentRecord,
  type FaqEntry,
  type FlashcardDeck,
  type FollowerSummary,
  type FriendScoreSummary,
  type GroupMemberSummary,
  type GroupMessage,
  type GroupRole,
  type LeaderboardEntry,
  type MistakeEntry,
  type MockExam,
  type NewsletterSubscriber,
  type NotificationPrefs,
  type NotificationType,
  type OfficialFlashcardDeck,
  type OfficialMockExam,
  type PastPaper,
  type PaymentTransaction,
  type PeerProfileSummary,
  type ProgressSummary,
  type PublicProfilePayload,
  type PublicReviewRecord,
  type NewsArticle,
  type ShowcaseQaEntry,
  type ShowcaseSettings,
  type TestimonialEntry,
  type PublicUserProfile,
  type CommunityComment,
  type CommunityPost,
  type CommunityResourceType,
  type MessageReactionEntry,
  type PublicUserStats,
  type QuotaConfig,
  type QuotaSummary,
  type QuotaUsagePeriod,
  type ReplyQuote,
  type SharedChatSnapshot,
  type StudyGroup,
  type StudyPlan,
  type SubjectReadiness,
  type SubscriptionStatusType,
  type SupportContact,
  type SupportTicket,
  type UserAchievement,
  type UserActivityItem,
  type UserProfile,
  type UserSessionSummary,
} from "../src/types/mindora";

export type { AuditLogEntry };
import {
  ACHIEVEMENTS_CATALOG,
  DEFAULT_ABOUT_METADATA,
  DEFAULT_FAQ_ENTRIES,
  DEFAULT_OFFICIAL_DECKS,
  DEFAULT_OFFICIAL_MOCK_EXAMS,
  DEFAULT_QUOTA_CONFIG,
  DEFAULT_SHOWCASE_QA_ENTRIES,
  DEFAULT_SUPPORT_CONTACTS,
  OFFICIAL_PAST_PAPERS_CATALOG,
} from "./catalog";
import {
  DEFAULT_NOTIFICATION_PREFS,
  isWithinQuietHours,
  sendFcmPush,
  shouldDeliverNotification,
} from "./push";
import {
  initPgAndLoadState,
  isPgActive,
  saveSnapshotNowToPg,
  schedulePgSave,
} from "./pgStore";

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
  failedLoginAttempts?: number;
  lockedUntil?: number;
  activityDates: string[];
  streakProtectedDates?: string[];
  streakShieldUsedAt?: string;
  lastActivityAt?: string;
  lastSeenAt?: string;
  createdAt: string;
  aiMessageCount?: number;
  flashcardsReviewedCount?: number;
  dmsSentCount?: number;
  monthlyUsage?: QuotaUsagePeriod;
}

let onlineCheckerFn: ((userId: string) => boolean) | null = null;
export function registerPresenceChecker(fn: (userId: string) => boolean): void {
  onlineCheckerFn = fn;
}
export function isUserOnlineNow(userId: string): boolean {
  return onlineCheckerFn ? onlineCheckerFn(userId) : false;
}

export interface SessionRecord {
  id?: string;
  token: string;
  userId: string;
  ip?: string;
  userAgent?: string;
  deviceLabel?: string;
  createdAt?: string;
  lastActiveAt?: string;
  expiresAt: number;
  refreshToken?: string;
  refreshExpiresAt?: number;
}

export function stripHtmlBrackets(value: string): string {
  return String(value || "").replace(/[<>]/g, "");
}

export interface OtpChallengeRecord {
  key: string;
  userId: string;
  email: string;
  purpose: "verify_email" | "change_email" | "reset_password";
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
  flagged?: boolean;
  flaggedReason?: string;
  flaggedAt?: string;
  flaggedBy?: string;
  reactions?: MessageReactionEntry[];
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
  suspended?: boolean;
  suspendedAt?: string;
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
  archivedBy?: string[];
  deletedAtBy?: Record<string, string>;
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
  flagged?: boolean;
  flaggedReason?: string;
  flaggedAt?: string;
  flaggedBy?: string;
  reactions?: MessageReactionEntry[];
  deliveredAt?: string;
  readAt?: string;
  createdAtIso?: string;
  timestamp: string;
}

export interface StoredCommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  authorAvatarUrl?: string;
  resourceType: CommunityResourceType;
  resourceId?: string;
  subject: string;
  title: string;
  summary: string;
  upvotes: string[];
  comments: CommunityComment[];
  flagged?: boolean;
  flaggedReason?: string;
  flaggedAt?: string;
  deletedAt?: string;
  createdAt: string;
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

export function deriveDeviceLabel(userAgent?: string): string {
  const ua = String(userAgent || "").trim();
  if (!ua) return "Unknown Device";
  const lower = ua.toLowerCase();
  const isCapacitor = lower.includes("capacitor") || lower.includes("mindora");
  let os = "Web Browser";
  if (lower.includes("android")) os = isCapacitor ? "Android App" : "Android";
  else if (lower.includes("iphone") || lower.includes("ipad") || lower.includes("ios")) os = isCapacitor ? "iOS App" : "iOS";
  else if (lower.includes("windows")) os = "Windows";
  else if (lower.includes("mac os") || lower.includes("macintosh")) os = "macOS";
  else if (lower.includes("linux")) os = "Linux";

  let browser = "";
  if (lower.includes("edg/")) browser = "Edge";
  else if (lower.includes("chrome/") && !lower.includes("chromium")) browser = "Chrome";
  else if (lower.includes("firefox/")) browser = "Firefox";
  else if (lower.includes("safari/") && !lower.includes("chrome/")) browser = "Safari";
  else if (lower.includes("curl/")) browser = "CLI";

  if (browser && !os.endsWith("App")) {
    return `${browser} · ${os}`;
  }
  return os;
}

export function getSessionPublicId(sess: SessionRecord): string {
  if (sess.id) return sess.id;
  const hash = crypto.createHash("sha256").update(sess.token).digest("hex").slice(0, 12);
  return `sess-${hash}`;
}

export function toSessionSummary(sess: SessionRecord, currentToken: string): UserSessionSummary {
  const fallbackIso = new Date(
    Math.max(0, (sess.expiresAt || Date.now()) - 7 * 24 * 60 * 60 * 1000)
  ).toISOString();
  return {
    id: getSessionPublicId(sess),
    deviceLabel: sess.deviceLabel || deriveDeviceLabel(sess.userAgent),
    userAgent: (sess.userAgent || "Unknown").slice(0, 180),
    ip: sess.ip || "—",
    createdAt: sess.createdAt || fallbackIso,
    lastActiveAt: sess.lastActiveAt || sess.createdAt || fallbackIso,
    expiresAt: sess.expiresAt,
    isCurrent: sess.token === currentToken,
  };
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
  testimonials: TestimonialEntry[];
  newsArticles: NewsArticle[];
  showcaseQaEntries: ShowcaseQaEntry[];
  showcaseSettings: ShowcaseSettings;
  contactMessages: ContactSubmission[];
  newsletterSubscribers: NewsletterSubscriber[];
  downloadedPaperIds: Record<string, string[]>;
  reports: ContentReport[];
  adminActivityFeed: AdminActivityEvent[];
  analyticsEvents: AnalyticsEventRecord[];
  feedbacks: BetaFeedbackItem[];
  mistakes: Array<MistakeEntry & { userId: string }>;
  officialPastPapers: Array<Omit<PastPaper, "isDownloaded">>;
  officialDecks: OfficialFlashcardDeck[];
  officialMockExams: OfficialMockExam[];
  paymentTransactions: PaymentTransaction[];
  quotaConfig: QuotaConfig;
  communityPosts: StoredCommunityPost[];
  aiFeedbacks: AiFeedbackRecord[];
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
  testimonials: [],
  newsArticles: [],
  showcaseQaEntries: structuredClone(DEFAULT_SHOWCASE_QA_ENTRIES),
  showcaseSettings: {
    siteTitleFr: "MINDORA — Tuteur IA & Révisions GCE / Bac",
    siteTitleEn: "MINDORA — AI Tutor & GCE / Bac Prep",
    siteDescriptionFr: "L'application mobile de révision bilingue avec Tuteur IA, flashcards SM-2, examens blancs et annales.",
    siteDescriptionEn: "The bilingual mobile study companion with AI Tutor, SM-2 flashcards, mock exams, and past papers.",
    defaultTheme: "system",
    playStoreUrl: "",
    appStoreUrl: "",
    apkDownloadUrl: "",
    supportEmail: "support@mindora.cm",
    socialLinks: {
      whatsapp: DEFAULT_ABOUT_METADATA.socialLinks.whatsapp || "",
      instagram: DEFAULT_ABOUT_METADATA.socialLinks.instagram || "",
      youtube: DEFAULT_ABOUT_METADATA.socialLinks.youtube || "",
      facebook: DEFAULT_ABOUT_METADATA.socialLinks.facebook || "",
      tiktok: DEFAULT_ABOUT_METADATA.socialLinks.tiktok || "",
      x: "https://x.com/mindora_cm",
    },
    updatedAt: new Date().toISOString().slice(0, 10),
  },
  contactMessages: [],
  newsletterSubscribers: [],
  downloadedPaperIds: {},
  reports: [],
  adminActivityFeed: [],
  analyticsEvents: [],
  feedbacks: [],
  mistakes: [],
  officialPastPapers: structuredClone(OFFICIAL_PAST_PAPERS_CATALOG),
  officialDecks: structuredClone(DEFAULT_OFFICIAL_DECKS),
  officialMockExams: structuredClone(DEFAULT_OFFICIAL_MOCK_EXAMS),
  paymentTransactions: [],
  quotaConfig: structuredClone(DEFAULT_QUOTA_CONFIG),
  communityPosts: [],
  aiFeedbacks: [],
};

function normalizeDb(parsed: Partial<MindoraDatabase>): MindoraDatabase {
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
    } else {
      for (const def of DEFAULT_FAQ_ENTRIES) {
        if (
          (def.category === "GCE" || def.category === "Bac") &&
          !merged.faqEntries.some((f) => f.id === def.id)
        ) {
          merged.faqEntries.push(structuredClone(def));
        }
      }
    }
    if (!merged.aboutMetadata || !merged.aboutMetadata.version) {
      merged.aboutMetadata = structuredClone(DEFAULT_ABOUT_METADATA);
    }
    if (!Array.isArray(merged.reviews)) merged.reviews = [];
    if (!Array.isArray(merged.testimonials)) merged.testimonials = [];
    if (!Array.isArray(merged.newsArticles)) merged.newsArticles = [];
    if (!Array.isArray(merged.showcaseQaEntries) || merged.showcaseQaEntries.length === 0) {
      merged.showcaseQaEntries = structuredClone(DEFAULT_SHOWCASE_QA_ENTRIES);
    }
    if (!merged.showcaseSettings || typeof merged.showcaseSettings !== "object") {
      merged.showcaseSettings = structuredClone(DEFAULT_DB.showcaseSettings);
    }
    if (!Array.isArray(merged.contactMessages)) merged.contactMessages = [];
    if (!Array.isArray(merged.newsletterSubscribers)) merged.newsletterSubscribers = [];
    if (!Array.isArray(merged.deviceTokens)) merged.deviceTokens = [];
    if (!Array.isArray(merged.auditLogs)) merged.auditLogs = [];
    if (!Array.isArray(merged.reports)) merged.reports = [];
    if (!Array.isArray(merged.adminActivityFeed)) merged.adminActivityFeed = [];
    if (!Array.isArray(merged.analyticsEvents)) merged.analyticsEvents = [];
    if (!Array.isArray(merged.feedbacks)) merged.feedbacks = [];
    if (!Array.isArray(merged.mistakes)) merged.mistakes = [];
    if (!Array.isArray(merged.communityPosts)) merged.communityPosts = [];
    if (!Array.isArray(merged.aiFeedbacks)) merged.aiFeedbacks = [];
    if (!Array.isArray(merged.officialPastPapers) || merged.officialPastPapers.length === 0) {
      merged.officialPastPapers = structuredClone(OFFICIAL_PAST_PAPERS_CATALOG);
    }
    if (!Array.isArray(merged.officialDecks) || merged.officialDecks.length === 0) {
      merged.officialDecks = structuredClone(DEFAULT_OFFICIAL_DECKS);
    }
    if (!Array.isArray(merged.officialMockExams) || merged.officialMockExams.length === 0) {
      merged.officialMockExams = structuredClone(DEFAULT_OFFICIAL_MOCK_EXAMS);
    }
    if (!Array.isArray(merged.paymentTransactions)) {
      merged.paymentTransactions = [];
    }
    if (!merged.quotaConfig || !merged.quotaConfig.tiers) {
      merged.quotaConfig = structuredClone(DEFAULT_QUOTA_CONFIG);
    } else {
      merged.quotaConfig = {
        betaFreeMode:
          typeof merged.quotaConfig.betaFreeMode === "boolean"
            ? merged.quotaConfig.betaFreeMode
            : true,
        tiers: {
          Starter: {
            ...DEFAULT_QUOTA_CONFIG.tiers.Starter,
            ...(merged.quotaConfig.tiers.Starter || {}),
          },
          "Scholar Plus": {
            ...DEFAULT_QUOTA_CONFIG.tiers["Scholar Plus"],
            ...(merged.quotaConfig.tiers["Scholar Plus"] || {}),
          },
          "Distinction Pro": {
            ...DEFAULT_QUOTA_CONFIG.tiers["Distinction Pro"],
            ...(merged.quotaConfig.tiers["Distinction Pro"] || {}),
          },
        },
      };
    }
    for (const user of Object.values(merged.users)) {
      if (!user.role) user.role = "student";
      if (!Array.isArray(user.friendIds)) user.friendIds = [];
      if (!Array.isArray(user.favoriteIds)) user.favoriteIds = [];
      if (typeof user.xp !== "number") user.xp = 0;
      if (typeof user.battlesWon !== "number") user.battlesWon = 0;
      if (typeof user.school !== "string") user.school = "";
      if (typeof user.fieldOfStudy !== "string") user.fieldOfStudy = "";
      if (typeof user.publicProfile !== "boolean") user.publicProfile = true;
      if (typeof user.suspended !== "boolean") user.suspended = false;
      if (typeof user.name === "string" && /[<>]/.test(user.name)) {
        user.name = stripHtmlBrackets(user.name);
      }
      if (typeof user.bio === "string" && /[<>]/.test(user.bio)) {
        user.bio = stripHtmlBrackets(user.bio);
      }
      if (typeof user.city === "string" && /[<>]/.test(user.city)) {
        user.city = stripHtmlBrackets(user.city);
      }
      if (typeof user.school === "string" && /[<>]/.test(user.school)) {
        user.school = stripHtmlBrackets(user.school);
      }
      if (typeof user.fieldOfStudy === "string" && /[<>]/.test(user.fieldOfStudy)) {
        user.fieldOfStudy = stripHtmlBrackets(user.fieldOfStudy);
      }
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
}

function readDb(): MindoraDatabase {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    return structuredClone(DEFAULT_DB);
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<MindoraDatabase>;
    return normalizeDb(parsed);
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

export async function hydrateDbFromPostgres(): Promise<void> {
  const pgPayload = await initPgAndLoadState();
  if (!pgPayload) {
    // Brand-new empty PostgreSQL DB: persist initial/local seed state immediately
    if (isPgActive()) {
      await saveSnapshotNowToPg(dbCache);
    }
    return;
  }
  dbCache = normalizeDb(pgPayload as Partial<MindoraDatabase>);
  if (!Array.isArray(dbCache.showcaseQaEntries) || dbCache.showcaseQaEntries.length === 0) {
    dbCache.showcaseQaEntries = structuredClone(DEFAULT_SHOWCASE_QA_ENTRIES);
  }
  saveDbLocalOnly();
}

function saveDbLocalOnly(): void {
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

export function saveDb(): void {
  saveDbLocalOnly();
  schedulePgSave(dbCache);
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

export function isoAddDaysServer(dateIso: string, deltaDays: number): string {
  const d = new Date(`${dateIso.slice(0, 10)}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function computeStreakDays(
  activityDates: string[],
  protectedDates: string[] = []
): number {
  const uniqueSet = new Set([...(activityDates || []), ...(protectedDates || [])]);
  if (uniqueSet.size === 0) return 0;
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

export function computeStreakShieldStatus(user: ServerUser): {
  available: boolean;
  status: "ready" | "active_today" | "used";
  usedAt?: string;
  nextAvailableAt?: string;
  protectedDatesCount: number;
} {
  const today = todayIsoDate();
  const protectedDates = Array.isArray(user.streakProtectedDates)
    ? user.streakProtectedDates
    : [];
  const usedAt = user.streakShieldUsedAt ? user.streakShieldUsedAt.slice(0, 10) : undefined;
  const activeToday = protectedDates.includes(today);

  if (!usedAt) {
    return {
      available: true,
      status: activeToday ? "active_today" : "ready",
      protectedDatesCount: protectedDates.length,
    };
  }

  const nextAvailableAt = isoAddDaysServer(usedAt, 7);
  const available = today >= nextAvailableAt;
  return {
    available,
    status: activeToday ? "active_today" : available ? "ready" : "used",
    usedAt,
    nextAvailableAt: available ? undefined : nextAvailableAt,
    protectedDatesCount: protectedDates.length,
  };
}

export function recordUserActivity(user: ServerUser, dateIso: string = todayIsoDate()): void {
  if (!Array.isArray(user.activityDates)) user.activityDates = [];
  if (!user.activityDates.includes(dateIso)) {
    user.activityDates.push(dateIso);
  }
  user.lastActivityAt = new Date().toISOString();
  user.streakDays = computeStreakDays(user.activityDates, user.streakProtectedDates);
}

export function getUserNotificationPrefs(userId: string): NotificationPrefs {
  const db = getDb();
  return {
    ...DEFAULT_NOTIFICATION_PREFS,
    ...(db.notificationPrefs[userId] || {}),
  };
}

function inferAuditCategory(event: string): AuditLogCategory {
  const e = event.toUpperCase();
  if (e.includes("SESSION")) return "session";
  if (e.includes("GDPR") || e.includes("ACCOUNT_DELETED")) return "rgpd";
  if (e.includes("PAYMENT") || e.includes("SUBSCRIPTION") || e.includes("QUOTA")) return "billing";
  if (
    e.includes("SUSPEND") ||
    e.includes("GROUP") ||
    e.includes("MESSAGE") ||
    e.includes("REPORT") ||
    e.includes("CONTRIBUTION") ||
    e.includes("BATTLE") ||
    e.includes("REVIEW")
  ) {
    return "moderation";
  }
  if (e.startsWith("ADMIN_")) return "admin";
  return "auth";
}

export function appendSecurityAuditLog(entry: Omit<AuditLogEntry, "id" | "timestamp">): void {
  const db = getDb();
  const full: AuditLogEntry = {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    event: entry.event,
    category: entry.category || inferAuditCategory(entry.event),
    actorId: entry.actorId,
    actorEmail: entry.actorEmail,
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    targetType: entry.targetType,
    targetId: entry.targetId,
    targetLabel: entry.targetLabel,
    ip: entry.ip,
    userAgent: entry.userAgent ? entry.userAgent.slice(0, 220) : undefined,
    details: entry.details,
  };
  db.auditLogs.unshift(full);
  if (db.auditLogs.length > 2000) {
    db.auditLogs = db.auditLogs.slice(0, 2000);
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
    createdAt: new Date().toISOString(),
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

  // 5. LEVEL_UP milestone — every 250 XP
  const xpTotal = Number(user.xp || 0);
  const currentLevel = Math.max(1, Math.floor(xpTotal / 250) + 1);
  if (currentLevel >= 2) {
    const n = createUserNotificationAndPush({
      userId,
      type: "ACHIEVEMENT_UNLOCKED",
      category: "ACHIEVEMENT",
      title: `Level ${currentLevel} reached!`,
      titleFr: `Niveau ${currentLevel} atteint !`,
      body: `Awesome progress — you now have ${xpTotal} XP. Keep your momentum going!`,
      bodyFr: `Bravo — vous cumulez maintenant ${xpTotal} XP. Continuez sur cette lancée !`,
      targetRoute: "/achievements",
      dedupeKey: `level:${currentLevel}`,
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

export function currentQuotaPeriodKey(nowMs: number = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 7);
}

export function ensureUserMonthlyUsage(user: ServerUser, nowMs: number = Date.now()): QuotaUsagePeriod {
  const periodKey = currentQuotaPeriodKey(nowMs);
  if (!user.monthlyUsage || user.monthlyUsage.periodKey !== periodKey) {
    user.monthlyUsage = {
      periodKey,
      aiPromptsUsed: 0,
      flashcardGenUsed: 0,
      mockExamAiUsed: 0,
    };
  }
  return user.monthlyUsage;
}

export function getEffectiveSubscriptionInfo(
  user: ServerUser,
  nowMs: number = Date.now()
): {
  tierKey: "Starter" | "Scholar Plus" | "Distinction Pro";
  status: SubscriptionStatusType;
  isExpired: boolean;
} {
  const db = getDb();
  const rawTier = user.subscriptionTier || "Starter";
  const isPaid = rawTier === "Scholar Plus" || rawTier === "Distinction Pro";
  const expiresMs = user.subscriptionExpiresAt ? Date.parse(user.subscriptionExpiresAt) : NaN;
  const isExpired = Boolean(isPaid && Number.isFinite(expiresMs) && expiresMs < nowMs);
  if (isExpired) {
    return { tierKey: "Starter", status: "expired", isExpired: true };
  }
  if (isPaid) {
    return {
      tierKey: rawTier as "Scholar Plus" | "Distinction Pro",
      status: "active",
      isExpired: false,
    };
  }
  return {
    tierKey: "Starter",
    status: db.quotaConfig?.betaFreeMode ? "beta_free" : "active",
    isExpired: false,
  };
}

export function getUserQuotaSummary(user: ServerUser, nowMs: number = Date.now()): QuotaSummary {
  const db = getDb();
  const usage = ensureUserMonthlyUsage(user, nowMs);
  const { tierKey, status } = getEffectiveSubscriptionInfo(user, nowMs);
  const limits = db.quotaConfig?.tiers?.[tierKey] || DEFAULT_QUOTA_CONFIG.tiers.Starter;
  return {
    periodKey: usage.periodKey,
    subscriptionStatus: status,
    aiPromptsUsed: usage.aiPromptsUsed,
    aiPromptsLimit: limits.aiPromptsMonthly,
    flashcardGenUsed: usage.flashcardGenUsed,
    flashcardGenLimit: limits.flashcardGenMonthly,
    mockExamAiUsed: usage.mockExamAiUsed,
    mockExamAiLimit: limits.mockExamAiMonthly,
    credits: user.credits || 0,
    expiresAt: user.subscriptionExpiresAt,
  };
}

export type QuotaFeatureKind = "ai_chat" | "flashcards" | "mock_exam_ai";

export interface QuotaCheckResult {
  allowed: boolean;
  willUseCredit: boolean;
  code?: "QUOTA_EXCEEDED" | "SUBSCRIPTION_EXPIRED";
  error?: string;
  errorFr?: string;
  quotaSummary: QuotaSummary;
}

export function checkQuotaEligibility(
  user: ServerUser,
  kind: QuotaFeatureKind,
  creditCost: number = 1
): QuotaCheckResult {
  const summary = getUserQuotaSummary(user);
  const used =
    kind === "ai_chat"
      ? summary.aiPromptsUsed
      : kind === "flashcards"
        ? summary.flashcardGenUsed
        : summary.mockExamAiUsed;
  const limit =
    kind === "ai_chat"
      ? summary.aiPromptsLimit
      : kind === "flashcards"
        ? summary.flashcardGenLimit
        : summary.mockExamAiLimit;

  if (used < limit) {
    return { allowed: true, willUseCredit: false, quotaSummary: summary };
  }
  if ((user.credits || 0) >= creditCost) {
    return { allowed: true, willUseCredit: true, quotaSummary: summary };
  }
  if (summary.subscriptionStatus === "expired") {
    return {
      allowed: false,
      willUseCredit: false,
      code: "SUBSCRIPTION_EXPIRED",
      error: "Your subscription has expired and your Starter monthly quota is used up. Renew your plan or earn credits by contributing notes.",
      errorFr: "Votre abonnement a expiré et votre quota mensuel Découverte est atteint. Renouvelez votre forfait ou gagnez des crédits via Contribute.",
      quotaSummary: summary,
    };
  }
  const labelEn =
    kind === "ai_chat"
      ? "AI Tutor prompts"
      : kind === "flashcards"
        ? "AI Flashcard generations"
        : "AI Mock Exam generations";
  const labelFr =
    kind === "ai_chat"
      ? "messages Tuteur IA"
      : kind === "flashcards"
        ? "générations de fiches IA"
        : "générations d'examens blancs IA";
  return {
    allowed: false,
    willUseCredit: false,
    code: "QUOTA_EXCEEDED",
    error: `Monthly quota reached for ${labelEn} (${used}/${limit}). Upgrade your plan or contribute a course to earn credits.`,
    errorFr: `Quota mensuel atteint pour les ${labelFr} (${used}/${limit}). Passez à un forfait supérieur ou partagez un cours pour gagner des crédits.`,
    quotaSummary: summary,
  };
}

export function consumeQuotaUsage(
  user: ServerUser,
  kind: QuotaFeatureKind,
  creditCost: number = 1
): QuotaSummary {
  const usage = ensureUserMonthlyUsage(user);
  const summary = getUserQuotaSummary(user);
  const used =
    kind === "ai_chat"
      ? summary.aiPromptsUsed
      : kind === "flashcards"
        ? summary.flashcardGenUsed
        : summary.mockExamAiUsed;
  const limit =
    kind === "ai_chat"
      ? summary.aiPromptsLimit
      : kind === "flashcards"
        ? summary.flashcardGenLimit
        : summary.mockExamAiLimit;

  if (used < limit) {
    if (kind === "ai_chat") usage.aiPromptsUsed += 1;
    else if (kind === "flashcards") usage.flashcardGenUsed += 1;
    else usage.mockExamAiUsed += 1;
  } else if ((user.credits || 0) >= creditCost) {
    user.credits = Math.max(0, (user.credits || 0) - creditCost);
  }
  saveDb();
  return getUserQuotaSummary(user);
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
    monthlyUsage: _mu,
    ...clean
  } = user;
  const { followersCount, followingCount } = countUserFollowers(user.id);
  const quotaSummary = getUserQuotaSummary(user);
  return {
    ...clean,
    name: stripHtmlBrackets(clean.name || ""),
    bio: stripHtmlBrackets(clean.bio || ""),
    city: stripHtmlBrackets(clean.city || ""),
    school: stripHtmlBrackets(user.school || ""),
    fieldOfStudy: stripHtmlBrackets(user.fieldOfStudy || ""),
    publicProfile: typeof user.publicProfile === "boolean" ? user.publicProfile : true,
    followersCount,
    followingCount,
    role: user.role || "student",
    suspended: Boolean(user.suspended),
    suspendedReason: user.suspendedReason,
    lastActivityAt: user.lastActivityAt,
    totpEnabled: Boolean(user.totpEnabled),
    friendIds: Array.isArray(user.friendIds) ? user.friendIds : [],
    favoriteIds: Array.isArray(user.favoriteIds) ? user.favoriteIds : [],
    blockedUserIds: Array.isArray(user.blockedUserIds) ? user.blockedUserIds : [],
    aiConsentGivenAt: user.aiConsentGivenAt || undefined,
    aiConsentProvider: user.aiConsentProvider || undefined,
    xp: user.xp || 0,
    battlesWon: user.battlesWon || 0,
    streakDays: computeStreakDays(user.activityDates, user.streakProtectedDates),
    streakShield: computeStreakShieldStatus(user),
    quotaSummary,
  };
}

export function toFriendScoreSummary(user: ServerUser): FriendScoreSummary {
  const cleanName = stripHtmlBrackets(user.name || "Student");
  return {
    id: user.id,
    name: cleanName,
    initials: getInitials(cleanName),
    avatarUrl: user.avatarUrl || undefined,
    level: user.level || "",
    educationSystem: user.educationSystem || "",
    streakDays: computeStreakDays(user.activityDates),
    xp: user.xp || 0,
    battlesWon: user.battlesWon || 0,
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
    name: stripHtmlBrackets(user.name),
    initials: getInitials(stripHtmlBrackets(user.name)),
    avatarUrl: user.avatarUrl,
    bio: stripHtmlBrackets(user.bio || ""),
    level: user.level || "",
    school: stripHtmlBrackets(user.school || ""),
    educationSystem: user.educationSystem || "",
    country: user.country || "",
    followersCount,
    isFriend: viewerFriendIds.includes(user.id),
    isFollowing,
    isOnline: isUserOnlineNow(user.id),
    lastSeenAt: user.lastSeenAt || user.lastActivityAt,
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

  const cleanName = stripHtmlBrackets(target.name);
  const profile: PublicUserProfile = {
    id: target.id,
    name: cleanName,
    initials: getInitials(cleanName),
    avatarUrl: target.avatarUrl,
    coverUrl: target.coverUrl,
    bio: isPublic || isOwner ? stripHtmlBrackets(target.bio || "") : "",
    city: isPublic || isOwner ? stripHtmlBrackets(target.city || "") : "",
    country: target.country || "",
    school: isPublic || isOwner ? stripHtmlBrackets(target.school || "") : "",
    fieldOfStudy: isPublic || isOwner ? stripHtmlBrackets(target.fieldOfStudy || "") : "",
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
    flagged: Boolean(m.flagged),
    flaggedReason: m.flaggedReason,
    flaggedAt: m.flaggedAt,
    reactions: Array.isArray(m.reactions) ? m.reactions : [],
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
          name: stripHtmlBrackets(u.name),
          initials: getInitials(u.name),
          avatarUrl: u.avatarUrl,
          role: mRec?.role || (uid === group.createdBy ? "owner" : "member"),
          joinedAt: mRec?.joinedAt || group.createdAt,
          lastReadAt: mRec?.lastReadAt,
          isOnline: isUserOnlineNow(uid),
          lastSeenAt: u.lastSeenAt || u.lastActivityAt,
          notificationPref: mRec?.notificationPref || "all",
        } as GroupMemberSummary;
      })
      .filter((x): x is GroupMemberSummary => Boolean(x));
  }

  const viewerBlocked = new Set(Array.isArray(viewer?.blockedUserIds) ? viewer.blockedUserIds : []);
  const visibleMessages = (group.messages || []).filter((m) => !viewerBlocked.has(m.senderId));
  const unreadCount = joined
    ? visibleMessages.filter(
        (m) =>
          !m.deletedAt &&
          m.senderId !== viewerId &&
          !(Array.isArray(m.readBy) && m.readBy.includes(viewerId))
      ).length
    : 0;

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
    unreadCount,
    joined,
    myRole: myMember?.role,
    myNotificationPref: myMember?.notificationPref || "all",
    members,
    bannedUserIds: canModerate ? group.bannedUserIds || [] : undefined,
    suspended: Boolean(group.suspended),
    suspendedAt: group.suspendedAt,
    messages: visibleMessages.map((m) => toGroupMessageDto(m, viewerId)),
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
    flagged: Boolean(m.flagged),
    flaggedReason: m.flaggedReason,
    flaggedAt: m.flaggedAt,
    reactions: Array.isArray(m.reactions) ? m.reactions : [],
    deliveredAt: m.deliveredAt,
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
  if (Array.isArray(viewer.blockedUserIds) && viewer.blockedUserIds.includes(peerId)) {
    return null;
  }
  const peerUser = db.users[peerId];
  if (!peerUser) return null;

  const deletedCutoff = conv.deletedAtBy?.[viewerId];
  const allMsgs = db.directMessages.filter((m) => m.conversationId === conv.id);
  const msgs = deletedCutoff
    ? allMsgs.filter((m) => (m.createdAtIso || "") > deletedCutoff)
    : allMsgs;

  if (deletedCutoff && msgs.length === 0) {
    return null;
  }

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
    archived: Boolean(conv.archivedBy?.includes(viewerId)),
  };
}

export function toCommunityPostDto(
  post: StoredCommunityPost,
  viewerId: string
): CommunityPost {
  const db = getDb();
  const author = db.users[post.authorId];
  const upvotes = Array.isArray(post.upvotes) ? post.upvotes : [];
  return {
    id: post.id,
    authorId: post.authorId,
    authorName: author ? stripHtmlBrackets(author.name) : post.authorName,
    authorInitials: author ? getInitials(author.name) : post.authorInitials,
    authorAvatarUrl: author?.avatarUrl || post.authorAvatarUrl,
    resourceType: post.resourceType,
    resourceId: post.resourceId,
    subject: post.subject,
    title: post.title,
    summary: post.summary,
    upvotesCount: upvotes.length,
    hasUpvoted: upvotes.includes(viewerId),
    comments: Array.isArray(post.comments) ? post.comments : [],
    flagged: Boolean(post.flagged),
    createdAt: post.createdAt,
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
    questionCount: battle.questions.length,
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
      recordAnalyticsEvent({
        event: "achievement_unlocked",
        userId,
        userName: user.name,
        source: "server",
        properties: {
          achievementId: item.id,
          xpReward: item.xpReward,
        },
      });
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

export function createSessionForUser(
  userId: string,
  meta?: { ip?: string; userAgent?: string }
): SessionRecord {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("hex");
  const refreshToken = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const cleanUa = meta?.userAgent ? String(meta.userAgent).slice(0, 220) : undefined;
  const session: SessionRecord = {
    id: `sess-${crypto.randomUUID().slice(0, 12)}`,
    token,
    userId,
    ip: meta?.ip,
    userAgent: cleanUa,
    deviceLabel: deriveDeviceLabel(cleanUa),
    createdAt: nowIso,
    lastActiveAt: nowIso,
    expiresAt: now + 7 * 24 * 60 * 60 * 1000,
    refreshToken,
    refreshExpiresAt: now + 30 * 24 * 60 * 60 * 1000,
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

let adminActivityListener: ((evt: AdminActivityEvent) => void) | null = null;

export function registerAdminActivityListener(fn: (evt: AdminActivityEvent) => void): void {
  adminActivityListener = fn;
}

export function pushAdminActivityEvent(
  evt: Omit<AdminActivityEvent, "id" | "createdAt">
): AdminActivityEvent {
  const db = getDb();
  const full: AdminActivityEvent = {
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
    ...evt,
    actorName: stripHtmlBrackets(evt.actorName),
  };
  db.adminActivityFeed.unshift(full);
  if (db.adminActivityFeed.length > 500) {
    db.adminActivityFeed = db.adminActivityFeed.slice(0, 500);
  }
  if (adminActivityListener) {
    try {
      adminActivityListener(full);
    } catch {
      // Non-fatal WS listener error
    }
  }
  return full;
}

export function buildAdminUserSummary(user: ServerUser): AdminUserSummary {
  const db = getDb();
  const groupsCount = db.studyGroups.filter(
    (g) => !g.deletedAt && g.memberIds.includes(user.id)
  ).length;
  const documentsCount = db.documents.filter((d) => d.userId === user.id).length;
  return {
    id: user.id,
    name: stripHtmlBrackets(user.name),
    email: user.email,
    initials: getInitials(stripHtmlBrackets(user.name)),
    avatarUrl: user.avatarUrl,
    role: user.role || "student",
    level: user.level || "",
    educationSystem: user.educationSystem || "",
    country: user.country || "",
    city: stripHtmlBrackets(user.city || ""),
    school: stripHtmlBrackets(user.school || ""),
    planId: user.subscriptionTier || "Starter",
    credits: user.credits || 0,
    xp: user.xp || 0,
    streakDays: computeStreakDays(user.activityDates),
    suspended: Boolean(user.suspended),
    suspendedReason: user.suspendedReason,
    groupsCount,
    documentsCount,
    aiMessagesCount: user.aiMessageCount || 0,
    createdAt: user.createdAt,
    lastActivityAt: user.lastActivityAt,
  };
}

export function computeAdminOverview(): AdminOverviewPayload {
  const db = getDb();
  const users = Object.values(db.users);
  const nowMs = Date.now();
  const today = todayIsoDate();
  const dayAgoMs = nowMs - 24 * 60 * 60 * 1000;

  const activeUsers24h = users.filter((u) => {
    const lastMs = u.lastActivityAt ? Date.parse(u.lastActivityAt) : NaN;
    if (Number.isFinite(lastMs) && lastMs >= dayAgoMs) return true;
    return (u.activityDates || []).includes(today);
  }).length;

  const aiMessagesToday = db.adminActivityFeed.filter(
    (e) => e.type === "ai_message" && e.createdAt.slice(0, 10) === today
  ).length;

  const groupsActiveCount = db.studyGroups.filter((g) => !g.deletedAt && !g.suspended).length;
  const pendingReportsCount = db.reports.filter((r) => r.status === "pending").length;
  const pendingDocsCount = db.documents.filter((d) => d.status === "PENDING").length;

  const aiEventsToday = db.adminActivityFeed.filter(
    (e) =>
      (e.type === "ai_message" || e.type === "quiz_generated") &&
      e.createdAt.slice(0, 10) === today
  ).length;
  const creditsConsumedToday = aiEventsToday;

  const dailyActiveUsers7d: Array<{ date: string; label: string; count: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(nowMs - i * 24 * 60 * 60 * 1000);
    const iso = d.toISOString().slice(0, 10);
    const label = iso.slice(5);
    const count = users.filter((u) => (u.activityDates || []).includes(iso)).length;
    dailyActiveUsers7d.push({ date: iso, label, count });
  }

  return {
    activeUsers24h,
    totalUsers: users.length,
    aiMessagesToday,
    groupsActiveCount,
    pendingReportsCount,
    pendingDocsCount,
    creditsConsumedToday,
    dailyActiveUsers7d,
    recentActivity: db.adminActivityFeed.slice(0, 15),
  };
}

export function computeAdminMetrics(): AdminMetricsPayload {
  const db = getDb();
  const users = Object.values(db.users);
  const total = Math.max(1, users.length);
  const nowMs = Date.now();
  const today = todayIsoDate();

  const dateSetForDays = (days: number): Set<string> => {
    const s = new Set<string>();
    for (let i = 0; i < days; i++) {
      s.add(new Date(nowMs - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
    }
    return s;
  };
  const d7 = dateSetForDays(7);
  const d30 = dateSetForDays(30);

  const dau = users.filter((u) => (u.activityDates || []).includes(today)).length;
  const wau = users.filter((u) => (u.activityDates || []).some((dt) => d7.has(dt))).length;
  const mau = users.filter((u) => (u.activityDates || []).some((dt) => d30.has(dt))).length;

  const retJ1Users = users.filter((u) => (u.activityDates || []).length >= 2).length;
  const retJ7Users = users.filter((u) => (u.activityDates || []).length >= 4).length;
  const retJ30Users = users.filter((u) => (u.activityDates || []).length >= 10).length;

  const verifiedCount = users.filter((u) => u.emailVerified).length;
  const onboardedCount = users.filter((u) => u.onboardingCompleted).length;
  const firstSessionOrExamCount = users.filter(
    (u) =>
      db.studyPlans.some((p) => p.userId === u.id && p.completedSessions > 0) ||
      db.mockExams.some((e) => e.userId === u.id && e.status === ExamStatus.SUBMITTED) ||
      (u.aiMessageCount || 0) > 0
  ).length;

  const paidSubscribersCount = users.filter(
    (u) => u.subscriptionTier && u.subscriptionTier !== "Starter"
  ).length;
  const suspendedOrDeletedCount = users.filter((u) => Boolean(u.suspended)).length;

  const subjectCounts = new Map<string, number>();
  for (const u of users) {
    for (const sub of u.subjects || []) {
      subjectCounts.set(sub, (subjectCounts.get(sub) || 0) + 1);
    }
  }
  const topSubjects = Array.from(subjectCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([subject, count]) => ({ subject, count }));

  return {
    dau,
    wau,
    mau,
    retentionJ1Percent: Math.round((retJ1Users / total) * 100),
    retentionJ7Percent: Math.round((retJ7Users / total) * 100),
    retentionJ30Percent: Math.round((retJ30Users / total) * 100),
    onboardingFunnel: [
      {
        step: "Accounts Registered",
        stepFr: "Comptes inscrits",
        count: users.length,
        percent: 100,
      },
      {
        step: "Email Verified",
        stepFr: "Email vérifié",
        count: verifiedCount,
        percent: Math.round((verifiedCount / total) * 100),
      },
      {
        step: "Onboarding Completed",
        stepFr: "Onboarding terminé",
        count: onboardedCount,
        percent: Math.round((onboardedCount / total) * 100),
      },
      {
        step: "First Active Study Action",
        stepFr: "1ère action d'étude",
        count: firstSessionOrExamCount,
        percent: Math.round((firstSessionOrExamCount / total) * 100),
      },
    ],
    paidSubscribersCount,
    freeToPaidPercent: Math.round((paidSubscribersCount / total) * 100),
    suspendedOrDeletedCount,
    churnPercent: Math.round((suspendedOrDeletedCount / total) * 100),
    topSubjects,
  };
}

export function buildAdminGroupsSummary(): AdminGroupSummary[] {
  const db = getDb();
  return db.studyGroups
    .filter((g) => !g.deletedAt)
    .map((g) => {
      const msgs = g.messages || [];
      const flaggedCount = msgs.filter((m) => Boolean(m.flagged) && !m.deletedAt).length;
      const lastMsg = msgs[msgs.length - 1];
      return {
        id: g.id,
        name: g.name,
        subject: g.subject,
        level: g.level,
        visibility: g.visibility || "public",
        isOfficial: Boolean(g.isOfficial),
        memberCount: g.memberIds.length,
        messageCount: msgs.length,
        flaggedCount,
        suspended: Boolean(g.suspended),
        suspendedAt: g.suspendedAt,
        createdByName: g.createdByName || db.users[g.createdBy]?.name || "MINDORA",
        createdAt: g.createdAt,
        lastMessageAt: lastMsg?.timestamp || g.createdAt,
      };
    });
}

export function collectAdminMessages(userIdFilter?: string): AdminMessageRecord[] {
  const db = getDb();
  const out: AdminMessageRecord[] = [];
  for (const grp of db.studyGroups) {
    if (grp.deletedAt) continue;
    for (const m of grp.messages || []) {
      if (userIdFilter && m.senderId !== userIdFilter) continue;
      out.push({
        id: m.id,
        kind: "group",
        containerId: grp.id,
        containerName: grp.name,
        senderId: m.senderId,
        senderName: stripHtmlBrackets(m.senderName),
        content: m.deletedAt ? "[deleted]" : m.content,
        messageType: m.messageType || "text",
        flagged: Boolean(m.flagged),
        flaggedReason: m.flaggedReason,
        flaggedAt: m.flaggedAt,
        deletedAt: m.deletedAt,
        timestamp: m.timestamp,
      });
    }
  }
  for (const m of db.directMessages) {
    if (userIdFilter && m.senderId !== userIdFilter) continue;
    const conv = db.directConversations.find((c) => c.id === m.conversationId);
    const peerNames = conv
      ? conv.participantIds
          .map((pid) => stripHtmlBrackets(db.users[pid]?.name || pid))
          .join(" ↔ ")
      : m.conversationId;
    out.push({
      id: m.id,
      kind: "dm",
      containerId: m.conversationId,
      containerName: peerNames,
      senderId: m.senderId,
      senderName: stripHtmlBrackets(m.senderName),
      content: m.deletedAt ? "[deleted]" : m.content,
      messageType: m.messageType || "text",
      flagged: Boolean(m.flagged),
      flaggedReason: m.flaggedReason,
      flaggedAt: m.flaggedAt,
      deletedAt: m.deletedAt,
      timestamp: m.timestamp,
    });
  }
  return out.reverse();
}

export function buildAdminUserActivity(targetId: string): AdminUserActivityPayload | null {
  const db = getDb();
  const user = db.users[targetId];
  if (!user) return null;
  const groups = db.studyGroups
    .filter((g) => !g.deletedAt && g.memberIds.includes(targetId))
    .map((g) => ({
      id: g.id,
      name: g.name,
      subject: g.subject,
      role: g.members?.[targetId]?.role || ("member" as GroupRole),
      suspended: Boolean(g.suspended),
    }));
  const messages = collectAdminMessages(targetId).slice(0, 100);
  const documents = db.documents
    .filter((d) => d.userId === targetId)
    .map(({ userId: _u, ...dto }) => dto);
  const activities = db.adminActivityFeed
    .filter((a) => a.actorId === targetId || a.targetId === targetId)
    .slice(0, 60);

  return {
    user: buildAdminUserSummary(user),
    bio: stripHtmlBrackets(user.bio || ""),
    fieldOfStudy: stripHtmlBrackets(user.fieldOfStudy || ""),
    activities,
    groups,
    messages,
    documents,
  };
}

const ANALYTICS_EVENT_SET = new Set<string>(ANALYTICS_EVENT_NAMES);

export function isValidAnalyticsEventName(name: unknown): name is AnalyticsEventName {
  return typeof name === "string" && ANALYTICS_EVENT_SET.has(name);
}

export function sanitizeAnalyticsProperties(
  raw: unknown
): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const cleanKey = stripHtmlBrackets(String(k)).slice(0, 64);
    if (!cleanKey) continue;
    if (typeof v === "string") {
      out[cleanKey] = stripHtmlBrackets(v).slice(0, 240);
    } else if (typeof v === "number" && Number.isFinite(v)) {
      out[cleanKey] = v;
    } else if (typeof v === "boolean") {
      out[cleanKey] = v;
    }
  }
  return out;
}

export function recordAnalyticsEvent(params: {
  event: AnalyticsEventName;
  userId?: string | null;
  userName?: string;
  anonymousId?: string;
  sessionId?: string;
  source?: "client" | "server";
  properties?: Record<string, unknown>;
}): AnalyticsEventRecord {
  const db = getDb();
  const entry: AnalyticsEventRecord = {
    id: `evt-${crypto.randomUUID().slice(0, 10)}`,
    event: params.event,
    userId: params.userId || null,
    userName: params.userName ? stripHtmlBrackets(params.userName).slice(0, 80) : undefined,
    anonymousId: params.anonymousId ? String(params.anonymousId).slice(0, 64) : undefined,
    sessionId: params.sessionId ? String(params.sessionId).slice(0, 64) : undefined,
    source: params.source || "client",
    properties: sanitizeAnalyticsProperties(params.properties),
    timestamp: new Date().toISOString(),
  };
  db.analyticsEvents.unshift(entry);
  if (db.analyticsEvents.length > 10000) {
    db.analyticsEvents = db.analyticsEvents.slice(0, 10000);
  }
  if (params.userId && db.users[params.userId]) {
    db.users[params.userId].lastActivityAt = entry.timestamp;
    recordUserActivity(db.users[params.userId], entry.timestamp.slice(0, 10));
  }
  return entry;
}

export function parseAnalyticsPeriod(raw: unknown): AnalyticsPeriod {
  if (raw === "7d" || raw === "30d" || raw === "90d") return raw;
  return "7d";
}

function periodToDays(period: AnalyticsPeriod): number {
  if (period === "90d") return 90;
  if (period === "30d") return 30;
  return 7;
}

function isUserActiveSince(user: ServerUser, cutoffMs: number, dateSet: Set<string>): boolean {
  const lastMs = user.lastActivityAt ? Date.parse(user.lastActivityAt) : NaN;
  if (Number.isFinite(lastMs) && lastMs >= cutoffMs) return true;
  return (user.activityDates || []).some((d) => dateSet.has(d));
}

function buildDateSet(days: number, nowMs = Date.now()): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < days; i++) {
    set.add(new Date(nowMs - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  }
  return set;
}

const PLAN_PRICES_XAF: Record<string, number> = {
  Starter: 0,
  Pro: 2500,
  Premium: 5000,
  Plus: 2500,
};

export function computeAdminAnalyticsOverview(period: AnalyticsPeriod = "7d"): AdminAnalyticsOverview {
  const db = getDb();
  const users = Object.values(db.users);
  const nowMs = Date.now();

  const d1 = buildDateSet(1, nowMs);
  const d7 = buildDateSet(7, nowMs);
  const d30 = buildDateSet(30, nowMs);

  const countNewSince = (ms: number) =>
    users.filter((u) => {
      const created = u.createdAt ? Date.parse(u.createdAt) : NaN;
      return Number.isFinite(created) && created >= nowMs - ms;
    }).length;

  const recentEventUsersSince = (ms: number): Set<string> => {
    const out = new Set<string>();
    const cutoff = nowMs - ms;
    for (const ev of db.analyticsEvents) {
      const ts = Date.parse(ev.timestamp);
      if (Number.isFinite(ts) && ts >= cutoff && ev.userId) {
        out.add(ev.userId);
      }
    }
    return out;
  };

  const active5m = new Set<string>(recentEventUsersSince(5 * 60 * 1000));
  const active1h = new Set<string>(recentEventUsersSince(60 * 60 * 1000));
  for (const u of users) {
    const lastMs = u.lastActivityAt ? Date.parse(u.lastActivityAt) : NaN;
    if (Number.isFinite(lastMs)) {
      if (lastMs >= nowMs - 5 * 60 * 1000) active5m.add(u.id);
      if (lastMs >= nowMs - 60 * 60 * 1000) active1h.add(u.id);
    }
  }

  const dau = users.filter((u) => isUserActiveSince(u, nowMs - 24 * 60 * 60 * 1000, d1)).length;
  const wau = users.filter((u) => isUserActiveSince(u, nowMs - 7 * 24 * 60 * 60 * 1000, d7)).length;
  const mau = users.filter((u) => isUserActiveSince(u, nowMs - 30 * 24 * 60 * 60 * 1000, d30)).length;

  const activeSessions = Object.values(db.sessions).filter((s) => s.expiresAt > nowMs).length;

  const total = Math.max(1, users.length);
  const retJ7Users = users.filter((u) => (u.activityDates || []).length >= 4).length;
  const retentionJ7Percent = Math.round((retJ7Users / total) * 100);

  const funnel = computeAdminAnalyticsFunnel(period);
  const paidUsers = users.filter((u) => u.subscriptionTier && u.subscriptionTier !== "Starter");
  const txRevenue = (db.paymentTransactions || [])
    .filter((t) => t.status === "succeeded")
    .reduce((acc, t) => acc + (t.amountXaf || 0), 0);
  const totalXaf =
    txRevenue > 0
      ? txRevenue
      : paidUsers.reduce((acc, u) => acc + (PLAN_PRICES_XAF[u.subscriptionTier] || 0), 0);
  const paymentsConfigured = Boolean(
    process.env.FLUTTERWAVE_SECRET_KEY || paidUsers.length > 0 || (db.paymentTransactions || []).length > 0
  );

  const days = periodToDays(period);
  const stepDays = days === 90 ? 6 : days === 30 ? 2 : 1;
  const activeSeries: Array<{ date: string; label: string; count: number }> = [];
  for (let i = days - 1; i >= 0; i -= stepDays) {
    const bucketDates = new Set<string>();
    for (let k = 0; k < stepDays && i - k >= 0; k++) {
      bucketDates.add(new Date(nowMs - (i - k) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
    }
    const anchorIso = new Date(nowMs - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const count = users.filter((u) => (u.activityDates || []).some((dt) => bucketDates.has(dt))).length;
    activeSeries.push({
      date: anchorIso,
      label: anchorIso.slice(5),
      count,
    });
  }

  return {
    period,
    totalUsers: users.length,
    newUsers: {
      h24: countNewSince(24 * 60 * 60 * 1000),
      d7: countNewSince(7 * 24 * 60 * 60 * 1000),
      d30: countNewSince(30 * 24 * 60 * 60 * 1000),
    },
    activeUsers: {
      m5: active5m.size,
      h1: active1h.size,
      h24: dau,
      d7: wau,
      d30: mau,
    },
    dau,
    wau,
    mau,
    activeSessions,
    retentionJ7Percent,
    funnelConversionPercent: funnel.overallConversionPercent,
    revenue: {
      configured: paymentsConfigured,
      totalXaf,
      paidSubscribersCount: paidUsers.length,
      freeToPaidPercent: Math.round((paidUsers.length / total) * 100),
    },
    activeSeries,
  };
}

export function computeAdminAnalyticsRetention(
  period: AnalyticsPeriod = "30d"
): AdminAnalyticsRetention {
  const db = getDb();
  const users = Object.values(db.users);
  const total = Math.max(1, users.length);

  const dayDiff = (aIso: string, bIso: string): number => {
    const a = Date.parse(aIso.slice(0, 10));
    const b = Date.parse(bIso.slice(0, 10));
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
    return Math.floor((b - a) / (24 * 60 * 60 * 1000));
  };

  const hasDayAfter = (u: ServerUser, minDays: number): boolean => {
    const base = (u.createdAt || u.activityDates?.[0] || todayIsoDate()).slice(0, 10);
    const dates = u.activityDates || [];
    if (dates.some((dt) => dayDiff(base, dt) >= minDays)) return true;
    return dates.length >= (minDays >= 30 ? 10 : minDays >= 14 ? 6 : minDays >= 7 ? 4 : 2);
  };

  const weekKey = (iso: string): string => {
    const ms = Date.parse(iso);
    const d = Number.isFinite(ms) ? new Date(ms) : new Date();
    const day = d.getUTCDay();
    const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), diff));
    return monday.toISOString().slice(0, 10);
  };

  const cohortMap = new Map<string, ServerUser[]>();
  const cutoffMs = Date.now() - periodToDays(period) * 24 * 60 * 60 * 1000;
  for (const u of users) {
    const createdMs = u.createdAt ? Date.parse(u.createdAt) : Date.now();
    if (period !== "90d" && Number.isFinite(createdMs) && createdMs < cutoffMs && users.length > 3) {
      // Keep older users inside earliest bucket only if filtering yields 0
    }
    const wk = weekKey(u.createdAt || todayIsoDate());
    const arr = cohortMap.get(wk) || [];
    arr.push(u);
    cohortMap.set(wk, arr);
  }

  const cohorts = Array.from(cohortMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-6)
    .map(([wk, list]) => {
      const sz = Math.max(1, list.length);
      return {
        weekLabel: `S ${wk.slice(5)}`,
        size: list.length,
        j1Percent: Math.round((list.filter((u) => hasDayAfter(u, 1)).length / sz) * 100),
        j7Percent: Math.round((list.filter((u) => hasDayAfter(u, 7)).length / sz) * 100),
        j14Percent: Math.round((list.filter((u) => hasDayAfter(u, 14)).length / sz) * 100),
        j30Percent: Math.round((list.filter((u) => hasDayAfter(u, 30)).length / sz) * 100),
      };
    });

  return {
    period,
    summary: {
      j1Percent: Math.round((users.filter((u) => hasDayAfter(u, 1)).length / total) * 100),
      j7Percent: Math.round((users.filter((u) => hasDayAfter(u, 7)).length / total) * 100),
      j30Percent: Math.round((users.filter((u) => hasDayAfter(u, 30)).length / total) * 100),
    },
    cohorts,
  };
}

export function computeAdminAnalyticsFunnel(
  period: AnalyticsPeriod = "7d"
): AdminAnalyticsFunnel {
  const db = getDb();
  const users = Object.values(db.users);
  const cutoffMs = Date.now() - periodToDays(period) * 24 * 60 * 60 * 1000;
  const scopedUsers = users.filter((u) => {
    const ms = u.createdAt ? Date.parse(u.createdAt) : Date.now();
    return Number.isFinite(ms) ? ms >= cutoffMs : true;
  });
  const baseUsers = scopedUsers.length > 0 ? scopedUsers : users;

  const signupCount = baseUsers.length;
  const onboardingUsers = baseUsers.filter((u) => u.onboardingCompleted);
  const chatUsers = onboardingUsers.filter(
    (u) =>
      (u.aiMessageCount || 0) > 0 ||
      db.conversations.some((c) => c.userId === u.id && c.messages.length > 0) ||
      db.analyticsEvents.some((e) => e.userId === u.id && (e.event === "ai_chat_started" || e.event === "ai_chat_completed"))
  );
  const mockExamUsers = chatUsers.filter(
    (u) =>
      db.mockExams.some((ex) => ex.userId === u.id && ex.status === ExamStatus.SUBMITTED) ||
      db.analyticsEvents.some((e) => e.userId === u.id && e.event === "mock_exam_completed")
  );

  const rawSteps: Array<{
    key: "signup" | "onboarding" | "first_chat" | "first_mock_exam";
    label: string;
    labelFr: string;
    count: number;
  }> = [
    { key: "signup", label: "Signup", labelFr: "Inscription", count: signupCount },
    { key: "onboarding", label: "Onboarding", labelFr: "Onboarding", count: onboardingUsers.length },
    { key: "first_chat", label: "First AI Chat", labelFr: "1er Chat IA", count: chatUsers.length },
    { key: "first_mock_exam", label: "First Mock Exam", labelFr: "1er Examen Blanc", count: mockExamUsers.length },
  ];

  const baseCount = Math.max(1, signupCount);
  const steps = rawSteps.map((st, idx) => {
    const prevCount = idx === 0 ? baseCount : Math.max(1, rawSteps[idx - 1].count);
    return {
      ...st,
      conversionFromStartPercent: signupCount === 0 ? 0 : Math.round((st.count / baseCount) * 100),
      stepConversionPercent:
        idx === 0 ? (signupCount > 0 ? 100 : 0) : rawSteps[idx - 1].count === 0 ? 0 : Math.round((st.count / prevCount) * 100),
    };
  });

  return {
    period,
    steps,
    overallConversionPercent: steps[steps.length - 1]?.conversionFromStartPercent || 0,
  };
}

export function computeAdminAnalyticsEngagement(
  period: AnalyticsPeriod = "7d"
): AdminAnalyticsEngagement {
  const db = getDb();
  const users = Object.values(db.users);
  const cutoffMs = Date.now() - periodToDays(period) * 24 * 60 * 60 * 1000;

  const periodEvents = db.analyticsEvents.filter((e) => {
    const ts = Date.parse(e.timestamp);
    return Number.isFinite(ts) && ts >= cutoffMs;
  });

  // Compute average session duration from completed study sessions + tracked analytics session spans
  const studyDurations: number[] = [];
  let completedStudySessions = 0;
  for (const plan of db.studyPlans) {
    for (const s of plan.sessions || []) {
      if (s.status === SessionStatus.COMPLETED) {
        completedStudySessions++;
        if (s.durationMinutes > 0) studyDurations.push(s.durationMinutes);
      }
    }
  }

  const sessionWindows = new Map<string, { min: number; max: number }>();
  for (const ev of periodEvents) {
    if (!ev.sessionId) continue;
    const ts = Date.parse(ev.timestamp);
    if (!Number.isFinite(ts)) continue;
    const existing = sessionWindows.get(ev.sessionId);
    if (!existing) {
      sessionWindows.set(ev.sessionId, { min: ts, max: ts });
    } else {
      existing.min = Math.min(existing.min, ts);
      existing.max = Math.max(existing.max, ts);
    }
  }
  for (const win of sessionWindows.values()) {
    const mins = Math.round((win.max - win.min) / 60000);
    if (mins >= 1 && mins <= 180) studyDurations.push(mins);
  }

  const avgSessionMinutes =
    studyDurations.length > 0
      ? Math.round((studyDurations.reduce((a, b) => a + b, 0) / studyDurations.length) * 10) / 10
      : 0;

  const totalSessionsCount =
    completedStudySessions +
    sessionWindows.size +
    db.mockExams.filter((e) => e.status === ExamStatus.SUBMITTED).length;
  const avgSessionsPerUser =
    users.length > 0 ? Math.round((totalSessionsCount / users.length) * 10) / 10 : 0;

  const aiCount =
    users.reduce((acc, u) => acc + (u.aiMessageCount || 0), 0) +
    periodEvents.filter((e) => e.event === "ai_chat_started" || e.event === "ai_chat_completed").length;
  const mockCount =
    db.mockExams.filter((e) => e.status === ExamStatus.SUBMITTED).length +
    periodEvents.filter((e) => e.event === "mock_exam_completed").length;
  const flashcardCount =
    db.decks.reduce((acc, d) => acc + d.cards.filter((c) => c.repetitions > 0).length, 0) +
    periodEvents.filter((e) => e.event === "flashcard_reviewed").length;
  const papersCount =
    Object.values(db.downloadedPaperIds).reduce((acc, ids) => acc + ids.length, 0) +
    periodEvents.filter((e) => e.event === "past_paper_viewed" || e.event === "past_paper_downloaded").length;
  const socialCount =
    db.studyGroups.reduce((acc, g) => acc + (g.messages?.length || 0), 0) +
    db.directMessages.length +
    db.battles.length;

  const rawFeatures = [
    { feature: "AI Tutor", featureFr: "Tuteur IA", count: aiCount },
    { feature: "Mock Exams", featureFr: "Examens blancs", count: mockCount },
    { feature: "Flashcards SM-2", featureFr: "Flashcards SM-2", count: flashcardCount },
    { feature: "Past Papers", featureFr: "Annales", count: papersCount },
    { feature: "Groups & Duels", featureFr: "Groupes & Duels", count: socialCount },
  ].sort((a, b) => b.count - a.count);

  const featureTotal = Math.max(1, rawFeatures.reduce((acc, f) => acc + f.count, 0));

  return {
    period,
    avgSessionMinutes,
    avgSessionsPerUser,
    totalEvents: periodEvents.length,
    topFeatures: rawFeatures.map((f) => ({
      ...f,
      percent: f.count === 0 ? 0 : Math.round((f.count / featureTotal) * 100),
    })),
  };
}

function csvCell(val: unknown): string {
  const s = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function anonymizeId(id: string | null | undefined): string {
  if (!id) return "anon";
  return `usr_${crypto.createHash("sha256").update(id).digest("hex").slice(0, 12)}`;
}

export function buildAdminAnalyticsCsv(
  kind: "events" | "users",
  period: AnalyticsPeriod = "30d"
): string {
  const db = getDb();
  const cutoffMs = Date.now() - periodToDays(period) * 24 * 60 * 60 * 1000;

  if (kind === "users") {
    const header = [
      "user_hash",
      "role",
      "education_system",
      "level",
      "country",
      "plan",
      "onboarding_completed",
      "ai_messages",
      "xp",
      "streak_days",
      "created_at",
    ].join(",");
    const rows = Object.values(db.users).map((u) =>
      [
        csvCell(anonymizeId(u.id)),
        csvCell(u.role),
        csvCell(u.educationSystem),
        csvCell(u.level),
        csvCell(u.country),
        csvCell(u.subscriptionTier),
        csvCell(Boolean(u.onboardingCompleted)),
        csvCell(u.aiMessageCount || 0),
        csvCell(u.xp || 0),
        csvCell(computeStreakDays(u.activityDates)),
        csvCell(u.createdAt || ""),
      ].join(",")
    );
    return [header, ...rows].join("\n");
  }

  const header = ["event_id", "event", "user_hash", "session_id", "source", "timestamp", "properties"].join(",");
  const rows = db.analyticsEvents
    .filter((e) => {
      const ts = Date.parse(e.timestamp);
      return Number.isFinite(ts) ? ts >= cutoffMs : true;
    })
    .map((e) =>
      [
        csvCell(e.id),
        csvCell(e.event),
        csvCell(anonymizeId(e.userId)),
        csvCell(e.sessionId || e.anonymousId || ""),
        csvCell(e.source || "client"),
        csvCell(e.timestamp),
        csvCell(JSON.stringify(e.properties || {})),
      ].join(",")
    );
  return [header, ...rows].join("\n");
}

