import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { App as CapApp } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Network } from "@capacitor/network";
import { PushNotifications } from "@capacitor/push-notifications";
import {
  AboutMetadata,
  AchievementCatalogItem,
  AdminActivityEvent,
  AdminAnalyticsEngagement,
  AdminAnalyticsFunnel,
  AdminAnalyticsOverview,
  AdminAnalyticsRetention,
  AdminBattleSummary,
  AdminContributionItem,
  AdminGroupSummary,
  AdminMessageRecord,
  AdminMetricsPayload,
  AdminOverviewPayload,
  AdminUserActivityPayload,
  AdminUserSummary,
  AnalyticsEventRecord,
  AnalyticsPeriod,
  AiConversation,
  AiErrorKind,
  AiMessage,
  AiMessageFeedback,
  AiTutorMode,
  AppLanguage,
  AppNotification,
  AppTheme,
  AuditLogEntry,
  BattleRecord,
  BetaFeedbackDeviceInfo,
  BetaFeedbackItem,
  BetaFeedbackStatus,
  BetaFeedbackType,
  ChatMessageType,
  CommunityPost,
  CommunityResourceType,
  ContentReport,
  DirectConversation,
  DirectMessage,
  DocumentRecord,
  ExamStatus,
  MessageReactionEntry,
  UserPresenceStatus,
  FaqEntry,
  FlashcardDeck,
  FollowerSummary,
  FriendScoreSummary,
  GroupMessage,
  LeaderboardEntry,
  MaintenanceState,
  MistakeEntry,
  MockExam,
  NotificationPrefs,
  OfficialFlashcardDeck,
  OfficialMockExam,
  PastPaper,
  PaymentProvider,
  PaymentStatus,
  PaymentTransaction,
  PeerProfileSummary,
  ProgressSummary,
  PublicProfilePayload,
  PublicReviewRecord,
  PublicSettingsCatalog,
  QuizGenerateRequest,
  QuizGenerateResponse,
  QuotaConfig,
  QuotaSummary,
  RbacRoleMatrixRow,
  ReportTargetType,
  SessionStatus,
  SharedChatSnapshot,
  Sm2Engine,
  StudyGroup,
  StudyPlan,
  StudySession,
  SubjectReadiness,
  SubscriptionPlan,
  SupportContact,
  SupportTicket,
  UserAchievement,
  UserProfile,
  UserRole,
  UserSessionSummary,
  isAdminRole,
} from "../types/mindora";
import { DEFAULT_CLIENT_FAQ_ENTRIES, DEFAULT_PUBLIC_SETTINGS } from "../data/seedCatalog";
import { evaluateMathExpression } from "../utils/mathEvaluator";
import { triggerConfetti, triggerHaptic } from "../utils/feedback";
import {
  clearAuthTokens,
  getAccessToken,
  getAiConsent,
  getAiConsentSync,
  getRefreshToken,
  getWelcomeOnboardingDone,
  getWelcomeOnboardingDoneSync,
  hasUserCompletedOnboardingSync,
  hydrateTokensFromNative,
  persistAuthTokens,
  persistUserOnboardingDone,
  setAiConsent,
  setWelcomeOnboardingDone as persistWelcomeOnboardingDone,
} from "../utils/authStorage";
import { identifyUser, resetAnalytics, trackEvent } from "../utils/analytics";
import { API_FETCH_TIMEOUT_MS, isCapacitorNative, resolveApiUrl } from "../utils/apiBase";
import {
  enqueueOfflineMutation,
  extractPendingPlannerIds,
  getOfflineOutbox,
  getOfflinePapersIndex,
  loadFavoritesLocal,
  loadOfflineDecksSnapshot,
  loadOfflineMistakes,
  OfflinePaperEntry,
  removeOfflinePdf,
  replaceOfflineOutbox,
  saveFavoritesLocal,
  saveOfflineDecksSnapshot,
  saveOfflineMistakes,
} from "../utils/offlineStore";
import {
  safeLocalStorageSet,
  StorageQuotaAlert,
  subscribeStorageQuotaExceeded,
} from "../utils/storageManager";
import {
  cancelManagedDownload,
  DownloadTaskState,
  pauseManagedDownload,
  removeManagedDownload,
  resumeManagedDownload,
  startManagedDownload,
  StartDownloadOptions,
  subscribeDownloadTasks,
} from "../utils/downloadManager";
import { mergeMistakesFromExam, sortMistakesList } from "../utils/mistakes";
import { dismissTopModal } from "../utils/backNavigation";
import { getNativePlatform, isFirebasePushAvailable, isPluginAvailable } from "../utils/capacitorSafe";
import { recordDiagnosticBreadcrumb } from "../utils/sentry";
import {
  buildStudyReminderCopy,
  loadLocalReminderPrefs,
  markInAppReminderShownToday,
  normalizeReminderTime,
  syncLocalStudyReminder,
  syncPlannerSessionReminders,
  triggerTestStudyReminder,
  wasInAppReminderShownToday,
} from "../utils/localReminders";

const UI_PREF_KEY = "mindora_ui_prefs_v2";
const OFFLINE_WORKSPACE_CACHE_KEY = "mindora_offline_workspace_v1";

export interface ToastItem {
  id: string;
  message: string;
  variant: "success" | "info" | "error";
}

export interface SendRichMessageInput {
  content: string;
  messageType?: ChatMessageType;
  mediaUrl?: string;
  mediaName?: string;
  mediaMime?: string;
  mediaDurationSec?: number;
  replyToId?: string;
}

interface MindoraState {
  isAuthenticated: boolean;
  pendingVerificationEmail: string | null;
  language: AppLanguage;
  theme: AppTheme;
  user: UserProfile;
  progress: ProgressSummary;
  settings: PublicSettingsCatalog;
  studyPlans: StudyPlan[];
  pastPapers: PastPaper[];
  documents: DocumentRecord[];
  decks: FlashcardDeck[];
  officialDecks: OfficialFlashcardDeck[];
  mockExams: MockExam[];
  officialMockExams: OfficialMockExam[];
  paymentTransactions: PaymentTransaction[];
  mistakes: MistakeEntry[];
  conversations: AiConversation[];
  activeConversationId: string;
  studyGroups: StudyGroup[];
  directConversations: DirectConversation[];
  achievementsCatalog: AchievementCatalogItem[];
  userAchievements: UserAchievement[];
  battles: BattleRecord[];
  friends: FriendScoreSummary[];
  notifications: AppNotification[];
  notificationPrefs: NotificationPrefs;
  supportTickets: SupportTicket[];
  supportContacts: SupportContact[];
  faqEntries: FaqEntry[];
  aboutMetadata: AboutMetadata | null;
  publicReviews: PublicReviewRecord[];
  publicPlans: SubscriptionPlan[];
  maintenance: MaintenanceState;
}

const EMPTY_USER: UserProfile = {
  id: "",
  name: "",
  email: "",
  phone: "",
  bio: "",
  dateOfBirth: "",
  city: "",
  school: "",
  fieldOfStudy: "",
  publicProfile: true,
  followersCount: 0,
  followingCount: 0,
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
  role: "student",
  friendIds: [],
  favoriteIds: [],
  xp: 0,
  battlesWon: 0,
};

