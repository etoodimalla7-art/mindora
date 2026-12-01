import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  AppLanguage,
  AppTheme,
  ExamStatus,
  SessionStatus,
  Sm2Engine,
  type AiConversation,
  type AiMessage,
  type AppNotification,
  type BattleQuestion,
  type BattleStatus,
  type BattleRecord,
  type ChatMessageType,
  type CustomSubject,
  type DirectConversation,
  type DirectMessage,
  type DocumentRecord,
  type FlashcardDeck,
  type GroupMemberSummary,
  type GroupMessage,
  type GroupRole,
  type LeaderboardEntry,
  type MockExam,
  type NotificationPrefs,
  type PeerProfileSummary,
  type ProgressSummary,
  type ReplyQuote,
  type SharedChatSnapshot,
  type StudyGroup,
  type StudyPlan,
  type SubjectReadiness,
  type SupportTicket,
  type UserAchievement,
  type UserProfile,
} from "../src/types/mindora";
import { ACHIEVEMENTS_CATALOG } from "./catalog";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "mindora-db.json");
const SECRET_FILE = path.join(DATA_DIR, "otp-secret.key");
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
  activityDates: string[];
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

export interface MindoraDatabase {
  users: Record<string, ServerUser>;
  sessions: Record<string, SessionRecord>;
  otpChallenges: Record<string, OtpChallengeRecord>;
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
  supportTickets: Array<SupportTicket & { userId: string }>;
  downloadedPaperIds: Record<string, string[]>;
}

const DEFAULT_DB: MindoraDatabase = {
  users: {},
  sessions: {},
  otpChallenges: {},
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
  supportTickets: [],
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
    // Migrate older users/groups gracefully
    for (const user of Object.values(merged.users)) {
      if (!user.role) user.role = "student";
      if (!Array.isArray(user.friendIds)) user.friendIds = [];
      if (typeof user.xp !== "number") user.xp = 0;
      if (typeof user.battlesWon !== "number") user.battlesWon = 0;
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
  user.streakDays = computeStreakDays(user.activityDates);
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

export function sanitizeUser(user: ServerUser): UserProfile {
  const {
    passwordHash: _pw,
    activityDates: _ad,
    createdAt: _ca,
    aiMessageCount: _am,
    flashcardsReviewedCount: _fr,
    dmsSentCount: _dm,
    ...clean
  } = user;
  return {
    ...clean,
    role: user.role || "student",
    friendIds: Array.isArray(user.friendIds) ? user.friendIds : [],
    xp: user.xp || 0,
    battlesWon: user.battlesWon || 0,
    streakDays: computeStreakDays(user.activityDates),
  };
}

// Strict privacy summary: NEVER expose phone or email!
export function toPeerSummary(user: ServerUser, viewerFriendIds: string[] = []): PeerProfileSummary {
  return {
    id: user.id,
    name: user.name,
    initials: getInitials(user.name),
    avatarUrl: user.avatarUrl,
    bio: user.bio || "",
    level: user.level || "",
    educationSystem: user.educationSystem || "",
    country: user.country || "",
    isFriend: viewerFriendIds.includes(user.id),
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
  const isSiteAdmin = viewer?.role === "admin";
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
  const documentsContributed = db.documents.filter((d) => d.userId === userId).length;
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

      db.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        title: `Achievement Unlocked: ${item.nameEn} (+${item.xpReward} XP)`,
        titleFr: `Succès débloqué : ${item.nameFr} (+${item.xpReward} XP)`,
        body: item.descriptionEn,
        bodyFr: item.descriptionFr,
        category: "ACHIEVEMENT",
        createdAt: todayIsoDate(),
        read: false,
        targetRoute: "/achievements",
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
