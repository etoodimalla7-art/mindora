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
  CANCELLED = "CANCELLED",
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
export type UserRole = "student" | "support" | "moderator" | "admin" | "super_admin";
export const ADMIN_ROLES: UserRole[] = ["support", "moderator", "admin", "super_admin"];
export const ALL_USER_ROLES: UserRole[] = ["student", "support", "moderator", "admin", "super_admin"];

export function isAdminRole(role?: string | null): boolean {
  return (
    role === "support" ||
    role === "moderator" ||
    role === "admin" ||
    role === "super_admin"
  );
}

export type AdminPermission =
  | "audit.read"
  | "users.read"
  | "users.moderate"
  | "groups.moderate"
  | "messages.moderate"
  | "reports.manage"
  | "contributions.manage"
  | "content.manage"
  | "analytics.read"
  | "billing.manage"
  | "support.manage"
  | "faq.manage"
  | "notifications.broadcast"
  | "operations.manage"
  | "roles.manage";

export const ALL_ADMIN_PERMISSIONS: AdminPermission[] = [
  "audit.read",
  "users.read",
  "users.moderate",
  "groups.moderate",
  "messages.moderate",
  "reports.manage",
  "contributions.manage",
  "content.manage",
  "analytics.read",
  "billing.manage",
  "support.manage",
  "faq.manage",
  "notifications.broadcast",
  "operations.manage",
  "roles.manage",
];

export const ADMIN_ROLE_PERMISSIONS: Record<UserRole, AdminPermission[]> = {
  student: [],
  support: ["audit.read", "users.read", "support.manage", "faq.manage"],
  moderator: [
    "audit.read",
    "users.read",
    "users.moderate",
    "groups.moderate",
    "messages.moderate",
    "reports.manage",
    "contributions.manage",
  ],
  admin: [
    "audit.read",
    "users.read",
    "users.moderate",
    "groups.moderate",
    "messages.moderate",
    "reports.manage",
    "contributions.manage",
    "content.manage",
    "analytics.read",
    "billing.manage",
    "support.manage",
    "faq.manage",
    "notifications.broadcast",
    "operations.manage",
  ],
  super_admin: [...ALL_ADMIN_PERMISSIONS],
};

export function hasAdminPermission(role: string | null | undefined, permission: AdminPermission): boolean {
  if (!role || !(role in ADMIN_ROLE_PERMISSIONS)) return false;
  if (role === "super_admin") return true;
  return ADMIN_ROLE_PERMISSIONS[role as UserRole].includes(permission);
}

export const ADMIN_ROLE_METADATA: Record<
  UserRole,
  { labelEn: string; labelFr: string; descEn: string; descFr: string }
> = {
  student: {
    labelEn: "Student",
    labelFr: "Étudiant",
    descEn: "Standard learner account with no administration privileges.",
    descFr: "Compte apprenant standard sans accès d'administration.",
  },
  support: {
    labelEn: "Support Agent",
    labelFr: "Agent Support",
    descEn: "Inspects users (read-only), handles support contacts, FAQ articles, and beta feedback.",
    descFr: "Consulte les utilisateurs, gère les contacts support, la FAQ et les retours bêta.",
  },
  moderator: {
    labelEn: "Moderator",
    labelFr: "Modérateur",
    descEn: "Reviews reports, moderates groups/messages, approves documents, and suspends abusive accounts.",
    descFr: "Traite les signalements, modère groupes/messages, valide les documents et suspend les comptes.",
  },
  admin: {
    labelEn: "Administrator",
    labelFr: "Administrateur",
    descEn: "Full operational control: moderation, official content, analytics, billing, broadcasts, and battles.",
    descFr: "Contrôle opérationnel complet : modération, contenus officiels, analytics, paiements et annonces.",
  },
  super_admin: {
    labelEn: "Super Admin",
    labelFr: "Super Admin",
    descEn: "Unrestricted access including RBAC role assignment and emergency session revocation.",
    descFr: "Accès illimité incluant l'attribution des rôles RBAC et la révocation de sessions.",
  },
};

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
  school?: string;
  fieldOfStudy?: string;
  avatarUrl?: string;
  coverUrl?: string;
  publicProfile?: boolean;
  followersCount?: number;
  followingCount?: number;
  role?: UserRole;
  friendIds?: string[];
  favoriteIds?: string[];
  blockedUserIds?: string[];
  aiConsentGivenAt?: string;
  aiConsentProvider?: string;
  emailVerified: boolean;
  totpEnabled?: boolean;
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
  quotaSummary?: QuotaSummary;
  streakDays: number;
  streakShield?: StreakShieldStatus;
  totalMinutesStudied: number;
  xp?: number;
  battlesWon?: number;
  suspended?: boolean;
  suspendedReason?: string;
  lastActivityAt?: string;
}

