export type ThemeModeSetting = "system" | "light" | "dark";
export type AppLanguage = "en" | "fr";

export interface MaintenanceStatus {
  enabled: boolean;
  message: string;
  eta?: string | null;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  isVerified: boolean;
  preferredLanguage: AppLanguage;
  countryCode: string;
  educationSystem: string;
  level: string;
  program: string;
  subjects: string[];
  goal: string;
  targetExamDateMillis: number;
  studyWindows: string[];
  explanationStyle: string;
  allowNotifications: boolean;
  onboardingCompleted: boolean;
  avatarLocalPath?: string | null;
}

export interface ExamCountdown {
  examName: string;
  targetDateMillis: number;
  daysRemaining: number;
}

export interface TodayFocus {
  sessionId: string;
  title: string;
  subject: string;
  topic: string;
  objective: string;
  durationMinutes: number;
}

export interface ReadinessBreakdown {
  knowledge: number;
  practice: number;
  retention: number;
  consistency: number;
}

export interface WeakTopic {
  subject: string;
  topic: string;
  mastery: number;
}

export interface TopicMasteryItem {
  subject: string;
  topic: string;
  mastery: number;
  questionsSeen: number;
  questionsCorrect: number;
  minutesStudied: number;
}

export interface RecentActivity {
  sessionId: string;
  title: string;
  subject: string;
  durationMinutes: number;
  completedAtMillis: number;
}

export interface DashboardData {
  streakDays: number;
  examCountdown: ExamCountdown | null;
  todayFocus: TodayFocus | null;
  readinessScore: number;
  readinessBreakdown: ReadinessBreakdown;
  weakTopics: WeakTopic[];
  recentActivity: RecentActivity[];
}

export interface HeatmapDay {
  date: string;
  minutes: number;
  sessions: number;
  flashcards: number;
  exams: number;
  activityLevel: number;
}

export interface ProgressRecommendation {
  actionType: string;
  subject: string;
  topic: string;
  title: string;
  reason: string;
  estimatedMinutes: number;
  deepLink: string;
}

export interface ProgressAnalyticsSummary {
  currentStreak: number;
  longestStreak: number;
  totalXp: number;
  totalMinutes: number;
  sessionsCompleted: number;
  flashcardsReviewed: number;
  examsCompleted: number;
  readinessScore: number;
  readinessBreakdown: ReadinessBreakdown;
}

export interface StudySession {
  id: string;
  planId: string;
  title: string;
  subject: string;
  topic: string;
  objective: string;
  scheduledForMillis: number;
  durationMinutes: number;
  status: "scheduled" | "in_progress" | "completed" | string;
}

export interface StudyPlan {
  id: string;
  planType: "exam" | "subject" | string;
  title: string;
  subject: string;
  examSystem: string;
  examLevel: string;
  targetDateMillis: number;
  dailyMinutes: number;
  isActive: boolean;
  sessions: StudySession[];
}

export interface ToolUsage {
  name: string;
  detail?: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | string;
  content: string;
  attachmentLabel?: string | null;
  attachmentPreviewUrl?: string | null;
  toolsUsed: ToolUsage[];
  createdAtMillis: number;
}

export interface Conversation {
  id: string;
  title: string;
  subject?: string | null;
  messages: ChatMessage[];
  updatedAtMillis: number;
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAtMillis: number;
}

export interface Deck {
  id: string;
  title: string;
  subject: string;
  description: string;
  cards: Flashcard[];
  serverCardCount?: number | null;
  serverDueCount?: number | null;
}

export interface MockQuestionOption {
  label: string;
  text: string;
}

export interface MockQuestion {
  id: string;
  position: number;
  topic: string;
  questionType: "mcq" | "true_false" | "short_answer" | string;
  prompt: string;
  options: MockQuestionOption[];
  correctAnswer?: string | null;
  explanation?: string | null;
  points: number;
}

export interface AnswerResult {
  questionId: string;
  userAnswer?: string | null;
  isCorrect: boolean;
  correctAnswer: string;
  explanation?: string | null;
}

export interface TopicStat {
  total: number;
  correct: number;
}

export interface MockExam {
  id: string;
  title: string;
  subject: string;
  academicLevel: string;
  difficulty: string;
  durationMinutes: number;
  status: "ready" | "in_progress" | "graded" | string;
  serverQuestionCount: number;
  questions: MockQuestion[];
  answers: Record<string, string>;
  answerResults: AnswerResult[];
  topicBreakdown: Record<string, TopicStat>;
  score?: number | null;
  correctCount?: number | null;
  wrongCount?: number | null;
  skippedCount?: number | null;
  feedbackSummary?: string | null;
  createdAtMillis: number;
}

export interface PastPaper {
  id: string;
  title: string;
  subject: string;
  examSystem: string;
  examLevel: string;
  examYear: number;
  session: string;
  language: string;
  fileName: string;
  fileSizeLabel: string;
  downloadCount: number;
  localFilePath?: string | null;
  samplePages?: string[];
}

export interface ContributedDocument {
  id: string;
  title: string;
  subject: string;
  examSystem: string;
  examLevel: string;
  description: string;
  contentText: string;
  fileName: string;
  status: string;
  creditsAwarded: number;
  createdAtMillis: number;
}

export interface GroupMessage {
  id: string;
  senderName: string;
  content: string;
  isMe: boolean;
  sentAtMillis: number;
}

export interface StudyGroup {
  id: string;
  name: string;
  subject: string;
  examLevel: string;
  memberCount: number;
  isMember: boolean;
  messages: GroupMessage[];
}

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  description: string;
  tier: string;
  amountMinor: number;
  currency: string;
  billingCycle: string;
  features: string[];
}

export interface ActiveSubscription {
  id: string;
  status: string;
  planName: string;
  tier: string;
  periodEnd?: string | null;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt?: string | null;
}

export interface NotificationPrefs {
  enabled: boolean;
  sessionReminders: boolean;
  examCountdown: boolean;
  streakReminders: boolean;
}

export interface SupportMessage {
  id: string;
  authorEmail?: string | null;
  body: string;
  isAdmin: boolean;
  createdAt?: string | null;
}

export interface SupportTicket {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt?: string | null;
  messages: SupportMessage[];
}

export interface MindoraState {
  isAuthenticated: boolean;
  isLoading: boolean;
  isOffline: boolean;
  maintenance: MaintenanceStatus;
  pendingOtpEmail: string | null;
  errorMessage: string | null;
  infoMessage: string | null;
  profile: UserProfile;
  themeMode: ThemeModeSetting;
  language: AppLanguage;
  streakDays: number;
  creditsBalance: number;
  dashboardData: DashboardData | null;
  topicMasteries: TopicMasteryItem[];
  totalMinutesStudied: number;
  sessionsCompleted: number;
  flashcardsReviewed: number;
  mockExamsCompleted: number;
  averageExamScore: number | null;
  progressSummary: ProgressAnalyticsSummary | null;
  activityHeatmap: HeatmapDay[];
  progressRecommendation: ProgressRecommendation | null;
  plans: StudyPlan[];
  conversations: Conversation[];
  activeConversationId: string | null;
  aiSending: boolean;
  decks: Deck[];
  mockExams: MockExam[];
  pastPapers: PastPaper[];
  documents: ContributedDocument[];
  studyGroups: StudyGroup[];
  activeGroupPresence: number;
  plansCatalog: SubscriptionPlan[];
  activeSubscription: ActiveSubscription | null;
  notifications: AppNotification[];
  notificationPrefs: NotificationPrefs;
  tickets: SupportTicket[];
  activeTicket: SupportTicket | null;
}
