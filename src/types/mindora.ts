export enum AppLanguage {
  EN = "EN",
  FR = "FR",
}

export enum AppTheme {
  SYSTEM = "SYSTEM",
  LIGHT = "LIGHT",
  DARK = "DARK",
}

export enum SessionStatus {
  SCHEDULED = "SCHEDULED",
  COMPLETED = "COMPLETED",
  MISSED = "MISSED",
}

export enum ExamStatus {
  IN_PROGRESS = "IN_PROGRESS",
  SUBMITTED = "SUBMITTED",
}

export enum QuestionType {
  MCQ = "MCQ",
  STRUCTURED = "STRUCTURED",
  TRUE_FALSE = "TRUE_FALSE",
}

export enum TicketStatus {
  OPEN = "OPEN",
  IN_PROGRESS = "IN_PROGRESS",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
}

export enum OnboardingStep {
  LANGUAGE = 0,
  COUNTRY = 1,
  SYSTEM = 2,
  LEVEL = 3,
  SPECIALTY = 4,
  SUBJECTS = 5,
  GOAL = 6,
  EXAM_DATE = 7,
  PREFERENCES = 8,
  DONE = 9,
}

export type AiTutorMode = "standard" | "rag_document" | "socratic";
export type UserRole = "student" | "admin";
export type GroupRole = "owner" | "admin" | "member";
export type ChatMessageType = "text" | "image" | "audio" | "document";

export interface StudyPreferences {
  dailyHours: number;
  preferredSlot: "Morning" | "Afternoon" | "Evening";
  remindersEnabled: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  bio: string;
  dateOfBirth: string;
  city: string;
  avatarUrl?: string;
  role?: UserRole;
  friendIds?: string[];
  emailVerified: boolean;
  pendingNewEmail?: string;
  country: string;
  educationSystem: string;
  level: string;
  specialty: string;
  subjects: string[];
  studyGoal: string;
  targetExamDate: string;
  aiStyle: string;
  language: AppLanguage;
  theme: AppTheme;
  preferences: StudyPreferences;
  onboardingCompleted: boolean;
  credits: number;
  subscriptionTier: string;
  subscriptionExpiresAt?: string;
  streakDays: number;
  totalMinutesStudied: number;
  xp?: number;
  battlesWon?: number;
}

export interface CustomSubject {
  id: string;
  name: string;
  level?: string;
  createdAt: string;
}

export interface CountryOption {
  code: string;
  name: string;
  nameFr: string;
  systems: string[];
}

export interface EducationSystemOption {
  id: string;
  nameEn: string;
  nameFr: string;
  category: "Anglophone" | "Francophone" | "Professional" | "International";
  language: "EN" | "FR" | "BOTH";
  countries: string[];
}

export interface EducationLevelOption {
  id: string;
  name: string;
  nameFr: string;
  systemId: string;
  category: "Anglophone" | "Francophone" | "Professional" | "International";
  cycle: string;
  cycleFr: string;
  source: "MINESEC" | "MINESUP" | "INTERNATIONAL";
  order: number;
  language: "EN" | "FR" | "BOTH";
}

export interface SpecialtyOption {
  id: string;
  nameEn: string;
  nameFr: string;
  categories: Array<"Anglophone" | "Francophone" | "Professional" | "International">;
}

export interface PublicSettingsCatalog {
  countries: CountryOption[];
  educationSystems: EducationSystemOption[];
  educationLevels: EducationLevelOption[];
  specialties: SpecialtyOption[];
  officialSubjects: string[];
  customSubjects: CustomSubject[];
  mergedSubjects: string[];
  studyGoals: Array<{ id: string; en: string; fr: string }>;
  aiStyles: Array<{ id: string; en: string; fr: string }>;
  subscriptionPlans: SubscriptionPlan[];
}

export interface StudySession {
  id: string;
  planId: string;
  subject: string;
  topic: string;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  status: SessionStatus;
  notes?: string;
  completedAt?: string;
}