export interface StreakShieldStatus {
  available: boolean;
  status: "ready" | "active_today" | "used";
  usedAt?: string;
  nextAvailableAt?: string;
  protectedDatesCount: number;
}

export interface FollowerSummary {
  id: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  level: string;
  school?: string;
  city?: string;
  isFollowing?: boolean;
  followedAt?: string;
}

export interface UserActivityItem {
  id: string;
  type: "session" | "exam" | "achievement" | "document" | "battle";
  title: string;
  titleFr: string;
  subtitle: string;
  date: string;
  targetRoute?: string;
}

export interface PublicUserStats {
  streak: number;
  readiness: number;
  achievements_count: number;
  battles_won: number;
  groups_count: number;
  documents_count: number;
  xp: number;
  followers_count: number;
  following_count: number;
}

export interface PublicUserProfile {
  id: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  coverUrl?: string;
  bio: string;
  city: string;
  country: string;
  school?: string;
  fieldOfStudy?: string;
  educationSystem: string;
  level: string;
  specialty: string;
  subjects: string[];
  targetExamDate?: string;
  publicProfile: boolean;
  followersCount: number;
  followingCount: number;
  xp: number;
  battlesWon: number;
  streakDays: number;
  role?: UserRole;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
}

export interface PublicProfilePayload {
  profile: PublicUserProfile;
  isOwner: boolean;
  isFollowing: boolean;
  stats: PublicUserStats;
  activities: UserActivityItem[];
  achievements: Array<AchievementCatalogItem & { unlockedAt: string }>;
  battles: BattleRecord[];
  groups: Array<{
    id: string;
    name: string;
    subject: string;
    level: string;
    memberCount: number;
    coverImageUrl?: string;
    isOfficial?: boolean;
  }>;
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
  cameroonCities?: string[];
  betaFreeMode?: boolean;
  quotaConfig?: QuotaConfig;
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
  updatedAt?: string;
  source?: "plan" | "manual" | "mistakes";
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
  examBoard?: "GCE" | "Bac" | "WAEC" | "BEPC" | "BTS" | "HND" | "Other";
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

export type DocumentContributionStatus =
  | "INDEXED"
  | "PROCESSING"
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export interface DocumentRecord {
  id: string;
  title: string;
  description?: string;
  subject: string;
  level: string;
  country: string;
  year?: number;
  tags?: string[];
  fileType: string;
  fileSizeKb: number;
  fileUrl?: string;
  mimeType?: string;
  pageCount?: number;
  status: DocumentContributionStatus;
  creditsPotential?: number;
  creditsAwarded: number;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  authorId?: string;
  authorName?: string;
  excerpt: string;
  uploadedAt: string;
}

export interface AdminContributionItem extends DocumentRecord {
  authorEmail?: string;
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

export type AiMessageFeedback = "up" | "down";

export type AiErrorKind = "missing_key" | "timeout" | "empty" | "quota" | "offline" | "generic";

export interface AiFeedbackRecord {
  id: string;
  userId: string;
  conversationId: string;
  messageId: string;
  rating: AiMessageFeedback;
  comment?: string;
  subject?: string;
  createdAt: string;
}

export interface ExpressRevisionCard {
  id: string;
  deckId: string;
  deckTitle: string;
  subject: string;
  front: string;
  back: string;
}

export interface ExpressRevisionFormula {
  id: string;
  subject: string;
  name: string;
  expression: string;
  note: string;
}

export interface ExpressRevisionPayload {
  examName: string;
  examDate?: string;
  daysLeft?: number;
  subject: string;
  criticalCards: ExpressRevisionCard[];
  keyFormulas: ExpressRevisionFormula[];
  frequentMistakes: Array<{
    id: string;
    subject: string;
    question: string;
    correctAnswer: string;
    explanation?: string;
  }>;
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
  feedback?: AiMessageFeedback;
  feedbackComment?: string;
  errorKind?: AiErrorKind;
  retryPrompt?: string;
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
  lastMessagePreview?: string;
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

export const CHAT_REACTION_EMOJIS = ["👍", "❤️", "😂", "🔥", "💡", "🙏"] as const;
export type ChatReactionEmoji = (typeof CHAT_REACTION_EMOJIS)[number];

export interface MessageReactionEntry {
  emoji: string;
  userId: string;
  userName: string;
}

export interface UserPresenceStatus {
  isOnline: boolean;
  lastSeenAt?: string;
}

export interface GroupMemberSummary {
  userId: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  role: GroupRole;
  joinedAt: string;
  lastReadAt?: string;
  isOnline?: boolean;
  lastSeenAt?: string;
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
  flagged?: boolean;
  flaggedReason?: string;
  flaggedAt?: string;
  reactions?: MessageReactionEntry[];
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
  unreadCount?: number;
  joined: boolean;
  myRole?: GroupRole;
  myNotificationPref?: "all" | "mentions" | "muted";
  members?: GroupMemberSummary[];
  bannedUserIds?: string[];
  suspended?: boolean;
  suspendedAt?: string;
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
  school?: string;
  educationSystem: string;
  country: string;
  followersCount?: number;
  isFriend?: boolean;
  isFollowing?: boolean;
  isOnline?: boolean;
  lastSeenAt?: string;
}

export interface FriendScoreSummary {
  id: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  level: string;
  educationSystem: string;
  streakDays: number;
  xp: number;
  battlesWon: number;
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
  flagged?: boolean;
  flaggedReason?: string;
  flaggedAt?: string;
  reactions?: MessageReactionEntry[];
  deliveredAt?: string;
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
  archived?: boolean;
}

export type CommunityResourceType = "deck" | "plan" | "document" | "paper" | "note";

export interface CommunityComment {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  authorAvatarUrl?: string;
  content: string;
  createdAt: string;
}

export interface CommunityPost {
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
  upvotesCount: number;
  hasUpvoted: boolean;
  comments: CommunityComment[];
  flagged?: boolean;
  createdAt: string;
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
  questionCount?: number;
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

export type NotificationType =
  | "SESSION_REMINDER"
  | "EXAM_COUNTDOWN"
  | "STREAK_PROTECTION"
  | "ACHIEVEMENT_UNLOCKED"
  | "BATTLE_CHALLENGE"
  | "GROUP_MESSAGE"
  | "DM_MESSAGE"
  | "WEEKLY_REPORT"
  | "SYSTEM";

export interface AppNotification {
  id: string;
  type?: NotificationType;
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
  data?: Record<string, string>;
}

export interface NotificationPrefs {
  studyReminders: boolean;
  flashcardDueAlerts: boolean;
  examCountdown: boolean;
  groupMessages: boolean;
  productUpdates: boolean;
  streakProtection?: boolean;
  achievementAlerts?: boolean;
  battleChallenges?: boolean;
  dmMessages?: boolean;
  weeklyReport?: boolean;
  quietHoursEnabled?: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  dailyStudyReminderEnabled?: boolean;
  dailyStudyReminderTime?: string;
  sessionRemindersEnabled?: boolean;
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

export interface SupportContact {
  id: string;
  name: string;
  role: string;
  roleFr: string;
  phone: string;
  whatsapp: string;
  email: string;
  isActive: boolean;
  displayOrder: number;
}

export type FaqCategory = "GCE" | "Bac" | "Account" | "AI" | "Payments" | "Technical" | "Offline";

export interface FaqEntry {
  id: string;
  questionFr: string;
  questionEn: string;
  answerFr: string;
  answerEn: string;
  category: FaqCategory;
  displayOrder: number;
  isPublished: boolean;
}

export interface AboutTeamMember {
  id: string;
  name: string;
  roleEn: string;
  roleFr: string;
  location: string;
}

export interface AboutChangelogEntry {
  version: string;
  date: string;
  notesEn: string[];
  notesFr: string[];
}

export interface AboutMetadata {
  appName: string;
  version: string;
  taglineEn: string;
  taglineFr: string;
  madeWithLoveFr: string;
  madeWithLoveEn: string;
  team: AboutTeamMember[];
  changelog: AboutChangelogEntry[];
  socialLinks: {
    whatsapp: string;
    instagram: string;
    youtube: string;
    facebook: string;
    tiktok: string;
  };
  legal: {
    privacyPolicyEn: string;
    privacyPolicyFr: string;
    termsOfServiceEn: string;
    termsOfServiceFr: string;
    cookiesNoticeEn: string;
    cookiesNoticeFr: string;
  };
}

export interface PublicReviewRecord {
  id: string;
  userId: string;
  userName: string;
  userInitials: string;
  userAvatarUrl?: string;
  school: string;
  city: string;
  level: string;
  rating: number;
  comment: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status?: "new" | "read" | "resolved";
  handledAt?: string;
  createdAt: string;
}

export interface TestimonialEntry {
  id: string;
  authorName: string;
  roleOrExam: string;
  school: string;
  city: string;
  rating: number;
  quoteFr: string;
  quoteEn: string;
  isPublished: boolean;
  displayOrder: number;
  createdAt: string;
}

export interface NewsArticle {
  id: string;
  slug: string;
  titleFr: string;
  titleEn: string;
  excerptFr: string;
  excerptEn: string;
  contentFr: string;
  contentEn: string;
  category: "Release" | "Exam" | "Community" | "Tip";
  authorName: string;
  isPublished: boolean;
  publishedAt: string;
  updatedAt: string;
}

export interface ShowcaseSettings {
  siteTitleFr: string;
  siteTitleEn: string;
  siteDescriptionFr: string;
  siteDescriptionEn: string;
  defaultTheme: "system" | "light" | "dark";
  playStoreUrl: string;
  appStoreUrl: string;
  apkDownloadUrl: string;
  supportEmail: string;
  socialLinks: {
    whatsapp: string;
    instagram: string;
    youtube: string;
    facebook: string;
    tiktok: string;
    x: string;
  };
  updatedAt: string;
}

export type ShowcaseQaCategory =
  | "Gratuité"
  | "Examens"
  | "Téléchargement"
  | "Fonctionnalités"
  | "Compte"
  | "Support"
  | "Hors-ligne"
  | "Confidentialité";

export interface ShowcaseQaEntry {
  id: string;
  questionFr: string;
  questionEn: string;
  answerFr: string;
  answerEn: string;
  category: ShowcaseQaCategory;
  nextQuestionIds: string[];
  order: number;
  isRoot: boolean;
  isActive: boolean;
  viewCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShowcaseQaGraphDiagnostics {
  totalCount: number;
  activeCount: number;
  rootCount: number;
  totalViews: number;
  orphanIds: string[];
  deadEndIds: string[];
  brokenRefs: Array<{ fromId: string; missingId: string; reason: "missing" | "inactive" }>;
  cyclePaths: string[][];
}

export interface ShowcaseAssistantPublicPayload {
  rootIds: string[];
  entries: Array<Omit<ShowcaseQaEntry, "viewCount" | "isActive" | "createdAt">>;
  categories: ShowcaseQaCategory[];
  updatedAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  language: AppLanguage;
  source: string;
  createdAt: string;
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

export type QuizDifficulty = "easy" | "medium" | "hard";

export interface QuizGenerateRequest {
  source: "subject" | "document";
  subjectId?: string;
  documentId?: string;
  difficulty: QuizDifficulty;
  count?: number;
}

export interface QuizGenerateResponse {
  quizId: string;
  examId: string;
  exam: MockExam;
  questions: ExamQuestion[];
  user?: UserProfile;
}

export type ReportTargetType =
  | "group"
  | "group_message"
  | "dm_message"
  | "document"
  | "user"
  | "community_post";
export type ReportStatus = "pending" | "resolved" | "rejected";

export interface ContentReport {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  parentId?: string;
  reportedUserId?: string;
  reportedUserName?: string;
  reporterId: string;
  reporterName: string;
  preview?: string;
  reason: string;
  status: ReportStatus;
  resolutionAction?: "dismissed" | "content_deleted" | "user_suspended" | "user_banned" | "group_suspended";
  adminNote?: string;
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface AdminActivityEvent {
  id: string;
  type:
    | "auth_login"
    | "auth_register"
    | "ai_message"
    | "exam_submitted"
    | "quiz_generated"
    | "group_message"
    | "dm_message"
    | "document_uploaded"
    | "document_moderated"
    | "battle_created"
    | "support_ticket"
    | "report_created"
    | "report_resolved"
    | "user_suspended"
    | "group_suspended"
    | "feedback_submitted";
  actorId?: string;
  actorName: string;
  targetId?: string;
  targetLabel?: string;
  summary: string;
  summaryFr: string;
  createdAt: string;
}

export interface AdminOverviewPayload {
  activeUsers24h: number;
  totalUsers: number;
  aiMessagesToday: number;
  groupsActiveCount: number;
  pendingReportsCount: number;
  pendingDocsCount: number;
  creditsConsumedToday: number;
  dailyActiveUsers7d: Array<{ date: string; label: string; count: number }>;
  recentActivity: AdminActivityEvent[];
}

export interface AdminGroupSummary {
  id: string;
  name: string;
  subject: string;
  level: string;
  visibility: "public" | "private";
  isOfficial?: boolean;
  memberCount: number;
  messageCount: number;
  flaggedCount: number;
  suspended: boolean;
  suspendedAt?: string;
  createdByName?: string;
  createdAt?: string;
  lastMessageAt?: string;
}

export interface AdminMessageRecord {
  id: string;
  kind: "group" | "dm";
  containerId: string;
  containerName: string;
  senderId?: string;
  senderName: string;
  content: string;
  messageType: ChatMessageType;
  flagged: boolean;
  flaggedReason?: string;
  flaggedAt?: string;
  deletedAt?: string;
  timestamp: string;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarUrl?: string;
  role: UserRole;
  level: string;
  educationSystem: string;
  country: string;
  city?: string;
  school?: string;
  planId: string;
  credits: number;
  xp: number;
  streakDays: number;
  suspended: boolean;
  suspendedReason?: string;
  groupsCount: number;
  documentsCount: number;
  aiMessagesCount: number;
  createdAt?: string;
  lastActivityAt?: string;
}

export interface AdminUserActivityPayload {
  user: AdminUserSummary;
  bio: string;
  fieldOfStudy?: string;
  activities: AdminActivityEvent[];
  groups: Array<{ id: string; name: string; subject: string; role: GroupRole; suspended: boolean }>;
  messages: AdminMessageRecord[];
  documents: DocumentRecord[];
}

export interface AdminMetricsPayload {
  dau: number;
  wau: number;
  mau: number;
  retentionJ1Percent: number;
  retentionJ7Percent: number;
  retentionJ30Percent: number;
  onboardingFunnel: Array<{ step: string; stepFr: string; count: number; percent: number }>;
  paidSubscribersCount: number;
  freeToPaidPercent: number;
  suspendedOrDeletedCount: number;
  churnPercent: number;
  topSubjects: Array<{ subject: string; count: number }>;
}

export const ANALYTICS_EVENT_NAMES = [
  "signup_started",
  "signup_completed",
  "onboarding_completed",
  "login_success",
  "login_failed",
  "dashboard_viewed",
  "home_viewed",
  "ai_chat_started",
  "ai_chat_completed",
  "mock_exam_started",
  "mock_exam_completed",
  "flashcard_reviewed",
  "flashcard_deck_created",
  "past_paper_viewed",
  "past_paper_downloaded",
  "study_group_joined",
  "study_group_message_sent",
  "dm_sent",
  "battle_started",
  "battle_won",
  "achievement_unlocked",
  "contribution_uploaded",
  "contribution_approved",
  "purchase_completed",
  "subscription_started",
  "subscription_cancelled",
  "pageview",
  "apk_download_click",
  "newsletter_signup",
  "contact_form_submit",
  "assistant_widget_open",
  "assistant_question_click",
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];
export type AnalyticsPeriod = "7d" | "30d" | "90d";

export interface AnalyticsEventRecord {
  id: string;
  event: AnalyticsEventName;
  userId?: string | null;
  userName?: string;
  anonymousId?: string;
  sessionId?: string;
  source?: "client" | "server";
  properties: Record<string, string | number | boolean>;
  timestamp: string;
}

export interface AdminAnalyticsOverview {
  period: AnalyticsPeriod;
  totalUsers: number;
  newUsers: {
    h24: number;
    d7: number;
    d30: number;
  };
  activeUsers: {
    m5: number;
    h1: number;
    h24: number;
    d7: number;
    d30: number;
  };
  dau: number;
  wau: number;
  mau: number;
  activeSessions: number;
  retentionJ7Percent: number;
  funnelConversionPercent: number;
  revenue: {
    configured: boolean;
    totalXaf: number;
    paidSubscribersCount: number;
    freeToPaidPercent: number;
  };
  activeSeries: Array<{ date: string; label: string; count: number }>;
}

export interface AdminAnalyticsRetention {
  period: AnalyticsPeriod;
  summary: {
    j1Percent: number;
    j7Percent: number;
    j30Percent: number;
  };
  cohorts: Array<{
    weekLabel: string;
    size: number;
    j1Percent: number;
    j7Percent: number;
    j14Percent: number;
    j30Percent: number;
  }>;
}

export interface AdminAnalyticsFunnel {
  period: AnalyticsPeriod;
  steps: Array<{
    key: "signup" | "onboarding" | "first_chat" | "first_mock_exam";
    label: string;
    labelFr: string;
    count: number;
    conversionFromStartPercent: number;
    stepConversionPercent: number;
  }>;
  overallConversionPercent: number;
}

export interface AdminAnalyticsEngagement {
  period: AnalyticsPeriod;
  avgSessionMinutes: number;
  avgSessionsPerUser: number;
  totalEvents: number;
  topFeatures: Array<{
    feature: string;
    featureFr: string;
    count: number;
    percent: number;
  }>;
}

export type BetaFeedbackType = "bug" | "feature" | "general";
export type BetaFeedbackStatus = "open" | "reviewed" | "resolved";

export interface BetaFeedbackDeviceInfo {
  platform?: string;
  userAgent?: string;
  osVersion?: string;
  deviceModel?: string;
  appVersion?: string;
  language?: string;
  viewport?: string;
}

export interface BetaFeedbackItem {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: BetaFeedbackType;
  message: string;
  screenshotUrl?: string;
  deviceInfo: BetaFeedbackDeviceInfo;
  status: BetaFeedbackStatus;
  adminReply?: string;
  adminRepliedAt?: string;
  adminRepliedBy?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
  isLocalPending?: boolean;
}

export type MistakeStatus = "pending" | "mastered";
export type MistakeSourceType = "mock_exam" | "quiz";

export interface MistakeEntry {
  id: string;
  questionKey: string;
  examId: string;
  examTitle: string;
  sourceType: MistakeSourceType;
  subject: string;
  topic: string;
  difficulty: "Foundation" | "Standard" | "Challenge";
  prompt: string;
  options: string[];
  correctAnswer: string;
  userAnswer: string;
  explanation: string;
  marks: number;
  errorCount: number;
  reviewCount: number;
  status: MistakeStatus;
  lastMissedAt: string;
  lastReviewedAt?: string;
}

export interface QuotaUsagePeriod {
  periodKey: string;
  aiPromptsUsed: number;
  flashcardGenUsed: number;
  mockExamAiUsed: number;
}

export interface QuotaTierLimits {
  aiPromptsMonthly: number;
  flashcardGenMonthly: number;
  mockExamAiMonthly: number;
  creditsMonthly: number;
}

export interface QuotaConfig {
  betaFreeMode: boolean;
  tiers: Record<"Starter" | "Scholar Plus" | "Distinction Pro", QuotaTierLimits>;
}

export type SubscriptionStatusType = "beta_free" | "active" | "expired";

export interface QuotaSummary {
  periodKey: string;
  subscriptionStatus: SubscriptionStatusType;
  aiPromptsUsed: number;
  aiPromptsLimit: number;
  flashcardGenUsed: number;
  flashcardGenLimit: number;
  mockExamAiUsed: number;
  mockExamAiLimit: number;
  credits: number;
  expiresAt?: string;
}

export type PaymentProvider = "demo_sandbox" | "mtn_momo" | "orange_money" | "admin_grant";
export type PaymentStatus = "pending" | "succeeded" | "failed" | "expired" | "refunded";

export interface PaymentTransaction {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  planId: string;
  planName: string;
  amountXaf: number;
  currency: "XAF";
  provider: PaymentProvider;
  phoneNumber?: string;
  status: PaymentStatus;
  reference: string;
  createdAt: string;
  updatedAt: string;
  expiresAt?: string;
  note?: string;
}

export interface OfficialFlashcardDeck extends FlashcardDeck {
  level: string;
  isPublished: boolean;
  updatedAt?: string;
}

export interface OfficialMockExam {
  id: string;
  title: string;
  subject: string;
  level: string;
  difficulty: "Foundation" | "Standard" | "Challenge";
  durationMinutes: number;
  questions: ExamQuestion[];
  isPublished: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminBattleSummary {
  id: string;
  challengerId: string;
  challengerName: string;
  opponentId: string;
  opponentName: string;
  subject: string;
  level: string;
  status: BattleStatus;
  challengerScore: number;
  opponentScore: number;
  createdAt: string;
  finishedAt?: string;
}

export type AuditLogCategory = "auth" | "session" | "admin" | "moderation" | "billing" | "rgpd";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  event: string;
  category?: AuditLogCategory;
  actorId?: string;
  actorEmail?: string;
  actorName?: string;
  actorRole?: UserRole;
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  ip?: string;
  userAgent?: string;
  details?: string;
}

export interface UserSessionSummary {
  id: string;
  deviceLabel: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: number;
  isCurrent: boolean;
}

export interface RbacRoleMatrixRow {
  role: UserRole;
  labelEn: string;
  labelFr: string;
  descEn: string;
  descFr: string;
  permissions: AdminPermission[];
  userCount: number;
}
