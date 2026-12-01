import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  AchievementCatalogItem,
  AiConversation,
  AiMessage,
  AiTutorMode,
  AppLanguage,
  AppNotification,
  AppTheme,
  BattleRecord,
  ChatMessageType,
  DirectConversation,
  DirectMessage,
  DocumentRecord,
  ExamStatus,
  FlashcardDeck,
  GroupMessage,
  LeaderboardEntry,
  MaintenanceState,
  MockExam,
  NotificationPrefs,
  PastPaper,
  PeerProfileSummary,
  ProgressSummary,
  PublicSettingsCatalog,
  SessionStatus,
  SharedChatSnapshot,
  Sm2Engine,
  StudyGroup,
  StudyPlan,
  StudySession,
  SubjectReadiness,
  SupportTicket,
  UserAchievement,
  UserProfile,
} from "../types/mindora";
import { DEFAULT_PUBLIC_SETTINGS } from "../data/seedCatalog";
import { evaluateMathExpression } from "../utils/mathEvaluator";
import { triggerConfetti, triggerHaptic } from "../utils/feedback";

const UI_PREF_KEY = "mindora_ui_prefs_v2";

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
  mockExams: MockExam[];
  conversations: AiConversation[];
  activeConversationId: string;
  studyGroups: StudyGroup[];
  directConversations: DirectConversation[];
  achievementsCatalog: AchievementCatalogItem[];
  userAchievements: UserAchievement[];
  battles: BattleRecord[];
  notifications: AppNotification[];
  notificationPrefs: NotificationPrefs;
  supportTickets: SupportTicket[];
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

function loadUiPrefs(): { language: AppLanguage; theme: AppTheme } {
  try {
    const raw = localStorage.getItem(UI_PREF_KEY);
    if (!raw) return { language: AppLanguage.EN, theme: AppTheme.SYSTEM };
    const parsed = JSON.parse(raw) as Partial<{ language: AppLanguage; theme: AppTheme }>;
    return {
      language: parsed.language === AppLanguage.FR ? AppLanguage.FR : AppLanguage.EN,
      theme:
        parsed.theme === AppTheme.DARK || parsed.theme === AppTheme.LIGHT
          ? parsed.theme
          : AppTheme.SYSTEM,
    };
  } catch {
    return { language: AppLanguage.EN, theme: AppTheme.SYSTEM };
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
    mockExams: [],
    conversations: [],
    activeConversationId: "",
    studyGroups: [],
    directConversations: [],
    achievementsCatalog: [],
    userAchievements: [],
    battles: [],
    notifications: [],
    notificationPrefs: {
      studyReminders: true,
      flashcardDueAlerts: true,
      examCountdown: true,
      groupMessages: true,
      productUpdates: false,
    },
    supportTickets: [],
    maintenance: {
      enabled: false,
      messageEn: "MINDORA is undergoing scheduled maintenance.",
      messageFr: "MINDORA est en maintenance planifiée.",
    },
  };
}

function getHashRoute(): string {
  const hash = window.location.hash.replace(/^#/, "");
  return hash || "/welcome";
}

function currentTimeHHMM(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 5);
}

async function apiFetch<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set("X-Requested-With", "mindora-web");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const resp = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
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

interface WorkspacePayload {
  user: UserProfile;
  progress: ProgressSummary;
  settings: PublicSettingsCatalog;
  studyPlans: StudyPlan[];
  decks: FlashcardDeck[];
  mockExams: MockExam[];
  documents: DocumentRecord[];
  conversations: AiConversation[];
  pastPapers: PastPaper[];
  studyGroups: StudyGroup[];
  directConversations: DirectConversation[];
  achievementsCatalog: AchievementCatalogItem[];
  userAchievements: UserAchievement[];
  battles: BattleRecord[];
  notifications: AppNotification[];
  notificationPrefs: NotificationPrefs;
  supportTickets: SupportTicket[];
  maintenance: MaintenanceState;
}