export interface StudyPlan {
  id: string;
  title: string;
  examName: string;
  examDate: string;
  subjects: string[];
  dailyMinutes: number;
  totalSessions: number;
  completedSessions: number;
  createdAt: string;
  sessions: StudySession[];
}

export interface PastPaper {
  id: string;
  title: string;
  subject: string;
  level: string;
  country: string;
  year: number;
  session: string;
  durationMinutes: number;
  hasMarkScheme: boolean;
  isDownloaded: boolean;
  summary: string;
  sampleQuestions: string[];
  markSchemeHighlights: string[];
}

export interface DocumentRecord {
  id: string;
  title: string;
  subject: string;
  level: string;
  country: string;
  year?: number;
  fileType: string;
  fileSizeKb: number;
  status: "INDEXED" | "PROCESSING" | "APPROVED";
  creditsAwarded: number;
  excerpt: string;
  uploadedAt: string;
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  hint?: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  lastQuality?: number;
  lastReviewedDate?: string;
}

export interface FlashcardDeck {
  id: string;
  title: string;
  subject: string;
  description: string;
  cards: Flashcard[];
  createdAt: string;
}

export interface ExamQuestion {
  id: string;
  prompt: string;
  type: QuestionType;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  marks: number;
  userAnswer?: string;
}

export interface MockExam {
  id: string;
  title: string;
  subject: string;
  difficulty: "Foundation" | "Standard" | "Challenge";
  durationMinutes: number;
  status: ExamStatus;
  scorePercent?: number;
  earnedMarks?: number;
  totalMarks: number;
  startedAt: string;
  submittedAt?: string;
  timeSpentSeconds?: number;
  questions: ExamQuestion[];
}

export interface AiCitationDoc {
  id: string;
  title: string;
  subject: string;
  excerpt: string;
}

export interface AiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  imageDataUrl?: string;
  toolUsed?: string;
  mode?: AiTutorMode;
  attachedDocumentId?: string;
  citations?: string[];
  citationDocs?: AiCitationDoc[];
  isStreaming?: boolean;
  isError?: boolean;
}

export interface AiConversation {
  id: string;
  title: string;
  subject: string;
  mode?: AiTutorMode;
  attachedDocumentId?: string;
  shareId?: string;
  updatedAt: string;
  messages: AiMessage[];
}

export interface SharedChatSnapshot {
  shareId: string;
  title: string;
  subject: string;
  authorName: string;
  level: string;
  sharedAt: string;
  messages: AiMessage[];
}

export interface ReplyQuote {
  id: string;
  senderName: string;
  content: string;
  messageType: ChatMessageType;
}

export interface GroupMemberSummary {
  userId: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  role: GroupRole;
  joinedAt: string;
  lastReadAt?: string;
  notificationPref: "all" | "mentions" | "muted";
}

export interface GroupMessage {
  id: string;
  senderId?: string;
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
  isMe: boolean;
}

export interface StudyGroup {
  id: string;
  name: string;
  subject: string;
  level: string;
  language: AppLanguage;
  description: string;
  coverImageUrl?: string;
  rules?: string;
  visibility: "public" | "private";
  isOfficial?: boolean;
  inviteCode?: string;
  createdBy?: string;
  createdByName?: string;
  memberCount: number;
  joined: boolean;
  myRole?: GroupRole;
  myNotificationPref?: "all" | "mentions" | "muted";
  members?: GroupMemberSummary[];
  bannedUserIds?: string[];
  createdAt?: string;
  messages: GroupMessage[];
}

export interface PeerProfileSummary {
  id: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  bio: string;
  level: string;
  educationSystem: string;
  country: string;
  isFriend?: boolean;
}

export interface DirectMessage {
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
  isMe: boolean;
}

export interface DirectConversation {
  id: string;
  peer: PeerProfileSummary;
  lastMessage?: DirectMessage;
  lastMessageAt: string;
  unreadCount: number;
}