const EMPTY_PROGRESS: ProgressSummary = {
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

function detectBrowserLanguage(): AppLanguage {
  try {
    // Sécurisé pour les WebViews Android
    const deviceLanguage =
      typeof navigator !== "undefined" && navigator.language
        ? navigator.language.split("-")[0].toLowerCase()
        : "fr"; // fallback par défaut (FR pour le Cameroun)

    // Forcer FR ou EN
    const initialLang = ["fr", "en"].includes(deviceLanguage) ? deviceLanguage : "fr";
    return initialLang === "en" ? AppLanguage.EN : AppLanguage.FR;
  } catch {
    return AppLanguage.FR;
  }
}

function loadUiPrefs(): { language: AppLanguage; theme: AppTheme } {
  try {
    const raw = localStorage.getItem(UI_PREF_KEY);
    if (!raw) return { language: detectBrowserLanguage(), theme: AppTheme.SYSTEM };
    const parsed = JSON.parse(raw) as Partial<{ language: AppLanguage; theme: AppTheme }> | null;
    if (!parsed || typeof parsed !== "object") {
      return { language: detectBrowserLanguage(), theme: AppTheme.SYSTEM };
    }
    return {
      language:
        parsed.language === AppLanguage.FR
          ? AppLanguage.FR
          : parsed.language === AppLanguage.EN
            ? AppLanguage.EN
            : detectBrowserLanguage(),
      theme:
        parsed.theme === AppTheme.DARK || parsed.theme === AppTheme.LIGHT
          ? parsed.theme
          : AppTheme.SYSTEM,
    };
  } catch {
    return { language: detectBrowserLanguage(), theme: AppTheme.SYSTEM };
  }
}

function buildEmptyState(): MindoraState {
  const prefs = loadUiPrefs();
  return {
    isAuthenticated: false,
    pendingVerificationEmail: null,
    language: prefs.language,
    theme: prefs.theme,
    user: EMPTY_USER,
    progress: EMPTY_PROGRESS,
    settings: DEFAULT_PUBLIC_SETTINGS,
    studyPlans: [],
    pastPapers: [],
    documents: [],
    decks: [],
    officialDecks: [],
    mockExams: [],
    officialMockExams: [],
    paymentTransactions: [],
    mistakes: [],
    conversations: [],
    activeConversationId: "",
    studyGroups: [],
    directConversations: [],
    achievementsCatalog: [],
    userAchievements: [],
    battles: [],
    friends: [],
    notifications: [],
    notificationPrefs: {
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
      sessionRemindersEnabled: true,
    },
    supportTickets: [],
    supportContacts: [],
    faqEntries: DEFAULT_CLIENT_FAQ_ENTRIES,
    aboutMetadata: null,
    publicReviews: [],
    publicPlans: [],
    maintenance: {
      enabled: false,
      messageEn: "MINDORA is undergoing scheduled maintenance.",
      messageFr: "MINDORA est en maintenance planifiée.",
    },
  };
}

function getHashRoute(): string {
  const hash = window.location.hash.replace(/^#/, "");
  const native = isCapacitorNative();
  const seen = getWelcomeOnboardingDoneSync();
  if (hash) {
    if (native && seen && (hash === "/" || hash === "/welcome")) {
      return "/login";
    }
    return hash;
  }
  const pathname = window.location.pathname || "/";
  if (native && (pathname === "/" || pathname === "/index.html")) {
    return seen ? "/login" : "/welcome";
  }
  if (pathname !== "/" && pathname !== "/index.html") {
    return `${pathname}${window.location.search || ""}`;
  }
  return "/";
}

function saveOfflineWorkspaceCache(payload: WorkspacePayload): void {
  try {
    safeLocalStorageSet(OFFLINE_WORKSPACE_CACHE_KEY, JSON.stringify(payload), "workspace_cache");
  } catch {
    // Ignore serialization errors
  }
}

function loadOfflineWorkspaceCache(): WorkspacePayload | null {
  try {
    const raw = localStorage.getItem(OFFLINE_WORKSPACE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspacePayload | null;
    if (!parsed || !parsed.user || !parsed.user.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

function clearOfflineWorkspaceCache(): void {
  try {
    localStorage.removeItem(OFFLINE_WORKSPACE_CACHE_KEY);
  } catch {
    // Ignore
  }
}

function isNetworkOrHtmlError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: string; message?: string; status?: number; isNonJson?: boolean };
  if (e.isNonJson) return true;
  if (e.name === "AbortError" || e.name === "TypeError") return true;
  if (typeof e.status === "number" && e.status >= 502) return true;
  const msg = (e.message || "").toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("network") ||
    msg.includes("non-json") ||
    msg.includes("timeout") ||
    msg.includes("load failed")
  );
}

function currentTimeHHMM(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 5);
}

let refreshInFlight: Promise<string | null> | null = null;
let onAuthExpiredHandler: (() => void) | null = null;

async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const refreshToken = getRefreshToken();
      const resp = await fetch(resolveApiUrl("/api/auth/refresh"), {
        method: "POST",
        credentials: "include",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "mindora-web",
        },
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
      if (!resp.ok) {
        await clearAuthTokens();
        onAuthExpiredHandler?.();
        return null;
      }
      const data = (await resp.json().catch(() => ({}))) as {
        token?: string;
        accessToken?: string;
        refreshToken?: string;
      };
      const nextAccess = data.accessToken || data.token || null;
      if (!nextAccess) {
        await clearAuthTokens();
        onAuthExpiredHandler?.();
        return null;
      }
      await persistAuthTokens(nextAccess, data.refreshToken);
      return nextAccess;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

const NO_REFRESH_PATHS = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/verify-otp",
  "/api/auth/send-otp",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/refresh",
  "/api/auth/logout",
];

type ApiFetchOptions = RequestInit & {
  timeoutMs?: number;
  maxAttempts?: number;
};

async function authFetchRaw(url: string, options: ApiFetchOptions = {}): Promise<Response> {
  const { timeoutMs, maxAttempts: _ignoredAttempts, ...fetchOptions } = options;
  const effectiveTimeout = timeoutMs ?? API_FETCH_TIMEOUT_MS;
  const makeHeaders = (token: string | null): Headers => {
    const headers = new Headers(fetchOptions.headers || {});
    headers.set("X-Requested-With", "mindora-web");
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  };

  const resolvedUrl = resolveApiUrl(url);
  const fetchWithTimeout = async (headers: Headers): Promise<Response> => {
    if (fetchOptions.signal) {
      return fetch(resolvedUrl, {
        ...fetchOptions,
        headers,
        credentials: "include",
      });
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), effectiveTimeout);
    try {
      return await fetch(resolvedUrl, {
        ...fetchOptions,
        headers,
        credentials: "include",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let resp = await fetchWithTimeout(makeHeaders(getAccessToken()));

  if (resp.status === 401 && !NO_REFRESH_PATHS.some((p) => url.startsWith(p))) {
    const refreshed = await refreshAccessTokenSingleFlight();
    if (refreshed) {
      resp = await fetchWithTimeout(makeHeaders(refreshed));
    } else {
      await clearAuthTokens();
      onAuthExpiredHandler?.();
    }
  }
  return resp;
}

export async function apiFetch<T = unknown>(
  url: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set("X-Requested-With", "mindora-web");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const method = (options.method || "GET").toUpperCase();
  const maxAttempts = options.maxAttempts ?? (method === "GET" ? 3 : 1);

  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const resp = await authFetchRaw(url, {
        ...options,
        headers,
      });
      const contentType = (resp.headers.get("content-type") || "").toLowerCase();
      if (resp.ok && !contentType.includes("application/json")) {
        const err = new Error("API endpoint returned a non-JSON response.") as Error & {
          status?: number;
          isNonJson?: boolean;
        };
        err.isNonJson = true;
        throw err;
      }
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        const err = new Error((data as { error?: string }).error || `HTTP ${resp.status}`) as Error & {
          status?: number;
          data?: Record<string, unknown>;
        };
        err.status = resp.status;
        err.data = data as Record<string, unknown>;
        // Retry 502/503/504 on GET only
        if (method === "GET" && resp.status >= 502 && attempt < maxAttempts - 1) {
          lastErr = err;
          await new Promise((r) => setTimeout(r, 250 * Math.pow(2, attempt)));
          continue;
        }
        throw err;
      }
      return data as T;
    } catch (err) {
      const typed = err as { status?: number };
      if (method === "GET" && !typed.status && attempt < maxAttempts - 1) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 250 * Math.pow(2, attempt)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function apiFormFetch<T = unknown>(url: string, formData: FormData): Promise<T> {
  const resp = await authFetchRaw(url, {
    method: "POST",
    body: formData,
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error((data as { error?: string }).error || `HTTP ${resp.status}`) as Error & {
      status?: number;
      data?: Record<string, unknown>;
    };
    err.status = resp.status;
    err.data = data as Record<string, unknown>;
    throw err;
  }
  return data as T;
}

async function xhrUploadWithProgress<T = unknown>(
  url: string,
  body: FormData | string,
  options?: { contentType?: string; onProgress?: (percent: number) => void }
): Promise<T> {
  const sendOnce = (token: string | null) =>
    new Promise<{ status: number; data: Record<string, unknown> }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", resolveApiUrl(url), true);
      xhr.withCredentials = true;
      xhr.setRequestHeader("X-Requested-With", "mindora-web");
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      if (options?.contentType) xhr.setRequestHeader("Content-Type", options.contentType);

      if (xhr.upload && options?.onProgress) {
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            options.onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
          }
        };
      }

      xhr.onload = () => {
        let parsed: Record<string, unknown> = {};
        try {
          parsed = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : {};
        } catch {
          parsed = {};
        }
        resolve({ status: xhr.status, data: parsed });
      };
      xhr.onerror = () => reject(new Error("Network error while uploading file."));
      xhr.onabort = () => reject(new Error("Upload cancelled."));
      xhr.send(body);
    });

  let result = await sendOnce(getAccessToken());
  if (result.status === 401) {
    const refreshed = await refreshAccessTokenSingleFlight();
    if (refreshed) {
      result = await sendOnce(refreshed);
    } else {
      await clearAuthTokens();
      onAuthExpiredHandler?.();
    }
  }
  if (result.status < 200 || result.status >= 300) {
    const msg =
      typeof result.data.error === "string" ? result.data.error : `HTTP ${result.status}`;
    const err = new Error(msg) as Error & { status?: number; data?: Record<string, unknown> };
    err.status = result.status;
    err.data = result.data;
    throw err;
  }
  options?.onProgress?.(100);
  return result.data as T;
}

interface WorkspacePayload {
  user: UserProfile;
  progress: ProgressSummary;
  settings: PublicSettingsCatalog;
  studyPlans: StudyPlan[];
  decks: FlashcardDeck[];
  officialDecks?: OfficialFlashcardDeck[];
  mockExams: MockExam[];
  officialMockExams?: OfficialMockExam[];
  paymentTransactions?: PaymentTransaction[];
  mistakes?: MistakeEntry[];
  documents: DocumentRecord[];
  conversations: AiConversation[];
  pastPapers: PastPaper[];
  studyGroups: StudyGroup[];
  directConversations: DirectConversation[];
  achievementsCatalog: AchievementCatalogItem[];
  userAchievements: UserAchievement[];
  battles: BattleRecord[];
  friends?: FriendScoreSummary[];
  notifications: AppNotification[];
  notificationPrefs: NotificationPrefs;
  supportTickets: SupportTicket[];
  supportContacts?: SupportContact[];
  faqEntries?: FaqEntry[];
  aboutMetadata?: AboutMetadata;
  maintenance: MaintenanceState;
}

interface MindoraContextValue {
  state: MindoraState;
  isLoadingWorkspace: boolean;
  isSlowServerWakeup: boolean;
  isWakingBackend: boolean;
  welcomeOnboardingDone: boolean;
  completeWelcomeOnboarding: (nextRoute?: string) => Promise<void>;
  workspaceError: string | null;
  currentPath: string;
  hasNativeApk: boolean;
  isOffline: boolean;
  backendOffline: boolean;
  hasAiConsent: boolean;
  aiConsentModalOpen: boolean;
  ensureAiConsent: () => Promise<boolean>;
  resolveAiConsentPrompt: (accepted: boolean) => Promise<void>;
  revokeAiConsent: () => Promise<void>;
  favorites: string[];
  toggleFavorite: (itemId: string) => Promise<boolean>;
  offlinePapersIndex: Record<string, OfflinePaperEntry>;
  refreshOfflinePapersIndex: () => Promise<void>;
  downloadTasks: Record<string, DownloadTaskState>;
  storageQuotaWarning: StorageQuotaAlert | null;
  dismissStorageQuotaWarning: () => void;
  toasts: ToastItem[];
  showToast: (message: string, variant?: ToastItem["variant"]) => void;
  dismissToast: (id: string) => void;
  quotaAlert: {
    code: "QUOTA_EXCEEDED" | "SUBSCRIPTION_EXPIRED";
    message: string;
    quotaSummary?: QuotaSummary;
  } | null;
  dismissQuotaAlert: () => void;
  navigate: (path: string) => void;
  goBack: () => void;
  refreshWorkspace: () => Promise<void>;
  retryBackendConnection: () => Promise<void>;
  enterOfflineMode: () => void;
  checkForUpdates: (installedVersion?: string) => Promise<{
    clientVersion: string;
    latestVersion: string;
    minSupportedVersion: string;
    updateAvailable: boolean;
    releaseNotesEn: string[];
    releaseNotesFr: string[];
    downloadUrl: string;
    checkedAt: string;
  } | null>;

  // Derived metrics
  unreadNotificationCount: number;
  unreadDmCount: number;
  unreadGroupCount: number;
  presenceMap: Record<string, UserPresenceStatus>;
  totalDueFlashcards: number;
  totalFlashcards: number;
  examReadinessPercent: number;
  daysUntilExam: number | null;
  subjectReadinessList: SubjectReadiness[];
  todaySessions: StudySession[];
  averageExamScore: number | null;

  // Auth & Onboarding
  login: (
    email: string,
    password: string,
    totpCode?: string
  ) => Promise<{
    ok: boolean;
    needsVerification?: boolean;
    needsTotp?: boolean;
    retryAfterSeconds?: number;
    attemptsRemaining?: number;
    error?: string;
  }>;
  setupTwoFactor: (
    code?: string,
    rotate?: boolean
  ) => Promise<{ ok: boolean; totpEnabled?: boolean; secret?: string; otpauthUrl?: string; error?: string }>;
  disableTwoFactor: (
    password?: string,
    code?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  register: (name: string, email: string, phone: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  verifyOtp: (code: string) => Promise<{ ok: boolean; error?: string }>;
  resendOtp: () => Promise<{ ok: boolean; cooldownSeconds?: number; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; cooldownSeconds?: number; error?: string }>;
  confirmPasswordReset: (
    email: string,
    code: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
    revokeOtherSessions?: boolean
  ) => Promise<{ ok: boolean; revokedOtherCount?: number; error?: string }>;
  fetchActiveSessions: () => Promise<UserSessionSummary[]>;
  revokeSession: (
    sessionId: string
  ) => Promise<{ ok: boolean; revokedCurrent?: boolean; error?: string }>;
  revokeAllOtherSessions: (
    includeCurrent?: boolean
  ) => Promise<{ ok: boolean; revokedCount?: number; error?: string }>;
  logout: () => Promise<void>;
  exportAccountData: () => Promise<boolean>;
  deleteAccount: (password: string) => Promise<{ ok: boolean; error?: string }>;
  updateOnboarding: (patch: Partial<UserProfile>) => void;
  completeOnboarding: () => Promise<boolean>;

  // Settings, Profile & Custom Subjects
  setLanguage: (lang: AppLanguage) => void;
  setTheme: (theme: AppTheme) => void;
  updateProfile: (
    patch: Partial<UserProfile> & { email?: string }
  ) => Promise<{ ok: boolean; emailVerificationRequired?: boolean; pendingEmail?: string; error?: string }>;
  verifyEmailChangeOtp: (code: string) => Promise<{ ok: boolean; error?: string }>;
  addCustomSubject: (name: string, level?: string) => Promise<boolean>;
  deleteCustomSubject: (id: string) => Promise<void>;

  // Planner
  pendingPlannerSessionIds: string[];
  pendingPlannerPlanIds: string[];
  syncPendingChanges: () => Promise<void>;
  createStudyPlan: (input: {
    title: string;
    examName: string;
    examDate: string;
    subjects: string[];
    dailyMinutes: number;
  }) => Promise<string | null>;
  createStudySession: (input: {
    planId?: string;
    subject: string;
    topic: string;
    scheduledDate: string;
    scheduledTime: string;
    durationMinutes: number;
    notes?: string;
    source?: "plan" | "manual" | "mistakes";
  }) => Promise<StudySession | null>;
  updateStudySession: (
    sessionId: string,
    patch: {
      status?: SessionStatus;
      scheduledDate?: string;
      scheduledTime?: string;
      durationMinutes?: number;
      topic?: string;
      subject?: string;
      notes?: string;
    }
  ) => Promise<boolean>;
  rescheduleStudySession: (
    sessionId: string,
    scheduledDate: string,
    scheduledTime?: string
  ) => Promise<boolean>;
  deleteStudySession: (sessionId: string) => Promise<boolean>;
  completeStudySession: (sessionId: string, notes?: string) => Promise<void>;
  markSessionStatus: (sessionId: string, status: SessionStatus) => Promise<void>;
  deleteStudyPlan: (planId: string) => Promise<void>;

  // Past Papers & Documents
  toggleDownloadPaper: (paperId: string) => Promise<void>;
  startOfflineDownload: (options: StartDownloadOptions) => Promise<boolean>;
  pauseOfflineDownload: (id: string) => void;
  cancelOfflineDownload: (id: string) => void;
  resumeOfflineDownload: (options: StartDownloadOptions) => Promise<boolean>;
  removeOfflineDownload: (id: string) => Promise<void>;
  contributeDocument: (input: {
    title: string;
    subject: string;
    level: string;
    country: string;
    year?: number;
    fileType: string;
    fileSizeKb: number;
    excerpt: string;
  }) => Promise<boolean>;

  // Flashcards
  createDeck: (title: string, subject: string, description: string) => Promise<string | null>;
  updateDeck: (
    deckId: string,
    patch: { title?: string; subject?: string; description?: string }
  ) => Promise<boolean>;
  deleteDeck: (deckId: string) => Promise<boolean>;
  addCard: (deckId: string, front: string, back: string, hint?: string) => Promise<void>;
  updateCard: (
    deckId: string,
    cardId: string,
    patch: { front?: string; back?: string; hint?: string }
  ) => Promise<boolean>;
  deleteCard: (deckId: string, cardId: string) => Promise<void>;
  reviewCard: (deckId: string, cardId: string, quality: number) => Promise<void>;
  generateAiFlashcards: (deckId: string, topic: string, count: number) => Promise<boolean>;
  generateFlashcardsFromDocument: (input: {
    file: File;
    subject?: string;
    deckId?: string;
    count?: number;
  }) => Promise<{ deckId?: string; cardsCount: number } | null>;
  cloneOfficialDeck: (officialDeckId: string) => Promise<string | null>;

  // Mock Exams & Quiz Generator (W6)
  createMockExam: (input: {
    title: string;
    subject: string;
    difficulty: "Foundation" | "Standard" | "Challenge";
    durationMinutes: number;
    count: number;
    useAi: boolean;
  }) => Promise<string | null>;
  startOfficialMockExam: (officialExamId: string) => Promise<string | null>;
  generateQuiz: (input: QuizGenerateRequest) => Promise<QuizGenerateResponse | null>;
  saveExamAnswer: (examId: string, questionId: string, answer: string) => Promise<void>;
  submitMockExam: (examId: string, timeSpentSeconds: number) => Promise<void>;
  fetchMistakes: (filters?: {
    subject?: string;
    sourceType?: string;
    status?: string;
  }) => Promise<MistakeEntry[]>;
  reviewMistake: (
    mistakeId: string,
    selectedAnswer: string
  ) => Promise<{ ok: boolean; isCorrect: boolean; mistake?: MistakeEntry }>;

  // AI Tutor
  createConversation: (subject?: string, mode?: AiTutorMode, attachedDocumentId?: string) => Promise<string | null>;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => Promise<void>;
  clearAllConversations: () => Promise<boolean>;
  submitAiFeedback: (
    conversationId: string,
    messageId: string,
    rating: AiMessageFeedback,
    comment?: string
  ) => Promise<boolean>;
  shareConversation: (id: string) => Promise<{ shareId: string; shareHashUrl: string; snapshot: SharedChatSnapshot } | null>;
  revokeSharedConversation: (shareId: string) => Promise<boolean>;
  importSharedConversation: (shareId: string) => Promise<string | null>;
  sendAiMessage: (input: {
    conversationId?: string;
    text: string;
    subject: string;
    mode?: AiTutorMode;
    attachedDocumentId?: string;
    imageDataUrl?: string;
  }) => Promise<void>;
  reportAiMessage: (messageContent: string, reason: string) => Promise<void>;

  // Media Upload & Resource Share (Q3/Q4 + Lot 3)
  uploadMediaFile: (
    input: {
      filename: string;
      mimeType: string;
      dataBase64: string;
    },
    onProgress?: (percent: number) => void
  ) => Promise<{ url: string; mediaName: string; mediaMime: string } | null>;
  shareResourceToPeers: (input: {
    resourceType: "document" | "past_paper" | "flashcard_deck";
    resourceId: string;
    friendIds: string[];
    groupIds: string[];
    note?: string;
  }) => Promise<boolean>;

  // Groups (Q1, Q2, Q3)
  fetchStudyGroups: (filters?: {
    subject?: string;
    level?: string;
    language?: string;
    q?: string;
    officialOnly?: boolean;
  }) => Promise<StudyGroup[]>;
  fetchRecommendedGroups: () => Promise<StudyGroup[]>;
  fetchStudyGroupDetail: (groupId: string) => Promise<StudyGroup | null>;
  createStudyGroup: (input: {
    name: string;
    subject: string;
    level: string;
    language?: AppLanguage;
    description: string;
    rules?: string;
    visibility?: "public" | "private";
    coverImageUrl?: string;
    isOfficial?: boolean;
  }) => Promise<StudyGroup | null>;
  updateStudyGroup: (groupId: string, patch: Partial<StudyGroup>) => Promise<StudyGroup | null>;
  deleteStudyGroup: (groupId: string) => Promise<boolean>;
  toggleJoinGroup: (groupId: string) => Promise<void>;
  joinGroupByCode: (inviteCode: string) => Promise<StudyGroup | null>;
  generateGroupInvite: (groupId: string, regenerate?: boolean) => Promise<string | null>;
  updateGroupPreference: (groupId: string, notificationPref: "all" | "mentions" | "muted") => Promise<void>;
  promoteGroupMember: (groupId: string, targetUserId: string, role: "admin" | "member") => Promise<StudyGroup | null>;
  banGroupMember: (groupId: string, targetUserId: string) => Promise<StudyGroup | null>;
  sendGroupMessage: (groupId: string, contentOrInput: string | SendRichMessageInput) => Promise<void>;
  editGroupMessage: (groupId: string, messageId: string, content: string) => Promise<void>;
  deleteGroupMessage: (groupId: string, messageId: string) => Promise<void>;
  markGroupReadAll: (groupId: string) => Promise<void>;
  toggleGroupReaction: (groupId: string, messageId: string, emoji: string) => Promise<MessageReactionEntry[] | null>;
  fetchGroupMessagesPage: (
    groupId: string,
    opts?: { limit?: number; before?: string; q?: string; sender?: string; date?: string; filter?: string }
  ) => Promise<{ messages: GroupMessage[]; hasMore: boolean; nextBefore?: string; totalCount: number } | null>;
  applyRealtimeGroupMessage: (
    groupId: string,
    msg: GroupMessage,
    action: "created" | "updated" | "deleted" | "read" | "reaction",
    extra?: { readByUserId?: string; messageId?: string; reactions?: MessageReactionEntry[] }
  ) => void;

  // Direct Messages & Peers (Q4) + UGC Blocking (Apple 1.2)
  searchPeers: (query: string) => Promise<PeerProfileSummary[]>;
  toggleFriendPeer: (targetId: string) => Promise<boolean>;
  blockUser: (targetId: string) => Promise<boolean>;
  unblockUser: (targetId: string) => Promise<boolean>;
  fetchBlockedUsers: () => Promise<PeerProfileSummary[]>;
  startOrOpenDmConversation: (recipientId: string) => Promise<DirectConversation | null>;
  fetchDmMessages: (
    conversationId: string,
    opts?: { limit?: number; before?: string; q?: string; sender?: string; date?: string; filter?: string }
  ) => Promise<{
    conversation: DirectConversation;
    messages: DirectMessage[];
    hasMore?: boolean;
    nextBefore?: string;
    totalCount?: number;
  } | null>;
  sendDmMessage: (conversationId: string, input: SendRichMessageInput) => Promise<DirectMessage | null>;
  editDmMessage: (conversationId: string, messageId: string, content: string) => Promise<DirectMessage | null>;
  deleteDmMessage: (conversationId: string, messageId: string) => Promise<boolean>;
  toggleDmReaction: (conversationId: string, messageId: string, emoji: string) => Promise<MessageReactionEntry[] | null>;
  archiveDmConversation: (conversationId: string, archived: boolean) => Promise<boolean>;
  deleteDmConversation: (conversationId: string) => Promise<boolean>;
  markDmConversationRead: (conversationId: string) => Promise<void>;
  refreshDirectConversations: () => Promise<void>;
  updatePresenceEntry: (userId: string, status: UserPresenceStatus) => void;
  refreshPresence: (userIds: string[]) => Promise<void>;

  // Community Feed (Lot 6)
  fetchCommunityPosts: (opts?: {
    type?: string;
    subject?: string;
    q?: string;
    sort?: "recent" | "popular";
    page?: number;
    limit?: number;
  }) => Promise<{ posts: CommunityPost[]; total: number } | null>;
  createCommunityPost: (input: {
    resourceType: CommunityResourceType;
    resourceId?: string;
    subject: string;
    title: string;
    summary: string;
  }) => Promise<CommunityPost | null>;
  voteCommunityPost: (postId: string) => Promise<CommunityPost | null>;
  commentCommunityPost: (postId: string, content: string) => Promise<CommunityPost | null>;
  deleteCommunityPost: (postId: string) => Promise<boolean>;

  // Gamification (Q6)
  createBattle: (
    opponentId: string,
    subject: string,
    questionCount?: number
  ) => Promise<BattleRecord | null>;
  rematchBattle: (battleId: string) => Promise<BattleRecord | null>;
  activateStreakShield: () => Promise<boolean>;
  fetchBattle: (battleId: string) => Promise<BattleRecord | null>;
  acceptBattle: (battleId: string) => Promise<BattleRecord | null>;
  declineBattle: (battleId: string) => Promise<boolean>;
  submitBattleAnswer: (
    battleId: string,
    payload: { questionId?: string; answer?: string; answers?: Record<string, string>; finish?: boolean }
  ) => Promise<BattleRecord | null>;
  fetchLeaderboard: (scope: "global" | "level" | "subject", filter?: string) => Promise<LeaderboardEntry[]>;

  // Subscriptions, Notifications, Support
  activatePlanPlaceholder: (planId: string) => Promise<void>;
  fetchMySubscriptionOverview: () => Promise<{
    quotaSummary?: QuotaSummary;
    transactions: PaymentTransaction[];
    betaFreeMode: boolean;
  } | null>;
  startSubscriptionCheckout: (input: {
    planId: string;
    provider: PaymentProvider;
    phoneNumber?: string;
  }) => Promise<{
    ok: boolean;
    transaction?: PaymentTransaction;
    pendingConfirmation?: boolean;
    error?: string;
  }>;
  confirmSubscriptionTransaction: (
    txId: string,
    action?: "confirm" | "cancel"
  ) => Promise<{ ok: boolean; transaction?: PaymentTransaction; error?: string }>;
  markNotificationRead: (id: string) => Promise<void>;
  markNotificationUnread: (id: string) => Promise<void>;
  markNotificationsReadBulk: (ids: string[], all?: boolean) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  updateNotificationPrefs: (prefs: NotificationPrefs) => Promise<void>;
  localReminderMode: "native" | "in_app" | "disabled";
  triggerStudyReminderTest: () => Promise<void>;
  registerNotificationDevice: (token?: string, platform?: string) => Promise<boolean>;
  runNotificationDispatchCheck: (forceWeeklyReport?: boolean) => Promise<void>;
  createSupportTicket: (
    subject: string,
    category: SupportTicket["category"],
    message: string
  ) => Promise<string | null>;
  replySupportTicket: (ticketId: string, message: string) => Promise<void>;

  // R1 — Enriched Profile, Avatar/Cover Upload & Followers Graph
  uploadAvatarFile: (file: File) => Promise<string | null>;
  uploadCoverFile: (file: File) => Promise<string | null>;
  fetchPublicUserProfile: (userId: string) => Promise<PublicProfilePayload | null>;
  followUser: (userId: string) => Promise<{ following: boolean; followersCount: number } | null>;
  unfollowUser: (userId: string) => Promise<boolean>;
  fetchFollowers: (
    userId: string,
    page?: number
  ) => Promise<{ items: FollowerSummary[]; total: number; page: number; totalPages: number }>;
  fetchFollowing: (
    userId: string,
    page?: number
  ) => Promise<{ items: FollowerSummary[]; total: number; page: number; totalPages: number }>;

  // R2 — Help & Support Contacts, FAQ & About (+ Admin CRUD)
  refreshSupportPublic: (category?: string, q?: string) => Promise<void>;
  adminFetchSupportContacts: () => Promise<SupportContact[]>;
  adminCreateSupportContact: (input: Partial<SupportContact>) => Promise<SupportContact | null>;
  adminUpdateSupportContact: (id: string, patch: Partial<SupportContact>) => Promise<SupportContact | null>;
  adminDeleteSupportContact: (id: string) => Promise<boolean>;
  adminReorderSupportContacts: (orderedIds: string[]) => Promise<SupportContact[]>;
  adminFetchFaqs: () => Promise<FaqEntry[]>;
  adminCreateFaq: (input: Partial<FaqEntry>) => Promise<FaqEntry | null>;
  adminUpdateFaq: (id: string, patch: Partial<FaqEntry>) => Promise<FaqEntry | null>;
  adminDeleteFaq: (id: string) => Promise<boolean>;
  adminBulkPublishFaq: (ids: string[], isPublished: boolean) => Promise<FaqEntry[]>;
  adminUpdateAbout: (patch: Partial<AboutMetadata>) => Promise<AboutMetadata | null>;

  // R3 — Moderated Document Contributions (+ Admin Moderation)
  uploadContribution: (
    formData: FormData,
    onProgress?: (percent: number) => void
  ) => Promise<DocumentRecord | null>;
  fetchMyContributions: () => Promise<DocumentRecord[]>;
  fetchContributionDetail: (id: string) => Promise<DocumentRecord | null>;
  adminFetchContributions: (status?: string) => Promise<AdminContributionItem[]>;
  adminApproveContribution: (id: string, creditsOverride?: number) => Promise<DocumentRecord | null>;
  adminRejectContribution: (id: string, rejectionReason: string) => Promise<DocumentRecord | null>;

  // Phase S — Public Website Reviews, Pricing, Contact & Newsletter
  refreshPublicSiteData: () => Promise<void>;
  submitReview: (rating: number, comment: string) => Promise<{ ok: boolean; error?: string }>;
  submitContactMessage: (input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  subscribeNewsletter: (
    email: string,
    source?: string
  ) => Promise<{ ok: boolean; alreadySubscribed?: boolean; error?: string }>;

  // W9 — User Reports & Admin Total Control
  submitContentReport: (input: {
    targetType: ReportTargetType;
    targetId: string;
    parentId?: string;
    reason: string;
  }) => Promise<boolean>;
  adminFetchOverview: () => Promise<AdminOverviewPayload | null>;
  adminFetchActivityFeed: (params?: { type?: string; q?: string }) => Promise<AdminActivityEvent[]>;
  adminFetchGroups: () => Promise<AdminGroupSummary[]>;
  adminToggleSuspendGroup: (groupId: string, suspended?: boolean) => Promise<AdminGroupSummary[] | null>;
  adminDeleteGroup: (groupId: string) => Promise<boolean>;
  adminFetchGroupMessages: (groupId: string) => Promise<{ group: StudyGroup; messages: GroupMessage[] } | null>;
  adminFetchMessages: (params?: { kind?: string; flagged?: boolean; q?: string }) => Promise<AdminMessageRecord[]>;
  adminFlagMessage: (messageId: string, reason?: string) => Promise<boolean | null>;
  adminDeleteMessage: (messageId: string) => Promise<boolean>;
  adminFetchReports: (status?: string) => Promise<ContentReport[]>;
  adminResolveReport: (
    id: string,
    input: {
      status: "resolved" | "rejected";
      action?: ContentReport["resolutionAction"];
      adminNote?: string;
    }
  ) => Promise<ContentReport | null>;
  adminFetchUsers: (params?: { q?: string; role?: string; status?: string }) => Promise<AdminUserSummary[]>;
  adminFetchUserActivity: (userId: string) => Promise<AdminUserActivityPayload | null>;
  adminToggleSuspendUser: (
    userId: string,
    suspended?: boolean,
    reason?: string
  ) => Promise<AdminUserSummary | null>;
  adminUpdateUserRole: (userId: string, role: UserRole) => Promise<AdminUserSummary | null>;
  adminRevokeUserSessions: (userId: string) => Promise<number | null>;
  adminFetchAuditLogs: (params?: {
    q?: string;
    category?: string;
    event?: string;
    actor?: string;
    target?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }) => Promise<{
    logs: AuditLogEntry[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    availableEvents: string[];
    availableActors: string[];
  } | null>;
  adminFetchRoles: () => Promise<RbacRoleMatrixRow[]>;
  adminFetchMetrics: () => Promise<AdminMetricsPayload | null>;
  adminFetchAnalyticsOverview: (period?: AnalyticsPeriod) => Promise<AdminAnalyticsOverview | null>;
  adminFetchAnalyticsRetention: (period?: AnalyticsPeriod) => Promise<AdminAnalyticsRetention | null>;
  adminFetchAnalyticsFunnel: (period?: AnalyticsPeriod) => Promise<AdminAnalyticsFunnel | null>;
  adminFetchAnalyticsEngagement: (period?: AnalyticsPeriod) => Promise<AdminAnalyticsEngagement | null>;
  adminFetchAnalyticsEvents: (params?: {
    type?: string;
    q?: string;
    period?: AnalyticsPeriod;
  }) => Promise<{ events: AnalyticsEventRecord[]; totalStored: number }>;
  adminDownloadAnalyticsCsv: (kind: "events" | "users", period?: AnalyticsPeriod) => Promise<boolean>;
  fetchMyFeedbacks: () => Promise<BetaFeedbackItem[]>;
  submitFeedback: (input: {
    type: BetaFeedbackType;
    message: string;
    screenshotUrl?: string;
    deviceInfo?: BetaFeedbackDeviceInfo;
  }) => Promise<{ ok: boolean; feedback?: BetaFeedbackItem; queuedOffline?: boolean; error?: string }>;
  adminFetchFeedbacks: (params?: {
    type?: string;
    status?: string;
    q?: string;
  }) => Promise<{
    feedbacks: BetaFeedbackItem[];
    counts: Record<string, number>;
  } | null>;
  adminUpdateFeedback: (
    id: string,
    input: { status?: BetaFeedbackStatus; adminReply?: string; markResolved?: boolean }
  ) => Promise<BetaFeedbackItem | null>;
  adminFetchReviews: () => Promise<PublicReviewRecord[] | null>;
  adminUpdateReviewStatus: (
    id: string,
    status: "pending" | "approved" | "rejected"
  ) => Promise<PublicReviewRecord | null>;

  // WS2-C Lot 2: Admin Parity (Official Content, Quotas/Subscriptions/Payments, Broadcast & Battles)
  adminFetchOfficialPastPapers: () => Promise<PastPaper[]>;
  adminCreateOfficialPastPaper: (input: Partial<Omit<PastPaper, "isDownloaded">>) => Promise<PastPaper | null>;
  adminUpdateOfficialPastPaper: (id: string, input: Partial<Omit<PastPaper, "isDownloaded">>) => Promise<PastPaper | null>;
  adminDeleteOfficialPastPaper: (id: string) => Promise<boolean>;
  adminFetchOfficialDecks: () => Promise<OfficialFlashcardDeck[]>;
  adminCreateOfficialDeck: (input: Partial<OfficialFlashcardDeck>) => Promise<OfficialFlashcardDeck | null>;
  adminUpdateOfficialDeck: (id: string, input: Partial<OfficialFlashcardDeck>) => Promise<OfficialFlashcardDeck | null>;
  adminDeleteOfficialDeck: (id: string) => Promise<boolean>;
  adminFetchOfficialMockExams: () => Promise<OfficialMockExam[]>;
  adminCreateOfficialMockExam: (input: Partial<OfficialMockExam>) => Promise<OfficialMockExam | null>;
  adminUpdateOfficialMockExam: (id: string, input: Partial<OfficialMockExam>) => Promise<OfficialMockExam | null>;
  adminDeleteOfficialMockExam: (id: string) => Promise<boolean>;
  adminFetchSubscriptionsOverview: () => Promise<{
    quotaConfig: QuotaConfig;
    plans: SubscriptionPlan[];
    transactions: PaymentTransaction[];
    subscribers: AdminUserSummary[];
  } | null>;
  adminUpdateQuotas: (patch: Partial<QuotaConfig>) => Promise<QuotaConfig | null>;
  adminUpdateUserSubscription: (
    userId: string,
    patch: {
      subscriptionTier?: "Starter" | "Scholar Plus" | "Distinction Pro";
      credits?: number;
      addCredits?: number;
      subscriptionExpiresAt?: string;
    }
  ) => Promise<UserProfile | null>;
  adminUpdatePaymentStatus: (
    txId: string,
    status: PaymentStatus,
    note?: string
  ) => Promise<PaymentTransaction | null>;
  adminBroadcastNotification: (input: {
    title: string;
    titleFr?: string;
    body: string;
    bodyFr?: string;
    targetLevel?: string;
  }) => Promise<number | null>;
  adminFetchBattles: () => Promise<AdminBattleSummary[]>;
  adminDeleteBattle: (battleId: string) => Promise<boolean>;
}

const MindoraContext = createContext<MindoraContextValue | null>(null);

export const MindoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<MindoraState>(() => buildEmptyState());
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState<boolean>(true);
  const [isSlowServerWakeup, setIsSlowServerWakeup] = useState<boolean>(false);
  const [isWakingBackend, setIsWakingBackend] = useState<boolean>(false);
  const [welcomeOnboardingDone, setWelcomeOnboardingDoneState] = useState<boolean>(() =>
    getWelcomeOnboardingDoneSync()
  );
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [historyStack, setHistoryStack] = useState<string[]>(() => [getHashRoute()]);
  const historyStackRef = useRef<string[]>(historyStack);
  const [hasNativeApk, setHasNativeApk] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== "undefined" && typeof navigator.onLine === "boolean"
      ? !navigator.onLine
      : false
  );
  const [backendOffline, setBackendOffline] = useState<boolean>(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const favoritesRef = useRef<string[]>([]);
  useEffect(() => {
    favoritesRef.current = favorites;
  }, [favorites]);
  const [offlinePapersIndex, setOfflinePapersIndex] = useState<Record<string, OfflinePaperEntry>>({});
  const [downloadTasks, setDownloadTasks] = useState<Record<string, DownloadTaskState>>({});
  const [storageQuotaWarning, setStorageQuotaWarning] = useState<StorageQuotaAlert | null>(null);
  const dismissStorageQuotaWarning = useCallback(() => setStorageQuotaWarning(null), []);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [quotaAlert, setQuotaAlert] = useState<{
    code: "QUOTA_EXCEEDED" | "SUBSCRIPTION_EXPIRED";
    message: string;
    quotaSummary?: QuotaSummary;
  } | null>(null);
  const dismissQuotaAlert = useCallback(() => setQuotaAlert(null), []);
  const [localAiConsentAccepted, setLocalAiConsentAccepted] = useState<boolean>(() =>
    Boolean(getAiConsentSync())
  );
  const [aiConsentModalOpen, setAiConsentModalOpen] = useState<boolean>(false);
  const aiConsentResolverRef = useRef<((accepted: boolean) => void) | null>(null);
  const [localReminderMode, setLocalReminderMode] = useState<"native" | "in_app" | "disabled">(
    () => (isCapacitorNative() && isPluginAvailable("LocalNotifications") ? "native" : "in_app")
  );
  const [pendingPlannerSessionIds, setPendingPlannerSessionIds] = useState<string[]>([]);
  const [pendingPlannerPlanIds, setPendingPlannerPlanIds] = useState<string[]>([]);
  const [presenceMap, setPresenceMap] = useState<Record<string, UserPresenceStatus>>({});

  const refreshPendingPlannerSyncIds = useCallback(async () => {
    const queue = await getOfflineOutbox();
    const ids = extractPendingPlannerIds(queue);
    setPendingPlannerSessionIds(ids.sessionIds);
    setPendingPlannerPlanIds(ids.planIds);
  }, []);

  useEffect(() => {
    refreshPendingPlannerSyncIds().catch(() => {});
  }, [refreshPendingPlannerSyncIds]);

  const updatePresenceEntry = useCallback((userId: string, status: UserPresenceStatus) => {
    if (!userId) return;
    setPresenceMap((prev) => ({ ...prev, [userId]: status }));
  }, []);

  const refreshPresence = useCallback(async (userIds: string[]) => {
    const unique = Array.from(new Set(userIds.filter(Boolean))).slice(0, 100);
    if (unique.length === 0) return;
    try {
      const res = await apiFetch<{ presence: Record<string, UserPresenceStatus> }>(
        `/api/presence?ids=${encodeURIComponent(unique.join(","))}`
      );
      if (res.presence) {
        setPresenceMap((prev) => ({ ...prev, ...res.presence }));
      }
    } catch {
      // Ignore presence lookup errors when offline
    }
  }, []);

  useEffect(() => {
    if (!state.isAuthenticated || isOffline) return;
    const sendHb = () => {
      apiFetch("/api/presence/heartbeat", { method: "POST" }).catch(() => {});
    };
    sendHb();
    const id = window.setInterval(sendHb, 45_000);
    return () => window.clearInterval(id);
  }, [isOffline, state.isAuthenticated]);

  const currentPath =
    historyStack[historyStack.length - 1] ||
    (isCapacitorNative() ? (welcomeOnboardingDone ? "/login" : "/welcome") : "/welcome");

  useEffect(() => {
    historyStackRef.current = historyStack;
  }, [historyStack]);

  const applyWorkspace = useCallback((payload: WorkspacePayload, fromCache: boolean = false) => {
    if (!payload || !payload.user || !payload.user.id) {
      return;
    }
    const resolvedOnboardingDone =
      Boolean(payload.user.onboardingCompleted) || hasUserCompletedOnboardingSync(payload.user.id);
    const normalizedUser =
      resolvedOnboardingDone && !payload.user.onboardingCompleted
        ? { ...payload.user, onboardingCompleted: true }
        : payload.user;
    if (resolvedOnboardingDone) {
      persistUserOnboardingDone(payload.user.id).catch(() => {});
    }

    const normalizedPayload =
      normalizedUser === payload.user ? payload : { ...payload, user: normalizedUser };

    const serverFavs = Array.isArray(normalizedPayload.user.favoriteIds)
      ? normalizedPayload.user.favoriteIds
      : [];
    const mergedFavs = Array.from(new Set([...favoritesRef.current, ...serverFavs]));
    setFavorites(mergedFavs);
    saveFavoritesLocal(mergedFavs).catch(() => {});

    if (!fromCache) {
      saveOfflineWorkspaceCache(normalizedPayload);
    }
    identifyUser(normalizedPayload.user.id, {
      role: normalizedPayload.user.role,
      level: normalizedPayload.user.level,
      educationSystem: normalizedPayload.user.educationSystem,
      country: normalizedPayload.user.country,
      subscriptionTier: normalizedPayload.user.subscriptionTier,
    });
    setState((prev) => {
      const nextConvs = Array.isArray(normalizedPayload.conversations)
        ? normalizedPayload.conversations
        : [];
      const activeId =
        nextConvs.find((c) => c.id === prev.activeConversationId)?.id || nextConvs[0]?.id || "";
      const safeSettings =
        normalizedPayload.settings && Array.isArray(normalizedPayload.settings.subscriptionPlans)
          ? normalizedPayload.settings
          : prev.settings;
      return {
        ...prev,
        isAuthenticated: true,
        pendingVerificationEmail: null,
        language: normalizedPayload.user?.language || prev.language,
        theme: normalizedPayload.user?.theme || prev.theme,
        user: normalizedPayload.user,
        progress: normalizedPayload.progress || prev.progress,
        settings: safeSettings,
        studyPlans: Array.isArray(payload.studyPlans) ? payload.studyPlans : prev.studyPlans,
        decks: Array.isArray(payload.decks) ? payload.decks : prev.decks,
        officialDecks: Array.isArray(payload.officialDecks)
          ? payload.officialDecks
          : prev.officialDecks,
        mockExams: Array.isArray(payload.mockExams) ? payload.mockExams : prev.mockExams,
        officialMockExams: Array.isArray(payload.officialMockExams)
          ? payload.officialMockExams
          : prev.officialMockExams,
        paymentTransactions: Array.isArray(payload.paymentTransactions)
          ? payload.paymentTransactions
          : prev.paymentTransactions,
        mistakes: Array.isArray(payload.mistakes)
          ? sortMistakesList(payload.mistakes)
          : prev.mistakes,
        documents: Array.isArray(payload.documents) ? payload.documents : prev.documents,
        conversations: nextConvs,
        activeConversationId: activeId,
        pastPapers: Array.isArray(payload.pastPapers) ? payload.pastPapers : prev.pastPapers,
        studyGroups: Array.isArray(payload.studyGroups) ? payload.studyGroups : [],
        directConversations: Array.isArray(payload.directConversations)
          ? payload.directConversations
          : [],
        achievementsCatalog: Array.isArray(payload.achievementsCatalog)
          ? payload.achievementsCatalog
          : [],
        userAchievements: Array.isArray(payload.userAchievements)
          ? payload.userAchievements
          : [],
        battles: Array.isArray(payload.battles) ? payload.battles : [],
        friends: Array.isArray(payload.friends) ? payload.friends : prev.friends,
        notifications: Array.isArray(payload.notifications) ? payload.notifications : [],
        notificationPrefs: {
          ...prev.notificationPrefs,
          ...(payload.notificationPrefs || {}),
          dailyStudyReminderTime: normalizeReminderTime(
            payload.notificationPrefs?.dailyStudyReminderTime ||
              prev.notificationPrefs.dailyStudyReminderTime
          ),
        },
        supportTickets: Array.isArray(payload.supportTickets) ? payload.supportTickets : [],
        supportContacts:
          Array.isArray(payload.supportContacts) && payload.supportContacts.length > 0
            ? payload.supportContacts
            : prev.supportContacts,
        faqEntries:
          Array.isArray(payload.faqEntries) && payload.faqEntries.length > 0
            ? payload.faqEntries
            : prev.faqEntries,
        aboutMetadata: payload.aboutMetadata || prev.aboutMetadata,
        maintenance: payload.maintenance || prev.maintenance,
      };
    });
  }, []);

  const refreshOfflinePapersIndex = useCallback(async () => {
    const idx = await getOfflinePapersIndex();
    setOfflinePapersIndex(idx);
  }, []);

  useEffect(() => {
    getAiConsent(state.user.id)
      .then((rec) => {
        if (rec?.accepted) setLocalAiConsentAccepted(true);
      })
      .catch(() => {});
  }, [state.user.id]);

  const hasAiConsent = Boolean(state.user.aiConsentGivenAt || localAiConsentAccepted);

  const ensureAiConsent = useCallback(async (): Promise<boolean> => {
    if (state.user.aiConsentGivenAt || localAiConsentAccepted) return true;
    const stored = await getAiConsent(state.user.id).catch(() => null);
    if (stored?.accepted) {
      setLocalAiConsentAccepted(true);
      return true;
    }
    return new Promise<boolean>((resolve) => {
      if (aiConsentResolverRef.current) {
        aiConsentResolverRef.current(false);
      }
      aiConsentResolverRef.current = resolve;
      setAiConsentModalOpen(true);
    });
  }, [localAiConsentAccepted, state.user.aiConsentGivenAt, state.user.id]);

  const resolveAiConsentPrompt = useCallback(
    async (accepted: boolean) => {
      setAiConsentModalOpen(false);
      const resolver = aiConsentResolverRef.current;
      aiConsentResolverRef.current = null;
      if (accepted) {
        setLocalAiConsentAccepted(true);
        const now = new Date().toISOString();
        setState((prev) => ({
          ...prev,
          user: {
            ...prev.user,
            aiConsentGivenAt: now,
            aiConsentProvider: "Google Gemini",
          },
        }));
        await setAiConsent(true, state.user.id, "Google Gemini").catch(() => null);
        apiFetch<{ user: UserProfile }>("/api/users/me/ai-consent", {
          method: "POST",
          body: JSON.stringify({ accepted: true, provider: "Google Gemini" }),
        })
          .then((res) => {
            if (res?.user) setState((prev) => ({ ...prev, user: res.user }));
          })
          .catch(() => {});
      }
      resolver?.(accepted);
    },
    [state.user.id]
  );

  const revokeAiConsent = useCallback(async () => {
    setLocalAiConsentAccepted(false);
    await setAiConsent(false).catch(() => null);
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        aiConsentGivenAt: undefined,
        aiConsentProvider: undefined,
      },
    }));
    await apiFetch<{ user: UserProfile }>("/api/users/me/ai-consent", {
      method: "POST",
      body: JSON.stringify({ accepted: false }),
    }).catch(() => null);
  }, []);

  const initialBootDoneRef = useRef<boolean>(false);
  const backgroundWakeupRunningRef = useRef<boolean>(false);
  const authEpochRef = useRef<number>(0);

  const runBackgroundServerWakeup = useCallback(
    (epochAtStart: number) => {
      if (backgroundWakeupRunningRef.current) return;
      backgroundWakeupRunningRef.current = true;
      setIsWakingBackend(true);
      (async () => {
        try {
          const [publicSettingsRes, plansRes, contactsRes, faqRes, aboutRes, reviewsRes] =
            await Promise.all([
              apiFetch<PublicSettingsCatalog>("/api/settings/public", {
                timeoutMs: API_FETCH_TIMEOUT_MS,
                maxAttempts: 2,
              }).catch(() => null),
              apiFetch<{ plans: SubscriptionPlan[]; hasNativeBinary?: boolean }>(
                "/api/subscriptions/plans/public",
                { timeoutMs: API_FETCH_TIMEOUT_MS, maxAttempts: 1 }
              ).catch(() => null),
              apiFetch<{ contacts: SupportContact[] }>("/api/support/contacts", {
                timeoutMs: API_FETCH_TIMEOUT_MS,
                maxAttempts: 1,
              }).catch(() => null),
              apiFetch<{ faqs: FaqEntry[] }>("/api/support/faq", {
                timeoutMs: API_FETCH_TIMEOUT_MS,
                maxAttempts: 1,
              }).catch(() => null),
              apiFetch<{ about: AboutMetadata }>("/api/about", {
                timeoutMs: API_FETCH_TIMEOUT_MS,
                maxAttempts: 1,
              }).catch(() => null),
              apiFetch<{ reviews: PublicReviewRecord[] }>("/api/reviews/public", {
                timeoutMs: API_FETCH_TIMEOUT_MS,
                maxAttempts: 1,
              }).catch(() => null),
            ]);

          if (publicSettingsRes) {
            setBackendOffline(false);
            const publicSettings = Array.isArray(publicSettingsRes.subscriptionPlans)
              ? publicSettingsRes
              : DEFAULT_PUBLIC_SETTINGS;
            if (plansRes?.hasNativeBinary !== undefined) {
              setHasNativeApk(Boolean(plansRes.hasNativeBinary));
            }
            setState((prev) => ({
              ...prev,
              settings: publicSettings,
              supportContacts:
                contactsRes && Array.isArray(contactsRes.contacts) && contactsRes.contacts.length > 0
                  ? contactsRes.contacts
                  : prev.supportContacts,
              faqEntries:
                faqRes && Array.isArray(faqRes.faqs) && faqRes.faqs.length > 0
                  ? faqRes.faqs
                  : prev.faqEntries,
              aboutMetadata: aboutRes?.about || prev.aboutMetadata,
              publicReviews:
                reviewsRes && Array.isArray(reviewsRes.reviews)
                  ? reviewsRes.reviews
                  : prev.publicReviews,
              publicPlans:
                plansRes && Array.isArray(plansRes.plans) && plansRes.plans.length > 0
                  ? plansRes.plans
                  : publicSettings.subscriptionPlans,
            }));

            if (getAccessToken() && epochAtStart === authEpochRef.current) {
              const ws = await apiFetch<WorkspacePayload>("/api/workspace", {
                timeoutMs: API_FETCH_TIMEOUT_MS,
                maxAttempts: 1,
              }).catch(() => null);
              if (ws && ws.user && ws.user.id && epochAtStart === authEpochRef.current) {
                applyWorkspace(ws);
              }
            }
          }
        } catch {
          // Silent background probe: keep offline/cached UI active
        } finally {
          backgroundWakeupRunningRef.current = false;
          setIsWakingBackend(false);
        }
      })();
    },
    [applyWorkspace]
  );

  const refreshWorkspace = useCallback(async () => {
    const isInitialBoot = !initialBootDoneRef.current;
    initialBootDoneRef.current = true;
    const epochAtStart = authEpochRef.current;

    setIsLoadingWorkspace(true);
    setWorkspaceError(null);
    const nativeMobile = isCapacitorNative();
    const requestTimeoutMs = isInitialBoot ? 2400 : API_FETCH_TIMEOUT_MS;
    const requestAttempts = isInitialBoot ? 1 : 3;

    try {
      // Never allow native Preferences plugins to freeze startup (> 900ms cap)
      await Promise.race([
        hydrateTokensFromNative().catch(() => {}),
        new Promise<void>((resolve) => setTimeout(resolve, 900)),
      ]);

      const [rawSlidesDone, offlinePapers, cachedDecks, localFavs] = await Promise.race([
        Promise.all([
          getWelcomeOnboardingDone().catch(() => getWelcomeOnboardingDoneSync()),
          getOfflinePapersIndex().catch(() => ({})),
          loadOfflineDecksSnapshot<FlashcardDeck>().catch(() => null),
          loadFavoritesLocal().catch(() => [] as string[]),
        ]),
        new Promise<[boolean, Record<string, OfflinePaperEntry>, FlashcardDeck[] | null, string[]]>(
          (resolve) =>
            setTimeout(() => {
              resolve([getWelcomeOnboardingDoneSync(), {}, null, []]);
            }, 1100)
        ),
      ]);

      const slidesDone = rawSlidesDone || getWelcomeOnboardingDoneSync();
      setWelcomeOnboardingDoneState(slidesDone);
      setOfflinePapersIndex(offlinePapers);
      if (localFavs.length > 0) {
        setFavorites((prev) => Array.from(new Set([...prev, ...localFavs])));
      }

      // Hydrate offline workspace cache immediately if a session token exists so UI is never blank
      const earlyCached = getAccessToken() ? loadOfflineWorkspaceCache() : null;
      if (earlyCached && isInitialBoot) {
        applyWorkspace(
          {
            ...earlyCached,
            decks: cachedDecks && cachedDecks.length > 0 ? cachedDecks : earlyCached.decks,
          },
          true
        );
      }

      const fetchOpts: ApiFetchOptions = {
        timeoutMs: requestTimeoutMs,
        maxAttempts: requestAttempts,
      };

      const networkProbe = Promise.all([
        apiFetch<PublicSettingsCatalog>("/api/settings/public", fetchOpts).catch(() => null),
        apiFetch<{ contacts: SupportContact[] }>("/api/support/contacts", fetchOpts).catch(() => ({
          contacts: [],
        })),
        apiFetch<{ faqs: FaqEntry[] }>("/api/support/faq", fetchOpts).catch(() => ({ faqs: [] })),
        apiFetch<{ about: AboutMetadata }>("/api/about", fetchOpts).catch(() => ({
          about: null as AboutMetadata | null,
        })),
        apiFetch<{ reviews: PublicReviewRecord[] }>("/api/reviews/public", fetchOpts).catch(() => ({
          reviews: [],
        })),
        apiFetch<{ plans: SubscriptionPlan[]; hasNativeBinary?: boolean }>(
          "/api/subscriptions/plans/public",
          fetchOpts
        ).catch(() => ({
          plans: [],
          hasNativeBinary: false,
        })),
        apiFetch<WorkspacePayload>("/api/workspace", fetchOpts).catch((err) => err),
      ]);

      const [publicSettingsRes, contactsRes, faqRes, aboutRes, reviewsRes, plansRes, wsOrErr] =
        isInitialBoot
          ? await Promise.race([
              networkProbe,
              new Promise<
                [
                  PublicSettingsCatalog | null,
                  { contacts: SupportContact[] },
                  { faqs: FaqEntry[] },
                  { about: AboutMetadata | null },
                  { reviews: PublicReviewRecord[] },
                  { plans: SubscriptionPlan[]; hasNativeBinary?: boolean },
                  Error,
                ]
              >((resolve) =>
                setTimeout(
                  () =>
                    resolve([
                      null,
                      { contacts: [] },
                      { faqs: [] },
                      { about: null },
                      { reviews: [] },
                      { plans: [], hasNativeBinary: false },
                      Object.assign(new Error("Boot network timeout"), { name: "AbortError" }),
                    ]),
                  2500
                )
              ),
            ])
          : await networkProbe;

      const publicSettings =
        publicSettingsRes && Array.isArray(publicSettingsRes.subscriptionPlans)
          ? publicSettingsRes
          : DEFAULT_PUBLIC_SETTINGS;

      const settingsReachable = Boolean(publicSettingsRes);
      setBackendOffline(!settingsReachable);
      setHasNativeApk(Boolean(plansRes?.hasNativeBinary));

      setState((prev) => ({
        ...prev,
        settings: publicSettings,
        supportContacts:
          Array.isArray(contactsRes?.contacts) && contactsRes.contacts.length > 0
            ? contactsRes.contacts
            : prev.supportContacts,
        faqEntries:
          Array.isArray(faqRes?.faqs) && faqRes.faqs.length > 0
            ? faqRes.faqs
            : prev.faqEntries,
        aboutMetadata: aboutRes?.about || prev.aboutMetadata,
        publicReviews: Array.isArray(reviewsRes?.reviews)
          ? reviewsRes.reviews
          : prev.publicReviews,
        publicPlans:
          Array.isArray(plansRes?.plans) && plansRes.plans.length > 0
            ? plansRes.plans
            : publicSettings.subscriptionPlans,
      }));

      const wsPayload =
        wsOrErr && typeof wsOrErr === "object" && "user" in wsOrErr
          ? (wsOrErr as WorkspacePayload)
          : null;

      if (wsPayload && wsPayload.user && wsPayload.user.id) {
        setBackendOffline(false);
        applyWorkspace(wsPayload);
        setHistoryStack((prev) => {
          const last = prev[prev.length - 1];
          if (last.startsWith("/shared/")) return prev;
          if (!wsPayload.user.onboardingCompleted) return ["/onboarding"];
          if (["/welcome", "/login", "/register", "/verify-otp", "/"].includes(last)) {
            return ["/home"];
          }
          return prev;
        });
        return;
      }

      const wsErr = wsOrErr instanceof Error ? wsOrErr : null;
      const typedErr = (wsErr || {}) as { status?: number; isNonJson?: boolean };
      const networkFallback = !settingsReachable || isNetworkOrHtmlError(wsErr);

      if (networkFallback) {
        setBackendOffline(true);
        if (isInitialBoot) {
          runBackgroundServerWakeup(epochAtStart);
        }
        if (earlyCached) {
          applyWorkspace(
            {
              ...earlyCached,
              decks: cachedDecks && cachedDecks.length > 0 ? cachedDecks : earlyCached.decks,
            },
            true
          );
          setHistoryStack((prev) => {
            const last = prev[prev.length - 1];
            const effectiveOnboardingDone =
              Boolean(earlyCached.user.onboardingCompleted) ||
              hasUserCompletedOnboardingSync(earlyCached.user.id);
            if (["/welcome", "/login", "/register", "/verify-otp", "/"].includes(last)) {
              return [effectiveOnboardingDone ? "/home" : "/onboarding"];
            }
            return prev;
          });
          return;
        }
      }

      if (typedErr.status === 401 || nativeMobile || networkFallback) {
        setState((prev) => ({
          ...buildEmptyState(),
          language: prev.language,
          theme: prev.theme,
          decks: cachedDecks || prev.decks,
          settings: publicSettings,
          supportContacts:
            Array.isArray(contactsRes?.contacts) && contactsRes.contacts.length > 0
              ? contactsRes.contacts
              : prev.supportContacts,
          faqEntries:
            Array.isArray(faqRes?.faqs) && faqRes.faqs.length > 0
              ? faqRes.faqs
              : prev.faqEntries,
          aboutMetadata: aboutRes?.about || prev.aboutMetadata,
          publicReviews: Array.isArray(reviewsRes?.reviews)
            ? reviewsRes.reviews
            : prev.publicReviews,
          publicPlans:
            Array.isArray(plansRes?.plans) && plansRes.plans.length > 0
              ? plansRes.plans
              : publicSettings.subscriptionPlans,
        }));
        if (nativeMobile) {
          if (!slidesDone) {
            setHistoryStack(["/welcome"]);
          } else {
            setHistoryStack((prev) =>
              ["/", "/welcome"].includes(prev[prev.length - 1]) ? ["/login"] : prev
            );
          }
        }
      } else if (wsErr) {
        setWorkspaceError(wsErr.message || "Failed to load workspace.");
      }
    } catch (err) {
      if (nativeMobile) {
        setBackendOffline(true);
        const seen = getWelcomeOnboardingDoneSync();
        setWelcomeOnboardingDoneState(seen);
        setState((prev) => ({
          ...buildEmptyState(),
          language: prev.language,
          theme: prev.theme,
          settings: DEFAULT_PUBLIC_SETTINGS,
          publicPlans: DEFAULT_PUBLIC_SETTINGS.subscriptionPlans,
        }));
        setHistoryStack((prev) => {
          const last = prev[prev.length - 1];
          if (!seen) return ["/welcome"];
          return ["/", "/welcome"].includes(last) ? ["/login"] : prev;
        });
        if (isInitialBoot) {
          runBackgroundServerWakeup(epochAtStart);
        }
      } else {
        setWorkspaceError(err instanceof Error ? err.message : "Failed to connect to server.");
      }
    } finally {
      setIsLoadingWorkspace(false);
    }
  }, [applyWorkspace, runBackgroundServerWakeup]);

  useEffect(() => {
    onAuthExpiredHandler = () => {
      setState((prev) => {
        if (!prev.isAuthenticated) return prev;
        return {
          ...buildEmptyState(),
          language: prev.language,
          theme: prev.theme,
          settings: prev.settings,
          supportContacts: prev.supportContacts,
          faqEntries: prev.faqEntries,
          aboutMetadata: prev.aboutMetadata,
          publicReviews: prev.publicReviews,
          publicPlans: prev.publicPlans,
        };
      });
    };
    return () => {
      onAuthExpiredHandler = null;
    };
  }, []);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

  useEffect(() => {
    if (!isLoadingWorkspace) {
      setIsSlowServerWakeup(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setIsSlowServerWakeup(true);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [isLoadingWorkspace]);

  // Persist flashcards & mistakes snapshot cleanly to native Preferences
  useEffect(() => {
    if (state.isAuthenticated && state.decks.length > 0) {
      saveOfflineDecksSnapshot(state.decks).catch(() => {});
    }
  }, [state.isAuthenticated, state.decks]);

  useEffect(() => {
    if (state.isAuthenticated && state.mistakes.length > 0) {
      saveOfflineMistakes(state.mistakes).catch(() => {});
    }
  }, [state.isAuthenticated, state.mistakes]);

  useEffect(() => {
    if (!state.isAuthenticated) return;
    loadOfflineMistakes()
      .then((cached) => {
        if (cached.length > 0) {
          setState((prev) =>
            prev.mistakes.length === 0 ? { ...prev, mistakes: sortMistakesList(cached) } : prev
          );
        }
      })
      .catch(() => {});
  }, [state.isAuthenticated]);

  // Persist non-sensitive UI preferences only
  useEffect(() => {
    try {
      localStorage.setItem(
        UI_PREF_KEY,
        JSON.stringify({ language: state.language, theme: state.theme })
      );
    } catch {
      // Ignore quota errors
    }
  }, [state.language, state.theme]);

  // Theme application
  useEffect(() => {
    if (typeof window === "undefined") return;
    const root = document.documentElement;
    const hasMatchMedia = typeof window.matchMedia === "function";
    const apply = () => {
      const prefersDark = hasMatchMedia
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
        : false;
      const shouldDark =
        state.theme === AppTheme.DARK || (state.theme === AppTheme.SYSTEM && prefersDark);
      root.classList.toggle("dark", shouldDark);
    };
    apply();
    if (!hasMatchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener?.("change", apply);
    return () => mq.removeEventListener?.("change", apply);
  }, [state.theme]);

  const retryBackendConnection = useCallback(async () => {
    setIsWakingBackend(true);
    try {
      await refreshWorkspace();
    } finally {
      setIsWakingBackend(false);
    }
  }, [refreshWorkspace]);

  const flushOfflineOutbox = useCallback(async () => {
    const queue = await getOfflineOutbox();
    if (queue.length === 0) {
      setPendingPlannerSessionIds([]);
      setPendingPlannerPlanIds([]);
      return;
    }
    const remaining = [];
    let syncedCount = 0;
    const planIdMap = new Map<string, string>();
    const sessionIdMap = new Map<string, string>();

    for (const mut of queue) {
      try {
        if (mut.type === "flashcard_review") {
          await apiFetch(`/api/flashcards/decks/${mut.deckId}/cards/${mut.cardId}/review`, {
            method: "POST",
            body: JSON.stringify({ quality: mut.quality }),
          });
          syncedCount += 1;
        } else if (mut.type === "plan_create") {
          const res = await apiFetch<{ plan: StudyPlan }>("/api/plans", {
            method: "POST",
            body: JSON.stringify({
              title: mut.title,
              examName: mut.examName,
              examDate: mut.examDate,
              subjects: mut.subjects,
              dailyMinutes: mut.dailyMinutes,
            }),
          });
          if (res?.plan?.id) {
            planIdMap.set(mut.tempPlanId, res.plan.id);
          }
          syncedCount += 1;
        } else if (mut.type === "plan_delete") {
          const resolvedPlanId = planIdMap.get(mut.planId) || mut.planId;
          await apiFetch(`/api/plans/${resolvedPlanId}`, { method: "DELETE" });
          syncedCount += 1;
        } else if (mut.type === "session_create") {
          const resolvedPlanId = mut.planId ? planIdMap.get(mut.planId) || mut.planId : undefined;
          const res = await apiFetch<{ session: StudySession }>("/api/sessions", {
            method: "POST",
            body: JSON.stringify({
              planId: resolvedPlanId?.startsWith("local-plan-") ? undefined : resolvedPlanId,
              subject: mut.subject,
              topic: mut.topic,
              scheduledDate: mut.scheduledDate,
              scheduledTime: mut.scheduledTime,
              durationMinutes: mut.durationMinutes,
              notes: mut.notes,
              source: mut.source,
            }),
          });
          if (res?.session?.id) {
            sessionIdMap.set(mut.tempSessionId, res.session.id);
          }
          syncedCount += 1;
        } else if (mut.type === "session_status") {
          const resolvedSessId = sessionIdMap.get(mut.sessionId) || mut.sessionId;
          await apiFetch(`/api/sessions/${resolvedSessId}`, {
            method: "PATCH",
            body: JSON.stringify({
              status: mut.status,
              notes: mut.notes,
              scheduledDate: mut.scheduledDate,
              scheduledTime: mut.scheduledTime,
              durationMinutes: mut.durationMinutes,
              topic: mut.topic,
              subject: mut.subject,
              updatedAt: mut.updatedAt || new Date(mut.createdAt).toISOString(),
            }),
          });
          syncedCount += 1;
        } else if (mut.type === "session_delete") {
          const resolvedSessId = sessionIdMap.get(mut.sessionId) || mut.sessionId;
          await apiFetch(`/api/sessions/${resolvedSessId}`, { method: "DELETE" });
          syncedCount += 1;
        } else if (mut.type === "favorite_toggle") {
          await apiFetch("/api/users/me/favorites/toggle", {
            method: "POST",
            body: JSON.stringify({ itemId: mut.itemId }),
          });
          syncedCount += 1;
        } else if (mut.type === "mock_exam_submit") {
          await apiFetch(`/api/mock-exams/${mut.examId}/submit`, {
            method: "POST",
            body: JSON.stringify({
              timeSpentSeconds: mut.timeSpentSeconds,
              answers: mut.answers,
            }),
          });
          syncedCount += 1;
        } else if (mut.type === "feedback_submit") {
          await apiFetch("/api/feedback", {
            method: "POST",
            body: JSON.stringify({
              type: mut.feedbackType,
              message: mut.message,
              deviceInfo: mut.deviceInfo,
            }),
          });
          syncedCount += 1;
        } else if (mut.type === "mistake_review") {
          await apiFetch(`/api/users/me/mistakes/${mut.mistakeId}/review`, {
            method: "POST",
            body: JSON.stringify({
              selectedAnswer: mut.selectedAnswer,
              isCorrect: mut.isCorrect,
            }),
          });
          syncedCount += 1;
        }
      } catch (err) {
        if (isNetworkOrHtmlError(err)) {
          remaining.push(mut);
        }
      }
    }
    await replaceOfflineOutbox(remaining);
    const ids = extractPendingPlannerIds(remaining);
    setPendingPlannerSessionIds(ids.sessionIds);
    setPendingPlannerPlanIds(ids.planIds);
    if (syncedCount > 0) {
      refreshWorkspace().catch(() => {});
    }
  }, [refreshWorkspace]);

  // Online/offline listeners (Browser + Capacitor Network plugin)
  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      setBackendOffline(false);
      flushOfflineOutbox().catch(() => {});
    };
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    let netHandle: { remove: () => Promise<void> } | null = null;
    if (isCapacitorNative() && isPluginAvailable("Network")) {
      Network.getStatus()
        .then((status) => setIsOffline(!status.connected))
        .catch(() => {});
      Network.addListener("networkStatusChange", (status) => {
        setIsOffline(!status.connected);
        if (status.connected) {
          setBackendOffline(false);
          flushOfflineOutbox().catch(() => {});
        }
      })
        .then((h) => {
          netHandle = h;
        })
        .catch(() => {});
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      netHandle?.remove().catch(() => {});
    };
  }, [flushOfflineOutbox]);

  useEffect(() => {
    if (state.isAuthenticated && !isOffline && !backendOffline) {
      flushOfflineOutbox().catch(() => {});
    }
  }, [state.isAuthenticated, isOffline, backendOffline, flushOfflineOutbox]);

  useEffect(() => {
    window.location.hash = `#${currentPath}`;
  }, [currentPath]);

  useEffect(() => {
    const onHashChange = () => {
      const next = getHashRoute();
      setHistoryStack((prev) => {
        if (prev[prev.length - 1] === next) return prev;
        return [...prev.slice(-25), next];
      });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const showToast = useCallback((message: string, variant: ToastItem["variant"] = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleAchievementRewards = useCallback(
    (
      newlyUnlocked?: Array<AchievementCatalogItem & { unlockedAt: string }>,
      allUserAchievements?: UserAchievement[]
    ) => {
      if (Array.isArray(allUserAchievements)) {
        setState((prev) => ({ ...prev, userAchievements: allUserAchievements }));
      }
      if (Array.isArray(newlyUnlocked) && newlyUnlocked.length > 0) {
        triggerConfetti();
        triggerHaptic([20, 40, 20]);
        for (const ach of newlyUnlocked) {
          showToast(
            state.language === AppLanguage.FR
              ? `Succès débloqué : ${ach.nameFr} (+${ach.xpReward} XP)`
              : `Achievement unlocked: ${ach.nameEn} (+${ach.xpReward} XP)`,
            "success"
          );
        }
      }
    },
    [showToast, state.language]
  );

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith("/") ? path : `/${path}`;
    setHistoryStack((prev) => {
      if (prev[prev.length - 1] === normalized) return prev;
      return [...prev.slice(-25), normalized];
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const replaceRootRoute = useCallback((path: string) => {
    const normalized = path.startsWith("/") ? path : `/${path}`;
    setHistoryStack([normalized]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const completeWelcomeOnboarding = useCallback(
    async (nextRoute: string = "/login") => {
      try {
        localStorage.setItem("has_seen_onboarding", "true");
        localStorage.setItem("onboarding_done", "true");
      } catch {
        // Ignore storage errors
      }
      setWelcomeOnboardingDoneState(true);
      await persistWelcomeOnboardingDone(true).catch(() => {});
      recordDiagnosticBreadcrumb("welcome_completed", nextRoute);
      replaceRootRoute(nextRoute);
    },
    [replaceRootRoute]
  );

  const goBack = useCallback(() => {
    setHistoryStack((prev) => {
      if (prev.length <= 1) {
        return [
          state.isAuthenticated
            ? "/home"
            : isCapacitorNative()
              ? welcomeOnboardingDone
                ? "/login"
                : "/welcome"
              : "/welcome",
        ];
      }
      return prev.slice(0, -1);
    });
  }, [state.isAuthenticated, welcomeOnboardingDone]);

  // Android Hardware Back Button support (Modal -> History -> Minimize at /home or root)
  useEffect(() => {
    if (!isCapacitorNative() || !isPluginAvailable("App")) return;
    let handle: { remove: () => Promise<void> } | null = null;
    CapApp.addListener("backButton", () => {
      if (dismissTopModal()) {
        return;
      }
      const stack = historyStackRef.current;
      const top = stack[stack.length - 1] || "";
      if (state.isAuthenticated && (top === "/home" || top === "/onboarding")) {
        CapApp.minimizeApp().catch(() => {});
        return;
      }
      if (!state.isAuthenticated && (top === "/welcome" || top === "/login")) {
        CapApp.minimizeApp().catch(() => {});
        return;
      }
      if (stack.length > 1) {
        setHistoryStack((prev) => {
          const nextStack = prev.slice(0, -1);
          const candidate = nextStack[nextStack.length - 1] || "";
          if (state.isAuthenticated && ["/welcome", "/login", "/register", "/verify-otp"].includes(candidate)) {
            return ["/home"];
          }
          return nextStack;
        });
        return;
      }
      if (state.isAuthenticated && top !== "/home" && top !== "/onboarding") {
        setHistoryStack(["/home"]);
        return;
      }
      CapApp.minimizeApp().catch(() => {});
    })
      .then((h) => {
        handle = h;
      })
      .catch(() => {});
    return () => {
      handle?.remove().catch(() => {});
    };
  }, [state.isAuthenticated]);

  // Deep Links & Universal Links handler (mindora://... and https://mindora.dev/...)
  useEffect(() => {
    const parseDeepLinkRoute = (rawUrl?: string | null): string | null => {
      if (!rawUrl || typeof rawUrl !== "string") return null;
      const trimmed = rawUrl.trim();
      if (!trimmed) return null;
      try {
        if (trimmed.startsWith("mindora://")) {
          const withoutScheme = trimmed.slice("mindora://".length).replace(/^app\/?/, "");
          const normalized = withoutScheme.startsWith("/") ? withoutScheme : `/${withoutScheme}`;
          return normalized === "/" ? "/home" : normalized;
        }
        const parsed = new URL(trimmed);
        if (parsed.hash && parsed.hash.startsWith("#/")) {
          return parsed.hash.slice(1);
        }
        const pathWithQuery = `${parsed.pathname || "/"}${parsed.search || ""}`;
        const allowedPrefixes = [
          "/flashcards",
          "/battles",
          "/groups",
          "/past-papers",
          "/shared",
          "/planner",
          "/search",
          "/messages",
          "/notifications",
          "/mock-exams",
        ];
        if (allowedPrefixes.some((p) => parsed.pathname === p || parsed.pathname.startsWith(`${p}/`))) {
          return pathWithQuery;
        }
      } catch {
        // Ignore invalid URL payloads
      }
      return null;
    };

    const applyIncomingUrl = (url?: string | null) => {
      const target = parseDeepLinkRoute(url);
      if (!target) return;
      recordDiagnosticBreadcrumb("deep_link_open", target);
      navigate(target);
    };

    if (!isCapacitorNative() || !isPluginAvailable("App")) return;
    let urlHandle: { remove: () => Promise<void> } | null = null;
    CapApp.getLaunchUrl()
      .then((res) => {
        if (res?.url) applyIncomingUrl(res.url);
      })
      .catch(() => {});
    CapApp.addListener("appUrlOpen", (event) => {
      applyIncomingUrl(event?.url);
    })
      .then((h) => {
        urlHandle = h;
      })
      .catch(() => {});

    return () => {
      urlHandle?.remove().catch(() => {});
    };
  }, [navigate]);

  const checkForUpdates = useCallback(async (installedVersion?: string) => {
    try {
      const q = installedVersion ? `?current=${encodeURIComponent(installedVersion)}` : "";
      return await apiFetch<{
        clientVersion: string;
        latestVersion: string;
        minSupportedVersion: string;
        updateAvailable: boolean;
        releaseNotesEn: string[];
        releaseNotesFr: string[];
        downloadUrl: string;
        checkedAt: string;
      }>(`/api/app/version${q}`, { maxAttempts: 1, timeoutMs: 8000 });
    } catch {
      return null;
    }
  }, []);

  const toggleFavorite = useCallback(
    async (itemId: string): Promise<boolean> => {
      const cleanId = itemId.trim();
      if (!cleanId) return false;
      const wasFav = favoritesRef.current.includes(cleanId);
      const optimisticNext = wasFav
        ? favoritesRef.current.filter((id) => id !== cleanId)
        : [...favoritesRef.current, cleanId];

      setFavorites(optimisticNext);
      setState((prev) => ({
        ...prev,
        user: { ...prev.user, favoriteIds: optimisticNext },
      }));
      saveFavoritesLocal(optimisticNext).catch(() => {});
      triggerHaptic(8);

      try {
        const res = await apiFetch<{ isFavorite: boolean; favoriteIds: string[]; user?: UserProfile }>(
          "/api/users/me/favorites/toggle",
          {
            method: "POST",
            body: JSON.stringify({ itemId: cleanId }),
          }
        );
        if (Array.isArray(res.favoriteIds)) {
          setFavorites(res.favoriteIds);
          saveFavoritesLocal(res.favoriteIds).catch(() => {});
        }
        if (res.user) {
          setState((prev) => ({ ...prev, user: res.user! }));
        }
        return res.isFavorite;
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          await enqueueOfflineMutation({ type: "favorite_toggle", itemId: cleanId });
          return !wasFav;
        }
        return !wasFav;
      }
    },
    [backendOffline, isOffline]
  );

  const enterOfflineMode = useCallback(() => {
    authEpochRef.current += 1;
    setWelcomeOnboardingDoneState(true);
    persistWelcomeOnboardingDone(true).catch(() => {});
    recordDiagnosticBreadcrumb("enter_offline_mode");
    const cached = loadOfflineWorkspaceCache();
    setBackendOffline(true);
    setIsWakingBackend(false);
    if (cached) {
      applyWorkspace(cached, true);
      replaceRootRoute(cached.user.onboardingCompleted ? "/home" : "/onboarding");
      return;
    }
    setState((prev) => ({
      ...buildEmptyState(),
      isAuthenticated: true,
      language: prev.language,
      theme: prev.theme,
      settings: prev.settings?.subscriptionPlans ? prev.settings : DEFAULT_PUBLIC_SETTINGS,
      user: {
        ...EMPTY_USER,
        id: "offline-student",
        name: prev.language === AppLanguage.FR ? "Élève (Hors-ligne)" : "Student (Offline)",
        email: "offline@mindora.local",
        emailVerified: true,
        onboardingCompleted: true,
        language: prev.language,
        theme: prev.theme,
        country: "Cameroon",
        educationSystem: prev.language === AppLanguage.FR ? "Francophone" : "Anglophone",
        level: prev.language === AppLanguage.FR ? "Terminale" : "Upper Sixth",
        specialty: "Sciences",
        favoriteIds: favoritesRef.current,
      },
    }));
    replaceRootRoute("/home");
  }, [applyWorkspace, replaceRootRoute]);

  // Auth & Onboarding
  const login = useCallback(
    async (email: string, password: string, totpCode?: string) => {
      try {
        const res = await apiFetch<{
          token?: string;
          accessToken?: string;
          refreshToken?: string;
          workspace: WorkspacePayload;
        }>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email: email.trim(),
            password,
            totpCode: totpCode ? totpCode.trim() : undefined,
          }),
        });
        authEpochRef.current += 1;
        setBackendOffline(false);
        setIsWakingBackend(false);
        await persistAuthTokens(res.accessToken || res.token, res.refreshToken);
        setWelcomeOnboardingDoneState(true);
        await persistWelcomeOnboardingDone(true).catch(() => {});
        applyWorkspace(res.workspace);
        trackEvent("login_success", {
          role: res.workspace.user.role,
          educationSystem: res.workspace.user.educationSystem,
        });
        const rawPath = currentPath.split("?")[0];
        const cleanPath = rawPath.length > 1 && rawPath.endsWith("/") ? rawPath.slice(0, -1) : rawPath;
        if (cleanPath === "/admin" || cleanPath.startsWith("/admin/")) {
          replaceRootRoute(isAdminRole(res.workspace.user.role) ? cleanPath : "/home");
        } else {
          replaceRootRoute(res.workspace.user.onboardingCompleted ? "/home" : "/onboarding");
        }
        return { ok: true };
      } catch (err) {
        const typed = err as Error & {
          status?: number;
          data?: {
            needsVerification?: boolean;
            needsTotp?: boolean;
            email?: string;
            retryAfterSeconds?: number;
            attemptsRemaining?: number;
          };
        };
        if (typed.data?.needsVerification) {
          setState((prev) => ({
            ...prev,
            pendingVerificationEmail: typed.data?.email || email.trim().toLowerCase(),
          }));
          navigate("/verify-otp");
          return { ok: false, needsVerification: true, error: typed.message };
        }
        if (typed.data?.needsTotp) {
          return { ok: false, needsTotp: true, error: typed.message };
        }
        if (isNetworkOrHtmlError(err)) {
          setBackendOffline(true);
          const offlineMsg =
            state.language === AppLanguage.FR
              ? "Serveur inaccessible pour le moment — vous pouvez continuer hors-ligne."
              : "Server unreachable right now — you can continue offline.";
          showToast(offlineMsg, "info");
          return { ok: false, error: offlineMsg };
        }
        trackEvent("login_failed", { reason: typed.message.slice(0, 80) });
        showToast(typed.message, "error");
        return {
          ok: false,
          error: typed.message,
          retryAfterSeconds: typed.data?.retryAfterSeconds,
          attemptsRemaining: typed.data?.attemptsRemaining,
        };
      }
    },
    [applyWorkspace, currentPath, navigate, replaceRootRoute, showToast, state.language]
  );

  const setupTwoFactor = useCallback(
    async (code?: string, rotate: boolean = false) => {
      try {
        const res = await apiFetch<{
          totpEnabled: boolean;
          secret: string;
          otpauthUrl: string;
          user?: UserProfile;
        }>("/api/auth/2fa/enable", {
          method: "POST",
          body: JSON.stringify({ code: code?.trim() || "", rotate }),
        });
        if (res.user) {
          setState((prev) => ({ ...prev, user: res.user! }));
        }
        if (code?.trim() && res.totpEnabled) {
          showToast(
            state.language === AppLanguage.FR
              ? "Double authentification 2FA activée !"
              : "Two-factor authentication enabled!",
            "success"
          );
        }
        return {
          ok: true,
          totpEnabled: res.totpEnabled,
          secret: res.secret,
          otpauthUrl: res.otpauthUrl,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to configure 2FA.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [showToast, state.language]
  );

  const disableTwoFactor = useCallback(
    async (password?: string, code?: string) => {
      try {
        const res = await apiFetch<{ totpEnabled: boolean; user: UserProfile }>(
          "/api/auth/2fa/disable",
          {
            method: "POST",
            body: JSON.stringify({ password: password || "", code: code?.trim() || "" }),
          }
        );
        setState((prev) => ({ ...prev, user: res.user }));
        showToast(
          state.language === AppLanguage.FR
            ? "Double authentification 2FA désactivée"
            : "Two-factor authentication disabled",
          "info"
        );
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to disable 2FA.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [showToast, state.language]
  );

  const register = useCallback(
    async (name: string, email: string, phone: string, password: string) => {
      try {
        const res = await apiFetch<{ email: string }>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            password,
            language: state.language,
          }),
        });
        setState((prev) => ({
          ...prev,
          isAuthenticated: false,
          pendingVerificationEmail: res.email,
        }));
        trackEvent("signup_completed", { language: state.language });
        navigate("/verify-otp");
        showToast(
          state.language === AppLanguage.FR
            ? "Code de vérification envoyé à votre e-mail."
            : "Verification code sent to your email.",
          "success"
        );
        return { ok: true };
      } catch (err) {
        if (isNetworkOrHtmlError(err)) {
          setBackendOffline(true);
          const offlineMsg =
            state.language === AppLanguage.FR
              ? "Mode hors-ligne actif — Connectez-vous plus tard."
              : "Offline mode active — Connect later.";
          showToast(offlineMsg, "info");
          return { ok: false, error: offlineMsg };
        }
        const msg = err instanceof Error ? err.message : "Registration failed.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [navigate, showToast, state.language]
  );

  const verifyOtp = useCallback(
    async (code: string) => {
      const email = state.pendingVerificationEmail;
      if (!email) {
        const msg =
          state.language === AppLanguage.FR
            ? "Aucun e-mail en attente de vérification."
            : "No email pending verification.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
      try {
        const res = await apiFetch<{
          verified: boolean;
          token?: string;
          accessToken?: string;
          refreshToken?: string;
          workspace: WorkspacePayload;
        }>("/api/auth/verify-otp", {
          method: "POST",
          body: JSON.stringify({ email, code: code.trim() }),
        });
        authEpochRef.current += 1;
        await persistAuthTokens(res.accessToken || res.token, res.refreshToken);
        setWelcomeOnboardingDoneState(true);
        await persistWelcomeOnboardingDone(true).catch(() => {});
        applyWorkspace(res.workspace);
        replaceRootRoute(res.workspace.user.onboardingCompleted ? "/home" : "/onboarding");
        showToast(
          state.language === AppLanguage.FR ? "E-mail vérifié !" : "Email verified!",
          "success"
        );
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid verification code.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [applyWorkspace, replaceRootRoute, showToast, state.language, state.pendingVerificationEmail]
  );

  const resendOtp = useCallback(async () => {
    const email = state.pendingVerificationEmail;
    if (!email) return { ok: false, error: "No pending email." };
    try {
      const res = await apiFetch<{ cooldownSeconds: number }>("/api/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({ email, language: state.language }),
      });
      showToast(
        state.language === AppLanguage.FR
          ? "Nouveau code envoyé à votre e-mail."
          : "New verification code sent to your email.",
        "info"
      );
      return { ok: true, cooldownSeconds: res.cooldownSeconds || 60 };
    } catch (err) {
      const typed = err as Error & { data?: { cooldownSeconds?: number } };
      showToast(typed.message, "error");
      return {
        ok: false,
        cooldownSeconds: typed.data?.cooldownSeconds,
        error: typed.message,
      };
    }
  }, [showToast, state.language, state.pendingVerificationEmail]);

  const requestPasswordReset = useCallback(
    async (email: string) => {
      try {
        const res = await apiFetch<{ ok: boolean; cooldownSeconds?: number }>(
          "/api/auth/forgot-password",
          {
            method: "POST",
            body: JSON.stringify({ email: email.trim(), language: state.language }),
          }
        );
        showToast(
          state.language === AppLanguage.FR
            ? "Si ce compte existe, un code à 6 chiffres a été envoyé par e-mail."
            : "If this account exists, a 6-digit reset code was sent by email.",
          "info"
        );
        return { ok: true, cooldownSeconds: res.cooldownSeconds };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to send reset code.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [showToast, state.language]
  );

  const confirmPasswordReset = useCallback(
    async (email: string, code: string, newPassword: string) => {
      try {
        await apiFetch("/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({
            email: email.trim(),
            code: code.trim(),
            newPassword,
          }),
        });
        showToast(
          state.language === AppLanguage.FR
            ? "Mot de passe réinitialisé avec succès ! Connectez-vous."
            : "Password reset successfully! You can now sign in.",
          "success"
        );
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to reset password.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [showToast, state.language]
  );

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      await apiFetch("/api/auth/logout", {
        method: "POST",
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
    } catch {
      // Ignore network errors on logout
    }
    authEpochRef.current += 1;
    await clearAuthTokens();
    clearOfflineWorkspaceCache();
    resetAnalytics();
    setState((prev) => ({
      ...buildEmptyState(),
      language: prev.language,
      theme: prev.theme,
      settings: prev.settings,
      supportContacts: prev.supportContacts,
      faqEntries: prev.faqEntries,
      aboutMetadata: prev.aboutMetadata,
      publicReviews: prev.publicReviews,
      publicPlans: prev.publicPlans,
    }));
    navigate(isCapacitorNative() ? "/login" : "/welcome");
  }, [navigate]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string, revokeOtherSessions = true) => {
      try {
        const res = await apiFetch<{ ok: boolean; revokedOtherCount?: number }>(
          "/api/users/me/change-password",
          {
            method: "POST",
            body: JSON.stringify({
              currentPassword,
              newPassword,
              revokeOtherSessions,
            }),
          }
        );
        showToast(
          state.language === AppLanguage.FR
            ? "Mot de passe mis à jour."
            : "Password updated successfully.",
          "success"
        );
        return { ok: true, revokedOtherCount: res.revokedOtherCount || 0 };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to update password.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [showToast, state.language]
  );

  const fetchActiveSessions = useCallback(async (): Promise<UserSessionSummary[]> => {
    try {
      const res = await apiFetch<{ sessions: UserSessionSummary[] }>("/api/users/me/sessions");
      return Array.isArray(res.sessions) ? res.sessions : [];
    } catch {
      return [];
    }
  }, []);

  const revokeSession = useCallback(
    async (sessionId: string) => {
      try {
        const res = await apiFetch<{ ok: boolean; revokedCurrent?: boolean }>(
          `/api/users/me/sessions/${encodeURIComponent(sessionId)}`,
          { method: "DELETE" }
        );
        if (res.revokedCurrent) {
          authEpochRef.current += 1;
          await clearAuthTokens();
          clearOfflineWorkspaceCache();
          resetAnalytics();
          setState((prev) => ({
            ...buildEmptyState(),
            language: prev.language,
            theme: prev.theme,
            settings: prev.settings,
            supportContacts: prev.supportContacts,
            faqEntries: prev.faqEntries,
            aboutMetadata: prev.aboutMetadata,
            publicReviews: prev.publicReviews,
            publicPlans: prev.publicPlans,
          }));
          navigate(isCapacitorNative() ? "/login" : "/welcome");
        } else {
          showToast(
            state.language === AppLanguage.FR ? "Session révoquée." : "Session revoked.",
            "success"
          );
        }
        return { ok: true, revokedCurrent: Boolean(res.revokedCurrent) };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to revoke session.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [navigate, showToast, state.language]
  );

  const revokeAllOtherSessions = useCallback(
    async (includeCurrent = false) => {
      try {
        const suffix = includeCurrent ? "?includeCurrent=true" : "";
        const res = await apiFetch<{ ok: boolean; revokedCount: number; includeCurrent?: boolean }>(
          `/api/users/me/sessions${suffix}`,
          { method: "DELETE" }
        );
        if (includeCurrent) {
          authEpochRef.current += 1;
          await clearAuthTokens();
          clearOfflineWorkspaceCache();
          resetAnalytics();
          setState((prev) => ({
            ...buildEmptyState(),
            language: prev.language,
            theme: prev.theme,
            settings: prev.settings,
            supportContacts: prev.supportContacts,
            faqEntries: prev.faqEntries,
            aboutMetadata: prev.aboutMetadata,
            publicReviews: prev.publicReviews,
            publicPlans: prev.publicPlans,
          }));
          navigate(isCapacitorNative() ? "/login" : "/welcome");
        } else {
          showToast(
            state.language === AppLanguage.FR
              ? `${res.revokedCount} autre(s) session(s) déconnectée(s).`
              : `${res.revokedCount} other session(s) signed out.`,
            "success"
          );
        }
        return { ok: true, revokedCount: res.revokedCount || 0 };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to revoke sessions.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [navigate, showToast, state.language]
  );

  const exportAccountData = useCallback(async () => {
    try {
      const payload = await apiFetch<Record<string, unknown>>("/api/users/me/export");
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mindora-export-${state.user.id || "account"}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(
        state.language === AppLanguage.FR
          ? "Données exportées au format JSON"
          : "Personal data exported as JSON",
        "success"
      );
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Export failed.", "error");
      return false;
    }
  }, [showToast, state.language, state.user.id]);

  const deleteAccount = useCallback(
    async (password: string) => {
      try {
        await apiFetch("/api/users/me", {
          method: "DELETE",
          body: JSON.stringify({ password }),
        });
        authEpochRef.current += 1;
        await clearAuthTokens();
        clearOfflineWorkspaceCache();
        resetAnalytics();
        setState((prev) => ({
          ...buildEmptyState(),
          language: prev.language,
          theme: prev.theme,
          settings: prev.settings,
          supportContacts: prev.supportContacts,
          faqEntries: prev.faqEntries,
          aboutMetadata: prev.aboutMetadata,
          publicReviews: prev.publicReviews,
          publicPlans: prev.publicPlans,
        }));
        navigate(isCapacitorNative() ? "/login" : "/welcome");
        showToast(
          state.language === AppLanguage.FR
            ? "Compte supprimé définitivement."
            : "Account permanently deleted.",
          "info"
        );
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to delete account.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [navigate, showToast, state.language]
  );

  const updateOnboarding = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, ...patch },
    }));
  }, []);

  const completeOnboarding = useCallback(async () => {
    try {
      const res = await apiFetch<{ user: UserProfile }>("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          country: state.user.country,
          educationSystem: state.user.educationSystem,
          level: state.user.level,
          specialty: state.user.specialty,
          subjects: state.user.subjects,
          studyGoal: state.user.studyGoal,
          targetExamDate: state.user.targetExamDate,
          preferences: state.user.preferences,
          aiStyle: state.user.aiStyle,
          language: state.language,
          onboardingCompleted: true,
        }),
      });
      setState((prev) => ({ ...prev, user: res.user }));
      await persistUserOnboardingDone(res.user.id).catch(() => {});
      await persistWelcomeOnboardingDone(true).catch(() => {});
      const cached = loadOfflineWorkspaceCache();
      if (cached) {
        saveOfflineWorkspaceCache({
          ...cached,
          user: { ...cached.user, ...res.user, onboardingCompleted: true },
        });
      }
      trackEvent("onboarding_completed", {
        country: res.user.country,
        educationSystem: res.user.educationSystem,
        level: res.user.level,
        subjectsCount: res.user.subjects.length,
      });
      await refreshWorkspace();
      triggerConfetti("grand");
      triggerHaptic([20, 40, 20]);
      replaceRootRoute("/home");
      showToast(
        state.language === AppLanguage.FR
          ? "Votre espace MINDORA est prêt !"
          : "Your MINDORA workspace is ready!",
        "success"
      );
      return true;
    } catch (err) {
      if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
        const updatedUser = { ...state.user, onboardingCompleted: true };
        await persistUserOnboardingDone(updatedUser.id).catch(() => {});
        await persistWelcomeOnboardingDone(true).catch(() => {});
        const cached = loadOfflineWorkspaceCache();
        if (cached) {
          saveOfflineWorkspaceCache({
            ...cached,
            user: { ...cached.user, ...updatedUser, onboardingCompleted: true },
          });
        }
        setState((prev) => ({
          ...prev,
          user: { ...prev.user, onboardingCompleted: true },
        }));
        replaceRootRoute("/home");
        showToast(
          state.language === AppLanguage.FR
            ? "Configuration enregistrée localement (mode hors-ligne)."
            : "Setup saved locally (offline mode).",
          "info"
        );
        return true;
      }
      showToast(err instanceof Error ? err.message : "Failed to save onboarding.", "error");
      return false;
    }
  }, [backendOffline, isOffline, refreshWorkspace, replaceRootRoute, showToast, state.language, state.user]);

  // Settings, Profile & Custom Subjects
  const setLanguage = useCallback(
    (language: AppLanguage) => {
      setState((prev) => ({ ...prev, language }));
      if (state.isAuthenticated) {
        apiFetch<{ user: UserProfile }>("/api/users/me", {
          method: "PATCH",
          body: JSON.stringify({ language }),
        })
          .then((res) => setState((prev) => ({ ...prev, user: res.user })))
          .catch(() => {});
      }
    },
    [state.isAuthenticated]
  );

  const setTheme = useCallback(
    (theme: AppTheme) => {
      setState((prev) => ({ ...prev, theme }));
      if (state.isAuthenticated) {
        apiFetch<{ user: UserProfile }>("/api/users/me", {
          method: "PATCH",
          body: JSON.stringify({ theme }),
        })
          .then((res) => setState((prev) => ({ ...prev, user: res.user })))
          .catch(() => {});
      }
    },
    [state.isAuthenticated]
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile> & { email?: string }) => {
      try {
        const res = await apiFetch<{
          user: UserProfile;
          emailVerificationRequired?: boolean;
          pendingEmail?: string;
        }>("/api/users/me", {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({
          ...prev,
          language: res.user.language || prev.language,
          user: res.user,
        }));
        if (res.emailVerificationRequired) {
          showToast(
            state.language === AppLanguage.FR
              ? `Code de vérification envoyé à ${res.pendingEmail}`
              : `Verification code sent to ${res.pendingEmail}`,
            "info"
          );
        } else {
          showToast(
            state.language === AppLanguage.FR ? "Profil mis à jour" : "Profile updated",
            "success"
          );
        }
        return {
          ok: true,
          emailVerificationRequired: res.emailVerificationRequired,
          pendingEmail: res.pendingEmail,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to update profile.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [showToast, state.language]
  );

  const verifyEmailChangeOtp = useCallback(
    async (code: string) => {
      try {
        const res = await apiFetch<{ user: UserProfile }>("/api/users/me/verify-email-change", {
          method: "POST",
          body: JSON.stringify({ code: code.trim() }),
        });
        setState((prev) => ({ ...prev, user: res.user }));
        showToast(
          state.language === AppLanguage.FR
            ? "Nouvelle adresse e-mail vérifiée !"
            : "New email address verified!",
          "success"
        );
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid verification code.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [showToast, state.language]
  );

  const addCustomSubject = useCallback(
    async (name: string, level?: string) => {
      try {
        const res = await apiFetch<{
          subject: { id: string; name: string };
          user?: UserProfile;
          settings: PublicSettingsCatalog;
        }>("/api/users/me/custom-subjects", {
          method: "POST",
          body: JSON.stringify({ name: name.trim(), level }),
        });
        setState((prev) => ({
          ...prev,
          settings: res.settings,
          user: res.user || prev.user,
        }));
        showToast(
          state.language === AppLanguage.FR
            ? `Matière ajoutée : ${res.subject.name}`
            : `Subject added: ${res.subject.name}`,
          "success"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to add custom subject.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const deleteCustomSubject = useCallback(
    async (id: string) => {
      try {
        const res = await apiFetch<{ user: UserProfile; settings: PublicSettingsCatalog }>(
          `/api/users/me/custom-subjects/${id}`,
          { method: "DELETE" }
        );
        setState((prev) => ({ ...prev, user: res.user, settings: res.settings }));
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete subject.", "error");
      }
    },
    [showToast]
  );

  // Planner
  const createStudyPlan = useCallback(
    async (input: {
      title: string;
      examName: string;
      examDate: string;
      subjects: string[];
      dailyMinutes: number;
    }) => {
      try {
        const res = await apiFetch<{ plan: StudyPlan; progress: ProgressSummary }>("/api/plans", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          studyPlans: [res.plan, ...prev.studyPlans],
          progress: res.progress,
        }));
        showToast(
          state.language === AppLanguage.FR ? "Planning généré !" : "Study schedule generated!",
          "success"
        );
        return res.plan.id;
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          const tempPlanId = `local-plan-${Date.now()}`;
          const chosenSubjects =
            input.subjects.length > 0 ? input.subjects : [state.user.subjects[0] || "Mathematics"];
          const slots = ["17:00", "18:30", "19:30", "09:00", "16:00"];
          const nowIso = new Date().toISOString();
          const sessions: StudySession[] = Array.from({ length: 7 }, (_, day) => {
            const dt = new Date();
            dt.setDate(dt.getDate() + day);
            const subj = chosenSubjects[day % chosenSubjects.length];
            return {
              id: `local-sess-${Date.now()}-${day}`,
              planId: tempPlanId,
              subject: subj,
              topic: `${subj} · ${state.language === AppLanguage.FR ? "Séance" : "Session"} ${day + 1}`,
              scheduledDate: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`,
              scheduledTime: slots[day % slots.length],
              durationMinutes: Math.max(25, Math.min(90, Math.round(input.dailyMinutes / 2))),
              status: SessionStatus.SCHEDULED,
              source: "plan",
              updatedAt: nowIso,
            };
          });
          const localPlan: StudyPlan = {
            id: tempPlanId,
            title: input.title,
            examName: input.examName,
            examDate: input.examDate,
            subjects: chosenSubjects,
            dailyMinutes: input.dailyMinutes,
            totalSessions: sessions.length,
            completedSessions: 0,
            createdAt: nowIso.slice(0, 10),
            sessions,
          };
          await enqueueOfflineMutation({
            type: "plan_create",
            tempPlanId,
            title: input.title,
            examName: input.examName,
            examDate: input.examDate,
            subjects: chosenSubjects,
            dailyMinutes: input.dailyMinutes,
          });
          await refreshPendingPlannerSyncIds();
          setState((prev) => ({
            ...prev,
            studyPlans: [localPlan, ...prev.studyPlans],
          }));
          showToast(
            state.language === AppLanguage.FR
              ? "Planning créé hors-ligne (en attente de synchro)."
              : "Plan created offline (pending sync).",
            "info"
          );
          return tempPlanId;
        }
        showToast(err instanceof Error ? err.message : "Failed to create study plan.", "error");
        return null;
      }
    },
    [backendOffline, isOffline, refreshPendingPlannerSyncIds, showToast, state.language, state.user.subjects]
  );

  const createStudySession = useCallback(
    async (input: {
      planId?: string;
      subject: string;
      topic: string;
      scheduledDate: string;
      scheduledTime: string;
      durationMinutes: number;
      notes?: string;
      source?: "plan" | "manual" | "mistakes";
    }): Promise<StudySession | null> => {
      const nowIso = new Date().toISOString();
      try {
        const res = await apiFetch<{
          session: StudySession;
          plan: StudyPlan;
          createdPlan: boolean;
          progress: ProgressSummary;
        }>("/api/sessions", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => {
          const exists = prev.studyPlans.some((p) => p.id === res.plan.id);
          return {
            ...prev,
            progress: res.progress,
            studyPlans: exists
              ? prev.studyPlans.map((p) => (p.id === res.plan.id ? res.plan : p))
              : [res.plan, ...prev.studyPlans],
          };
        });
        showToast(
          state.language === AppLanguage.FR
            ? "Séance ajoutée au planning !"
            : "Session added to your planner!",
          "success"
        );
        return res.session;
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          const tempSessionId = `local-sess-${Date.now()}`;
          const targetPlanId =
            input.planId ||
            state.studyPlans.find((p) => p.examName === "Targeted Revision")?.id ||
            `local-plan-targeted-${Date.now()}`;
          const localSession: StudySession = {
            id: tempSessionId,
            planId: targetPlanId,
            subject: input.subject,
            topic: input.topic,
            scheduledDate: input.scheduledDate,
            scheduledTime: input.scheduledTime,
            durationMinutes: input.durationMinutes,
            status: SessionStatus.SCHEDULED,
            notes: input.notes,
            source: input.source || "manual",
            updatedAt: nowIso,
          };
          await enqueueOfflineMutation({
            type: "session_create",
            tempSessionId,
            planId: input.planId,
            subject: input.subject,
            topic: input.topic,
            scheduledDate: input.scheduledDate,
            scheduledTime: input.scheduledTime,
            durationMinutes: input.durationMinutes,
            notes: input.notes,
            source: input.source || "manual",
            updatedAt: nowIso,
          });
          await refreshPendingPlannerSyncIds();
          setState((prev) => {
            const exists = prev.studyPlans.some((p) => p.id === targetPlanId);
            if (exists) {
              return {
                ...prev,
                studyPlans: prev.studyPlans.map((p) => {
                  if (p.id !== targetPlanId) return p;
                  const sessions = [...p.sessions, localSession].sort((a, b) =>
                    `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(
                      `${b.scheduledDate} ${b.scheduledTime}`
                    )
                  );
                  return {
                    ...p,
                    sessions,
                    totalSessions: sessions.length,
                    completedSessions: sessions.filter((s) => s.status === SessionStatus.COMPLETED)
                      .length,
                  };
                }),
              };
            }
            const newPlan: StudyPlan = {
              id: targetPlanId,
              title:
                input.source === "mistakes"
                  ? state.language === AppLanguage.FR
                    ? "Révisions ciblées (Erreurs)"
                    : "Targeted Revision (Mistakes)"
                  : state.language === AppLanguage.FR
                    ? "Séances libres"
                    : "Custom Sessions",
              examName: "Targeted Revision",
              examDate: state.user.targetExamDate || input.scheduledDate,
              subjects: [input.subject],
              dailyMinutes: input.durationMinutes,
              totalSessions: 1,
              completedSessions: 0,
              createdAt: nowIso.slice(0, 10),
              sessions: [localSession],
            };
            return { ...prev, studyPlans: [newPlan, ...prev.studyPlans] };
          });
          showToast(
            state.language === AppLanguage.FR
              ? "Séance enregistrée hors-ligne (en attente de synchro)."
              : "Session saved offline (pending sync).",
            "info"
          );
          return localSession;
        }
        showToast(err instanceof Error ? err.message : "Failed to create session.", "error");
        return null;
      }
    },
    [
      backendOffline,
      isOffline,
      refreshPendingPlannerSyncIds,
      showToast,
      state.language,
      state.studyPlans,
      state.user.targetExamDate,
    ]
  );

  const updateStudySession = useCallback(
    async (
      sessionId: string,
      patch: {
        status?: SessionStatus;
        scheduledDate?: string;
        scheduledTime?: string;
        durationMinutes?: number;
        topic?: string;
        subject?: string;
        notes?: string;
      }
    ): Promise<boolean> => {
      const updatedAt = new Date().toISOString();
      try {
        const res = await apiFetch<{
          session: StudySession;
          user: UserProfile;
          progress: ProgressSummary;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>(`/api/sessions/${sessionId}`, {
          method: "PATCH",
          body: JSON.stringify({ ...patch, updatedAt }),
        });
        setState((prev) => ({
          ...prev,
          user: res.user,
          progress: res.progress,
          studyPlans: prev.studyPlans.map((plan) => {
            const sessions = plan.sessions.map((s) => (s.id === sessionId ? res.session : s));
            return {
              ...plan,
              sessions,
              totalSessions: sessions.length,
              completedSessions: sessions.filter((s) => s.status === SessionStatus.COMPLETED).length,
            };
          }),
        }));
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        return true;
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          const currentSess = state.studyPlans
            .flatMap((p) => p.sessions)
            .find((s) => s.id === sessionId);
          await enqueueOfflineMutation({
            type: "session_status",
            sessionId,
            status: patch.status || currentSess?.status || SessionStatus.SCHEDULED,
            notes: patch.notes,
            scheduledDate: patch.scheduledDate,
            scheduledTime: patch.scheduledTime,
            durationMinutes: patch.durationMinutes,
            topic: patch.topic,
            subject: patch.subject,
            updatedAt,
          });
          await refreshPendingPlannerSyncIds();
          setState((prev) => ({
            ...prev,
            studyPlans: prev.studyPlans.map((plan) => {
              const sessions = plan.sessions.map((s) =>
                s.id === sessionId
                  ? {
                      ...s,
                      ...patch,
                      completedAt:
                        patch.status === SessionStatus.COMPLETED
                          ? updatedAt.slice(0, 10)
                          : patch.status
                            ? undefined
                            : s.completedAt,
                      updatedAt,
                    }
                  : s
              );
              return {
                ...plan,
                sessions,
                totalSessions: sessions.length,
                completedSessions: sessions.filter((s) => s.status === SessionStatus.COMPLETED)
                  .length,
              };
            }),
          }));
          showToast(
            state.language === AppLanguage.FR
              ? "Modification enregistrée hors-ligne (en attente de synchro)."
              : "Changes saved offline (pending sync).",
            "info"
          );
          return true;
        }
        showToast(err instanceof Error ? err.message : "Failed to update session.", "error");
        return false;
      }
    },
    [
      backendOffline,
      handleAchievementRewards,
      isOffline,
      refreshPendingPlannerSyncIds,
      showToast,
      state.language,
      state.studyPlans,
    ]
  );

  const rescheduleStudySession = useCallback(
    async (sessionId: string, scheduledDate: string, scheduledTime?: string): Promise<boolean> => {
      const ok = await updateStudySession(sessionId, {
        scheduledDate,
        ...(scheduledTime ? { scheduledTime } : {}),
        status: SessionStatus.SCHEDULED,
      });
      if (ok) {
        showToast(
          state.language === AppLanguage.FR
            ? `Séance reportée au ${scheduledDate}${scheduledTime ? ` à ${scheduledTime}` : ""}`
            : `Session rescheduled to ${scheduledDate}${scheduledTime ? ` at ${scheduledTime}` : ""}`,
          "success"
        );
      }
      return ok;
    },
    [showToast, state.language, updateStudySession]
  );

  const deleteStudySession = useCallback(
    async (sessionId: string): Promise<boolean> => {
      try {
        const res = await apiFetch<{ ok: boolean; progress: ProgressSummary }>(
          `/api/sessions/${sessionId}`,
          { method: "DELETE" }
        );
        setState((prev) => ({
          ...prev,
          progress: res.progress,
          studyPlans: prev.studyPlans.map((plan) => {
            const sessions = plan.sessions.filter((s) => s.id !== sessionId);
            return {
              ...plan,
              sessions,
              totalSessions: sessions.length,
              completedSessions: sessions.filter((s) => s.status === SessionStatus.COMPLETED).length,
            };
          }),
        }));
        showToast(
          state.language === AppLanguage.FR ? "Séance supprimée" : "Session deleted",
          "info"
        );
        return true;
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          await enqueueOfflineMutation({ type: "session_delete", sessionId });
          await refreshPendingPlannerSyncIds();
          setState((prev) => ({
            ...prev,
            studyPlans: prev.studyPlans.map((plan) => {
              const sessions = plan.sessions.filter((s) => s.id !== sessionId);
              return {
                ...plan,
                sessions,
                totalSessions: sessions.length,
                completedSessions: sessions.filter((s) => s.status === SessionStatus.COMPLETED)
                  .length,
              };
            }),
          }));
          showToast(
            state.language === AppLanguage.FR
              ? "Suppression en attente de synchro."
              : "Deletion queued offline.",
            "info"
          );
          return true;
        }
        showToast(err instanceof Error ? err.message : "Failed to delete session.", "error");
        return false;
      }
    },
    [backendOffline, isOffline, refreshPendingPlannerSyncIds, showToast, state.language]
  );

  const completeStudySession = useCallback(
    async (sessionId: string, notes?: string) => {
      const updatedAt = new Date().toISOString();
      try {
        const res = await apiFetch<{
          session: StudySession;
          user: UserProfile;
          progress: ProgressSummary;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>(`/api/sessions/${sessionId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: SessionStatus.COMPLETED, notes, updatedAt }),
        });
        const wasFirstSession = state.progress.completedSessions === 0;
        const streakIncreased = res.user.streakDays > state.user.streakDays;
        const isStreakMilestone =
          streakIncreased && [7, 30, 100].includes(res.user.streakDays);

        setState((prev) => ({
          ...prev,
          user: res.user,
          progress: res.progress,
          studyPlans: prev.studyPlans.map((plan) => {
            const sessions = plan.sessions.map((s) =>
              s.id === sessionId ? res.session : s
            );
            return {
              ...plan,
              sessions,
              completedSessions: sessions.filter((s) => s.status === SessionStatus.COMPLETED).length,
            };
          }),
        }));
        if (wasFirstSession || isStreakMilestone) {
          triggerConfetti(isStreakMilestone ? "grand" : "standard");
          triggerHaptic([20, 40, 20]);
        }
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        showToast(
          isStreakMilestone
            ? state.language === AppLanguage.FR
              ? `Incroyable ! Série de ${res.user.streakDays} jours atteinte !`
              : `Milestone unlocked! ${res.user.streakDays}-day study streak!`
            : state.language === AppLanguage.FR
              ? "Séance marquée comme terminée !"
              : "Study session completed!",
          "success"
        );
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          await enqueueOfflineMutation({
            type: "session_status",
            sessionId,
            status: SessionStatus.COMPLETED,
            notes,
            updatedAt,
          });
          await refreshPendingPlannerSyncIds();
          setState((prev) => ({
            ...prev,
            progress: {
              ...prev.progress,
              completedSessions: prev.progress.completedSessions + 1,
            },
            studyPlans: prev.studyPlans.map((plan) => {
              const sessions = plan.sessions.map((s) =>
                s.id === sessionId
                  ? {
                      ...s,
                      status: SessionStatus.COMPLETED,
                      notes,
                      completedAt: updatedAt.slice(0, 10),
                      updatedAt,
                    }
                  : s
              );
              return {
                ...plan,
                sessions,
                completedSessions: sessions.filter((s) => s.status === SessionStatus.COMPLETED).length,
              };
            }),
          }));
          showToast(
            state.language === AppLanguage.FR
              ? "Séance validée hors-ligne (synchronisation à la reconnexion)."
              : "Session saved offline (will sync when reconnected).",
            "info"
          );
          return;
        }
        showToast(err instanceof Error ? err.message : "Failed to complete session.", "error");
      }
    },
    [
      backendOffline,
      handleAchievementRewards,
      isOffline,
      refreshPendingPlannerSyncIds,
      showToast,
      state.language,
      state.progress.completedSessions,
      state.user.streakDays,
    ]
  );

  const markSessionStatus = useCallback(
    async (sessionId: string, status: SessionStatus) => {
      const updatedAt = new Date().toISOString();
      try {
        const res = await apiFetch<{
          session: StudySession;
          user: UserProfile;
          progress: ProgressSummary;
        }>(`/api/sessions/${sessionId}`, {
          method: "PATCH",
          body: JSON.stringify({ status, updatedAt }),
        });
        setState((prev) => ({
          ...prev,
          user: res.user,
          progress: res.progress,
          studyPlans: prev.studyPlans.map((plan) => {
            const sessions = plan.sessions.map((s) =>
              s.id === sessionId ? res.session : s
            );
            return {
              ...plan,
              sessions,
              completedSessions: sessions.filter((s) => s.status === SessionStatus.COMPLETED).length,
            };
          }),
        }));
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          await enqueueOfflineMutation({ type: "session_status", sessionId, status, updatedAt });
          await refreshPendingPlannerSyncIds();
          setState((prev) => ({
            ...prev,
            studyPlans: prev.studyPlans.map((plan) => {
              const sessions = plan.sessions.map((s) =>
                s.id === sessionId ? { ...s, status, updatedAt } : s
              );
              return {
                ...plan,
                sessions,
                completedSessions: sessions.filter((s) => s.status === SessionStatus.COMPLETED).length,
              };
            }),
          }));
          showToast(
            state.language === AppLanguage.FR
              ? "Statut enregistré hors-ligne."
              : "Status saved offline.",
            "info"
          );
          return;
        }
        showToast(err instanceof Error ? err.message : "Failed to update session.", "error");
      }
    },
    [backendOffline, isOffline, refreshPendingPlannerSyncIds, showToast, state.language]
  );

  const deleteStudyPlan = useCallback(
    async (planId: string) => {
      try {
        const res = await apiFetch<{ progress: ProgressSummary }>(`/api/plans/${planId}`, {
          method: "DELETE",
        });
        setState((prev) => ({
          ...prev,
          studyPlans: prev.studyPlans.filter((p) => p.id !== planId),
          progress: res.progress,
        }));
        showToast(state.language === AppLanguage.FR ? "Planning supprimé" : "Study plan deleted", "info");
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          await enqueueOfflineMutation({ type: "plan_delete", planId });
          await refreshPendingPlannerSyncIds();
          setState((prev) => ({
            ...prev,
            studyPlans: prev.studyPlans.filter((p) => p.id !== planId),
          }));
          showToast(
            state.language === AppLanguage.FR
              ? "Suppression enregistrée hors-ligne (en attente de synchro)."
              : "Deletion queued offline (pending sync).",
            "info"
          );
          return;
        }
        showToast(err instanceof Error ? err.message : "Failed to delete plan.", "error");
      }
    },
    [backendOffline, isOffline, refreshPendingPlannerSyncIds, showToast, state.language]
  );

  // Lot 3 — Managed Downloads & Storage Quota Subscription
  useEffect(() => {
    const unsubDl = subscribeDownloadTasks(setDownloadTasks);
    const unsubQuota = subscribeStorageQuotaExceeded((alert) => {
      setStorageQuotaWarning(alert);
      showToast(
        state.language === AppLanguage.FR
          ? "Stockage local plein — videz le cache dans Paramètres → Stockage."
          : "Local storage full — clear cache in Settings → Storage.",
        "error"
      );
    });
    return () => {
      unsubDl();
      unsubQuota();
    };
  }, [showToast, state.language]);

  const startOfflineDownload = useCallback(
    async (options: StartDownloadOptions): Promise<boolean> => {
      try {
        const saved = await startManagedDownload(options);
        const nextIdx = await getOfflinePapersIndex();
        setOfflinePapersIndex(nextIdx);
        if (saved) {
          if (options.kind === "past_paper") {
            setState((prev) => ({
              ...prev,
              pastPapers: prev.pastPapers.map((p) =>
                p.id === options.id ? { ...p, isDownloaded: true } : p
              ),
            }));
            apiFetch<{ isDownloaded: boolean }>(`/api/past-papers/${options.id}/toggle-download`, {
              method: "POST",
            }).catch(() => {});
            trackEvent("past_paper_downloaded", { paperId: options.id });
          }
          showToast(
            state.language === AppLanguage.FR
              ? "Fichier enregistré hors-ligne !"
              : "File saved for offline study!",
            "success"
          );
          return true;
        }
        return false;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Download failed.";
        showToast(msg, "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const pauseOfflineDownload = useCallback((id: string) => {
    pauseManagedDownload(id);
  }, []);

  const cancelOfflineDownload = useCallback((id: string) => {
    cancelManagedDownload(id);
  }, []);

  const resumeOfflineDownload = useCallback(
    async (options: StartDownloadOptions): Promise<boolean> => {
      try {
        const saved = await resumeManagedDownload(options);
        const nextIdx = await getOfflinePapersIndex();
        setOfflinePapersIndex(nextIdx);
        if (saved) {
          if (options.kind === "past_paper") {
            setState((prev) => ({
              ...prev,
              pastPapers: prev.pastPapers.map((p) =>
                p.id === options.id ? { ...p, isDownloaded: true } : p
              ),
            }));
          }
          showToast(
            state.language === AppLanguage.FR
              ? "Téléchargement repris et terminé !"
              : "Download resumed and completed!",
            "success"
          );
          return true;
        }
        return false;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Resume failed.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const removeOfflineDownload = useCallback(
    async (id: string) => {
      await removeManagedDownload(id);
      const nextIdx = await getOfflinePapersIndex();
      setOfflinePapersIndex(nextIdx);
      setState((prev) => ({
        ...prev,
        pastPapers: prev.pastPapers.map((p) =>
          p.id === id ? { ...p, isDownloaded: false } : p
        ),
      }));
      showToast(
        state.language === AppLanguage.FR
          ? "Copie hors-ligne supprimée."
          : "Offline copy removed.",
        "info"
      );
    },
    [showToast, state.language]
  );

  // Past Papers & Documents (Real local download via downloadManager + @capacitor/filesystem + Cache API)
  const toggleDownloadPaper = useCallback(
    async (paperId: string) => {
      const targetPaper = state.pastPapers.find((p) => p.id === paperId);
      const currentlyDownloaded =
        Boolean(offlinePapersIndex[paperId]) || Boolean(targetPaper?.isDownloaded);

      try {
        if (currentlyDownloaded) {
          await removeOfflinePdf(paperId);
          cancelManagedDownload(paperId);
          const nextIdx = await getOfflinePapersIndex();
          setOfflinePapersIndex(nextIdx);
          setState((prev) => ({
            ...prev,
            pastPapers: prev.pastPapers.map((p) =>
              p.id === paperId ? { ...p, isDownloaded: false } : p
            ),
          }));
          apiFetch<{ isDownloaded: boolean }>(`/api/past-papers/${paperId}/toggle-download`, {
            method: "POST",
          }).catch(() => {});
          showToast(
            state.language === AppLanguage.FR
              ? "Fichier hors-ligne supprimé."
              : "Removed offline PDF copy.",
            "info"
          );
        } else if (targetPaper) {
          await startOfflineDownload({
            id: targetPaper.id,
            kind: "past_paper",
            title: targetPaper.title,
            fileName: `${targetPaper.subject}_${targetPaper.year}_${targetPaper.id}`,
            url: `/api/past-papers/${targetPaper.id}/pdf`,
            expectedMimeType: "application/pdf",
            fallbackText: {
              title: targetPaper.title,
              subject: targetPaper.subject,
              year: targetPaper.year,
              lines: [
                `${targetPaper.country} · ${targetPaper.session} · ${targetPaper.level}`,
                targetPaper.summary,
                "",
                "Questions:",
                ...(targetPaper.sampleQuestions || []),
                ...(targetPaper.hasMarkScheme && targetPaper.markSchemeHighlights?.length
                  ? ["", "Mark Scheme / Corrigé:", ...targetPaper.markSchemeHighlights]
                  : []),
              ],
            },
          });
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to save paper offline.", "error");
      }
    },
    [offlinePapersIndex, showToast, startOfflineDownload, state.language, state.pastPapers]
  );

  const contributeDocument = useCallback(
    async (input: {
      title: string;
      subject: string;
      level: string;
      country: string;
      year?: number;
      fileType: string;
      fileSizeKb: number;
      excerpt: string;
    }) => {
      try {
        const res = await apiFetch<{
          document: DocumentRecord;
          notification: AppNotification;
          user: UserProfile;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>("/api/documents", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          documents: [res.document, ...prev.documents],
          notifications: res.notification ? [res.notification, ...prev.notifications] : prev.notifications,
          user: res.user,
        }));
        trackEvent("contribution_uploaded", {
          subject: input.subject,
          fileType: input.fileType,
        });
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        showToast(
          state.language === AppLanguage.FR
            ? "Document indexé pour le RAG (+15 crédits)"
            : "Document indexed for AI RAG (+15 credits)",
          "success"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to upload document.", "error");
        return false;
      }
    },
    [handleAchievementRewards, showToast, state.language]
  );

  // Flashcards + SM-2
  const createDeck = useCallback(
    async (title: string, subject: string, description: string) => {
      try {
        const res = await apiFetch<{ deck: FlashcardDeck }>("/api/flashcards/decks", {
          method: "POST",
          body: JSON.stringify({ title, subject, description }),
        });
        setState((prev) => ({ ...prev, decks: [res.deck, ...prev.decks] }));
        trackEvent("flashcard_deck_created", { subject });
        showToast(state.language === AppLanguage.FR ? "Paquet créé" : "Flashcard deck created", "success");
        return res.deck.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create deck.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const updateDeck = useCallback(
    async (
      deckId: string,
      patch: { title?: string; subject?: string; description?: string }
    ) => {
      try {
        const res = await apiFetch<{ deck: FlashcardDeck }>(`/api/flashcards/decks/${deckId}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({
          ...prev,
          decks: prev.decks.map((d) => (d.id === deckId ? res.deck : d)),
        }));
        showToast(state.language === AppLanguage.FR ? "Paquet mis à jour" : "Deck updated", "success");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update deck.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const deleteDeck = useCallback(
    async (deckId: string) => {
      try {
        const res = await apiFetch<{ ok: boolean; progress: ProgressSummary }>(
          `/api/flashcards/decks/${deckId}`,
          { method: "DELETE" }
        );
        setState((prev) => ({
          ...prev,
          progress: res.progress || prev.progress,
          decks: prev.decks.filter((d) => d.id !== deckId),
        }));
        showToast(state.language === AppLanguage.FR ? "Paquet supprimé" : "Deck deleted", "info");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete deck.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const addCard = useCallback(
    async (deckId: string, front: string, back: string, hint?: string) => {
      try {
        const res = await apiFetch<{
          card: FlashcardDeck["cards"][number];
          progress: ProgressSummary;
        }>(`/api/flashcards/decks/${deckId}/cards`, {
          method: "POST",
          body: JSON.stringify({ front, back, hint }),
        });
        setState((prev) => ({
          ...prev,
          progress: res.progress,
          decks: prev.decks.map((d) =>
            d.id === deckId ? { ...d, cards: [...d.cards, res.card] } : d
          ),
        }));
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to add card.", "error");
      }
    },
    [showToast]
  );

  const updateCard = useCallback(
    async (
      deckId: string,
      cardId: string,
      patch: { front?: string; back?: string; hint?: string }
    ) => {
      try {
        const res = await apiFetch<{ card: FlashcardDeck["cards"][number] }>(
          `/api/flashcards/decks/${deckId}/cards/${cardId}`,
          {
            method: "PATCH",
            body: JSON.stringify(patch),
          }
        );
        setState((prev) => ({
          ...prev,
          decks: prev.decks.map((d) =>
            d.id === deckId
              ? { ...d, cards: d.cards.map((c) => (c.id === cardId ? res.card : c)) }
              : d
          ),
        }));
        showToast(state.language === AppLanguage.FR ? "Carte modifiée" : "Card updated", "success");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update card.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const deleteCard = useCallback(
    async (deckId: string, cardId: string) => {
      try {
        const res = await apiFetch<{ progress: ProgressSummary }>(
          `/api/flashcards/decks/${deckId}/cards/${cardId}`,
          { method: "DELETE" }
        );
        setState((prev) => ({
          ...prev,
          progress: res.progress,
          decks: prev.decks.map((d) =>
            d.id === deckId ? { ...d, cards: d.cards.filter((c) => c.id !== cardId) } : d
          ),
        }));
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete card.", "error");
      }
    },
    [showToast]
  );

  const reviewCard = useCallback(
    async (deckId: string, cardId: string, quality: number) => {
      try {
        const res = await apiFetch<{
          card: FlashcardDeck["cards"][number];
          user: UserProfile;
          progress: ProgressSummary;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>(`/api/flashcards/decks/${deckId}/cards/${cardId}/review`, {
          method: "POST",
          body: JSON.stringify({ quality }),
        });
        setState((prev) => ({
          ...prev,
          user: res.user,
          progress: res.progress,
          decks: prev.decks.map((d) =>
            d.id === deckId
              ? { ...d, cards: d.cards.map((c) => (c.id === cardId ? res.card : c)) }
              : d
          ),
        }));
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        trackEvent("flashcard_reviewed", { deckId, quality });
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          await enqueueOfflineMutation({ type: "flashcard_review", deckId, cardId, quality });
          setState((prev) => ({
            ...prev,
            decks: prev.decks.map((d) =>
              d.id === deckId
                ? {
                    ...d,
                    cards: d.cards.map((c) =>
                      c.id === cardId ? Sm2Engine.update(c, quality) : c
                    ),
                  }
                : d
            ),
          }));
          trackEvent("flashcard_reviewed", { deckId, quality, offline: true });
          return;
        }
        showToast(err instanceof Error ? err.message : "Failed to save review.", "error");
      }
    },
    [backendOffline, handleAchievementRewards, isOffline, showToast]
  );

  const generateAiFlashcards = useCallback(
    async (deckId: string, topic: string, count: number): Promise<boolean> => {
      const deck = state.decks.find((d) => d.id === deckId);
      if (!deck) return false;
      if (!(await ensureAiConsent())) return false;
      try {
        const res = await apiFetch<{
          cards: FlashcardDeck["cards"];
          user?: UserProfile;
          progress?: ProgressSummary;
        }>("/api/ai/flashcards", {
          method: "POST",
          body: JSON.stringify({
            deckId,
            subject: deck.subject,
            topic,
            count,
            language: state.language,
          }),
        });
        setState((prev) => ({
          ...prev,
          user: res.user || prev.user,
          progress: res.progress || prev.progress,
          decks: prev.decks.map((d) =>
            d.id === deckId ? { ...d, cards: [...d.cards, ...res.cards] } : d
          ),
        }));
        showToast(
          state.language === AppLanguage.FR
            ? `${res.cards.length} fiches générées par IA`
            : `Generated ${res.cards.length} AI flashcards`,
          "success"
        );
        return true;
      } catch (err) {
        const typed = err as { status?: number; data?: Record<string, unknown> };
        const errCode = typed?.data?.code as "QUOTA_EXCEEDED" | "SUBSCRIPTION_EXPIRED" | undefined;
        if (typed?.status === 402 || errCode === "QUOTA_EXCEEDED" || errCode === "SUBSCRIPTION_EXPIRED") {
          const qs = typed?.data?.quotaSummary as QuotaSummary | undefined;
          if (qs) setState((prev) => ({ ...prev, user: { ...prev.user, quotaSummary: qs } }));
          setQuotaAlert({
            code: errCode || "QUOTA_EXCEEDED",
            message: err instanceof Error ? err.message : "Monthly quota reached.",
            quotaSummary: qs,
          });
        }
        showToast(err instanceof Error ? err.message : "Failed to generate flashcards.", "error");
        return false;
      }
    },
    [ensureAiConsent, showToast, state.decks, state.language]
  );

  const generateFlashcardsFromDocument = useCallback(
    async (input: { file: File; subject?: string; deckId?: string; count?: number }) => {
      if (!(await ensureAiConsent())) return null;
      try {
        const fd = new FormData();
        fd.append("file", input.file);
        if (input.subject) fd.append("subject", input.subject);
        if (input.deckId) fd.append("deckId", input.deckId);
        fd.append("count", String(input.count || 6));
        fd.append("language", state.language);

        const res = await apiFormFetch<{
          deck: FlashcardDeck;
          cards: FlashcardDeck["cards"];
          user?: UserProfile;
          progress?: ProgressSummary;
        }>("/api/ai/flashcards/from-document", fd);

        setState((prev) => {
          const exists = prev.decks.some((d) => d.id === res.deck.id);
          return {
            ...prev,
            user: res.user || prev.user,
            progress: res.progress || prev.progress,
            decks: exists
              ? prev.decks.map((d) => (d.id === res.deck.id ? res.deck : d))
              : [res.deck, ...prev.decks],
          };
        });
        showToast(
          state.language === AppLanguage.FR
            ? `${res.cards.length} fiches créées depuis le PDF !`
            : `${res.cards.length} flashcards created from PDF!`,
          "success"
        );
        return { deckId: res.deck.id, cardsCount: res.cards.length };
      } catch (err) {
        const typed = err as { status?: number; data?: Record<string, unknown> };
        const errCode = typed?.data?.code as "QUOTA_EXCEEDED" | "SUBSCRIPTION_EXPIRED" | undefined;
        if (typed?.status === 402 || errCode === "QUOTA_EXCEEDED" || errCode === "SUBSCRIPTION_EXPIRED") {
          const qs = typed?.data?.quotaSummary as QuotaSummary | undefined;
          if (qs) setState((prev) => ({ ...prev, user: { ...prev.user, quotaSummary: qs } }));
          setQuotaAlert({
            code: errCode || "QUOTA_EXCEEDED",
            message: err instanceof Error ? err.message : "Monthly quota reached.",
            quotaSummary: qs,
          });
        }
        showToast(err instanceof Error ? err.message : "Failed to analyze PDF.", "error");
        return null;
      }
    },
    [ensureAiConsent, showToast, state.language]
  );

  const cloneOfficialDeck = useCallback(
    async (officialDeckId: string): Promise<string | null> => {
      try {
        const res = await apiFetch<{ deck: FlashcardDeck; progress?: ProgressSummary }>(
          `/api/flashcards/official/${encodeURIComponent(officialDeckId)}/clone`,
          { method: "POST" }
        );
        setState((prev) => ({
          ...prev,
          decks: [res.deck, ...prev.decks],
          progress: res.progress || prev.progress,
        }));
        showToast(
          state.language === AppLanguage.FR
            ? "Paquet officiel ajouté à vos flashcards !"
            : "Official deck added to your flashcards!",
          "success"
        );
        return res.deck.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to clone official deck.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  // Mock Exams
  const createMockExam = useCallback(
    async (input: {
      title: string;
      subject: string;
      difficulty: "Foundation" | "Standard" | "Challenge";
      durationMinutes: number;
      count: number;
      useAi: boolean;
    }): Promise<string | null> => {
      if (input.useAi && !(await ensureAiConsent())) return null;
      try {
        const res = await apiFetch<{ exam: MockExam; user: UserProfile }>("/api/mock-exams", {
          method: "POST",
          body: JSON.stringify({ ...input, language: state.language }),
        });
        setState((prev) => ({
          ...prev,
          mockExams: [res.exam, ...prev.mockExams],
          user: res.user,
        }));
        trackEvent("mock_exam_started", {
          subject: input.subject,
          difficulty: input.difficulty,
          count: input.count,
        });
        return res.exam.id;
      } catch (err) {
        const typed = err as { status?: number; data?: Record<string, unknown> };
        const errCode = typed?.data?.code as "QUOTA_EXCEEDED" | "SUBSCRIPTION_EXPIRED" | undefined;
        if (typed?.status === 402 || errCode === "QUOTA_EXCEEDED" || errCode === "SUBSCRIPTION_EXPIRED") {
          const qs = typed?.data?.quotaSummary as QuotaSummary | undefined;
          if (qs) setState((prev) => ({ ...prev, user: { ...prev.user, quotaSummary: qs } }));
          setQuotaAlert({
            code: errCode || "QUOTA_EXCEEDED",
            message: err instanceof Error ? err.message : "Monthly quota reached.",
            quotaSummary: qs,
          });
        }
        showToast(err instanceof Error ? err.message : "Failed to create mock exam.", "error");
        return null;
      }
    },
    [ensureAiConsent, showToast, state.language]
  );

  const startOfficialMockExam = useCallback(
    async (officialExamId: string): Promise<string | null> => {
      try {
        const res = await apiFetch<{ exam: MockExam }>(
          `/api/mock-exams/official/${encodeURIComponent(officialExamId)}/start`,
          { method: "POST" }
        );
        setState((prev) => ({
          ...prev,
          mockExams: [res.exam, ...prev.mockExams],
        }));
        return res.exam.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to start official exam.", "error");
        return null;
      }
    },
    [showToast]
  );

  const saveExamAnswer = useCallback(
    async (examId: string, questionId: string, answer: string) => {
      setState((prev) => ({
        ...prev,
        mockExams: prev.mockExams.map((exam) =>
          exam.id === examId
            ? {
                ...exam,
                questions: exam.questions.map((q) =>
                  q.id === questionId ? { ...q, userAnswer: answer } : q
                ),
              }
            : exam
        ),
      }));
      try {
        await apiFetch(`/api/mock-exams/${examId}/answers`, {
          method: "PATCH",
          body: JSON.stringify({ questionId, answer }),
        });
      } catch {
        // Keep local answer if transient network failure
      }
    },
    []
  );

  const submitMockExam = useCallback(
    async (examId: string, timeSpentSeconds: number) => {
      try {
        const res = await apiFetch<{
          exam: MockExam;
          mistakes?: MistakeEntry[];
          user: UserProfile;
          progress: ProgressSummary;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>(`/api/mock-exams/${examId}/submit`, {
          method: "POST",
          body: JSON.stringify({ timeSpentSeconds }),
        });
        setState((prev) => ({
          ...prev,
          user: res.user,
          progress: res.progress,
          mockExams: prev.mockExams.map((e) => (e.id === examId ? res.exam : e)),
          mistakes: Array.isArray(res.mistakes)
            ? sortMistakesList(res.mistakes)
            : mergeMistakesFromExam(prev.mistakes, res.exam),
        }));
        const score = res.exam.scorePercent ?? 0;
        trackEvent("mock_exam_completed", {
          subject: res.exam.subject,
          score,
          timeSpentSeconds,
        });
        if (score >= 70) {
          triggerConfetti(score >= 90 ? "grand" : "standard");
          triggerHaptic([20, 40, 20]);
        }
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        showToast(
          state.language === AppLanguage.FR
            ? `Épreuve soumise — Score : ${score}%`
            : `Mock exam graded — Score: ${score}%`,
          "success"
        );
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          const targetExam = state.mockExams.find((e) => e.id === examId);
          if (targetExam) {
            const answersMap: Record<string, string> = {};
            const earnedMarks = targetExam.questions.reduce((sum, q) => {
              if (typeof q.userAnswer === "string") {
                answersMap[q.id] = q.userAnswer;
              }
              return (
                sum +
                (q.userAnswer?.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
                  ? q.marks
                  : 0)
              );
            }, 0);
            const scorePercent =
              targetExam.totalMarks > 0
                ? Math.round((earnedMarks / targetExam.totalMarks) * 100)
                : 0;
            const localGraded: MockExam = {
              ...targetExam,
              status: ExamStatus.SUBMITTED,
              earnedMarks,
              scorePercent,
              submittedAt: new Date().toISOString().slice(0, 10),
              timeSpentSeconds,
            };
            await enqueueOfflineMutation({
              type: "mock_exam_submit",
              examId,
              answers: answersMap,
              timeSpentSeconds,
            });
            setState((prev) => {
              const nextMistakes = mergeMistakesFromExam(prev.mistakes, localGraded);
              saveOfflineMistakes(nextMistakes).catch(() => {});
              return {
                ...prev,
                mockExams: prev.mockExams.map((e) => (e.id === examId ? localGraded : e)),
                mistakes: nextMistakes,
              };
            });
            showToast(
              state.language === AppLanguage.FR
                ? `Score : ${scorePercent}% (enregistré hors-ligne, synchro auto au retour du réseau)`
                : `Score: ${scorePercent}% (saved offline, will sync on reconnect)`,
              "info"
            );
            return;
          }
        }
        showToast(err instanceof Error ? err.message : "Failed to submit mock exam.", "error");
      }
    },
    [backendOffline, handleAchievementRewards, isOffline, showToast, state.language, state.mockExams]
  );

  const fetchMistakes = useCallback(
    async (filters?: { subject?: string; sourceType?: string; status?: string }) => {
      try {
        const qs = new URLSearchParams();
        if (filters?.subject && filters.subject !== "ALL") qs.set("subject", filters.subject);
        if (filters?.sourceType && filters.sourceType !== "ALL") qs.set("sourceType", filters.sourceType);
        if (filters?.status && filters.status !== "ALL") qs.set("status", filters.status);
        const res = await apiFetch<{ mistakes: MistakeEntry[] }>(
          `/api/users/me/mistakes${qs.toString() ? `?${qs.toString()}` : ""}`
        );
        if (Array.isArray(res.mistakes)) {
          const sorted = sortMistakesList(res.mistakes);
          if (!filters?.subject && !filters?.sourceType && !filters?.status) {
            setState((prev) => ({ ...prev, mistakes: sorted }));
            saveOfflineMistakes(sorted).catch(() => {});
          }
          return sorted;
        }
      } catch {
        // Offline fallback uses state.mistakes
      }
      return state.mistakes;
    },
    [state.mistakes]
  );

  const reviewMistake = useCallback(
    async (
      mistakeId: string,
      selectedAnswer: string
    ): Promise<{ ok: boolean; isCorrect: boolean; mistake?: MistakeEntry }> => {
      const target = state.mistakes.find((m) => m.id === mistakeId);
      if (!target) return { ok: false, isCorrect: false };
      const isCorrect =
        selectedAnswer.trim().toLowerCase() === target.correctAnswer.trim().toLowerCase();
      try {
        const res = await apiFetch<{
          mistake: MistakeEntry;
          isCorrect: boolean;
          user?: UserProfile;
        }>(`/api/users/me/mistakes/${mistakeId}/review`, {
          method: "POST",
          body: JSON.stringify({ selectedAnswer, isCorrect }),
        });
        setState((prev) => {
          const nextMistakes = sortMistakesList(
            prev.mistakes.map((m) => (m.id === mistakeId ? res.mistake : m))
          );
          saveOfflineMistakes(nextMistakes).catch(() => {});
          return {
            ...prev,
            user: res.user || prev.user,
            mistakes: nextMistakes,
          };
        });
        return { ok: true, isCorrect: res.isCorrect, mistake: res.mistake };
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          const nowIso = new Date().toISOString();
          const updatedLocal: MistakeEntry = {
            ...target,
            userAnswer: selectedAnswer,
            reviewCount: (target.reviewCount || 0) + 1,
            lastReviewedAt: nowIso,
            status: isCorrect ? "mastered" : "pending",
            errorCount: isCorrect ? target.errorCount : target.errorCount + 1,
            lastMissedAt: isCorrect ? target.lastMissedAt : nowIso,
          };
          await enqueueOfflineMutation({
            type: "mistake_review",
            mistakeId,
            selectedAnswer,
            isCorrect,
          });
          setState((prev) => {
            const nextMistakes = sortMistakesList(
              prev.mistakes.map((m) => (m.id === mistakeId ? updatedLocal : m))
            );
            saveOfflineMistakes(nextMistakes).catch(() => {});
            return { ...prev, mistakes: nextMistakes };
          });
          return { ok: true, isCorrect, mistake: updatedLocal };
        }
        showToast(err instanceof Error ? err.message : "Failed to save review.", "error");
        return { ok: false, isCorrect };
      }
    },
    [backendOffline, isOffline, showToast, state.mistakes]
  );

  const generateQuiz = useCallback(
    async (input: QuizGenerateRequest): Promise<QuizGenerateResponse | null> => {
      if (!(await ensureAiConsent())) return null;
      try {
        const res = await apiFetch<QuizGenerateResponse>("/api/quiz/generate", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          mockExams: [res.exam, ...prev.mockExams],
          user: res.user || prev.user,
        }));
        trackEvent("mock_exam_started", {
          source: input.source,
          subject: res.exam.subject,
          difficulty: input.difficulty,
        });
        showToast(
          state.language === AppLanguage.FR
            ? `Quiz prêt (${res.questions.length} questions)`
            : `Quiz ready (${res.questions.length} questions)`,
          "success"
        );
        return res;
      } catch (err) {
        const typed = err as { status?: number; data?: Record<string, unknown> };
        const errCode = typed?.data?.code as "QUOTA_EXCEEDED" | "SUBSCRIPTION_EXPIRED" | undefined;
        if (typed?.status === 402 || errCode === "QUOTA_EXCEEDED" || errCode === "SUBSCRIPTION_EXPIRED") {
          const qs = typed?.data?.quotaSummary as QuotaSummary | undefined;
          if (qs) setState((prev) => ({ ...prev, user: { ...prev.user, quotaSummary: qs } }));
          setQuotaAlert({
            code: errCode || "QUOTA_EXCEEDED",
            message: err instanceof Error ? err.message : "Monthly quota reached.",
            quotaSummary: qs,
          });
        }
        showToast(err instanceof Error ? err.message : "Failed to generate quiz.", "error");
        return null;
      }
    },
    [ensureAiConsent, showToast, state.language]
  );

  // AI Tutor
  const createConversation = useCallback(
    async (subject = "Mathematics", mode: AiTutorMode = "standard", attachedDocumentId?: string) => {
      try {
        const res = await apiFetch<{ conversation: AiConversation; reused?: boolean }>(
          "/api/ai/conversations",
          {
            method: "POST",
            body: JSON.stringify({ subject, mode, attachedDocumentId }),
          }
        );
        setState((prev) => {
          const exists = prev.conversations.some((c) => c.id === res.conversation.id);
          return {
            ...prev,
            conversations: exists
              ? prev.conversations.map((c) => (c.id === res.conversation.id ? res.conversation : c))
              : [res.conversation, ...prev.conversations],
            activeConversationId: res.conversation.id,
          };
        });
        return res.conversation.id;
      } catch (err) {
        if (isOffline || backendOffline || isNetworkOrHtmlError(err)) {
          const localId = `conv-local-${Date.now()}`;
          const localConv: AiConversation = {
            id: localId,
            title: `${subject} (Hors-ligne)`,
            subject,
            mode,
            attachedDocumentId,
            updatedAt: currentTimeHHMM(),
            lastMessagePreview: "",
            messages: [],
          };
          setState((prev) => ({
            ...prev,
            conversations: [localConv, ...prev.conversations],
            activeConversationId: localId,
          }));
          return localId;
        }
        showToast(err instanceof Error ? err.message : "Failed to create conversation.", "error");
        return null;
      }
    },
    [backendOffline, isOffline, showToast]
  );

  const selectConversation = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeConversationId: id }));
  }, []);

  const deleteConversation = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/ai/conversations/${id}`, { method: "DELETE" });
        setState((prev) => {
          const remaining = prev.conversations.filter((c) => c.id !== id);
          return {
            ...prev,
            conversations: remaining,
            activeConversationId:
              prev.activeConversationId === id ? remaining[0]?.id || "" : prev.activeConversationId,
          };
        });
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete conversation.", "error");
      }
    },
    [showToast]
  );

  const clearAllConversations = useCallback(async () => {
    try {
      await apiFetch("/api/ai/conversations", { method: "DELETE" });
      setState((prev) => ({
        ...prev,
        conversations: [],
        activeConversationId: "",
      }));
      showToast(
        state.language === AppLanguage.FR
          ? "Historique IA intégralement effacé (RGPD)."
          : "All AI conversations permanently cleared.",
        "success"
      );
      return true;
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : state.language === AppLanguage.FR
            ? "Impossible d'effacer l'historique IA."
            : "Unable to clear AI history.",
        "error"
      );
      return false;
    }
  }, [showToast, state.language]);

  const submitAiFeedback = useCallback(
    async (
      conversationId: string,
      messageId: string,
      rating: AiMessageFeedback,
      comment?: string
    ) => {
      const cleanComment = comment?.trim().slice(0, 400) || undefined;
      setState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === messageId
                    ? { ...m, feedback: rating, feedbackComment: cleanComment }
                    : m
                ),
              }
            : c
        ),
      }));
      if (isOffline || backendOffline || conversationId.startsWith("conv-local-")) {
        showToast(
          state.language === AppLanguage.FR
            ? "Merci pour votre retour (enregistré localement)."
            : "Thanks for your feedback (saved locally).",
          "info"
        );
        return true;
      }
      try {
        await apiFetch("/api/ai/feedback", {
          method: "POST",
          body: JSON.stringify({
            conversationId,
            messageId,
            rating,
            comment: cleanComment,
          }),
        });
        showToast(
          state.language === AppLanguage.FR
            ? "Merci pour votre avis sur cette réponse."
            : "Thanks for rating this reply.",
          "success"
        );
        return true;
      } catch {
        showToast(
          state.language === AppLanguage.FR
            ? "Avis conservé localement."
            : "Feedback kept locally.",
          "info"
        );
        return false;
      }
    },
    [backendOffline, isOffline, showToast, state.language]
  );

  const shareConversation = useCallback(
    async (id: string) => {
      try {
        const res = await apiFetch<{
          shareId: string;
          shareHashUrl: string;
          snapshot: SharedChatSnapshot;
        }>(`/api/ai/conversations/${id}/share`, { method: "POST" });
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === id ? { ...c, shareId: res.shareId } : c
          ),
        }));
        return res;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to share conversation.", "error");
        return null;
      }
    },
    [showToast]
  );

  const revokeSharedConversation = useCallback(
    async (shareId: string) => {
      try {
        await apiFetch(`/api/ai/shared/${shareId}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.shareId === shareId ? { ...c, shareId: undefined } : c
          ),
        }));
        showToast(
          state.language === AppLanguage.FR ? "Lien de partage révoqué" : "Share link revoked",
          "info"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to revoke share link.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const importSharedConversation = useCallback(
    async (shareId: string) => {
      try {
        const res = await apiFetch<{ conversation: AiConversation }>(
          `/api/ai/shared/${shareId}/import`,
          { method: "POST" }
        );
        setState((prev) => ({
          ...prev,
          conversations: [res.conversation, ...prev.conversations],
          activeConversationId: res.conversation.id,
        }));
        showToast(
          state.language === AppLanguage.FR
            ? "Discussion importée dans votre Tuteur IA !"
            : "Conversation imported to your AI Tutor!",
          "success"
        );
        return res.conversation.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Sign in to import this chat.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const sendAiMessage = useCallback(
    async (input: {
      conversationId?: string;
      text: string;
      subject: string;
      mode?: AiTutorMode;
      attachedDocumentId?: string;
      imageDataUrl?: string;
    }) => {
      const userText = input.text.trim();
      const mathProbe =
        !input.imageDataUrl && !input.attachedDocumentId
          ? evaluateMathExpression(userText)
          : { ok: false as const };
      if (!isOffline && !backendOffline && !mathProbe.ok) {
        const ok = await ensureAiConsent();
        if (!ok) return;
      }
      let targetConvId = input.conversationId;
      if (!targetConvId) {
        const created = await createConversation(
          input.subject,
          input.mode || "standard",
          input.attachedDocumentId
        );
        if (!created) return;
        targetConvId = created;
      }

      const userMsg: AiMessage = {
        id: `msg-u-${Date.now()}`,
        role: "user",
        content:
          userText ||
          (state.language === AppLanguage.FR
            ? "Analyse cette image d'exercice."
            : "Please analyze this exercise image."),
        timestamp: currentTimeHHMM(),
        imageDataUrl: input.imageDataUrl,
        mode: input.mode,
        attachedDocumentId: input.attachedDocumentId,
      };

      const mathCheck = !input.imageDataUrl && !input.attachedDocumentId
        ? evaluateMathExpression(userText)
        : { ok: false as const };

      const isPureCalculation =
        mathCheck.ok &&
        userText.replace(/calculate|compute|solve|evaluate|calcule|résous/gi, "").trim().length <=
          mathCheck.expression.length + 2;

      const assistantMsgId = `msg-a-${Date.now() + 1}`;
      const attachedDoc = input.attachedDocumentId
        ? state.documents.find((d) => d.id === input.attachedDocumentId)
        : undefined;

      const placeholderAssistant: AiMessage = {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        timestamp: currentTimeHHMM(),
        toolUsed: input.imageDataUrl
          ? "Vision Solver"
          : input.mode === "rag_document"
            ? "Document RAG"
            : input.mode === "socratic"
              ? "Socratic Mode"
              : "Mindora Tutor",
        mode: input.mode,
        attachedDocumentId: input.attachedDocumentId,
        citations: attachedDoc ? [attachedDoc.title] : undefined,
        citationDocs: attachedDoc
          ? [{ id: attachedDoc.id, title: attachedDoc.title, subject: attachedDoc.subject, excerpt: attachedDoc.excerpt }]
          : undefined,
        isStreaming: true,
      };

      const convSnapshot = state.conversations.find((c) => c.id === targetConvId);
      const historyPayload = (convSnapshot?.messages || []).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setState((prev) => ({
        ...prev,
        activeConversationId: targetConvId!,
        conversations: prev.conversations.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                subject: input.subject,
                mode: input.mode,
                attachedDocumentId: input.attachedDocumentId,
                title:
                  c.messages.length === 0
                    ? (userText || `${input.subject} Session`).slice(0, 42)
                    : c.title,
                messages: [...c.messages, userMsg, placeholderAssistant],
              }
            : c
        ),
      }));

      trackEvent("ai_chat_started", {
        subject: input.subject,
        mode: input.mode || "standard",
        hasImage: Boolean(input.imageDataUrl),
      });

      const buildOfflineFallbackReply = (reason?: string): { text: string; isError: boolean; tool: string } => {
        const isFr = state.language === AppLanguage.FR;
        if (mathCheck.ok) {
          return {
            isError: false,
            tool: "Offline Math Engine",
            text: isFr
              ? `**Calcul exact vérifié hors-ligne :**\n\`${mathCheck.expression}\` = **${mathCheck.result}**`
              : `**Offline verified calculation:**\n\`${mathCheck.expression}\` = **${mathCheck.result}**`,
          };
        }
        return {
          isError: true,
          tool: isFr ? "Mode Hors-ligne" : "Offline Mode",
          text: isFr
            ? `Impossible de joindre le tuteur IA pour le moment (${reason || "mode hors-ligne"}).\n\nEn attendant le retour du réseau :\n- Révisez vos **Flashcards** enregistrées localement\n- Consultez vos **Annales PDF** téléchargées hors-ligne\n- Vous pouvez aussi poser un calcul numérique (ex: \`(12*5)+8\`) qui sera résolu localement.`
            : `Unable to reach the AI Tutor right now (${reason || "offline mode"}).\n\nWhile offline, you can:\n- Review your locally saved **Flashcards**\n- Open your downloaded offline **Past Papers**\n- Ask arithmetic expressions (e.g. \`(12*5)+8\`) for instant local calculation.`,
        };
      };

      if (isOffline || backendOffline) {
        const fallback = buildOfflineFallbackReply(
          state.language === AppLanguage.FR ? "connexion absente" : "no connection"
        );
        const offlineMsg: AiMessage = {
          ...placeholderAssistant,
          content: fallback.text,
          toolUsed: fallback.tool,
          isStreaming: false,
          isError: fallback.isError,
          errorKind: fallback.isError ? "offline" : undefined,
          retryPrompt: fallback.isError ? userText : undefined,
        };
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  lastMessagePreview: offlineMsg.content.replace(/\s+/g, " ").trim().slice(0, 80),
                  messages: c.messages.map((m) => (m.id === assistantMsgId ? offlineMsg : m)),
                }
              : c
          ),
        }));
        return;
      }

      try {
        const res = await authFetchRaw("/api/ai/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            conversationId: targetConvId.startsWith("conv-local-") ? undefined : targetConvId,
            message:
              isPureCalculation && mathCheck.ok
                ? `${userText}\n[Exact calculation verified: ${mathCheck.expression} = ${mathCheck.result}]`
                : mathCheck.ok
                  ? `${userText}\n[Verified arithmetic: ${mathCheck.expression} = ${mathCheck.result}]`
                  : userText,
            subject: input.subject,
            language: state.language,
            aiStyle: state.user.aiStyle,
            mode: input.mode || "standard",
            attachedDocumentId: input.attachedDocumentId,
            imageDataUrl: input.imageDataUrl,
            history: historyPayload,
            stream: true,
          }),
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({ error: `HTTP ${res.status}` })) as {
            error?: string;
            code?: "QUOTA_EXCEEDED" | "SUBSCRIPTION_EXPIRED";
            quotaSummary?: QuotaSummary;
          };
          if (res.status === 402 || errBody.code === "QUOTA_EXCEEDED" || errBody.code === "SUBSCRIPTION_EXPIRED") {
            if (errBody.quotaSummary) {
              setState((prev) => ({
                ...prev,
                user: { ...prev.user, quotaSummary: errBody.quotaSummary },
              }));
            }
            setQuotaAlert({
              code: errBody.code || "QUOTA_EXCEEDED",
              message: errBody.error || `Server returned HTTP ${res.status}`,
              quotaSummary: errBody.quotaSummary,
            });
          }
          throw new Error(errBody.error || `Server returned HTTP ${res.status}`);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error("Streaming response body unavailable.");

        const decoder = new TextDecoder();
        let buffer = "";
        let accumulated = "";
        let finalizedMessage: AiMessage | null = null;
        let updatedCredits: number | undefined;
        let updatedQuotaSummary: QuotaSummary | undefined;
        let completedTokens: number | undefined;

        let finalizedTitle: string | undefined;
        let finalizedPreview: string | undefined;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (!payload) continue;
            const parsed = JSON.parse(payload) as {
              text?: string;
              error?: string;
              done?: boolean;
              title?: string;
              lastMessagePreview?: string;
              message?: AiMessage;
              credits?: number;
              quotaSummary?: QuotaSummary;
              tokens?: number;
            };
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.text) {
              accumulated += parsed.text;
              setState((prev) => ({
                ...prev,
                conversations: prev.conversations.map((c) =>
                  c.id === targetConvId
                    ? {
                        ...c,
                        lastMessagePreview: accumulated.replace(/\s+/g, " ").trim().slice(0, 80),
                        messages: c.messages.map((m) =>
                          m.id === assistantMsgId ? { ...m, content: accumulated } : m
                        ),
                      }
                    : c
                ),
              }));
            }
            if (parsed.done) {
              if (parsed.message) finalizedMessage = parsed.message;
              if (typeof parsed.credits === "number") updatedCredits = parsed.credits;
              if (parsed.quotaSummary) updatedQuotaSummary = parsed.quotaSummary;
              if (typeof parsed.tokens === "number") completedTokens = parsed.tokens;
              if (parsed.title) finalizedTitle = parsed.title;
              if (parsed.lastMessagePreview) finalizedPreview = parsed.lastMessagePreview;
            }
          }
        }

        if (!finalizedMessage && !accumulated.trim()) {
          throw new Error("AI_EMPTY_RESPONSE");
        }

        const resolvedMsg = finalizedMessage || {
          ...placeholderAssistant,
          content: accumulated,
          isStreaming: false,
        };
        const resolvedPreview =
          finalizedPreview || resolvedMsg.content.replace(/\s+/g, " ").trim().slice(0, 80);

        setState((prev) => ({
          ...prev,
          user:
            typeof updatedCredits === "number" || updatedQuotaSummary
              ? {
                  ...prev.user,
                  credits: typeof updatedCredits === "number" ? updatedCredits : prev.user.credits,
                  quotaSummary: updatedQuotaSummary || prev.user.quotaSummary,
                }
              : prev.user,
          conversations: prev.conversations.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  title: finalizedTitle || c.title,
                  lastMessagePreview: resolvedPreview,
                  messages: c.messages.map((m) => (m.id === assistantMsgId ? resolvedMsg : m)),
                }
              : c
          ),
        }));

        trackEvent("ai_chat_completed", {
          subject: input.subject,
          mode: input.mode || "standard",
          tokens: completedTokens ?? Math.max(1, Math.round(resolvedMsg.content.length / 4)),
        });
      } catch (err) {
        const rawMsg = err instanceof Error ? err.message : "Failed to reach AI Tutor.";
        const isFr = state.language === AppLanguage.FR;
        let errorKind: AiErrorKind = "generic";
        let displayMsg = rawMsg;

        if (/GEMINI_API_KEY|AI_KEY_MISSING/i.test(rawMsg)) {
          errorKind = "missing_key";
          displayMsg = isFr
            ? "La clé GEMINI_API_KEY n'est pas configurée côté serveur. Le moteur mathématique local reste disponible."
            : "GEMINI_API_KEY is missing on the server. The offline math engine remains available.";
        } else if (/AI_TIMEOUT|timeout|timed out|deadline/i.test(rawMsg)) {
          errorKind = "timeout";
          displayMsg = isFr
            ? "Le délai de réponse de l'IA a expiré. Cliquez sur « Réessayer »."
            : "The AI Tutor timed out. Tap Retry to send again.";
        } else if (/AI_EMPTY_RESPONSE|empty response/i.test(rawMsg)) {
          errorKind = "empty";
          displayMsg = isFr
            ? "L'IA a renvoyé une réponse vide. Reformulez ou cliquez sur « Réessayer »."
            : "The AI Tutor returned an empty response. Rephrase or tap Retry.";
        } else if (/quota|402|limit/i.test(rawMsg)) {
          errorKind = "quota";
        } else if (isNetworkOrHtmlError(err) || rawMsg.includes("503") || rawMsg.includes("502")) {
          errorKind = "offline";
        }

        const fallback =
          errorKind === "offline" || mathCheck.ok
            ? buildOfflineFallbackReply(displayMsg)
            : { text: displayMsg, isError: true, tool: placeholderAssistant.toolUsed || "Mindora Tutor" };

        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  lastMessagePreview: fallback.text.replace(/\s+/g, " ").trim().slice(0, 80),
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          content: fallback.text,
                          toolUsed: fallback.tool,
                          isStreaming: false,
                          isError: fallback.isError,
                          errorKind: fallback.isError ? errorKind : undefined,
                          retryPrompt: fallback.isError ? userText : undefined,
                        }
                      : m
                  ),
                }
              : c
          ),
        }));
        if (fallback.isError) {
          showToast(displayMsg, "error");
        }
      }
    },
    [
      backendOffline,
      createConversation,
      isOffline,
      showToast,
      state.conversations,
      state.documents,
      state.language,
      state.user.aiStyle,
    ]
  );

  const reportAiMessage = useCallback(
    async (messageContent: string, reason: string) => {
      try {
        const res = await apiFetch<{ ticket: SupportTicket }>("/api/support/tickets", {
          method: "POST",
          body: JSON.stringify({
            subject: `AI Response Flag: ${reason.slice(0, 48)}`,
            category: "AI_REPORT",
            message: `Reason: ${reason}\n\nReported AI Output:\n"${messageContent.slice(0, 600)}"`,
          }),
        });
        setState((prev) => ({
          ...prev,
          supportTickets: [res.ticket, ...prev.supportTickets],
        }));
        showToast(
          state.language === AppLanguage.FR
            ? "Réponse signalée à l'équipe pédagogique."
            : "AI response reported to academic support.",
          "info"
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to submit report.", "error");
      }
    },
    [showToast, state.language]
  );

  // Media Upload (Q3/Q4 + Lot 3 real progress & sharing)
  const uploadMediaFile = useCallback(
    async (
      input: { filename: string; mimeType: string; dataBase64: string },
      onProgress?: (percent: number) => void
    ) => {
      try {
        const approxBytes = Math.ceil((input.dataBase64.length * 3) / 4);
        if (approxBytes > 12 * 1024 * 1024) {
          throw new Error(
            state.language === AppLanguage.FR
              ? "Fichier trop volumineux (maximum 8 Mo)."
              : "File too large (8 MB maximum)."
          );
        }
        const res = await xhrUploadWithProgress<{
          url: string;
          mediaName: string;
          mediaMime: string;
        }>("/api/media/upload", JSON.stringify(input), {
          contentType: "application/json",
          onProgress,
        });
        return res;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to upload media.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const shareResourceToPeers = useCallback(
    async (input: {
      resourceType: "document" | "past_paper" | "flashcard_deck";
      resourceId: string;
      friendIds: string[];
      groupIds: string[];
      note?: string;
    }) => {
      try {
        const res = await apiFetch<{
          sentFriends: number;
          sentGroups: number;
          skippedBlocked: number;
          directConversations: DirectConversation[];
          studyGroups: StudyGroup[];
        }>("/api/share/resource", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => {
          const nextConvs = [...prev.directConversations];
          for (const conv of res.directConversations || []) {
            const idx = nextConvs.findIndex((c) => c.id === conv.id);
            if (idx >= 0) nextConvs[idx] = conv;
            else nextConvs.unshift(conv);
          }
          const nextGroups = prev.studyGroups.map((g) => {
            const updated = (res.studyGroups || []).find((u) => u.id === g.id);
            return updated || g;
          });
          return {
            ...prev,
            directConversations: nextConvs,
            studyGroups: nextGroups,
          };
        });
        const total = (res.sentFriends || 0) + (res.sentGroups || 0);
        showToast(
          state.language === AppLanguage.FR
            ? `Ressource partagée (${total} conversation${total > 1 ? "s" : ""})${res.skippedBlocked > 0 ? ` · ${res.skippedBlocked} bloqué(s) ignoré(s)` : ""}.`
            : `Resource shared (${total} target${total > 1 ? "s" : ""})${res.skippedBlocked > 0 ? ` · ${res.skippedBlocked} blocked skipped` : ""}.`,
          "success"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to share resource.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  // Study Groups (Q1, Q2, Q3)
  const fetchStudyGroups = useCallback(
    async (filters?: {
      subject?: string;
      level?: string;
      language?: string;
      q?: string;
      officialOnly?: boolean;
    }) => {
      try {
        const params = new URLSearchParams();
        if (filters?.subject) params.set("subject", filters.subject);
        if (filters?.level) params.set("level", filters.level);
        if (filters?.language) params.set("language", filters.language);
        if (filters?.q) params.set("q", filters.q);
        if (filters?.officialOnly) params.set("officialOnly", "true");
        const qs = params.toString();
        const res = await apiFetch<{ groups: StudyGroup[] }>(
          `/api/study-groups${qs ? `?${qs}` : ""}`
        );
        if (!qs) {
          setState((prev) => ({ ...prev, studyGroups: res.groups }));
        }
        return res.groups;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to fetch study groups.", "error");
        return [];
      }
    },
    [showToast]
  );

  const fetchRecommendedGroups = useCallback(async () => {
    try {
      const res = await apiFetch<{ groups: StudyGroup[] }>("/api/study-groups/recommended");
      return res.groups;
    } catch {
      return [];
    }
  }, []);

  const fetchStudyGroupDetail = useCallback(
    async (groupId: string) => {
      try {
        const res = await apiFetch<{ group: StudyGroup }>(`/api/study-groups/${groupId}`);
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.some((g) => g.id === groupId)
            ? prev.studyGroups.map((g) => (g.id === groupId ? res.group : g))
            : [res.group, ...prev.studyGroups],
        }));
        return res.group;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to load group details.", "error");
        return null;
      }
    },
    [showToast]
  );

  const createStudyGroup = useCallback(
    async (input: {
      name: string;
      subject: string;
      level: string;
      language?: AppLanguage;
      description: string;
      rules?: string;
      visibility?: "public" | "private";
      coverImageUrl?: string;
      isOfficial?: boolean;
    }) => {
      try {
        const res = await apiFetch<{
          group: StudyGroup;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>("/api/study-groups", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({ ...prev, studyGroups: [res.group, ...prev.studyGroups] }));
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        showToast(
          state.language === AppLanguage.FR ? "Groupe créé !" : "Study group created!",
          "success"
        );
        return res.group;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create study group.", "error");
        return null;
      }
    },
    [handleAchievementRewards, showToast, state.language]
  );

  const updateStudyGroup = useCallback(
    async (groupId: string, patch: Partial<StudyGroup>) => {
      try {
        const res = await apiFetch<{ group: StudyGroup }>(`/api/study-groups/${groupId}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) => (g.id === groupId ? res.group : g)),
        }));
        showToast(state.language === AppLanguage.FR ? "Groupe mis à jour" : "Group updated", "success");
        return res.group;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update group.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const deleteStudyGroup = useCallback(
    async (groupId: string) => {
      try {
        await apiFetch(`/api/study-groups/${groupId}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.filter((g) => g.id !== groupId),
        }));
        showToast(state.language === AppLanguage.FR ? "Groupe supprimé" : "Study group deleted", "info");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete group.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const toggleJoinGroup = useCallback(
    async (groupId: string) => {
      try {
        const res = await apiFetch<{
          group: StudyGroup;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>(`/api/study-groups/${groupId}/toggle-join`, {
          method: "POST",
        });
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) => (g.id === groupId ? res.group : g)),
        }));
        if (res.group.joined) {
          trackEvent("study_group_joined", { groupId, subject: res.group.subject });
        }
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update group membership.", "error");
      }
    },
    [handleAchievementRewards, showToast]
  );

  const joinGroupByCode = useCallback(
    async (inviteCode: string) => {
      try {
        const res = await apiFetch<{
          group: StudyGroup;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>("/api/study-groups/join-by-code", {
          method: "POST",
          body: JSON.stringify({ inviteCode: inviteCode.trim() }),
        });
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.some((g) => g.id === res.group.id)
            ? prev.studyGroups.map((g) => (g.id === res.group.id ? res.group : g))
            : [res.group, ...prev.studyGroups],
        }));
        trackEvent("study_group_joined", { groupId: res.group.id, via: "invite_code" });
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        showToast(
          state.language === AppLanguage.FR ? "Groupe rejoint !" : "Joined study group!",
          "success"
        );
        return res.group;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Invalid invite code.", "error");
        return null;
      }
    },
    [handleAchievementRewards, showToast, state.language]
  );

  const generateGroupInvite = useCallback(
    async (groupId: string, regenerate = false) => {
      try {
        const res = await apiFetch<{ inviteCode: string; group: StudyGroup }>(
          `/api/study-groups/${groupId}/invite`,
          {
            method: "POST",
            body: JSON.stringify({ regenerate }),
          }
        );
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) => (g.id === groupId ? res.group : g)),
        }));
        return res.inviteCode;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to generate invite.", "error");
        return null;
      }
    },
    [showToast]
  );

  const updateGroupPreference = useCallback(
    async (groupId: string, notificationPref: "all" | "mentions" | "muted") => {
      try {
        const res = await apiFetch<{ group: StudyGroup }>(
          `/api/study-groups/${groupId}/preferences`,
          {
            method: "PATCH",
            body: JSON.stringify({ notificationPref }),
          }
        );
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) => (g.id === groupId ? res.group : g)),
        }));
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update group preferences.", "error");
      }
    },
    [showToast]
  );

  const promoteGroupMember = useCallback(
    async (groupId: string, targetUserId: string, role: "admin" | "member") => {
      try {
        const res = await apiFetch<{ group: StudyGroup }>(
          `/api/study-groups/${groupId}/members/${targetUserId}/promote`,
          {
            method: "POST",
            body: JSON.stringify({ role }),
          }
        );
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) => (g.id === groupId ? res.group : g)),
        }));
        return res.group;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update role.", "error");
        return null;
      }
    },
    [showToast]
  );

  const banGroupMember = useCallback(
    async (groupId: string, targetUserId: string) => {
      try {
        const res = await apiFetch<{ group: StudyGroup }>(
          `/api/study-groups/${groupId}/members/${targetUserId}/ban`,
          { method: "POST" }
        );
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) => (g.id === groupId ? res.group : g)),
        }));
        showToast(state.language === AppLanguage.FR ? "Membre exclu" : "Member banned", "info");
        return res.group;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to ban member.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const sendGroupMessage = useCallback(
    async (groupId: string, contentOrInput: string | SendRichMessageInput) => {
      const payload: SendRichMessageInput =
        typeof contentOrInput === "string"
          ? { content: contentOrInput.trim(), messageType: "text" }
          : contentOrInput;
      if (!payload.content?.trim() && !payload.mediaUrl) return;
      try {
        const res = await apiFetch<{
          group: StudyGroup;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>(`/api/study-groups/${groupId}/messages`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) => (g.id === groupId ? res.group : g)),
        }));
        trackEvent("study_group_message_sent", {
          groupId,
          messageType: payload.messageType || "text",
        });
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to send message.", "error");
      }
    },
    [handleAchievementRewards, showToast]
  );

  const editGroupMessage = useCallback(
    async (groupId: string, messageId: string, content: string) => {
      try {
        const res = await apiFetch<{ group: StudyGroup }>(
          `/api/study-groups/${groupId}/messages/${messageId}`,
          {
            method: "PATCH",
            body: JSON.stringify({ content: content.trim() }),
          }
        );
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) => (g.id === groupId ? res.group : g)),
        }));
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to edit message.", "error");
      }
    },
    [showToast]
  );

  const deleteGroupMessage = useCallback(
    async (groupId: string, messageId: string) => {
      try {
        const res = await apiFetch<{ group: StudyGroup }>(
          `/api/study-groups/${groupId}/messages/${messageId}`,
          { method: "DELETE" }
        );
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) => (g.id === groupId ? res.group : g)),
        }));
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete message.", "error");
      }
    },
    [showToast]
  );

  const markGroupReadAll = useCallback(async (groupId: string) => {
    setState((prev) => ({
      ...prev,
      studyGroups: prev.studyGroups.map((g) =>
        g.id === groupId ? { ...g, unreadCount: 0 } : g
      ),
    }));
    await apiFetch(`/api/study-groups/${groupId}/read-all`, { method: "POST" }).catch(() => {});
  }, []);

  const toggleGroupReaction = useCallback(
    async (groupId: string, messageId: string, emoji: string) => {
      try {
        const res = await apiFetch<{ messageId: string; reactions: MessageReactionEntry[] }>(
          `/api/study-groups/${groupId}/messages/${messageId}/reactions`,
          { method: "POST", body: JSON.stringify({ emoji }) }
        );
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.map((g) =>
            g.id !== groupId
              ? g
              : {
                  ...g,
                  messages: g.messages.map((m) =>
                    m.id === messageId ? { ...m, reactions: res.reactions } : m
                  ),
                }
          ),
        }));
        return res.reactions;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update reaction.", "error");
        return null;
      }
    },
    [showToast]
  );

  const fetchGroupMessagesPage = useCallback(
    async (
      groupId: string,
      opts?: { limit?: number; before?: string; q?: string; sender?: string; date?: string; filter?: string }
    ) => {
      try {
        const params = new URLSearchParams();
        if (opts?.limit) params.set("limit", String(opts.limit));
        if (opts?.before) params.set("before", opts.before);
        if (opts?.q) params.set("q", opts.q);
        if (opts?.sender) params.set("sender", opts.sender);
        if (opts?.date) params.set("date", opts.date);
        if (opts?.filter) params.set("filter", opts.filter);
        const qs = params.toString();
        const res = await apiFetch<{
          group: StudyGroup;
          messages: GroupMessage[];
          hasMore: boolean;
          nextBefore?: string;
          totalCount: number;
        }>(`/api/study-groups/${groupId}/messages${qs ? `?${qs}` : ""}`);
        return {
          messages: res.messages || [],
          hasMore: Boolean(res.hasMore),
          nextBefore: res.nextBefore,
          totalCount: res.totalCount || 0,
        };
      } catch {
        return null;
      }
    },
    []
  );

  const applyRealtimeGroupMessage = useCallback(
    (
      groupId: string,
      msg: GroupMessage,
      action: "created" | "updated" | "deleted" | "read" | "reaction",
      extra?: { readByUserId?: string; messageId?: string; reactions?: MessageReactionEntry[] }
    ) => {
      setState((prev) => ({
        ...prev,
        studyGroups: prev.studyGroups.map((g) => {
          if (g.id !== groupId) return g;
          if (action === "created") {
            const exists = g.messages.some((m) => m.id === msg.id);
            const normalized = { ...msg, isMe: msg.senderId === prev.user.id };
            return {
              ...g,
              messages: exists
                ? g.messages.map((m) => (m.id === msg.id ? normalized : m))
                : [...g.messages, normalized],
            };
          }
          if (action === "updated") {
            const normalized = { ...msg, isMe: msg.senderId === prev.user.id };
            return {
              ...g,
              messages: g.messages.map((m) => (m.id === msg.id ? normalized : m)),
            };
          }
          if (action === "deleted") {
            return {
              ...g,
              messages: g.messages.map((m) =>
                m.id === (extra?.messageId || msg.id)
                  ? { ...m, content: "", deletedAt: new Date().toISOString() }
                  : m
              ),
            };
          }
          if (action === "read" && extra?.readByUserId) {
            return {
              ...g,
              messages: g.messages.map((m) =>
                m.readBy.includes(extra.readByUserId!)
                  ? m
                  : { ...m, readBy: [...m.readBy, extra.readByUserId!] }
              ),
            };
          }
          if (action === "reaction" && extra?.messageId && extra.reactions) {
            return {
              ...g,
              messages: g.messages.map((m) =>
                m.id === extra.messageId ? { ...m, reactions: extra.reactions } : m
              ),
            };
          }
          return g;
        }),
      }));
    },
    []
  );

  // Direct Messages & Peers (Q4)
  const searchPeers = useCallback(async (query: string) => {
    try {
      const res = await apiFetch<{ users: PeerProfileSummary[] }>(
        `/api/users/search?q=${encodeURIComponent(query)}`
      );
      return res.users;
    } catch {
      return [];
    }
  }, []);

  const toggleFriendPeer = useCallback(
    async (targetId: string) => {
      try {
        const res = await apiFetch<{
          isFriend: boolean;
          friends?: FriendScoreSummary[];
          user: UserProfile;
        }>(`/api/users/me/friends/${targetId}`, { method: "POST" });
        setState((prev) => ({
          ...prev,
          user: res.user,
          friends: Array.isArray(res.friends) ? res.friends : prev.friends,
          directConversations: prev.directConversations.map((c) =>
            c.peer.id === targetId ? { ...c, peer: { ...c.peer, isFriend: res.isFriend } } : c
          ),
        }));
        return res.isFriend;
      } catch {
        return false;
      }
    },
    []
  );

  const fetchBlockedUsers = useCallback(async () => {
    try {
      const res = await apiFetch<{ blockedUsers: PeerProfileSummary[] }>("/api/users/me/blocked");
      return Array.isArray(res.blockedUsers) ? res.blockedUsers : [];
    } catch {
      return [];
    }
  }, []);

  const blockUser = useCallback(
    async (targetId: string) => {
      try {
        const res = await apiFetch<{ blockedUserIds: string[]; user: UserProfile }>(
          `/api/users/me/block/${encodeURIComponent(targetId)}`,
          { method: "POST" }
        );
        setState((prev) => ({
          ...prev,
          user: res.user,
          friends: prev.friends.filter((f) => f.id !== targetId),
          directConversations: prev.directConversations.filter((c) => c.peer.id !== targetId),
          studyGroups: prev.studyGroups.map((g) => ({
            ...g,
            messages: (g.messages || []).filter((m) => !m.senderId || m.senderId !== targetId),
          })),
        }));
        showToast(
          state.language === AppLanguage.FR
            ? "Utilisateur bloqué — ses messages sont masqués."
            : "User blocked — their messages are now hidden.",
          "info"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to block user.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const unblockUser = useCallback(
    async (targetId: string) => {
      try {
        const res = await apiFetch<{ blockedUserIds: string[]; user: UserProfile }>(
          `/api/users/me/block/${encodeURIComponent(targetId)}`,
          { method: "DELETE" }
        );
        setState((prev) => ({ ...prev, user: res.user }));
        showToast(
          state.language === AppLanguage.FR ? "Utilisateur débloqué" : "User unblocked",
          "success"
        );
        refreshWorkspace().catch(() => {});
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to unblock user.", "error");
        return false;
      }
    },
    [refreshWorkspace, showToast, state.language]
  );

  const refreshDirectConversations = useCallback(async () => {
    try {
      const res = await apiFetch<{ conversations: DirectConversation[] }>("/api/dm/conversations");
      setState((prev) => ({ ...prev, directConversations: res.conversations }));
    } catch {
      // Ignore transient errors
    }
  }, []);

  const startOrOpenDmConversation = useCallback(
    async (recipientId: string) => {
      try {
        const res = await apiFetch<{ conversation: DirectConversation }>("/api/dm/conversations", {
          method: "POST",
          body: JSON.stringify({ recipientId }),
        });
        setState((prev) => ({
          ...prev,
          directConversations: prev.directConversations.some((c) => c.id === res.conversation.id)
            ? prev.directConversations.map((c) =>
                c.id === res.conversation.id ? res.conversation : c
              )
            : [res.conversation, ...prev.directConversations],
        }));
        return res.conversation;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to open conversation.", "error");
        return null;
      }
    },
    [showToast]
  );

  const fetchDmMessages = useCallback(
    async (
      conversationId: string,
      opts?: { limit?: number; before?: string; q?: string; sender?: string; date?: string; filter?: string }
    ) => {
      try {
        const params = new URLSearchParams();
        if (opts?.limit) params.set("limit", String(opts.limit));
        if (opts?.before) params.set("before", opts.before);
        if (opts?.q) params.set("q", opts.q);
        if (opts?.sender) params.set("sender", opts.sender);
        if (opts?.date) params.set("date", opts.date);
        if (opts?.filter) params.set("filter", opts.filter);
        const qs = params.toString();
        const res = await apiFetch<{
          conversation: DirectConversation;
          messages: DirectMessage[];
          hasMore?: boolean;
          nextBefore?: string;
          totalCount?: number;
        }>(`/api/dm/conversations/${conversationId}/messages${qs ? `?${qs}` : ""}`);
        if (res.conversation) {
          setState((prev) => ({
            ...prev,
            directConversations: prev.directConversations.some((c) => c.id === res.conversation.id)
              ? prev.directConversations.map((c) =>
                  c.id === res.conversation.id ? res.conversation : c
                )
              : [res.conversation, ...prev.directConversations],
          }));
          if (res.conversation.peer?.id) {
            setPresenceMap((prev) => ({
              ...prev,
              [res.conversation.peer.id]: {
                isOnline: Boolean(res.conversation.peer.isOnline),
                lastSeenAt: res.conversation.peer.lastSeenAt,
              },
            }));
          }
        }
        return res;
      } catch {
        return null;
      }
    },
    []
  );

  const sendDmMessage = useCallback(
    async (conversationId: string, input: SendRichMessageInput) => {
      try {
        const res = await apiFetch<{
          message: DirectMessage;
          conversation: DirectConversation;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>(`/api/dm/conversations/${conversationId}/messages`, {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          directConversations: prev.directConversations.map((c) =>
            c.id === conversationId ? res.conversation : c
          ),
        }));
        trackEvent("dm_sent", {
          conversationId,
          messageType: input.messageType || "text",
        });
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        return res.message;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to send message.", "error");
        return null;
      }
    },
    [handleAchievementRewards, showToast]
  );

  const editDmMessage = useCallback(
    async (conversationId: string, messageId: string, content: string) => {
      try {
        const res = await apiFetch<{ message: DirectMessage }>(
          `/api/dm/conversations/${conversationId}/messages/${messageId}`,
          { method: "PATCH", body: JSON.stringify({ content }) }
        );
        return res.message;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to edit message.", "error");
        return null;
      }
    },
    [showToast]
  );

  const deleteDmMessage = useCallback(
    async (conversationId: string, messageId: string) => {
      try {
        await apiFetch(`/api/dm/conversations/${conversationId}/messages/${messageId}`, {
          method: "DELETE",
        });
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete message.", "error");
        return false;
      }
    },
    [showToast]
  );

  const markDmConversationRead = useCallback(async (conversationId: string) => {
    setState((prev) => ({
      ...prev,
      directConversations: prev.directConversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      ),
    }));
    await apiFetch(`/api/dm/conversations/${conversationId}/read`, { method: "POST" }).catch(
      () => {}
    );
  }, []);

  const toggleDmReaction = useCallback(
    async (conversationId: string, messageId: string, emoji: string) => {
      try {
        const res = await apiFetch<{ messageId: string; reactions: MessageReactionEntry[] }>(
          `/api/dm/conversations/${conversationId}/messages/${messageId}/reactions`,
          { method: "POST", body: JSON.stringify({ emoji }) }
        );
        return res.reactions;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update reaction.", "error");
        return null;
      }
    },
    [showToast]
  );

  const archiveDmConversation = useCallback(
    async (conversationId: string, archived: boolean) => {
      try {
        const res = await apiFetch<{ ok: boolean; archived: boolean; conversation?: DirectConversation }>(
          `/api/dm/conversations/${conversationId}/archive`,
          { method: "POST", body: JSON.stringify({ archived }) }
        );
        setState((prev) => ({
          ...prev,
          directConversations: prev.directConversations.map((c) =>
            c.id === conversationId ? { ...(res.conversation || c), archived } : c
          ),
        }));
        showToast(
          state.language === AppLanguage.FR
            ? archived
              ? "Conversation archivée."
              : "Conversation désarchivée."
            : archived
              ? "Conversation archived."
              : "Conversation restored.",
          "success"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Action failed.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const deleteDmConversation = useCallback(
    async (conversationId: string) => {
      try {
        await apiFetch(`/api/dm/conversations/${conversationId}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          directConversations: prev.directConversations.filter((c) => c.id !== conversationId),
        }));
        showToast(
          state.language === AppLanguage.FR ? "Conversation supprimée." : "Conversation deleted.",
          "success"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete conversation.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const fetchCommunityPosts = useCallback(
    async (opts?: {
      type?: string;
      subject?: string;
      q?: string;
      sort?: "recent" | "popular";
      page?: number;
      limit?: number;
    }) => {
      try {
        const params = new URLSearchParams();
        if (opts?.type) params.set("type", opts.type);
        if (opts?.subject) params.set("subject", opts.subject);
        if (opts?.q) params.set("q", opts.q);
        if (opts?.sort) params.set("sort", opts.sort);
        if (opts?.page) params.set("page", String(opts.page));
        if (opts?.limit) params.set("limit", String(opts.limit));
        const qs = params.toString();
        return await apiFetch<{ posts: CommunityPost[]; total: number }>(
          `/api/community/posts${qs ? `?${qs}` : ""}`
        );
      } catch {
        return null;
      }
    },
    []
  );

  const createCommunityPost = useCallback(
    async (input: {
      resourceType: CommunityResourceType;
      resourceId?: string;
      subject: string;
      title: string;
      summary: string;
    }) => {
      try {
        const res = await apiFetch<{ post: CommunityPost }>("/api/community/posts", {
          method: "POST",
          body: JSON.stringify(input),
        });
        showToast(
          state.language === AppLanguage.FR
            ? "Publié dans la communauté !"
            : "Shared to the community!",
          "success"
        );
        return res.post;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to publish post.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const voteCommunityPost = useCallback(async (postId: string) => {
    try {
      const res = await apiFetch<{ post: CommunityPost }>(`/api/community/posts/${postId}/vote`, {
        method: "POST",
      });
      return res.post;
    } catch {
      return null;
    }
  }, []);

  const commentCommunityPost = useCallback(
    async (postId: string, content: string) => {
      try {
        const res = await apiFetch<{ post: CommunityPost }>(
          `/api/community/posts/${postId}/comments`,
          { method: "POST", body: JSON.stringify({ content }) }
        );
        return res.post;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to add comment.", "error");
        return null;
      }
    },
    [showToast]
  );

  const deleteCommunityPost = useCallback(
    async (postId: string) => {
      try {
        await apiFetch(`/api/community/posts/${postId}`, { method: "DELETE" });
        showToast(
          state.language === AppLanguage.FR ? "Publication supprimée." : "Post deleted.",
          "success"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete post.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  // Gamification (Q6)
  const createBattle = useCallback(
    async (opponentId: string, subject: string, questionCount: number = 10) => {
      if (isOffline || backendOffline) {
        showToast(
          state.language === AppLanguage.FR
            ? "Connexion requise pour envoyer un défi en duel."
            : "Internet connection required to send a battle challenge.",
          "info"
        );
        return null;
      }
      try {
        const res = await apiFetch<{ battle: BattleRecord }>("/api/battles", {
          method: "POST",
          body: JSON.stringify({ opponentId, subject, questionCount }),
        });
        setState((prev) => ({ ...prev, battles: [res.battle, ...prev.battles] }));
        trackEvent("battle_started", { battleId: res.battle.id, subject, questionCount });
        showToast(
          state.language === AppLanguage.FR
            ? "Défi envoyé à votre camarade !"
            : "Quiz battle challenge sent!",
          "success"
        );
        return res.battle;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create battle.", "error");
        return null;
      }
    },
    [backendOffline, isOffline, showToast, state.language]
  );

  const rematchBattle = useCallback(
    async (battleId: string) => {
      if (isOffline || backendOffline) {
        showToast(
          state.language === AppLanguage.FR
            ? "Connexion requise pour lancer une revanche."
            : "Internet connection required to launch a rematch.",
          "info"
        );
        return null;
      }
      try {
        const res = await apiFetch<{ battle: BattleRecord }>(`/api/battles/${battleId}/rematch`, {
          method: "POST",
        });
        setState((prev) => ({ ...prev, battles: [res.battle, ...prev.battles] }));
        trackEvent("battle_started", {
          battleId: res.battle.id,
          subject: res.battle.subject,
          questionCount: res.battle.questionCount || res.battle.questions.length,
        });
        showToast(
          state.language === AppLanguage.FR
            ? "Revanche envoyée ! En attente de votre adversaire."
            : "Rematch challenge sent!",
          "success"
        );
        return res.battle;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to send rematch.",
          "error"
        );
        return null;
      }
    },
    [backendOffline, isOffline, showToast, state.language]
  );

  const activateStreakShield = useCallback(async () => {
    if (isOffline || backendOffline) {
      showToast(
        state.language === AppLanguage.FR
          ? "Connexion requise pour activer le bouclier de série."
          : "Internet connection required to activate the streak shield.",
        "info"
      );
      return false;
    }
    try {
      const res = await apiFetch<{
        protectedDate: string;
        user: UserProfile;
      }>("/api/users/me/streak-shield", { method: "POST" });
      setState((prev) => ({
        ...prev,
        user: res.user,
      }));
      triggerHaptic([15, 30, 15]);
      showToast(
        state.language === AppLanguage.FR
          ? `Bouclier activé ! Votre série est protégée pour le ${res.protectedDate}.`
          : `Shield activated! Your streak is protected for ${res.protectedDate}.`,
        "success"
      );
      return true;
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : state.language === AppLanguage.FR
            ? "Impossible d'activer le bouclier."
            : "Could not activate streak shield.",
        "error"
      );
      return false;
    }
  }, [backendOffline, isOffline, showToast, state.language]);

  const fetchBattle = useCallback(async (battleId: string) => {
    try {
      const res = await apiFetch<{ battle: BattleRecord }>(`/api/battles/${battleId}`);
      setState((prev) => ({
        ...prev,
        battles: prev.battles.some((b) => b.id === battleId)
          ? prev.battles.map((b) => (b.id === battleId ? res.battle : b))
          : [res.battle, ...prev.battles],
      }));
      return res.battle;
    } catch {
      return null;
    }
  }, []);

  const acceptBattle = useCallback(
    async (battleId: string) => {
      try {
        const res = await apiFetch<{ battle: BattleRecord }>(`/api/battles/${battleId}/accept`, {
          method: "POST",
        });
        setState((prev) => ({
          ...prev,
          battles: prev.battles.map((b) => (b.id === battleId ? res.battle : b)),
        }));
        showToast(
          state.language === AppLanguage.FR
            ? "Défi accepté ! L'arène démarre."
            : "Battle accepted! Arena started.",
          "success"
        );
        return res.battle;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to accept battle.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const declineBattle = useCallback(
    async (battleId: string) => {
      try {
        const res = await apiFetch<{ battle: BattleRecord }>(`/api/battles/${battleId}/decline`, {
          method: "POST",
        });
        setState((prev) => ({
          ...prev,
          battles: prev.battles.map((b) => (b.id === battleId ? res.battle : b)),
        }));
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to decline battle.", "error");
        return false;
      }
    },
    [showToast]
  );

  const submitBattleAnswer = useCallback(
    async (
      battleId: string,
      payload: { questionId?: string; answer?: string; answers?: Record<string, string>; finish?: boolean }
    ) => {
      try {
        const res = await apiFetch<{
          battle: BattleRecord;
          user: UserProfile;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>(`/api/battles/${battleId}/submit-answer`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setState((prev) => ({
          ...prev,
          user: res.user,
          battles: prev.battles.map((b) => (b.id === battleId ? res.battle : b)),
        }));
        if (res.battle.status === "finished" && res.battle.winnerId === res.user.id) {
          triggerConfetti();
          triggerHaptic([25, 45, 25]);
        }
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        return res.battle;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to submit answer.", "error");
        return null;
      }
    },
    [handleAchievementRewards, showToast]
  );

  const fetchLeaderboard = useCallback(
    async (scope: "global" | "level" | "subject", filter?: string) => {
      try {
        const params = new URLSearchParams({ scope });
        if (filter) params.set("filter", filter);
        const res = await apiFetch<{ entries: LeaderboardEntry[] }>(
          `/api/leaderboard?${params.toString()}`
        );
        return res.entries;
      } catch {
        return [];
      }
    },
    []
  );

  const activatePlanPlaceholder = useCallback(
    async (planId: string) => {
      if (isOffline || backendOffline) {
        showToast(
          state.language === AppLanguage.FR
            ? "Paiement impossible hors-ligne. Reconnectez-vous à Internet."
            : "Payments are unavailable offline. Please reconnect to the internet.",
          "error"
        );
        return;
      }
      const prevTier = state.user.subscriptionTier;
      try {
        const res = await apiFetch<{ user: UserProfile; transaction?: PaymentTransaction }>(
          "/api/subscriptions/activate-demo",
          {
            method: "POST",
            body: JSON.stringify({ planId }),
          }
        );
        setState((prev) => ({
          ...prev,
          user: res.user,
          paymentTransactions: res.transaction
            ? [res.transaction, ...prev.paymentTransactions]
            : prev.paymentTransactions,
        }));
        if (res.user.subscriptionTier === "Starter" && prevTier !== "Starter") {
          trackEvent("subscription_cancelled", { previousPlan: prevTier });
        } else if (res.user.subscriptionTier !== "Starter") {
          trackEvent("subscription_started", { plan: res.user.subscriptionTier });
          trackEvent("purchase_completed", { plan: res.user.subscriptionTier });
        }
        showToast(
          state.language === AppLanguage.FR
            ? `Offre ${res.user.subscriptionTier} activée (paiement simulé).`
            : `${res.user.subscriptionTier} plan activated (demo checkout).`,
          "success"
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update plan.", "error");
      }
    },
    [backendOffline, isOffline, showToast, state.language, state.user.subscriptionTier]
  );

  const fetchMySubscriptionOverview = useCallback(async () => {
    try {
      const res = await apiFetch<{
        user: UserProfile;
        quotaSummary?: QuotaSummary;
        transactions: PaymentTransaction[];
        betaFreeMode: boolean;
      }>("/api/subscriptions/me");
      setState((prev) => ({
        ...prev,
        user: res.user || prev.user,
        paymentTransactions: Array.isArray(res.transactions) ? res.transactions : prev.paymentTransactions,
        settings: { ...prev.settings, betaFreeMode: res.betaFreeMode },
      }));
      return res;
    } catch {
      return null;
    }
  }, []);

  const startSubscriptionCheckout = useCallback(
    async (input: { planId: string; provider: PaymentProvider; phoneNumber?: string }) => {
      if (isOffline || backendOffline) {
        const msg =
          state.language === AppLanguage.FR
            ? "Paiement impossible hors-ligne. Vérifiez votre connexion Internet."
            : "Payments cannot be processed offline. Please reconnect to the internet.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
      try {
        const res = await apiFetch<{
          transaction: PaymentTransaction;
          user: UserProfile;
          pendingConfirmation?: boolean;
        }>("/api/subscriptions/checkout", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          user: res.user || prev.user,
          paymentTransactions: [res.transaction, ...prev.paymentTransactions],
        }));
        if (!res.pendingConfirmation) {
          trackEvent("subscription_started", { plan: res.transaction.planName });
          trackEvent("purchase_completed", { plan: res.transaction.planName });
          showToast(
            state.language === AppLanguage.FR
              ? `Forfait ${res.transaction.planName} activé avec succès !`
              : `${res.transaction.planName} plan activated!`,
            "success"
          );
        } else {
          showToast(
            state.language === AppLanguage.FR
              ? `Paiement en attente (${res.transaction.reference}). Confirmez pour finaliser.`
              : `Payment pending (${res.transaction.reference}). Confirm to complete.`,
            "info"
          );
        }
        return {
          ok: true,
          transaction: res.transaction,
          pendingConfirmation: res.pendingConfirmation,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Checkout failed.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [backendOffline, isOffline, showToast, state.language]
  );

  const confirmSubscriptionTransaction = useCallback(
    async (txId: string, action: "confirm" | "cancel" = "confirm") => {
      if (isOffline || backendOffline) {
        const msg =
          state.language === AppLanguage.FR
            ? "Confirmation impossible hors-ligne."
            : "Cannot confirm payment while offline.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
      try {
        const res = await apiFetch<{
          transaction: PaymentTransaction;
          user: UserProfile;
        }>(`/api/subscriptions/transactions/${encodeURIComponent(txId)}/confirm`, {
          method: "POST",
          body: JSON.stringify({ action }),
        });
        setState((prev) => ({
          ...prev,
          user: res.user || prev.user,
          paymentTransactions: prev.paymentTransactions.map((t) =>
            t.id === res.transaction.id ? res.transaction : t
          ),
        }));
        if (res.transaction.status === "succeeded") {
          trackEvent("subscription_started", { plan: res.transaction.planName });
          trackEvent("purchase_completed", { plan: res.transaction.planName });
          showToast(
            state.language === AppLanguage.FR
              ? `Paiement confirmé ! Abonnement ${res.transaction.planName} actif.`
              : `Payment confirmed! ${res.transaction.planName} plan is now active.`,
            "success"
          );
        } else {
          showToast(
            state.language === AppLanguage.FR ? "Paiement annulé." : "Payment cancelled.",
            "info"
          );
        }
        return { ok: true, transaction: res.transaction };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to update transaction.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [backendOffline, isOffline, showToast, state.language]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    await apiFetch(`/api/notifications/${id}/read`, { method: "POST" }).catch(() => {});
  }, []);

  const markNotificationUnread = useCallback(async (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: false } : n)),
    }));
    await apiFetch(`/api/notifications/${id}/unread`, { method: "POST" }).catch(() => {});
  }, []);

  const markNotificationsReadBulk = useCallback(async (ids: string[], all: boolean = false) => {
    const idSet = new Set(ids);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        all || idSet.has(n.id) ? { ...n, read: true } : n
      ),
    }));
    await apiFetch("/api/notifications/mark-read", {
      method: "POST",
      body: JSON.stringify({ ids, all }),
    }).catch(() => {});
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    await apiFetch("/api/notifications/mark-read", {
      method: "POST",
      body: JSON.stringify({ all: true }),
    }).catch(() => {});
  }, []);

  const clearAllNotifications = useCallback(async () => {
    setState((prev) => ({ ...prev, notifications: [] }));
    try {
      await apiFetch("/api/notifications", { method: "DELETE" });
      showToast(
        state.language === AppLanguage.FR
          ? "Notifications effacées."
          : "Notifications cleared.",
        "info"
      );
    } catch {
      // Keep optimistic clear or rely on refresh
    }
  }, [showToast, state.language]);

  const updateNotificationPrefs = useCallback(
    async (notificationPrefs: NotificationPrefs) => {
      const normalizedTime = normalizeReminderTime(notificationPrefs.dailyStudyReminderTime);
      const nextPrefs: NotificationPrefs = {
        ...notificationPrefs,
        dailyStudyReminderEnabled: notificationPrefs.dailyStudyReminderEnabled !== false,
        dailyStudyReminderTime: normalizedTime,
      };
      setState((prev) => ({ ...prev, notificationPrefs: nextPrefs }));

      const dueCount = state.decks.reduce(
        (acc, d) => acc + d.cards.filter((c) => Sm2Engine.isDue(c)).length,
        0
      );
      const pendingMistakes = state.mistakes.filter((m) => m.status === "pending").length;
      const todayIso = new Date().toISOString().slice(0, 10);
      const scheduledToday = state.studyPlans
        .flatMap((p) => p.sessions)
        .filter((s) => s.scheduledDate === todayIso && s.status === SessionStatus.SCHEDULED).length;

      const syncRes = await syncLocalStudyReminder({
        enabled: nextPrefs.dailyStudyReminderEnabled !== false,
        time: normalizedTime,
        dueFlashcards: dueCount,
        pendingMistakes,
        todaySessions: scheduledToday,
        isFr: state.language === AppLanguage.FR,
        requestPermission: nextPrefs.dailyStudyReminderEnabled !== false,
      });
      setLocalReminderMode(syncRes.mode);

      const res = await apiFetch<{ notificationPrefs: NotificationPrefs }>(
        "/api/notifications/preferences",
        {
          method: "PUT",
          body: JSON.stringify(nextPrefs),
        }
      ).catch(() => null);
      if (res?.notificationPrefs) {
        setState((prev) => ({ ...prev, notificationPrefs: res.notificationPrefs }));
      }
    },
    [state.decks, state.language, state.mistakes, state.studyPlans]
  );

  const registerNotificationDevice = useCallback(
    async (token?: string, platform: string = getNativePlatform()) => {
      let resolvedToken = token;
      let resolvedPlatform = platform;

      if (!resolvedToken && isCapacitorNative()) {
        const nativePlat = getNativePlatform();
        resolvedPlatform = nativePlat === "ios" ? "ios" : "android";
        const pushReady = await isFirebasePushAvailable();
        if (!pushReady) {
          recordDiagnosticBreadcrumb("push_skipped_unconfigured", resolvedPlatform);
          showToast(
            state.language === AppLanguage.FR
              ? resolvedPlatform === "ios"
                ? "Notifications push APNs indisponibles sur cet appareil — rappels internes actifs."
                : "Notifications push FCM non configurées sur cette build — notifications internes actives."
              : resolvedPlatform === "ios"
                ? "APNs push is unavailable on this device — in-app notifications stay active."
                : "FCM push is not configured in this APK build — in-app notifications stay active.",
            "info"
          );
          return false;
        }
        try {
          let perm = await PushNotifications.checkPermissions();
          if (perm.receive === "denied") {
            return false;
          }
          if (perm.receive !== "granted") {
            perm = await PushNotifications.requestPermissions();
          }
          if (perm.receive === "granted") {
            resolvedToken = await new Promise<string | undefined>((resolve) => {
              let settled = false;
              const timer = window.setTimeout(() => {
                if (!settled) {
                  settled = true;
                  resolve(undefined);
                }
              }, 4500);
              PushNotifications.addListener("registration", (ev) => {
                if (!settled) {
                  settled = true;
                  window.clearTimeout(timer);
                  resolve(ev.value);
                }
              }).catch(() => {});
              PushNotifications.addListener("registrationError", () => {
                if (!settled) {
                  settled = true;
                  window.clearTimeout(timer);
                  resolve(undefined);
                }
              }).catch(() => {});
              PushNotifications.register().catch(() => {
                if (!settled) {
                  settled = true;
                  window.clearTimeout(timer);
                  resolve(undefined);
                }
              });
            });
          }
        } catch {
          // Graceful fallback below if FCM Play Services unavailable on emulator/debug
        }
      }

      const generated =
        resolvedToken ||
        (typeof window !== "undefined"
          ? localStorage.getItem("mindora_push_token") ||
            `${resolvedPlatform}-fcm-${crypto.randomUUID?.() || Math.random().toString(36).slice(2)}`
          : `${resolvedPlatform}-fcm-${Date.now()}`);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("mindora_push_token", generated);
        } catch {
          // Ignore storage errors
        }
      }
      try {
        await apiFetch("/api/notifications/register-device", {
          method: "POST",
          body: JSON.stringify({ token: generated, platform: resolvedPlatform }),
        });
        showToast(
          state.language === AppLanguage.FR
            ? "Notifications push activées sur cet appareil."
            : "Push notifications enabled on this device.",
          "success"
        );
        return true;
      } catch {
        return false;
      }
    },
    [showToast, state.language]
  );

  useEffect(() => {
    if (!state.isAuthenticated || typeof window === "undefined") return;
    if (isCapacitorNative()) {
      isFirebasePushAvailable()
        .then((firebaseReady) => {
          if (!firebaseReady) {
            recordDiagnosticBreadcrumb("auto_push_skipped_no_firebase");
            return;
          }
          return PushNotifications.checkPermissions().then((perm) => {
            if (perm.receive === "granted") {
              return PushNotifications.register().catch(() => {});
            }
          });
        })
        .catch(() => {});
      return;
    }
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      const existingToken =
        localStorage.getItem("mindora_push_token") ||
        `web-fcm-${crypto.randomUUID?.() || Math.random().toString(36).slice(2)}`;
      try {
        localStorage.setItem("mindora_push_token", existingToken);
      } catch {
        // Ignore storage errors
      }
      apiFetch("/api/notifications/register-device", {
        method: "POST",
        body: JSON.stringify({ token: existingToken, platform: "web" }),
      }).catch(() => {});
    }
  }, [state.isAuthenticated]);

  const runNotificationDispatchCheck = useCallback(async (forceWeeklyReport: boolean = false) => {
    try {
      const res = await apiFetch<{ notifications: AppNotification[] }>(
        "/api/notifications/dispatch-check",
        {
          method: "POST",
          body: JSON.stringify({ forceWeeklyReport }),
        }
      );
      if (Array.isArray(res.notifications)) {
        setState((prev) => ({ ...prev, notifications: res.notifications }));
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  const createSupportTicket = useCallback(
    async (subject: string, category: SupportTicket["category"], message: string) => {
      try {
        const res = await apiFetch<{ ticket: SupportTicket }>("/api/support/tickets", {
          method: "POST",
          body: JSON.stringify({ subject, category, message }),
        });
        setState((prev) => ({
          ...prev,
          supportTickets: [res.ticket, ...prev.supportTickets],
        }));
        showToast(
          state.language === AppLanguage.FR ? "Ticket envoyé au support" : "Support ticket submitted",
          "success"
        );
        return res.ticket.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create ticket.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const replySupportTicket = useCallback(
    async (ticketId: string, message: string) => {
      try {
        const res = await apiFetch<{ ticket: SupportTicket }>(
          `/api/support/tickets/${ticketId}/replies`,
          {
            method: "POST",
            body: JSON.stringify({ message }),
          }
        );
        setState((prev) => ({
          ...prev,
          supportTickets: prev.supportTickets.map((t) => (t.id === ticketId ? res.ticket : t)),
        }));
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to send reply.", "error");
      }
    },
    [showToast]
  );

  // R1 — Enriched Profile, Avatar/Cover Upload & Followers Graph
  const uploadAvatarFile = useCallback(
    async (file: File) => {
      try {
        const fd = new FormData();
        fd.append("avatar", file);
        const res = await apiFormFetch<{ url: string; user: UserProfile }>("/api/users/me/avatar", fd);
        setState((prev) => ({ ...prev, user: res.user }));
        showToast(
          state.language === AppLanguage.FR ? "Photo de profil mise à jour" : "Profile photo updated",
          "success"
        );
        return res.url;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to upload avatar.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const uploadCoverFile = useCallback(
    async (file: File) => {
      try {
        const fd = new FormData();
        fd.append("cover", file);
        const res = await apiFormFetch<{ url: string; user: UserProfile }>("/api/users/me/cover", fd);
        setState((prev) => ({ ...prev, user: res.user }));
        showToast(
          state.language === AppLanguage.FR ? "Photo de couverture mise à jour" : "Cover photo updated",
          "success"
        );
        return res.url;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to upload cover photo.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const fetchPublicUserProfile = useCallback(
    async (userId: string) => {
      try {
        return await apiFetch<PublicProfilePayload>(`/api/users/${userId}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Profile not found.", "error");
        return null;
      }
    },
    [showToast]
  );

  const followUser = useCallback(
    async (userId: string) => {
      try {
        const res = await apiFetch<{
          following: boolean;
          followersCount: number;
          user: UserProfile;
        }>(`/api/users/${userId}/follow`, { method: "POST" });
        setState((prev) => ({ ...prev, user: res.user }));
        return { following: res.following, followersCount: res.followersCount };
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to follow user.", "error");
        return null;
      }
    },
    [showToast]
  );

  const unfollowUser = useCallback(
    async (userId: string) => {
      try {
        await apiFetch(`/api/users/${userId}/follow`, {
          method: "DELETE",
        });
        setState((prev) => ({
          ...prev,
          user: {
            ...prev.user,
            followingCount: Math.max(0, (prev.user.followingCount || 0) - 1),
          },
        }));
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to unfollow user.", "error");
        return false;
      }
    },
    [showToast]
  );

  const fetchFollowers = useCallback(async (userId: string, page: number = 1) => {
    try {
      return await apiFetch<{
        items: FollowerSummary[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/api/users/${userId}/followers?page=${page}&limit=20`);
    } catch {
      return { items: [], total: 0, page: 1, totalPages: 1 };
    }
  }, []);

  const fetchFollowing = useCallback(async (userId: string, page: number = 1) => {
    try {
      return await apiFetch<{
        items: FollowerSummary[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/api/users/${userId}/following?page=${page}&limit=20`);
    } catch {
      return { items: [], total: 0, page: 1, totalPages: 1 };
    }
  }, []);

  // R2 — Help & Support Contacts, FAQ & About (+ Admin CRUD)
  const refreshSupportPublic = useCallback(async (category?: string, q?: string) => {
    try {
      const faqParams = new URLSearchParams();
      if (category && category !== "All") faqParams.set("category", category);
      if (q && q.trim()) faqParams.set("q", q.trim());
      const [contactsRes, faqRes, aboutRes] = await Promise.all([
        apiFetch<{ contacts: SupportContact[] }>("/api/support/contacts"),
        apiFetch<{ faqs: FaqEntry[] }>(
          `/api/support/faq${faqParams.toString() ? `?${faqParams.toString()}` : ""}`
        ),
        apiFetch<{ about: AboutMetadata }>("/api/about"),
      ]);
      setState((prev) => ({
        ...prev,
        supportContacts: contactsRes.contacts || [],
        faqEntries: faqRes.faqs || [],
        aboutMetadata: aboutRes.about || prev.aboutMetadata,
      }));
    } catch {
      // Keep current cached state on transient failure
    }
  }, []);

  const adminFetchSupportContacts = useCallback(async () => {
    try {
      const res = await apiFetch<{ contacts: SupportContact[] }>("/api/admin/support/contacts");
      return res.contacts;
    } catch {
      return [];
    }
  }, []);

  const adminCreateSupportContact = useCallback(
    async (input: Partial<SupportContact>) => {
      try {
        const res = await apiFetch<{ contact: SupportContact }>("/api/admin/support/contacts", {
          method: "POST",
          body: JSON.stringify(input),
        });
        await refreshSupportPublic();
        showToast(state.language === AppLanguage.FR ? "Contact ajouté" : "Support contact added", "success");
        return res.contact;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create contact.", "error");
        return null;
      }
    },
    [refreshSupportPublic, showToast, state.language]
  );

  const adminUpdateSupportContact = useCallback(
    async (id: string, patch: Partial<SupportContact>) => {
      try {
        const res = await apiFetch<{ contact: SupportContact }>(`/api/admin/support/contacts/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        await refreshSupportPublic();
        showToast(state.language === AppLanguage.FR ? "Contact mis à jour" : "Contact updated", "success");
        return res.contact;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update contact.", "error");
        return null;
      }
    },
    [refreshSupportPublic, showToast, state.language]
  );

  const adminDeleteSupportContact = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/admin/support/contacts/${id}`, {
          method: "DELETE",
        });
        await refreshSupportPublic();
        showToast(state.language === AppLanguage.FR ? "Contact supprimé" : "Contact deleted", "info");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete contact.", "error");
        return false;
      }
    },
    [refreshSupportPublic, showToast, state.language]
  );

  const adminReorderSupportContacts = useCallback(
    async (orderedIds: string[]) => {
      try {
        const res = await apiFetch<{ contacts: SupportContact[] }>(
          "/api/admin/support/contacts/reorder",
          {
            method: "POST",
            body: JSON.stringify({ orderedIds }),
          }
        );
        await refreshSupportPublic();
        return res.contacts;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to reorder contacts.", "error");
        return [];
      }
    },
    [refreshSupportPublic, showToast]
  );

  const adminFetchFaqs = useCallback(async () => {
    try {
      const res = await apiFetch<{ faqs: FaqEntry[] }>("/api/admin/faq");
      return res.faqs;
    } catch {
      return [];
    }
  }, []);

  const adminCreateFaq = useCallback(
    async (input: Partial<FaqEntry>) => {
      try {
        const res = await apiFetch<{ faq: FaqEntry }>("/api/admin/faq", {
          method: "POST",
          body: JSON.stringify(input),
        });
        await refreshSupportPublic();
        showToast(state.language === AppLanguage.FR ? "FAQ ajoutée" : "FAQ created", "success");
        return res.faq;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create FAQ.", "error");
        return null;
      }
    },
    [refreshSupportPublic, showToast, state.language]
  );

  const adminUpdateFaq = useCallback(
    async (id: string, patch: Partial<FaqEntry>) => {
      try {
        const res = await apiFetch<{ faq: FaqEntry }>(`/api/admin/faq/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        await refreshSupportPublic();
        showToast(state.language === AppLanguage.FR ? "FAQ mise à jour" : "FAQ updated", "success");
        return res.faq;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update FAQ.", "error");
        return null;
      }
    },
    [refreshSupportPublic, showToast, state.language]
  );

  const adminDeleteFaq = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/admin/faq/${id}`, {
          method: "DELETE",
        });
        await refreshSupportPublic();
        showToast(state.language === AppLanguage.FR ? "FAQ supprimée" : "FAQ deleted", "info");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete FAQ.", "error");
        return false;
      }
    },
    [refreshSupportPublic, showToast, state.language]
  );

  const adminBulkPublishFaq = useCallback(
    async (ids: string[], isPublished: boolean) => {
      try {
        const res = await apiFetch<{ faqs: FaqEntry[] }>("/api/admin/faq/bulk-publish", {
          method: "POST",
          body: JSON.stringify({ ids, isPublished }),
        });
        await refreshSupportPublic();
        showToast(
          state.language === AppLanguage.FR ? "Statut FAQ mis à jour" : "FAQ visibility updated",
          "success"
        );
        return res.faqs;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update FAQ visibility.", "error");
        return [];
      }
    },
    [refreshSupportPublic, showToast, state.language]
  );

  const adminUpdateAbout = useCallback(
    async (patch: Partial<AboutMetadata>) => {
      try {
        const res = await apiFetch<{ about: AboutMetadata }>("/api/admin/about", {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({ ...prev, aboutMetadata: res.about }));
        showToast(state.language === AppLanguage.FR ? "À propos mis à jour" : "About info saved", "success");
        return res.about;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update About info.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  // R3 — Moderated Document Contributions (+ Admin Moderation + XHR Upload Progress)
  const uploadContribution = useCallback(
    async (formData: FormData, onProgress?: (percent: number) => void) => {
      try {
        const res = await xhrUploadWithProgress<{
          id: string;
          status: string;
          credits_potential: number;
          document: DocumentRecord;
        }>("/api/contribute/upload", formData, { onProgress });
        setState((prev) => ({
          ...prev,
          documents: [res.document, ...prev.documents],
        }));
        trackEvent("contribution_uploaded", {
          documentId: res.document.id,
          subject: res.document.subject,
          fileType: res.document.fileType,
        });
        showToast(
          state.language === AppLanguage.FR
            ? `Document envoyé (+${res.credits_potential} crédits potentiels après validation)`
            : `Document submitted (+${res.credits_potential} potential credits upon review)`,
          "success"
        );
        return res.document;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to upload contribution.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const fetchMyContributions = useCallback(async () => {
    try {
      const res = await apiFetch<{ documents: DocumentRecord[] }>("/api/contribute/my-contributions");
      setState((prev) => ({ ...prev, documents: res.documents }));
      return res.documents;
    } catch {
      return [];
    }
  }, []);

  const fetchContributionDetail = useCallback(async (id: string) => {
    try {
      const res = await apiFetch<{ document: DocumentRecord }>(`/api/contribute/${id}`);
      return res.document;
    } catch {
      return null;
    }
  }, []);

  const adminFetchContributions = useCallback(async (status?: string) => {
    try {
      const qs = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
      const res = await apiFetch<{ documents: AdminContributionItem[] }>(
        `/api/admin/contributions${qs}`
      );
      return res.documents;
    } catch {
      return [];
    }
  }, []);

  const adminApproveContribution = useCallback(
    async (id: string, creditsOverride?: number) => {
      try {
        const res = await apiFetch<{
          document: DocumentRecord;
          credits_awarded: number;
          user?: UserProfile;
        }>(`/api/admin/contributions/${id}/approve`, {
          method: "PATCH",
          body: JSON.stringify(
            typeof creditsOverride === "number" ? { creditsOverride } : {}
          ),
        });
        setState((prev) => ({
          ...prev,
          user: res.user && res.user.id === prev.user.id ? res.user : prev.user,
          documents: prev.documents.map((d) => (d.id === id ? res.document : d)),
        }));
        triggerConfetti();
        triggerHaptic([20, 40, 20]);
        showToast(
          state.language === AppLanguage.FR
            ? `Contribution approuvée (+${res.credits_awarded} crédits attribués)`
            : `Contribution approved (+${res.credits_awarded} credits awarded)`,
          "success"
        );
        return res.document;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to approve contribution.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminRejectContribution = useCallback(
    async (id: string, rejectionReason: string) => {
      try {
        const res = await apiFetch<{ document: DocumentRecord }>(
          `/api/admin/contributions/${id}/reject`,
          {
            method: "PATCH",
            body: JSON.stringify({ rejectionReason }),
          }
        );
        setState((prev) => ({
          ...prev,
          documents: prev.documents.map((d) => (d.id === id ? res.document : d)),
        }));
        showToast(
          state.language === AppLanguage.FR ? "Contribution refusée" : "Contribution rejected",
          "info"
        );
        return res.document;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to reject contribution.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  // W9 — User Reports & Admin Total Control Actions
  const submitContentReport = useCallback(
    async (input: {
      targetType: ReportTargetType;
      targetId: string;
      parentId?: string;
      reason: string;
    }) => {
      try {
        await apiFetch("/api/reports", {
          method: "POST",
          body: JSON.stringify(input),
        });
        showToast(
          state.language === AppLanguage.FR
            ? "Signalement transmis aux modérateurs"
            : "Report submitted to moderators",
          "success"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to submit report.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const adminFetchOverview = useCallback(async () => {
    try {
      return await apiFetch<AdminOverviewPayload>("/api/admin/overview");
    } catch {
      return null;
    }
  }, []);

  const adminFetchActivityFeed = useCallback(
    async (params?: { type?: string; q?: string }) => {
      try {
        const qs = new URLSearchParams();
        if (params?.type && params.type !== "all") qs.set("type", params.type);
        if (params?.q) qs.set("q", params.q);
        const suffix = qs.toString() ? `?${qs.toString()}` : "";
        const res = await apiFetch<{ events: AdminActivityEvent[] }>(
          `/api/admin/activity/feed${suffix}`
        );
        return res.events;
      } catch {
        return [];
      }
    },
    []
  );

  const adminFetchGroups = useCallback(async () => {
    try {
      const res = await apiFetch<{ groups: AdminGroupSummary[] }>("/api/admin/groups");
      return res.groups;
    } catch {
      return [];
    }
  }, []);

  const adminToggleSuspendGroup = useCallback(
    async (groupId: string, suspended?: boolean) => {
      try {
        const res = await apiFetch<{ groups: AdminGroupSummary[] }>(
          `/api/admin/groups/${groupId}/suspend`,
          {
            method: "PATCH",
            body: JSON.stringify(typeof suspended === "boolean" ? { suspended } : {}),
          }
        );
        showToast(
          state.language === AppLanguage.FR ? "Statut du groupe mis à jour" : "Group status updated",
          "success"
        );
        return res.groups;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update group.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminDeleteGroup = useCallback(
    async (groupId: string) => {
      try {
        await apiFetch(`/api/admin/groups/${groupId}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          studyGroups: prev.studyGroups.filter((g) => g.id !== groupId),
        }));
        showToast(
          state.language === AppLanguage.FR ? "Groupe supprimé" : "Group deleted",
          "info"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete group.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const adminFetchGroupMessages = useCallback(async (groupId: string) => {
    try {
      return await apiFetch<{ group: StudyGroup; messages: GroupMessage[] }>(
        `/api/admin/groups/${groupId}/messages`
      );
    } catch {
      return null;
    }
  }, []);

  const adminFetchMessages = useCallback(
    async (params?: { kind?: string; flagged?: boolean; q?: string }) => {
      try {
        const qs = new URLSearchParams();
        if (params?.kind && params.kind !== "all") qs.set("kind", params.kind);
        if (params?.flagged) qs.set("flagged", "true");
        if (params?.q) qs.set("q", params.q);
        const suffix = qs.toString() ? `?${qs.toString()}` : "";
        const res = await apiFetch<{ messages: AdminMessageRecord[] }>(`/api/admin/messages${suffix}`);
        return res.messages;
      } catch {
        return [];
      }
    },
    []
  );

  const adminFlagMessage = useCallback(
    async (messageId: string, reason?: string) => {
      try {
        const res = await apiFetch<{ flagged: boolean }>(`/api/admin/messages/${messageId}/flag`, {
          method: "POST",
          body: JSON.stringify({ reason }),
        });
        showToast(
          res.flagged
            ? state.language === AppLanguage.FR
              ? "Message marqué"
              : "Message flagged"
            : state.language === AppLanguage.FR
              ? "Marquage retiré"
              : "Flag cleared",
          "info"
        );
        return res.flagged;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to flag message.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminDeleteMessage = useCallback(
    async (messageId: string) => {
      try {
        await apiFetch(`/api/admin/messages/${messageId}`, { method: "DELETE" });
        showToast(
          state.language === AppLanguage.FR ? "Message supprimé" : "Message deleted",
          "info"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete message.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const adminFetchReports = useCallback(async (status?: string) => {
    try {
      const suffix = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
      const res = await apiFetch<{ reports: ContentReport[] }>(`/api/admin/reports${suffix}`);
      return res.reports;
    } catch {
      return [];
    }
  }, []);

  const adminResolveReport = useCallback(
    async (
      id: string,
      input: {
        status: "resolved" | "rejected";
        action?: ContentReport["resolutionAction"];
        adminNote?: string;
      }
    ) => {
      try {
        const res = await apiFetch<{ report: ContentReport }>(`/api/admin/reports/${id}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        });
        showToast(
          state.language === AppLanguage.FR ? "Signalement traité" : "Report updated",
          "success"
        );
        return res.report;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to resolve report.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminFetchUsers = useCallback(
    async (params?: { q?: string; role?: string; status?: string }) => {
      try {
        const qs = new URLSearchParams();
        if (params?.q) qs.set("q", params.q);
        if (params?.role && params.role !== "all") qs.set("role", params.role);
        if (params?.status && params.status !== "all") qs.set("status", params.status);
        const suffix = qs.toString() ? `?${qs.toString()}` : "";
        const res = await apiFetch<{ users: AdminUserSummary[] }>(`/api/admin/users${suffix}`);
        return res.users;
      } catch {
        return [];
      }
    },
    []
  );

  const adminFetchUserActivity = useCallback(async (userId: string) => {
    try {
      return await apiFetch<AdminUserActivityPayload>(`/api/admin/users/${userId}/activity`);
    } catch {
      return null;
    }
  }, []);

  const adminToggleSuspendUser = useCallback(
    async (userId: string, suspended?: boolean, reason?: string) => {
      try {
        const res = await apiFetch<{ user: AdminUserSummary }>(
          `/api/admin/users/${userId}/suspend`,
          {
            method: "PATCH",
            body: JSON.stringify({
              ...(typeof suspended === "boolean" ? { suspended } : {}),
              ...(reason ? { reason } : {}),
            }),
          }
        );
        showToast(
          res.user.suspended
            ? state.language === AppLanguage.FR
              ? "Utilisateur suspendu"
              : "User suspended"
            : state.language === AppLanguage.FR
              ? "Utilisateur réactivé"
              : "User restored",
          "success"
        );
        return res.user;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update user status.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminUpdateUserRole = useCallback(
    async (userId: string, role: UserRole) => {
      try {
        const res = await apiFetch<{ user: AdminUserSummary }>(
          `/api/admin/users/${encodeURIComponent(userId)}/role`,
          {
            method: "PATCH",
            body: JSON.stringify({ role }),
          }
        );
        showToast(
          state.language === AppLanguage.FR
            ? `Rôle mis à jour : ${res.user.role}`
            : `Role updated: ${res.user.role}`,
          "success"
        );
        return res.user;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update user role.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminRevokeUserSessions = useCallback(
    async (userId: string) => {
      try {
        const res = await apiFetch<{ ok: boolean; revokedCount: number }>(
          `/api/admin/users/${encodeURIComponent(userId)}/revoke-sessions`,
          { method: "POST" }
        );
        showToast(
          state.language === AppLanguage.FR
            ? `${res.revokedCount} session(s) révoquée(s).`
            : `${res.revokedCount} session(s) revoked.`,
          "success"
        );
        return res.revokedCount;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to revoke sessions.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminFetchAuditLogs = useCallback(
    async (params?: {
      q?: string;
      category?: string;
      event?: string;
      actor?: string;
      target?: string;
      from?: string;
      to?: string;
      page?: number;
      pageSize?: number;
    }) => {
      try {
        const qs = new URLSearchParams();
        if (params?.q) qs.set("q", params.q);
        if (params?.category && params.category !== "all") qs.set("category", params.category);
        if (params?.event && params.event !== "all") qs.set("event", params.event);
        if (params?.actor && params.actor !== "all") qs.set("actor", params.actor);
        if (params?.target) qs.set("target", params.target);
        if (params?.from) qs.set("from", params.from);
        if (params?.to) qs.set("to", params.to);
        if (params?.page) qs.set("page", String(params.page));
        if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
        const suffix = qs.toString() ? `?${qs.toString()}` : "";
        return await apiFetch<{
          logs: AuditLogEntry[];
          total: number;
          page: number;
          pageSize: number;
          totalPages: number;
          availableEvents: string[];
          availableActors: string[];
        }>(`/api/admin/audit-logs${suffix}`);
      } catch {
        return null;
      }
    },
    []
  );

  const adminFetchRoles = useCallback(async (): Promise<RbacRoleMatrixRow[]> => {
    try {
      const res = await apiFetch<{ roles: RbacRoleMatrixRow[] }>("/api/admin/roles");
      return Array.isArray(res.roles) ? res.roles : [];
    } catch {
      return [];
    }
  }, []);

  const adminFetchMetrics = useCallback(async () => {
    try {
      return await apiFetch<AdminMetricsPayload>("/api/admin/metrics");
    } catch {
      return null;
    }
  }, []);

  const adminFetchAnalyticsOverview = useCallback(async (period: AnalyticsPeriod = "7d") => {
    try {
      return await apiFetch<AdminAnalyticsOverview>(
        `/api/admin/analytics/overview?period=${encodeURIComponent(period)}`
      );
    } catch {
      return null;
    }
  }, []);

  const adminFetchAnalyticsRetention = useCallback(async (period: AnalyticsPeriod = "30d") => {
    try {
      return await apiFetch<AdminAnalyticsRetention>(
        `/api/admin/analytics/retention?period=${encodeURIComponent(period)}`
      );
    } catch {
      return null;
    }
  }, []);

  const adminFetchAnalyticsFunnel = useCallback(async (period: AnalyticsPeriod = "7d") => {
    try {
      return await apiFetch<AdminAnalyticsFunnel>(
        `/api/admin/analytics/funnel?period=${encodeURIComponent(period)}`
      );
    } catch {
      return null;
    }
  }, []);

  const adminFetchAnalyticsEngagement = useCallback(async (period: AnalyticsPeriod = "7d") => {
    try {
      return await apiFetch<AdminAnalyticsEngagement>(
        `/api/admin/analytics/engagement?period=${encodeURIComponent(period)}`
      );
    } catch {
      return null;
    }
  }, []);

  const adminFetchAnalyticsEvents = useCallback(
    async (params?: { type?: string; q?: string; period?: AnalyticsPeriod }) => {
      try {
        const qs = new URLSearchParams();
        if (params?.type && params.type !== "all") qs.set("type", params.type);
        if (params?.q) qs.set("q", params.q);
        if (params?.period) qs.set("period", params.period);
        const suffix = qs.toString() ? `?${qs.toString()}` : "";
        return await apiFetch<{ events: AnalyticsEventRecord[]; totalStored: number }>(
          `/api/admin/analytics/events${suffix}`
        );
      } catch {
        return { events: [], totalStored: 0 };
      }
    },
    []
  );

  const adminDownloadAnalyticsCsv = useCallback(
    async (kind: "events" | "users", period: AnalyticsPeriod = "30d") => {
      try {
        const resp = await authFetchRaw(
          `/api/admin/analytics/export?kind=${encodeURIComponent(kind)}&period=${encodeURIComponent(
            period
          )}`
        );
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const csvText = await resp.text();
        const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `mindora-analytics-${kind}-${period}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast(
          state.language === AppLanguage.FR
            ? "Export CSV téléchargé"
            : "Analytics CSV exported",
          "success"
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "CSV export failed.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  // Y3: Integrated Beta Feedback (User + Admin)
  const fetchMyFeedbacks = useCallback(async () => {
    try {
      const res = await apiFetch<{ feedbacks: BetaFeedbackItem[] }>("/api/feedback");
      return res.feedbacks || [];
    } catch {
      return [];
    }
  }, []);

  const submitFeedback = useCallback(
    async (input: {
      type: BetaFeedbackType;
      message: string;
      screenshotUrl?: string;
      deviceInfo?: BetaFeedbackDeviceInfo;
    }) => {
      const queueOffline = async (): Promise<{
        ok: boolean;
        feedback: BetaFeedbackItem;
        queuedOffline: boolean;
      }> => {
        await enqueueOfflineMutation({
          type: "feedback_submit",
          feedbackType: input.type,
          message: input.message,
          deviceInfo: input.deviceInfo,
        });
        const now = new Date().toISOString();
        const localItem: BetaFeedbackItem = {
          id: `local-fb-${Date.now()}`,
          userId: state.user.id,
          userName: state.user.name,
          userEmail: state.user.email,
          type: input.type,
          message: input.message,
          screenshotUrl: input.screenshotUrl,
          deviceInfo: input.deviceInfo || {},
          status: "open",
          createdAt: now,
          updatedAt: now,
          isLocalPending: true,
        };
        showToast(
          state.language === AppLanguage.FR
            ? "Enregistré hors-ligne — envoi automatique dès reconnexion."
            : "Saved offline — will send automatically when reconnected.",
          "info"
        );
        return { ok: true, feedback: localItem, queuedOffline: true };
      };

      if (isOffline || backendOffline) {
        return queueOffline();
      }

      try {
        const res = await apiFetch<{ feedback: BetaFeedbackItem }>("/api/feedback", {
          method: "POST",
          body: JSON.stringify(input),
        });
        showToast(
          state.language === AppLanguage.FR
            ? "Merci pour ton feedback !"
            : "Thank you for your feedback!",
          "success"
        );
        return { ok: true, feedback: res.feedback };
      } catch (err) {
        if (isNetworkOrHtmlError(err)) {
          return queueOffline();
        }
        const message = err instanceof Error ? err.message : "Failed to send feedback.";
        showToast(message, "error");
        return { ok: false, error: message };
      }
    },
    [backendOffline, isOffline, showToast, state.language, state.user.email, state.user.id, state.user.name]
  );

  const adminFetchFeedbacks = useCallback(
    async (params?: { type?: string; status?: string; q?: string }) => {
      try {
        const qs = new URLSearchParams();
        if (params?.type) qs.set("type", params.type);
        if (params?.status) qs.set("status", params.status);
        if (params?.q) qs.set("q", params.q);
        const suffix = qs.toString() ? `?${qs.toString()}` : "";
        return await apiFetch<{
          feedbacks: BetaFeedbackItem[];
          counts: Record<string, number>;
        }>(`/api/admin/feedback${suffix}`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to load feedback submissions.",
          "error"
        );
        return null;
      }
    },
    [showToast]
  );

  const adminUpdateFeedback = useCallback(
    async (
      id: string,
      input: { status?: BetaFeedbackStatus; adminReply?: string; markResolved?: boolean }
    ) => {
      try {
        const res = await apiFetch<{ feedback: BetaFeedbackItem }>(
          `/api/admin/feedback/${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            body: JSON.stringify(input),
          }
        );
        showToast(
          state.language === AppLanguage.FR
            ? "Feedback mis à jour"
            : "Feedback updated",
          "success"
        );
        return res.feedback;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update feedback.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminFetchReviews = useCallback(async () => {
    try {
      const res = await apiFetch<{ reviews: PublicReviewRecord[] }>("/api/admin/reviews");
      return Array.isArray(res?.reviews) ? res.reviews : [];
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load reviews.", "error");
      return null;
    }
  }, [showToast]);

  const adminUpdateReviewStatus = useCallback(
    async (id: string, status: "pending" | "approved" | "rejected") => {
      try {
        const res = await apiFetch<{ review: PublicReviewRecord }>(
          `/api/admin/reviews/${encodeURIComponent(id)}/status`,
          {
            method: "PATCH",
            body: JSON.stringify({ status }),
          }
        );
        showToast(
          state.language === AppLanguage.FR
            ? "Statut de l'avis mis à jour"
            : "Review status updated",
          "success"
        );
        return res.review;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update review.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  // WS2-C Lot 2: Admin Parity CRUD
  const adminFetchOfficialPastPapers = useCallback(async () => {
    try {
      const res = await apiFetch<{ pastPapers: PastPaper[] }>("/api/admin/past-papers");
      return res.pastPapers || [];
    } catch {
      return [];
    }
  }, []);

  const adminCreateOfficialPastPaper = useCallback(
    async (input: Partial<Omit<PastPaper, "isDownloaded">>) => {
      try {
        const res = await apiFetch<{ pastPaper: PastPaper }>("/api/admin/past-papers", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          pastPapers: [{ ...res.pastPaper, isDownloaded: false }, ...prev.pastPapers],
        }));
        showToast(state.language === AppLanguage.FR ? "Annale officielle créée" : "Official past paper created", "success");
        return res.pastPaper;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create past paper.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminUpdateOfficialPastPaper = useCallback(
    async (id: string, input: Partial<Omit<PastPaper, "isDownloaded">>) => {
      try {
        const res = await apiFetch<{ pastPaper: PastPaper }>(`/api/admin/past-papers/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          pastPapers: prev.pastPapers.map((p) => (p.id === id ? { ...p, ...res.pastPaper } : p)),
        }));
        showToast(state.language === AppLanguage.FR ? "Annale mise à jour" : "Past paper updated", "success");
        return res.pastPaper;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update past paper.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminDeleteOfficialPastPaper = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/admin/past-papers/${encodeURIComponent(id)}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          pastPapers: prev.pastPapers.filter((p) => p.id !== id),
        }));
        showToast(state.language === AppLanguage.FR ? "Annale supprimée" : "Past paper deleted", "info");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete past paper.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const adminFetchOfficialDecks = useCallback(async () => {
    try {
      const res = await apiFetch<{ decks: OfficialFlashcardDeck[] }>("/api/admin/flashcards");
      return res.decks || [];
    } catch {
      return [];
    }
  }, []);

  const adminCreateOfficialDeck = useCallback(
    async (input: Partial<OfficialFlashcardDeck>) => {
      try {
        const res = await apiFetch<{ deck: OfficialFlashcardDeck }>("/api/admin/flashcards", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          officialDecks: res.deck.isPublished ? [res.deck, ...prev.officialDecks] : prev.officialDecks,
        }));
        showToast(state.language === AppLanguage.FR ? "Paquet officiel créé" : "Official deck created", "success");
        return res.deck;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create official deck.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminUpdateOfficialDeck = useCallback(
    async (id: string, input: Partial<OfficialFlashcardDeck>) => {
      try {
        const res = await apiFetch<{ deck: OfficialFlashcardDeck }>(`/api/admin/flashcards/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          officialDecks: res.deck.isPublished
            ? prev.officialDecks.some((d) => d.id === id)
              ? prev.officialDecks.map((d) => (d.id === id ? res.deck : d))
              : [res.deck, ...prev.officialDecks]
            : prev.officialDecks.filter((d) => d.id !== id),
        }));
        showToast(state.language === AppLanguage.FR ? "Paquet officiel mis à jour" : "Official deck updated", "success");
        return res.deck;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update official deck.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminDeleteOfficialDeck = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/admin/flashcards/${encodeURIComponent(id)}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          officialDecks: prev.officialDecks.filter((d) => d.id !== id),
        }));
        showToast(state.language === AppLanguage.FR ? "Paquet officiel supprimé" : "Official deck deleted", "info");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete official deck.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const adminFetchOfficialMockExams = useCallback(async () => {
    try {
      const res = await apiFetch<{ exams: OfficialMockExam[] }>("/api/admin/mock-exams");
      return res.exams || [];
    } catch {
      return [];
    }
  }, []);

  const adminCreateOfficialMockExam = useCallback(
    async (input: Partial<OfficialMockExam>) => {
      try {
        const res = await apiFetch<{ exam: OfficialMockExam }>("/api/admin/mock-exams", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          officialMockExams: res.exam.isPublished ? [res.exam, ...prev.officialMockExams] : prev.officialMockExams,
        }));
        showToast(state.language === AppLanguage.FR ? "Examen blanc officiel créé" : "Official mock exam created", "success");
        return res.exam;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create official mock exam.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminUpdateOfficialMockExam = useCallback(
    async (id: string, input: Partial<OfficialMockExam>) => {
      try {
        const res = await apiFetch<{ exam: OfficialMockExam }>(`/api/admin/mock-exams/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          officialMockExams: res.exam.isPublished
            ? prev.officialMockExams.some((e) => e.id === id)
              ? prev.officialMockExams.map((e) => (e.id === id ? res.exam : e))
              : [res.exam, ...prev.officialMockExams]
            : prev.officialMockExams.filter((e) => e.id !== id),
        }));
        showToast(state.language === AppLanguage.FR ? "Examen blanc officiel mis à jour" : "Official mock exam updated", "success");
        return res.exam;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update official mock exam.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminDeleteOfficialMockExam = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/admin/mock-exams/${encodeURIComponent(id)}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          officialMockExams: prev.officialMockExams.filter((e) => e.id !== id),
        }));
        showToast(state.language === AppLanguage.FR ? "Examen blanc supprimé" : "Official mock exam deleted", "info");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete official mock exam.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  const adminFetchSubscriptionsOverview = useCallback(async () => {
    try {
      return await apiFetch<{
        quotaConfig: QuotaConfig;
        plans: SubscriptionPlan[];
        transactions: PaymentTransaction[];
        subscribers: AdminUserSummary[];
      }>("/api/admin/subscriptions/overview");
    } catch {
      return null;
    }
  }, []);

  const adminUpdateQuotas = useCallback(
    async (patch: Partial<QuotaConfig>) => {
      try {
        const res = await apiFetch<{ quotaConfig: QuotaConfig }>("/api/admin/subscriptions/quotas", {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            betaFreeMode: res.quotaConfig.betaFreeMode,
            quotaConfig: res.quotaConfig,
          },
        }));
        showToast(state.language === AppLanguage.FR ? "Quotas mis à jour" : "Quotas updated", "success");
        return res.quotaConfig;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update quotas.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminUpdateUserSubscription = useCallback(
    async (
      userId: string,
      patch: {
        subscriptionTier?: "Starter" | "Scholar Plus" | "Distinction Pro";
        credits?: number;
        addCredits?: number;
        subscriptionExpiresAt?: string;
      }
    ) => {
      try {
        const res = await apiFetch<{ user: UserProfile }>(
          `/api/admin/users/${encodeURIComponent(userId)}/subscription`,
          {
            method: "PATCH",
            body: JSON.stringify(patch),
          }
        );
        if (res.user.id === state.user.id) {
          setState((prev) => ({ ...prev, user: res.user }));
        }
        showToast(state.language === AppLanguage.FR ? "Abonnement utilisateur mis à jour" : "User subscription updated", "success");
        return res.user;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update user subscription.", "error");
        return null;
      }
    },
    [showToast, state.language, state.user.id]
  );

  const adminUpdatePaymentStatus = useCallback(
    async (txId: string, status: PaymentStatus, note?: string) => {
      try {
        const res = await apiFetch<{ transaction: PaymentTransaction }>(
          `/api/admin/payments/${encodeURIComponent(txId)}`,
          {
            method: "PATCH",
            body: JSON.stringify({ status, note }),
          }
        );
        showToast(state.language === AppLanguage.FR ? "Statut paiement mis à jour" : "Payment status updated", "success");
        return res.transaction;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update payment.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminBroadcastNotification = useCallback(
    async (input: {
      title: string;
      titleFr?: string;
      body: string;
      bodyFr?: string;
      targetLevel?: string;
    }) => {
      try {
        const res = await apiFetch<{ sentCount: number }>("/api/admin/notifications/broadcast", {
          method: "POST",
          body: JSON.stringify(input),
        });
        showToast(
          state.language === AppLanguage.FR
            ? `Notification envoyée à ${res.sentCount} élève(s)`
            : `Broadcast sent to ${res.sentCount} student(s)`,
          "success"
        );
        return res.sentCount;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Broadcast failed.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const adminFetchBattles = useCallback(async () => {
    try {
      const res = await apiFetch<{ battles: AdminBattleSummary[] }>("/api/admin/battles");
      return res.battles || [];
    } catch {
      return [];
    }
  }, []);

  const adminDeleteBattle = useCallback(
    async (battleId: string) => {
      try {
        await apiFetch(`/api/admin/battles/${encodeURIComponent(battleId)}`, { method: "DELETE" });
        showToast(state.language === AppLanguage.FR ? "Duel supprimé" : "Battle deleted", "info");
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete battle.", "error");
        return false;
      }
    },
    [showToast, state.language]
  );

  // Derived analytics (from real server-loaded state ONLY — zero fabricated floors!)
  const unreadNotificationCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const unreadDmCount = useMemo(
    () =>
      state.directConversations
        .filter((c) => !c.archived)
        .reduce((acc, c) => acc + (c.unreadCount || 0), 0),
    [state.directConversations]
  );

  const unreadGroupCount = useMemo(
    () =>
      state.studyGroups
        .filter((g) => g.joined)
        .reduce((acc, g) => acc + (g.unreadCount || 0), 0),
    [state.studyGroups]
  );

  const { totalDueFlashcards, totalFlashcards } = useMemo(() => {
    let due = 0;
    let total = 0;
    const now = Date.now();
    for (const deck of state.decks) {
      total += deck.cards.length;
      due += deck.cards.filter((c) => Sm2Engine.isDue(c, now)).length;
    }
    return { totalDueFlashcards: due, totalFlashcards: total };
  }, [state.decks]);

  const todaySessions = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const all = state.studyPlans.flatMap((p) => p.sessions);
    const scheduledToday = all.filter(
      (s) => s.scheduledDate === today && s.status === SessionStatus.SCHEDULED
    );
    if (scheduledToday.length > 0) return scheduledToday;
    return all.filter((s) => s.status === SessionStatus.SCHEDULED).slice(0, 3);
  }, [state.studyPlans]);

  const averageExamScore = useMemo(() => {
    const submitted = state.mockExams.filter(
      (e) => e.status === ExamStatus.SUBMITTED && typeof e.scorePercent === "number"
    );
    if (submitted.length === 0) return null;
    return Math.round(submitted.reduce((acc, e) => acc + (e.scorePercent || 0), 0) / submitted.length);
  }, [state.mockExams]);

  const subjectReadinessList = useMemo<SubjectReadiness[]>(() => {
    const subjects = state.user.subjects || [];
    const allSessions = state.studyPlans.flatMap((p) => p.sessions);
    return subjects.map((subject) => {
      const subSessions = allSessions.filter((s) => s.subject === subject);
      const done = subSessions.filter((s) => s.status === SessionStatus.COMPLETED).length;
      const subExams = state.mockExams.filter(
        (e) => e.subject === subject && e.status === ExamStatus.SUBMITTED
      );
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
  }, [state.mockExams, state.studyPlans, state.user.subjects]);

  const examReadinessPercent = useMemo(() => {
    const active = subjectReadinessList.filter((s) => s.sessionsTotal > 0 || s.averageExamScore !== undefined);
    if (active.length === 0) return state.progress.readinessPercent || 0;
    return Math.round(active.reduce((acc, s) => acc + s.progressPercent, 0) / active.length);
  }, [state.progress.readinessPercent, subjectReadinessList]);

  const daysUntilExam = useMemo(() => {
    if (!state.user.targetExamDate) return null;
    const target = new Date(state.user.targetExamDate).getTime();
    if (Number.isNaN(target)) return null;
    const diff = Math.ceil((target - Date.now()) / (24 * 60 * 60 * 1000));
    return Math.max(0, diff);
  }, [state.user.targetExamDate]);

  const pendingMistakesCount = useMemo(
    () => state.mistakes.filter((m) => m.status === "pending").length,
    [state.mistakes]
  );

  // Hydrate local study reminder settings on mount (offline-first)
  useEffect(() => {
    loadLocalReminderPrefs()
      .then((prefs) => {
        setState((prev) => ({
          ...prev,
          notificationPrefs: {
            ...prev.notificationPrefs,
            dailyStudyReminderEnabled: prefs.enabled,
            dailyStudyReminderTime: prefs.time,
          },
        }));
      })
      .catch(() => {});
  }, []);

  // Keep native Android LocalNotifications schedule synced cleanly with card/mistake counts
  useEffect(() => {
    if (!state.isAuthenticated) return;
    const enabled = state.notificationPrefs.dailyStudyReminderEnabled !== false;
    const time = normalizeReminderTime(state.notificationPrefs.dailyStudyReminderTime);
    syncLocalStudyReminder({
      enabled,
      time,
      dueFlashcards: totalDueFlashcards,
      pendingMistakes: pendingMistakesCount,
      todaySessions: todaySessions.length,
      isFr: state.language === AppLanguage.FR,
      requestPermission: false,
    })
      .then((res) => setLocalReminderMode(res.mode))
      .catch(() => {});
  }, [
    pendingMistakesCount,
    state.isAuthenticated,
    state.language,
    state.notificationPrefs.dailyStudyReminderEnabled,
    state.notificationPrefs.dailyStudyReminderTime,
    todaySessions.length,
    totalDueFlashcards,
  ]);

  // Keep per-session local notifications synced for upcoming SCHEDULED planner sessions
  useEffect(() => {
    if (!state.isAuthenticated) return;
    const enabled =
      state.notificationPrefs.sessionRemindersEnabled !== false &&
      state.notificationPrefs.studyReminders !== false;
    const allSessions = state.studyPlans.flatMap((p) => p.sessions || []);
    syncPlannerSessionReminders({
      enabled,
      sessions: allSessions,
      isFr: state.language === AppLanguage.FR,
    }).catch(() => {});
  }, [
    state.isAuthenticated,
    state.language,
    state.notificationPrefs.sessionRemindersEnabled,
    state.notificationPrefs.studyReminders,
    state.studyPlans,
  ]);

  // Navigate to target route when tapping a local reminder on Capacitor Android
  useEffect(() => {
    if (!isCapacitorNative() || !isPluginAvailable("LocalNotifications")) return;
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    LocalNotifications.addListener("localNotificationActionPerformed", (ev) => {
      const route = ev?.notification?.extra?.targetRoute;
      if (typeof route === "string" && route.startsWith("/")) {
        navigate(route);
      }
    })
      .then((handle) => {
        listenerHandle = handle;
      })
      .catch(() => {});
    return () => {
      listenerHandle?.remove().catch(() => {});
    };
  }, [navigate]);

  // In-app fallback reminder check (for Web browsers or when native local-notifications permission isn't granted)
  useEffect(() => {
    if (!state.isAuthenticated || typeof window === "undefined") return;
    if (state.notificationPrefs.dailyStudyReminderEnabled === false) return;
    if (localReminderMode !== "in_app") return;

    const checkInAppReminder = () => {
      const now = new Date();
      const todayIso = now.toISOString().slice(0, 10);
      if (wasInAppReminderShownToday(todayIso)) return;
      const target = normalizeReminderTime(state.notificationPrefs.dailyStudyReminderTime);
      const nowHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      if (nowHHMM < target) return;

      markInAppReminderShownToday(todayIso);
      const copyEn = buildStudyReminderCopy({
        dueFlashcards: totalDueFlashcards,
        pendingMistakes: pendingMistakesCount,
        todaySessions: todaySessions.length,
        isFr: false,
      });
      const copyFr = buildStudyReminderCopy({
        dueFlashcards: totalDueFlashcards,
        pendingMistakes: pendingMistakesCount,
        todaySessions: todaySessions.length,
        isFr: true,
      });
      const notif: AppNotification = {
        id: `local-rem-${todayIso}`,
        type: "SESSION_REMINDER",
        title: copyEn.title,
        titleFr: copyFr.title,
        body: copyEn.body,
        bodyFr: copyFr.body,
        category: totalDueFlashcards > 0 ? "FLASHCARD" : "PLANNER",
        createdAt: now.toISOString(),
        read: false,
        targetRoute: copyEn.targetRoute,
      };
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.some((n) => n.id === notif.id)
          ? prev.notifications
          : [notif, ...prev.notifications],
      }));
      const activeCopy = state.language === AppLanguage.FR ? copyFr : copyEn;
      showToast(activeCopy.body, "info");
    };

    checkInAppReminder();
    const timer = window.setInterval(checkInAppReminder, 45_000);
    return () => window.clearInterval(timer);
  }, [
    localReminderMode,
    pendingMistakesCount,
    showToast,
    state.isAuthenticated,
    state.language,
    state.notificationPrefs.dailyStudyReminderEnabled,
    state.notificationPrefs.dailyStudyReminderTime,
    todaySessions.length,
    totalDueFlashcards,
  ]);

  const triggerStudyReminderTest = useCallback(async () => {
    const isFr = state.language === AppLanguage.FR;
    const outcome = await triggerTestStudyReminder({
      dueFlashcards: totalDueFlashcards,
      pendingMistakes: pendingMistakesCount,
      todaySessions: todaySessions.length,
      isFr,
    });
    const copyEn = buildStudyReminderCopy({
      dueFlashcards: totalDueFlashcards,
      pendingMistakes: pendingMistakesCount,
      todaySessions: todaySessions.length,
      isFr: false,
    });
    const copyFr = buildStudyReminderCopy({
      dueFlashcards: totalDueFlashcards,
      pendingMistakes: pendingMistakesCount,
      todaySessions: todaySessions.length,
      isFr: true,
    });

    if (outcome === "native_scheduled") {
      showToast(
        isFr
          ? "Rappel test programmé sur cet appareil (dans 2 secondes)."
          : "Test reminder scheduled on this device (in 2 seconds).",
        "success"
      );
      return;
    }

    const notif: AppNotification = {
      id: `local-rem-test-${Date.now()}`,
      type: "SESSION_REMINDER",
      title: copyEn.title,
      titleFr: copyFr.title,
      body: copyEn.body,
      bodyFr: copyFr.body,
      category: totalDueFlashcards > 0 ? "FLASHCARD" : "PLANNER",
      createdAt: new Date().toISOString(),
      read: false,
      targetRoute: copyEn.targetRoute,
    };
    setState((prev) => ({
      ...prev,
      notifications: [notif, ...prev.notifications],
    }));
    showToast(isFr ? copyFr.body : copyEn.body, "info");
  }, [
    pendingMistakesCount,
    showToast,
    state.language,
    todaySessions.length,
    totalDueFlashcards,
  ]);

  const refreshPublicSiteData = useCallback(async () => {
    const [reviewsRes, plansRes, contactsRes, faqRes, aboutRes] = await Promise.all([
      apiFetch<{ reviews: PublicReviewRecord[] }>("/api/reviews/public").catch(() => ({ reviews: [] })),
      apiFetch<{ plans: SubscriptionPlan[]; hasNativeBinary?: boolean }>(
        "/api/subscriptions/plans/public"
      ).catch(() => ({
        plans: [],
        hasNativeBinary: false,
      })),
      apiFetch<{ contacts: SupportContact[] }>("/api/support/contacts").catch(() => ({ contacts: [] })),
      apiFetch<{ faqs: FaqEntry[] }>("/api/support/faq").catch(() => ({ faqs: [] })),
      apiFetch<{ about: AboutMetadata }>("/api/about").catch(() => ({ about: null as AboutMetadata | null })),
    ]);
    setHasNativeApk(Boolean(plansRes?.hasNativeBinary));
    setState((prev) => ({
      ...prev,
      publicReviews: Array.isArray(reviewsRes?.reviews) ? reviewsRes.reviews : prev.publicReviews,
      publicPlans:
        Array.isArray(plansRes?.plans) && plansRes.plans.length > 0
          ? plansRes.plans
          : prev.publicPlans,
      supportContacts:
        Array.isArray(contactsRes?.contacts) && contactsRes.contacts.length > 0
          ? contactsRes.contacts
          : prev.supportContacts,
      faqEntries:
        Array.isArray(faqRes?.faqs) && faqRes.faqs.length > 0
          ? faqRes.faqs
          : prev.faqEntries,
      aboutMetadata: aboutRes?.about || prev.aboutMetadata,
    }));
  }, []);

  const submitReview = useCallback(
    async (rating: number, comment: string) => {
      try {
        await apiFetch("/api/reviews", {
          method: "POST",
          body: JSON.stringify({ rating, comment }),
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Failed to submit review.",
        };
      }
    },
    []
  );

  const submitContactMessage = useCallback(
    async (input: { name: string; email: string; subject: string; message: string }) => {
      try {
        await apiFetch("/api/contact", {
          method: "POST",
          body: JSON.stringify(input),
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Failed to send message.",
        };
      }
    },
    []
  );

  const subscribeNewsletter = useCallback(
    async (email: string, source: string = "footer") => {
      try {
        const res = await apiFetch<{ ok: boolean; alreadySubscribed?: boolean }>(
          "/api/newsletter",
          {
            method: "POST",
            body: JSON.stringify({ email, language: state.language, source }),
          }
        );
        return { ok: true, alreadySubscribed: Boolean(res.alreadySubscribed) };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Subscription failed.",
        };
      }
    },
    [state.language]
  );

  const value: MindoraContextValue = {
    state,
    isLoadingWorkspace,
    isSlowServerWakeup,
    isWakingBackend,
    welcomeOnboardingDone,
    completeWelcomeOnboarding,
    workspaceError,
    currentPath,
    hasNativeApk,
    isOffline,
    backendOffline,
    hasAiConsent,
    aiConsentModalOpen,
    ensureAiConsent,
    resolveAiConsentPrompt,
    revokeAiConsent,
    favorites,
    toggleFavorite,
    offlinePapersIndex,
    refreshOfflinePapersIndex,
    downloadTasks,
    storageQuotaWarning,
    dismissStorageQuotaWarning,
    toasts,
    showToast,
    dismissToast,
    quotaAlert,
    dismissQuotaAlert,
    navigate,
    goBack,
    refreshWorkspace,
    retryBackendConnection,
    enterOfflineMode,
    checkForUpdates,
    unreadNotificationCount,
    unreadDmCount,
    unreadGroupCount,
    presenceMap,
    totalDueFlashcards,
    totalFlashcards,
    examReadinessPercent,
    daysUntilExam,
    subjectReadinessList,
    todaySessions,
    averageExamScore,
    login,
    setupTwoFactor,
    disableTwoFactor,
    register,
    verifyOtp,
    resendOtp,
    requestPasswordReset,
    confirmPasswordReset,
    changePassword,
    fetchActiveSessions,
    revokeSession,
    revokeAllOtherSessions,
    logout,
    exportAccountData,
    deleteAccount,
    updateOnboarding,
    completeOnboarding,
    setLanguage,
    setTheme,
    updateProfile,
    verifyEmailChangeOtp,
    addCustomSubject,
    deleteCustomSubject,
    pendingPlannerSessionIds,
    pendingPlannerPlanIds,
    syncPendingChanges: flushOfflineOutbox,
    createStudyPlan,
    createStudySession,
    updateStudySession,
    rescheduleStudySession,
    deleteStudySession,
    completeStudySession,
    markSessionStatus,
    deleteStudyPlan,
    toggleDownloadPaper,
    startOfflineDownload,
    pauseOfflineDownload,
    cancelOfflineDownload,
    resumeOfflineDownload,
    removeOfflineDownload,
    contributeDocument,
    createDeck,
    updateDeck,
    deleteDeck,
    addCard,
    updateCard,
    deleteCard,
    reviewCard,
    generateAiFlashcards,
    generateFlashcardsFromDocument,
    cloneOfficialDeck,
    generateQuiz,
    createMockExam,
    startOfficialMockExam,
    saveExamAnswer,
    submitMockExam,
    fetchMistakes,
    reviewMistake,
    createConversation,
    selectConversation,
    deleteConversation,
    clearAllConversations,
    submitAiFeedback,
    shareConversation,
    revokeSharedConversation,
    importSharedConversation,
    sendAiMessage,
    reportAiMessage,
    uploadMediaFile,
    shareResourceToPeers,
    fetchStudyGroups,
    fetchRecommendedGroups,
    fetchStudyGroupDetail,
    createStudyGroup,
    updateStudyGroup,
    deleteStudyGroup,
    toggleJoinGroup,
    joinGroupByCode,
    generateGroupInvite,
    updateGroupPreference,
    promoteGroupMember,
    banGroupMember,
    sendGroupMessage,
    editGroupMessage,
    deleteGroupMessage,
    markGroupReadAll,
    toggleGroupReaction,
    fetchGroupMessagesPage,
    applyRealtimeGroupMessage,
    searchPeers,
    toggleFriendPeer,
    blockUser,
    unblockUser,
    fetchBlockedUsers,
    startOrOpenDmConversation,
    fetchDmMessages,
    sendDmMessage,
    editDmMessage,
    deleteDmMessage,
    toggleDmReaction,
    archiveDmConversation,
    deleteDmConversation,
    markDmConversationRead,
    refreshDirectConversations,
    updatePresenceEntry,
    refreshPresence,
    fetchCommunityPosts,
    createCommunityPost,
    voteCommunityPost,
    commentCommunityPost,
    deleteCommunityPost,
    createBattle,
    rematchBattle,
    activateStreakShield,
    fetchBattle,
    acceptBattle,
    declineBattle,
    submitBattleAnswer,
    fetchLeaderboard,
    activatePlanPlaceholder,
    fetchMySubscriptionOverview,
    startSubscriptionCheckout,
    confirmSubscriptionTransaction,
    markNotificationRead,
    markNotificationUnread,
    markNotificationsReadBulk,
    markAllNotificationsRead,
    clearAllNotifications,
    updateNotificationPrefs,
    localReminderMode,
    triggerStudyReminderTest,
    registerNotificationDevice,
    runNotificationDispatchCheck,
    createSupportTicket,
    replySupportTicket,
    uploadAvatarFile,
    uploadCoverFile,
    fetchPublicUserProfile,
    followUser,
    unfollowUser,
    fetchFollowers,
    fetchFollowing,
    refreshSupportPublic,
    adminFetchSupportContacts,
    adminCreateSupportContact,
    adminUpdateSupportContact,
    adminDeleteSupportContact,
    adminReorderSupportContacts,
    adminFetchFaqs,
    adminCreateFaq,
    adminUpdateFaq,
    adminDeleteFaq,
    adminBulkPublishFaq,
    adminUpdateAbout,
    uploadContribution,
    fetchMyContributions,
    fetchContributionDetail,
    adminFetchContributions,
    adminApproveContribution,
    adminRejectContribution,
    refreshPublicSiteData,
    submitReview,
    submitContactMessage,
    subscribeNewsletter,
    submitContentReport,
    adminFetchOverview,
    adminFetchActivityFeed,
    adminFetchGroups,
    adminToggleSuspendGroup,
    adminDeleteGroup,
    adminFetchGroupMessages,
    adminFetchMessages,
    adminFlagMessage,
    adminDeleteMessage,
    adminFetchReports,
    adminResolveReport,
    adminFetchUsers,
    adminFetchUserActivity,
    adminToggleSuspendUser,
    adminUpdateUserRole,
    adminRevokeUserSessions,
    adminFetchAuditLogs,
    adminFetchRoles,
    adminFetchMetrics,
    adminFetchAnalyticsOverview,
    adminFetchAnalyticsRetention,
    adminFetchAnalyticsFunnel,
    adminFetchAnalyticsEngagement,
    adminFetchAnalyticsEvents,
    adminDownloadAnalyticsCsv,
    fetchMyFeedbacks,
    submitFeedback,
    adminFetchFeedbacks,
    adminUpdateFeedback,
    adminFetchReviews,
    adminUpdateReviewStatus,
    adminFetchOfficialPastPapers,
    adminCreateOfficialPastPaper,
    adminUpdateOfficialPastPaper,
    adminDeleteOfficialPastPaper,
    adminFetchOfficialDecks,
    adminCreateOfficialDeck,
    adminUpdateOfficialDeck,
    adminDeleteOfficialDeck,
    adminFetchOfficialMockExams,
    adminCreateOfficialMockExam,
    adminUpdateOfficialMockExam,
    adminDeleteOfficialMockExam,
    adminFetchSubscriptionsOverview,
    adminUpdateQuotas,
    adminUpdateUserSubscription,
    adminUpdatePaymentStatus,
    adminBroadcastNotification,
    adminFetchBattles,
    adminDeleteBattle,
  };

  return <MindoraContext.Provider value={value}>{children}</MindoraContext.Provider>;
};

export function useMindora(): MindoraContextValue {
  const ctx = useContext(MindoraContext);
  if (!ctx) throw new Error("useMindora must be used inside MindoraProvider");
  return ctx;
}