interface MindoraContextValue {
  state: MindoraState;
  isLoadingWorkspace: boolean;
  workspaceError: string | null;
  currentPath: string;
  isOffline: boolean;
  toasts: ToastItem[];
  showToast: (message: string, variant?: ToastItem["variant"]) => void;
  dismissToast: (id: string) => void;
  navigate: (path: string) => void;
  goBack: () => void;
  refreshWorkspace: () => Promise<void>;

  // Derived metrics
  unreadNotificationCount: number;
  unreadDmCount: number;
  totalDueFlashcards: number;
  totalFlashcards: number;
  examReadinessPercent: number;
  daysUntilExam: number | null;
  subjectReadinessList: SubjectReadiness[];
  todaySessions: StudySession[];
  averageExamScore: number | null;

  // Auth & Onboarding
  login: (email: string, password: string) => Promise<{ ok: boolean; needsVerification?: boolean; error?: string }>;
  register: (name: string, email: string, phone: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  verifyOtp: (code: string) => Promise<{ ok: boolean; error?: string }>;
  resendOtp: () => Promise<{ ok: boolean; cooldownSeconds?: number; error?: string }>;
  logout: () => Promise<void>;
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
  createStudyPlan: (input: {
    title: string;
    examName: string;
    examDate: string;
    subjects: string[];
    dailyMinutes: number;
  }) => Promise<string | null>;
  completeStudySession: (sessionId: string, notes?: string) => Promise<void>;
  markSessionStatus: (sessionId: string, status: SessionStatus) => Promise<void>;
  deleteStudyPlan: (planId: string) => Promise<void>;

  // Past Papers & Documents
  toggleDownloadPaper: (paperId: string) => Promise<void>;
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
  addCard: (deckId: string, front: string, back: string, hint?: string) => Promise<void>;
  deleteCard: (deckId: string, cardId: string) => Promise<void>;
  reviewCard: (deckId: string, cardId: string, quality: number) => Promise<void>;
  generateAiFlashcards: (deckId: string, topic: string, count: number) => Promise<boolean>;

  // Mock Exams
  createMockExam: (input: {
    title: string;
    subject: string;
    difficulty: "Foundation" | "Standard" | "Challenge";
    durationMinutes: number;
    count: number;
    useAi: boolean;
  }) => Promise<string | null>;
  saveExamAnswer: (examId: string, questionId: string, answer: string) => Promise<void>;
  submitMockExam: (examId: string, timeSpentSeconds: number) => Promise<void>;

  // AI Tutor
  createConversation: (subject?: string, mode?: AiTutorMode, attachedDocumentId?: string) => Promise<string | null>;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => Promise<void>;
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

  // Media Upload (Q3/Q4)
  uploadMediaFile: (input: {
    filename: string;
    mimeType: string;
    dataBase64: string;
  }) => Promise<{ url: string; mediaName: string; mediaMime: string } | null>;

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
  applyRealtimeGroupMessage: (groupId: string, msg: GroupMessage, action: "created" | "updated" | "deleted" | "read", extra?: { readByUserId?: string; messageId?: string }) => void;

  // Direct Messages & Peers (Q4)
  searchPeers: (query: string) => Promise<PeerProfileSummary[]>;
  toggleFriendPeer: (targetId: string) => Promise<boolean>;
  startOrOpenDmConversation: (recipientId: string) => Promise<DirectConversation | null>;
  fetchDmMessages: (conversationId: string) => Promise<{ conversation: DirectConversation; messages: DirectMessage[] } | null>;
  sendDmMessage: (conversationId: string, input: SendRichMessageInput) => Promise<DirectMessage | null>;
  editDmMessage: (conversationId: string, messageId: string, content: string) => Promise<DirectMessage | null>;
  deleteDmMessage: (conversationId: string, messageId: string) => Promise<boolean>;
  markDmConversationRead: (conversationId: string) => Promise<void>;
  refreshDirectConversations: () => Promise<void>;

  // Gamification (Q6)
  createBattle: (opponentId: string, subject: string) => Promise<BattleRecord | null>;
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
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateNotificationPrefs: (prefs: NotificationPrefs) => Promise<void>;
  createSupportTicket: (
    subject: string,
    category: SupportTicket["category"],
    message: string
  ) => Promise<string | null>;
  replySupportTicket: (ticketId: string, message: string) => Promise<void>;
}

const MindoraContext = createContext<MindoraContextValue | null>(null);

export const MindoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<MindoraState>(() => buildEmptyState());
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState<boolean>(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [historyStack, setHistoryStack] = useState<string[]>(() => [getHashRoute()]);
  const [isOffline, setIsOffline] = useState<boolean>(() => !navigator.onLine);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const currentPath = historyStack[historyStack.length - 1] || "/welcome";

  const applyWorkspace = useCallback((payload: WorkspacePayload) => {
    setState((prev) => {
      const nextConvs = payload.conversations || [];
      const activeId =
        nextConvs.find((c) => c.id === prev.activeConversationId)?.id || nextConvs[0]?.id || "";
      return {
        ...prev,
        isAuthenticated: true,
        pendingVerificationEmail: null,
        language: payload.user.language || prev.language,
        theme: payload.user.theme || prev.theme,
        user: payload.user,
        progress: payload.progress,
        settings: payload.settings,
        studyPlans: payload.studyPlans,
        decks: payload.decks,
        mockExams: payload.mockExams,
        documents: payload.documents,
        conversations: nextConvs,
        activeConversationId: activeId,
        pastPapers: payload.pastPapers,
        studyGroups: payload.studyGroups || [],
        directConversations: payload.directConversations || [],
        achievementsCatalog: payload.achievementsCatalog || [],
        userAchievements: payload.userAchievements || [],
        battles: payload.battles || [],
        notifications: payload.notifications,
        notificationPrefs: payload.notificationPrefs,
        supportTickets: payload.supportTickets,
        maintenance: payload.maintenance,
      };
    });
  }, []);

  const refreshWorkspace = useCallback(async () => {
    setIsLoadingWorkspace(true);
    setWorkspaceError(null);
    try {
      const publicSettings = await apiFetch<PublicSettingsCatalog>("/api/settings/public");
      setState((prev) => ({ ...prev, settings: publicSettings }));

      try {
        const ws = await apiFetch<WorkspacePayload>("/api/workspace");
        applyWorkspace(ws);
        setHistoryStack((prev) => {
          const last = prev[prev.length - 1];
          if (last.startsWith("/shared/")) return prev;
          if (!ws.user.onboardingCompleted) return ["/onboarding"];
          if (["/welcome", "/login", "/register", "/verify-otp", "/"].includes(last)) {
            return ["/home"];
          }
          return prev;
        });
      } catch (err) {
        const status = (err as { status?: number }).status;
        if (status === 401) {
          setState((prev) => ({
            ...buildEmptyState(),
            language: prev.language,
            theme: prev.theme,
            settings: publicSettings,
          }));
        } else {
          setWorkspaceError(err instanceof Error ? err.message : "Failed to load workspace.");
        }
      }
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : "Failed to connect to server.");
    } finally {
      setIsLoadingWorkspace(false);
    }
  }, [applyWorkspace]);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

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
    const root = document.documentElement;
    const apply = () => {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const shouldDark =
        state.theme === AppTheme.DARK || (state.theme === AppTheme.SYSTEM && prefersDark);
      root.classList.toggle("dark", shouldDark);
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [state.theme]);