export interface AchievementCatalogItem {
  id: string;
  code: string;
  nameEn: string;
  nameFr: string;
  descriptionEn: string;
  descriptionFr: string;
  icon: string;
  conditionType:
    | "sessions_completed"
    | "streak_days"
    | "exam_score"
    | "flashcards_reviewed"
    | "documents_contributed"
    | "groups_joined"
    | "dms_sent"
    | "ai_messages"
    | "battles_completed"
    | "battles_won";
  conditionValue: number;
  xpReward: number;
}

export interface UserAchievement {
  achievementId: string;
  unlockedAt: string;
}

export type BattleStatus = "pending" | "active" | "finished" | "declined";

export interface BattleQuestion {
  id: string;
  prompt: string;
  options: string[];
  topic: string;
  marks: number;
  correctAnswer?: string;
  explanation?: string;
}

export interface BattleRecord {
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
  questions: BattleQuestion[];
  challengerAnswers: Record<string, string>;
  opponentAnswers: Record<string, string>;
  challengerFinished?: boolean;
  opponentFinished?: boolean;
  challengerScore: number;
  opponentScore: number;
  winnerId?: string | null;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  level: string;
  educationSystem: string;
  xp: number;
  streakDays: number;
  battlesWon: number;
  achievementsCount: number;
  isMe: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  nameFr: string;
  priceMonthlyXaf: number;
  priceMonthlyUsd: number;
  badge?: string;
  creditsMonthly: number;
  featuresEn: string[];
  featuresFr: string[];
}

export interface AppNotification {
  id: string;
  title: string;
  titleFr: string;
  body: string;
  bodyFr: string;
  category:
    | "PLANNER"
    | "EXAM"
    | "FLASHCARD"
    | "SYSTEM"
    | "COMMUNITY"
    | "SOCIAL"
    | "BATTLE"
    | "ACHIEVEMENT";
  createdAt: string;
  read: boolean;
  targetRoute?: string;
}

export interface NotificationPrefs {
  studyReminders: boolean;
  flashcardDueAlerts: boolean;
  examCountdown: boolean;
  groupMessages: boolean;
  productUpdates: boolean;
}

export interface TicketReply {
  id: string;
  author: string;
  isStaff: boolean;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: "AI_REPORT" | "BILLING" | "CONTENT" | "TECHNICAL" | "OTHER";
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  replies: TicketReply[];
}

export interface MaintenanceState {
  enabled: boolean;
  messageEn: string;
  messageFr: string;
}

export interface SubjectReadiness {
  subject: string;
  progressPercent: number;
  sessionsDone: number;
  sessionsTotal: number;
  averageExamScore?: number;
}

export interface ProgressSummary {
  streakDays: number;
  totalMinutesStudied: number;
  readinessPercent: number;
  averageExamScore: number | null;
  completedSessions: number;
  totalSessions: number;
  dueFlashcards: number;
  totalFlashcards: number;
  subjectReadinessList: SubjectReadiness[];
}

export const Sm2Engine = {
  update(card: Flashcard, quality: number, nowMs: number = Date.now()): Flashcard {
    const q = Math.max(0, Math.min(5, Math.round(quality)));
    const rawEase = card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    const newEase = Math.round(Math.max(1.3, rawEase) * 100) / 100;

    let newReps: number;
    let newInterval: number;

    if (q < 3) {
      newReps = 0;
      newInterval = 1;
    } else {
      newReps = card.repetitions + 1;
      if (newReps === 1) {
        newInterval = 1;
      } else if (newReps === 2) {
        newInterval = 6;
      } else {
        newInterval = Math.max(1, Math.round(card.intervalDays * newEase));
      }
    }

    const nextReviewAt = nowMs + newInterval * 24 * 60 * 60 * 1000;

    return {
      ...card,
      repetitions: newReps,
      intervalDays: newInterval,
      easeFactor: newEase,
      nextReviewAt,
      lastQuality: q,
      lastReviewedDate: new Date(nowMs).toISOString().slice(0, 10),
    };
  },

  isDue(card: Flashcard, nowMs: number = Date.now()): boolean {
    return card.nextReviewAt <= nowMs;
  },
};