  // Online/offline listeners
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    window.location.hash = `#${currentPath}`;
  }, [currentPath]);

  const showToast = useCallback((message: string, variant: ToastItem["variant"] = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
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

  const goBack = useCallback(() => {
    setHistoryStack((prev) => {
      if (prev.length <= 1) return [state.isAuthenticated ? "/home" : "/welcome"];
      return prev.slice(0, -1);
    });
  }, [state.isAuthenticated]);

  // Auth & Onboarding
  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await apiFetch<{ workspace: WorkspacePayload }>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: email.trim(), password }),
        });
        applyWorkspace(res.workspace);
        navigate(res.workspace.user.onboardingCompleted ? "/home" : "/onboarding");
        return { ok: true };
      } catch (err) {
        const typed = err as Error & { data?: { needsVerification?: boolean; email?: string } };
        if (typed.data?.needsVerification) {
          setState((prev) => ({
            ...prev,
            pendingVerificationEmail: typed.data?.email || email.trim().toLowerCase(),
          }));
          navigate("/verify-otp");
          return { ok: false, needsVerification: true, error: typed.message };
        }
        showToast(typed.message, "error");
        return { ok: false, error: typed.message };
      }
    },
    [applyWorkspace, navigate, showToast]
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
        navigate("/verify-otp");
        showToast(
          state.language === AppLanguage.FR
            ? "Code de vérification envoyé à votre e-mail."
            : "Verification code sent to your email.",
          "success"
        );
        return { ok: true };
      } catch (err) {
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
        const res = await apiFetch<{ verified: boolean; workspace: WorkspacePayload }>(
          "/api/auth/verify-otp",
          {
            method: "POST",
            body: JSON.stringify({ email, code: code.trim() }),
          }
        );
        applyWorkspace(res.workspace);
        navigate(res.workspace.user.onboardingCompleted ? "/home" : "/onboarding");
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
    [applyWorkspace, navigate, showToast, state.language, state.pendingVerificationEmail]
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

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    }
    setState((prev) => ({
      ...buildEmptyState(),
      language: prev.language,
      theme: prev.theme,
      settings: prev.settings,
    }));
    navigate("/welcome");
  }, [navigate]);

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
      await refreshWorkspace();
      navigate("/home");
      showToast(
        state.language === AppLanguage.FR
          ? "Votre espace MINDORA est prêt !"
          : "Your MINDORA workspace is ready!",
        "success"
      );
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save onboarding.", "error");
      return false;
    }
  }, [navigate, refreshWorkspace, showToast, state.language, state.user]);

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
        showToast(err instanceof Error ? err.message : "Failed to create study plan.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

  const completeStudySession = useCallback(
    async (sessionId: string, notes?: string) => {
      try {
        const res = await apiFetch<{
          session: StudySession;
          user: UserProfile;
          progress: ProgressSummary;
          newlyUnlockedAchievements?: Array<AchievementCatalogItem & { unlockedAt: string }>;
          userAchievements?: UserAchievement[];
        }>(`/api/sessions/${sessionId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: SessionStatus.COMPLETED, notes }),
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
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        showToast(
          state.language === AppLanguage.FR
            ? "Séance marquée comme terminée !"
            : "Study session completed!",
          "success"
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to complete session.", "error");
      }
    },
    [handleAchievementRewards, showToast, state.language]
  );

  const markSessionStatus = useCallback(
    async (sessionId: string, status: SessionStatus) => {
      try {
        const res = await apiFetch<{
          session: StudySession;
          user: UserProfile;
          progress: ProgressSummary;
        }>(`/api/sessions/${sessionId}`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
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
        showToast(err instanceof Error ? err.message : "Failed to update session.", "error");
      }
    },
    [showToast]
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
        showToast(err instanceof Error ? err.message : "Failed to delete plan.", "error");
      }
    },
    [showToast, state.language]
  );

  // Past Papers & Documents
  const toggleDownloadPaper = useCallback(
    async (paperId: string) => {
      try {
        const res = await apiFetch<{ isDownloaded: boolean }>(
          `/api/past-papers/${paperId}/toggle-download`,
          { method: "POST" }
        );
        setState((prev) => ({
          ...prev,
          pastPapers: prev.pastPapers.map((p) =>
            p.id === paperId ? { ...p, isDownloaded: res.isDownloaded } : p
          ),
        }));
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to save paper.", "error");
      }
    },
    [showToast]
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
        showToast(state.language === AppLanguage.FR ? "Paquet créé" : "Flashcard deck created", "success");
        return res.deck.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create deck.", "error");
        return null;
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
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to save review.", "error");
      }
    },
    [handleAchievementRewards, showToast]
  );

  const generateAiFlashcards = useCallback(
    async (deckId: string, topic: string, count: number): Promise<boolean> => {
      const deck = state.decks.find((d) => d.id === deckId);
      if (!deck) return false;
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
        showToast(err instanceof Error ? err.message : "Failed to generate flashcards.", "error");
        return false;
      }
    },
    [showToast, state.decks, state.language]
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
        return res.exam.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create mock exam.", "error");
        return null;
      }
    },
    [showToast, state.language]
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
        }));
        handleAchievementRewards(res.newlyUnlockedAchievements, res.userAchievements);
        showToast(
          state.language === AppLanguage.FR
            ? `Épreuve soumise — Score : ${res.exam.scorePercent ?? 0}%`
            : `Mock exam graded — Score: ${res.exam.scorePercent ?? 0}%`,
          "success"
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to submit mock exam.", "error");
      }
    },
    [handleAchievementRewards, showToast, state.language]
  );

  // AI Tutor
  const createConversation = useCallback(
    async (subject = "Mathematics", mode: AiTutorMode = "standard", attachedDocumentId?: string) => {
      try {
        const res = await apiFetch<{ conversation: AiConversation }>("/api/ai/conversations", {
          method: "POST",
          body: JSON.stringify({ subject, mode, attachedDocumentId }),
        });
        setState((prev) => ({
          ...prev,
          conversations: [res.conversation, ...prev.conversations],
          activeConversationId: res.conversation.id,
        }));
        return res.conversation.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create conversation.", "error");
        return null;
      }
    },
    [showToast]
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

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "mindora-web",
          },
          body: JSON.stringify({
            conversationId: targetConvId,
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
          const errBody = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
          throw new Error(errBody.error || `Server returned HTTP ${res.status}`);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error("Streaming response body unavailable.");

        const decoder = new TextDecoder();
        let buffer = "";
        let accumulated = "";
        let finalizedMessage: AiMessage | null = null;
        let updatedCredits: number | undefined;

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
              message?: AiMessage;
              credits?: number;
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
            }
          }
        }

        setState((prev) => ({
          ...prev,
          user:
            typeof updatedCredits === "number"
              ? { ...prev.user, credits: updatedCredits }
              : prev.user,
          conversations: prev.conversations.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? finalizedMessage || {
                          ...m,
                          content: accumulated || "(Empty response)",
                          isStreaming: false,
                        }
                      : m
                  ),
                }
              : c
          ),
        }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to reach AI Tutor.";
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: msg, isStreaming: false, isError: true }
                      : m
                  ),
                }
              : c
          ),
        }));
        showToast(msg, "error");
      }
    },
    [
      createConversation,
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

  // Media Upload (Q3/Q4)
  const uploadMediaFile = useCallback(
    async (input: { filename: string; mimeType: string; dataBase64: string }) => {
      try {
        const res = await apiFetch<{ url: string; mediaName: string; mediaMime: string }>(
          "/api/media/upload",
          {
            method: "POST",
            body: JSON.stringify(input),
          }
        );
        return res;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to upload media.", "error");
        return null;
      }
    },
    [showToast]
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
    await apiFetch(`/api/study-groups/${groupId}/read-all`, { method: "POST" }).catch(() => {});
  }, []);

  const applyRealtimeGroupMessage = useCallback(
    (
      groupId: string,
      msg: GroupMessage,
      action: "created" | "updated" | "deleted" | "read",
      extra?: { readByUserId?: string; messageId?: string }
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
        const res = await apiFetch<{ isFriend: boolean; user: UserProfile }>(
          `/api/users/me/friends/${targetId}`,
          { method: "POST" }
        );
        setState((prev) => ({
          ...prev,
          user: res.user,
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

  const fetchDmMessages = useCallback(async (conversationId: string) => {
    try {
      const res = await apiFetch<{ conversation: DirectConversation; messages: DirectMessage[] }>(
        `/api/dm/conversations/${conversationId}/messages`
      );
      setState((prev) => ({
        ...prev,
        directConversations: prev.directConversations.some((c) => c.id === res.conversation.id)
          ? prev.directConversations.map((c) =>
              c.id === res.conversation.id ? res.conversation : c
            )
          : [res.conversation, ...prev.directConversations],
      }));
      return res;
    } catch {
      return null;
    }
  }, []);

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

  // Gamification (Q6)
  const createBattle = useCallback(
    async (opponentId: string, subject: string) => {
      try {
        const res = await apiFetch<{ battle: BattleRecord }>("/api/battles", {
          method: "POST",
          body: JSON.stringify({ opponentId, subject }),
        });
        setState((prev) => ({ ...prev, battles: [res.battle, ...prev.battles] }));
        showToast(
          state.language === AppLanguage.FR
            ? "Défi envoyé à votre pair !"
            : "Quiz battle challenge sent!",
          "success"
        );
        return res.battle;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create battle.", "error");
        return null;
      }
    },
    [showToast, state.language]
  );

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
        return res.battle;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to accept battle.", "error");
        return null;
      }
    },
    [showToast]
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
      try {
        const res = await apiFetch<{ user: UserProfile }>("/api/subscriptions/activate-demo", {
          method: "POST",
          body: JSON.stringify({ planId }),
        });
        setState((prev) => ({ ...prev, user: res.user }));
        showToast(
          state.language === AppLanguage.FR
            ? `Offre ${res.user.subscriptionTier} activée (paiement simulé).`
            : `${res.user.subscriptionTier} plan activated (demo checkout).`,
          "info"
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update plan.", "error");
      }
    },
    [showToast, state.language]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    await apiFetch(`/api/notifications/${id}/read`, { method: "POST" }).catch(() => {});
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    await apiFetch("/api/notifications/read-all", { method: "POST" }).catch(() => {});
  }, []);

  const updateNotificationPrefs = useCallback(async (notificationPrefs: NotificationPrefs) => {
    setState((prev) => ({ ...prev, notificationPrefs }));
    await apiFetch("/api/notifications/prefs", {
      method: "PUT",
      body: JSON.stringify(notificationPrefs),
    }).catch(() => {});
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

  // Derived analytics (from real server-loaded state ONLY — zero fabricated floors!)
  const unreadNotificationCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const unreadDmCount = useMemo(
    () => state.directConversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0),
    [state.directConversations]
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

  const value: MindoraContextValue = {
    state,
    isLoadingWorkspace,
    workspaceError,
    currentPath,
    isOffline,
    toasts,
    showToast,
    dismissToast,
    navigate,
    goBack,
    refreshWorkspace,
    unreadNotificationCount,
    unreadDmCount,
    totalDueFlashcards,
    totalFlashcards,
    examReadinessPercent,
    daysUntilExam,
    subjectReadinessList,
    todaySessions,
    averageExamScore,
    login,
    register,
    verifyOtp,
    resendOtp,
    logout,
    updateOnboarding,
    completeOnboarding,
    setLanguage,
    setTheme,
    updateProfile,
    verifyEmailChangeOtp,
    addCustomSubject,
    deleteCustomSubject,
    createStudyPlan,
    completeStudySession,
    markSessionStatus,
    deleteStudyPlan,
    toggleDownloadPaper,
    contributeDocument,
    createDeck,
    addCard,
    deleteCard,
    reviewCard,
    generateAiFlashcards,
    createMockExam,
    saveExamAnswer,
    submitMockExam,
    createConversation,
    selectConversation,
    deleteConversation,
    shareConversation,
    revokeSharedConversation,
    importSharedConversation,
    sendAiMessage,
    reportAiMessage,
    uploadMediaFile,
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
    applyRealtimeGroupMessage,
    searchPeers,
    toggleFriendPeer,
    startOrOpenDmConversation,
    fetchDmMessages,
    sendDmMessage,
    editDmMessage,
    deleteDmMessage,
    markDmConversationRead,
    refreshDirectConversations,
    createBattle,
    fetchBattle,
    acceptBattle,
    declineBattle,
    submitBattleAnswer,
    fetchLeaderboard,
    activatePlanPlaceholder,
    markNotificationRead,
    markAllNotificationsRead,
    updateNotificationPrefs,
    createSupportTicket,
    replySupportTicket,
  };

  return <MindoraContext.Provider value={value}>{children}</MindoraContext.Provider>;
};

export function useMindora(): MindoraContextValue {
  const ctx = useContext(MindoraContext);
  if (!ctx) throw new Error("useMindora must be used inside MindoraProvider");
  return ctx;
}
