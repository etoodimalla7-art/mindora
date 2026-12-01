import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  QUESTION_BANK,
  SeedCatalog,
  createSeedDecks,
  createSeedDocuments,
  createSeedGroups,
  createSeedHeatmap,
  createSeedNotifications,
  createSeedPastPapers,
  createSeedPlans,
  createSeedSubscriptionPlans,
  createSeedTopicMasteries,
} from "../data/seedCatalog";
import type {
  ActiveSubscription,
  AnswerResult,
  AppLanguage,
  ChatMessage,
  ContributedDocument,
  Conversation,
  DashboardData,
  Deck,
  Flashcard,
  MindoraState,
  MockExam,
  MockQuestion,
  NotificationPrefs,
  PastPaper,
  ProgressRecommendation,
  ReadinessBreakdown,
  StudyGroup,
  StudyPlan,
  StudySession,
  SupportTicket,
  ThemeModeSetting,
  TopicStat,
  UserProfile,
} from "../types/mindora";
import { generateLocalTutorReply } from "../utils/localTutor";
import { isCardDue, updateCardSm2 } from "../utils/sm2";

const STORAGE_STATE_KEY = "mindora_web_state_v1";
const STORAGE_PREFS_KEY = "mindora_web_prefs_v1";
const DEFAULT_API_URL = "https://mindora-w3jv.onrender.com/api/v1/";

function uid(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function defaultProfile(language: AppLanguage = "en"): UserProfile {
  return {
    id: "stu-local-1",
    fullName: "",
    email: "",
    isVerified: false,
    preferredLanguage: language,
    countryCode: "CM",
    educationSystem: "Anglophone",
    level: "GCE Advanced Level",
    program: "Science",
    subjects: ["Mathematics", "Physics", "Computer Science"],
    goal: "pass_exam",
    targetExamDateMillis: Date.now() + 42 * 86_400_000,
    studyWindows: ["evening"],
    explanationStyle: "standard",
    allowNotifications: true,
    onboardingCompleted: false,
    avatarLocalPath: null,
  };
}

function createInitialState(): MindoraState {
  let themeMode: ThemeModeSetting = "system";
  let language: AppLanguage = "en";

  try {
    const rawPrefs = localStorage.getItem(STORAGE_PREFS_KEY);
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs) as { themeMode?: ThemeModeSetting; language?: AppLanguage };
      if (parsed.themeMode) themeMode = parsed.themeMode;
      if (parsed.language) language = parsed.language;
    }

    const rawState = localStorage.getItem(STORAGE_STATE_KEY);
    if (rawState) {
      const parsed = JSON.parse(rawState) as Partial<MindoraState>;
      if (parsed.isAuthenticated) {
        return {
          isAuthenticated: true,
          isLoading: false,
          isOffline: Boolean(parsed.isOffline),
          maintenance: { enabled: false, message: "" },
          pendingOtpEmail: parsed.pendingOtpEmail ?? null,
          errorMessage: null,
          infoMessage: null,
          profile: parsed.profile ?? defaultProfile(language),
          themeMode,
          language: parsed.profile?.preferredLanguage ?? language,
          streakDays: parsed.streakDays ?? 3,
          creditsBalance: parsed.creditsBalance ?? 12,
          dashboardData: null,
          topicMasteries: parsed.topicMasteries ?? createSeedTopicMasteries(),
          totalMinutesStudied: parsed.totalMinutesStudied ?? 140,
          sessionsCompleted: parsed.sessionsCompleted ?? 4,
          flashcardsReviewed: parsed.flashcardsReviewed ?? 12,
          mockExamsCompleted: parsed.mockExamsCompleted ?? 0,
          averageExamScore: parsed.averageExamScore ?? null,
          progressSummary: parsed.progressSummary ?? null,
          activityHeatmap: parsed.activityHeatmap ?? createSeedHeatmap(),
          progressRecommendation: parsed.progressRecommendation ?? null,
          plans: parsed.plans ?? createSeedPlans(),
          conversations: parsed.conversations ?? [],
          activeConversationId: parsed.activeConversationId ?? null,
          aiSending: false,
          decks: parsed.decks ?? createSeedDecks(),
          mockExams: parsed.mockExams ?? [],
          pastPapers: parsed.pastPapers ?? createSeedPastPapers(),
          documents: parsed.documents ?? createSeedDocuments(),
          studyGroups: parsed.studyGroups ?? createSeedGroups(),
          activeGroupPresence: parsed.activeGroupPresence ?? 4,
          plansCatalog: parsed.plansCatalog ?? createSeedSubscriptionPlans(),
          activeSubscription: parsed.activeSubscription ?? null,
          notifications: parsed.notifications ?? createSeedNotifications(),
          notificationPrefs: parsed.notificationPrefs ?? {
            enabled: true,
            sessionReminders: true,
            examCountdown: true,
            streakReminders: true,
          },
          tickets: parsed.tickets ?? [],
          activeTicket: null,
        };
      }
    }
  } catch {
    // Fallback to clean unauthenticated state
  }

  return {
    isAuthenticated: false,
    isLoading: false,
    isOffline: false,
    maintenance: { enabled: false, message: "" },
    pendingOtpEmail: null,
    errorMessage: null,
    infoMessage: null,
    profile: defaultProfile(language),
    themeMode,
    language,
    streakDays: 3,
    creditsBalance: 12,
    dashboardData: null,
    topicMasteries: createSeedTopicMasteries(),
    totalMinutesStudied: 140,
    sessionsCompleted: 4,
    flashcardsReviewed: 12,
    mockExamsCompleted: 0,
    averageExamScore: null,
    progressSummary: null,
    activityHeatmap: createSeedHeatmap(),
    progressRecommendation: null,
    plans: createSeedPlans(),
    conversations: [],
    activeConversationId: null,
    aiSending: false,
    decks: createSeedDecks(),
    mockExams: [],
    pastPapers: createSeedPastPapers(),
    documents: createSeedDocuments(),
    studyGroups: createSeedGroups(),
    activeGroupPresence: 4,
    plansCatalog: createSeedSubscriptionPlans(),
    activeSubscription: null,
    notifications: createSeedNotifications(),
    notificationPrefs: {
      enabled: true,
      sessionReminders: true,
      examCountdown: true,
      streakReminders: true,
    },
    tickets: [],
    activeTicket: null,
  };
}

export function buildDashboardFromState(state: MindoraState): DashboardData {
  if (state.dashboardData) return state.dashboardData;

  const allSessions = state.plans.flatMap((p) => p.sessions);
  const scheduled = allSessions
    .filter((s) => s.status !== "completed")
    .sort((a, b) => a.scheduledForMillis - b.scheduledForMillis);
  const completed = allSessions
    .filter((s) => s.status === "completed")
    .sort((a, b) => b.scheduledForMillis - a.scheduledForMillis);

  const activeExamPlan =
    state.plans.find((p) => p.isActive && p.planType === "exam") ??
    state.plans.find((p) => p.isActive);

  const examCountdown = activeExamPlan
    ? {
        examName: activeExamPlan.title,
        targetDateMillis: activeExamPlan.targetDateMillis,
        daysRemaining: Math.max(0, Math.floor((activeExamPlan.targetDateMillis - Date.now()) / 86_400_000)),
      }
    : null;

  const nextSess = scheduled[0];
  const todayFocus = nextSess
    ? {
        sessionId: nextSess.id,
        title: nextSess.title,
        subject: nextSess.subject,
        topic: nextSess.topic,
        objective: nextSess.objective,
        durationMinutes: nextSess.durationMinutes,
      }
    : null;

  const recentActivity = completed.slice(0, 4).map((s) => ({
    sessionId: s.id,
    title: s.title,
    subject: s.subject,
    durationMinutes: s.durationMinutes,
    completedAtMillis: s.scheduledForMillis,
  }));

  const avgMastery =
    state.topicMasteries.length > 0
      ? state.topicMasteries.reduce((sum, t) => sum + t.mastery, 0) / state.topicMasteries.length
      : 0.6;
  const gradedExams = state.mockExams.filter((e) => e.status === "graded" && e.score != null);
  const examFactor =
    gradedExams.length > 0
      ? gradedExams.reduce((sum, e) => sum + (e.score ?? 0), 0) / (gradedExams.length * 100)
      : 0.58;
  const totalCards = state.decks.reduce((sum, d) => sum + d.cards.length, 0);
  const dueCards = state.decks.reduce(
    (sum, d) => sum + d.cards.filter((c) => isCardDue(c)).length,
    0
  );
  const retention = totalCards > 0 ? Math.max(0.35, 1 - dueCards / (totalCards * 1.4)) : 0.65;
  const consistency = Math.min(1, state.streakDays / 7);

  const breakdown: ReadinessBreakdown = {
    knowledge: Math.min(1, Math.max(0, avgMastery)),
    practice: Math.min(1, Math.max(0, examFactor)),
    retention: Math.min(1, Math.max(0, retention)),
    consistency: Math.min(1, Math.max(0, consistency)),
  };

  const readinessScore = Math.round(
    (breakdown.knowledge * 0.3 +
      breakdown.practice * 0.3 +
      breakdown.retention * 0.2 +
      breakdown.consistency * 0.2) *
      100
  );

  const weakTopics = state.topicMasteries
    .filter((t) => t.mastery < 0.65)
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 4)
    .map((t) => ({ subject: t.subject, topic: t.topic, mastery: t.mastery }));

  return {
    streakDays: state.streakDays,
    examCountdown,
    todayFocus,
    readinessScore,
    readinessBreakdown: breakdown,
    weakTopics,
    recentActivity,
  };
}

export interface MindoraContextValue {
  state: MindoraState;
  apiBaseUrl: string;
  dashboard: DashboardData;
  recommendation: ProgressRecommendation;
  clearBannerMessages: () => void;
  setThemeMode: (mode: ThemeModeSetting) => void;
  setLanguage: (lang: AppLanguage) => void;
  updateApiBaseUrl: (url: string) => void;
  refreshAllFromServer: () => Promise<void>;
  checkMaintenance: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (fullName: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  resendOtp: (email: string) => Promise<string>;
  verifyOtp: (email: string, code: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  saveEducationProfile: (profile: UserProfile) => Promise<void>;
  saveLocalAvatar: (dataUrl: string) => void;
  createPlan: (params: {
    planType: string;
    title: string;
    subject: string;
    examSystem: string;
    examLevel: string;
    targetDays: number;
    dailyMinutes: number;
  }) => Promise<StudyPlan>;
  startSession: (sessionId: string) => void;
  completeSession: (sessionId: string) => void;
  createDeck: (title: string, subject: string, description: string) => void;
  addFlashcard: (deckId: string, front: string, back: string) => void;
  generateFlashcardsForDeck: (deckId: string, topic: string) => Promise<void>;
  reviewFlashcard: (deckId: string, cardId: string, quality: number) => void;
  createMockExam: (params: {
    title: string;
    subject: string;
    academicLevel: string;
    difficulty: string;
    questionCount: number;
    durationMinutes: number;
  }) => Promise<MockExam>;
  startMockExam: (examId: string) => void;
  saveExamAnswer: (examId: string, questionId: string, answer: string) => void;
  submitMockExam: (examId: string) => Promise<void>;
  downloadPaperPdf: (paper: PastPaper) => Promise<PastPaper>;
  uploadDocument: (params: {
    title: string;
    subject: string;
    examSystem: string;
    examLevel: string;
    description: string;
    contentText: string;
    fileName: string;
  }) => Promise<ContributedDocument>;
  startNewConversation: () => void;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  sendAiMessage: (prompt: string, attachmentLabel?: string | null) => Promise<void>;
  sendAiVisionMessage: (prompt: string, previewUrl: string, fileName: string) => Promise<void>;
  sendAiVoiceTranscript: (transcript: string) => Promise<void>;
  reportAiMessage: (messageId: string, excerpt: string, reason: string) => void;
  createStudyGroup: (name: string, subject: string, examLevel: string) => void;
  joinStudyGroup: (groupId: string) => void;
  leaveStudyGroup: (groupId: string) => void;
  sendGroupMessage: (groupId: string, content: string) => void;
  confirmSubscriptionPlaceholder: (planCode: string) => void;
  cancelSubscription: () => void;
  markNotificationRead: (id: string) => void;
  updateNotificationPreferences: (prefs: NotificationPrefs) => void;
  createSupportTicket: (subject: string, description: string, priority: string) => void;
  replySupportTicket: (ticketId: string, body: string) => void;
}

const MindoraContext = createContext<MindoraContextValue | null>(null);

export const MindoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<MindoraState>(() => createInitialState());
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { apiBaseUrl?: string };
        if (parsed.apiBaseUrl) return parsed.apiBaseUrl;
      }
    } catch {
      // ignore
    }
    return DEFAULT_API_URL;
  });

  // Persist state whenever authenticated state changes
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_PREFS_KEY,
        JSON.stringify({ themeMode: state.themeMode, language: state.language, apiBaseUrl })
      );
      if (state.isAuthenticated) {
        const toSave: Partial<MindoraState> = {
          isAuthenticated: state.isAuthenticated,
          isOffline: state.isOffline,
          pendingOtpEmail: state.pendingOtpEmail,
          profile: state.profile,
          streakDays: state.streakDays,
          creditsBalance: state.creditsBalance,
          topicMasteries: state.topicMasteries,
          totalMinutesStudied: state.totalMinutesStudied,
          sessionsCompleted: state.sessionsCompleted,
          flashcardsReviewed: state.flashcardsReviewed,
          mockExamsCompleted: state.mockExamsCompleted,
          averageExamScore: state.averageExamScore,
          activityHeatmap: state.activityHeatmap,
          plans: state.plans,
          conversations: state.conversations,
          activeConversationId: state.activeConversationId,
          decks: state.decks,
          mockExams: state.mockExams,
          pastPapers: state.pastPapers,
          documents: state.documents,
          studyGroups: state.studyGroups,
          activeSubscription: state.activeSubscription,
          notifications: state.notifications,
          notificationPrefs: state.notificationPrefs,
          tickets: state.tickets,
        };
        localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(toSave));
      } else {
        localStorage.removeItem(STORAGE_STATE_KEY);
      }
    } catch {
      // ignore quota errors
    }
  }, [state, apiBaseUrl]);

  // Apply light/dark theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const prefersDark =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-color-scheme: dark)").matches;
      const isDark =
        state.themeMode === "dark" || (state.themeMode === "system" && prefersDark);
      root.classList.toggle("dark", isDark);
    };
    apply();
    if (state.themeMode === "system" && typeof window !== "undefined" && window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
    return undefined;
  }, [state.themeMode]);

  const clearBannerMessages = useCallback(() => {
    setState((s) => ({ ...s, errorMessage: null, infoMessage: null }));
  }, []);

  const setThemeMode = useCallback((mode: ThemeModeSetting) => {
    setState((s) => ({ ...s, themeMode: mode }));
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setState((s) => ({
      ...s,
      language: lang,
      profile: { ...s.profile, preferredLanguage: lang },
    }));
  }, []);

  const updateApiBaseUrl = useCallback((url: string) => {
    const normalized = url.endsWith("/") ? url : `${url}/`;
    setApiBaseUrl(normalized);
    setState((s) => ({
      ...s,
      infoMessage: s.language === "fr" ? "URL du serveur API mise à jour" : "API URL updated",
    }));
  }, []);

  const checkMaintenance = useCallback(async () => {
    setState((s) => ({ ...s, maintenance: { enabled: false, message: "" } }));
  }, []);

  const refreshAllFromServer = useCallback(async () => {
    setState((s) => ({ ...s, isLoading: true }));
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${apiBaseUrl}settings/maintenance`, { signal: controller.signal });
      window.clearTimeout(timer);
      if (res.ok) {
        const m = (await res.json()) as { enabled?: boolean; message?: string; eta?: string | null };
        setState((s) => ({
          ...s,
          isLoading: false,
          isOffline: false,
          maintenance: {
            enabled: Boolean(m.enabled),
            message: m.message ?? "",
            eta: m.eta ?? null,
          },
          infoMessage: s.language === "fr" ? "Données synchronisées" : "Study data synced",
        }));
        return;
      }
      throw new Error("Offline");
    } catch {
      setState((s) => ({
        ...s,
        isLoading: false,
        isOffline: true,
        infoMessage:
          s.language === "fr"
            ? "Synchronisation locale active (mode hors ligne)"
            : "Local study cache synced",
      }));
    }
  }, [apiBaseUrl]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!email.includes("@") || password.length < 4) {
      return { ok: false, error: "Enter a valid email and password." };
    }
    setState((s) => ({ ...s, isLoading: true, errorMessage: null }));
    const cleanEmail = email.trim();
    const displayName = cleanEmail.split("@")[0].replace(/[._-]+/g, " ");
    const capitalized = displayName
      .split(" ")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    setState((s) => ({
      ...s,
      isAuthenticated: true,
      isLoading: false,
      profile: {
        ...s.profile,
        id: uid("stu"),
        email: cleanEmail,
        fullName: s.profile.fullName || capitalized || "Student",
        isVerified: true,
        onboardingCompleted: true,
      },
      infoMessage: s.language === "fr" ? "Connexion réussie" : "Signed in successfully",
    }));
    return { ok: true };
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    if (fullName.trim().length < 2 || !email.includes("@") || password.length < 8) {
      return { ok: false, error: "Invalid registration details." };
    }
    const cleanEmail = email.trim();
    setState((s) => ({
      ...s,
      isAuthenticated: true,
      isLoading: false,
      pendingOtpEmail: cleanEmail,
      profile: {
        ...defaultProfile(s.language),
        id: uid("stu"),
        fullName: fullName.trim(),
        email: cleanEmail,
        isVerified: false,
        onboardingCompleted: false,
      },
    }));
    return { ok: true };
  }, []);

  const resendOtp = useCallback(async (email: string) => {
    const msg = `Verification code sent to ${email} (use any 6 digits, e.g. 123456)`;
    setState((s) => ({ ...s, infoMessage: msg }));
    return msg;
  }, []);

  const verifyOtp = useCallback(async (_email: string, code: string) => {
    if (!/^\d{6}$/.test(code.trim())) {
      return { ok: false, error: "Please enter a 6-digit numeric code." };
    }
    setState((s) => ({
      ...s,
      pendingOtpEmail: null,
      profile: { ...s.profile, isVerified: true },
      infoMessage: s.language === "fr" ? "E-mail vérifié !" : "Email verified!",
    }));
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem(STORAGE_STATE_KEY);
    setState((s) => ({
      ...createInitialState(),
      isAuthenticated: false,
      themeMode: s.themeMode,
      language: s.language,
    }));
  }, []);

  const saveEducationProfile = useCallback(async (updatedProfile: UserProfile) => {
    setState((s) => ({
      ...s,
      language: updatedProfile.preferredLanguage,
      profile: { ...updatedProfile, onboardingCompleted: true },
      infoMessage:
        updatedProfile.preferredLanguage === "fr"
          ? "Profil académique enregistré"
          : "Academic profile saved",
    }));
  }, []);

  const saveLocalAvatar = useCallback((dataUrl: string) => {
    setState((s) => ({
      ...s,
      profile: { ...s.profile, avatarLocalPath: dataUrl },
      infoMessage: s.language === "fr" ? "Photo de profil mise à jour" : "Profile avatar updated",
    }));
  }, []);

  // --- Planner & Sessions ---

  const createPlan = useCallback(
    async (params: {
      planType: string;
      title: string;
      subject: string;
      examSystem: string;
      examLevel: string;
      targetDays: number;
      dailyMinutes: number;
    }): Promise<StudyPlan> => {
      const planId = uid("plan");
      const topics =
        SeedCatalog.subjectTopics[params.subject] ??
        SeedCatalog.subjectTopics.Mathematics;
      const now = Date.now();
      const dayMs = 86_400_000;
      const sessionCount = Math.min(topics.length, Math.max(3, Math.round(params.targetDays / 7)));

      const sessions: StudySession[] = topics.slice(0, sessionCount).map((topic, idx) => ({
        id: uid("sess"),
        planId,
        title: `${topic} Focus`,
        subject: params.subject,
        topic,
        objective: `Master key concepts and past-paper problems in ${topic} (${params.examSystem} ${params.examLevel}).`,
        scheduledForMillis: now + idx * Math.max(1, Math.floor(params.targetDays / sessionCount)) * dayMs,
        durationMinutes: params.dailyMinutes,
        status: "scheduled",
      }));

      const newPlan: StudyPlan = {
        id: planId,
        planType: params.planType,
        title: params.title.trim() || `${params.subject} Study Plan`,
        subject: params.subject,
        examSystem: params.examSystem,
        examLevel: params.examLevel,
        targetDateMillis: now + params.targetDays * dayMs,
        dailyMinutes: params.dailyMinutes,
        isActive: true,
        sessions,
      };

      setState((s) => ({
        ...s,
        plans: [newPlan, ...s.plans],
        infoMessage: s.language === "fr" ? "Programme d'étude généré" : "Study roadmap generated",
      }));
      return newPlan;
    },
    []
  );

  const startSession = useCallback((sessionId: string) => {
    setState((s) => ({
      ...s,
      plans: s.plans.map((p) => ({
        ...p,
        sessions: p.sessions.map((sess) =>
          sess.id === sessionId && sess.status === "scheduled"
            ? { ...sess, status: "in_progress" }
            : sess
        ),
      })),
    }));
  }, []);

  const completeSession = useCallback((sessionId: string) => {
    setState((s) => {
      let mins = 30;
      const plans = s.plans.map((p) => ({
        ...p,
        sessions: p.sessions.map((sess) => {
          if (sess.id === sessionId) {
            mins = sess.durationMinutes;
            return { ...sess, status: "completed" };
          }
          return sess;
        }),
      }));
      const todayIso = new Date().toISOString().slice(0, 10);
      const heatmap = s.activityHeatmap.map((d) =>
        d.date === todayIso
          ? {
              ...d,
              minutes: d.minutes + mins,
              sessions: d.sessions + 1,
              activityLevel: Math.min(4, Math.max(1, d.activityLevel + 1)),
            }
          : d
      );
      return {
        ...s,
        plans,
        activityHeatmap: heatmap,
        sessionsCompleted: s.sessionsCompleted + 1,
        totalMinutesStudied: s.totalMinutesStudied + mins,
        streakDays: Math.max(1, s.streakDays),
        infoMessage: s.language === "fr" ? "Session marquée terminée (+25 XP)" : "Session completed (+25 XP)",
      };
    });
  }, []);

  // --- Flashcards (SM-2) ---

  const createDeck = useCallback((title: string, subject: string, description: string) => {
    const newDeck: Deck = {
      id: uid("deck"),
      title: title.trim(),
      subject: subject.trim() || "General",
      description: description.trim(),
      cards: [],
    };
    setState((s) => ({
      ...s,
      decks: [newDeck, ...s.decks],
      infoMessage: s.language === "fr" ? "Deck créé" : "Deck created",
    }));
  }, []);

  const addFlashcard = useCallback((deckId: string, front: string, back: string) => {
    const card: Flashcard = {
      id: uid("card"),
      deckId,
      front: front.trim(),
      back: back.trim(),
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      nextReviewAtMillis: Date.now() - 1000,
    };
    setState((s) => ({
      ...s,
      decks: s.decks.map((d) => (d.id === deckId ? { ...d, cards: [...d.cards, card] } : d)),
    }));
  }, []);

  const generateFlashcardsForDeck = useCallback(async (deckId: string, topic: string) => {
    const topics = SeedCatalog.subjectTopics[topic] ?? [topic, `${topic} Principles`, `${topic} Applications`];
    const generated: Array<{ front: string; back: string }> = [
      {
        front: `Core theorem in ${topics[0] ?? topic}?`,
        back: `Identify key assumptions, apply the fundamental formula for ${topics[0] ?? topic}, and verify boundary conditions.`,
      },
      {
        front: `Common exam pitfall in ${topics[1] ?? topic}?`,
        back: `Always check units, domain restrictions, and signs when solving ${topics[1] ?? topic} problems.`,
      },
      {
        front: `Quick recall checklist for ${topic}:`,
        back: `1. State definitions clearly\n2. Show intermediate steps\n3. Verify final numerical magnitude.`,
      },
    ];
    setState((s) => ({
      ...s,
      decks: s.decks.map((d) =>
        d.id === deckId
          ? {
              ...d,
              cards: [
                ...d.cards,
                ...generated.map((g) => ({
                  id: uid("card"),
                  deckId,
                  front: g.front,
                  back: g.back,
                  easeFactor: 2.5,
                  intervalDays: 0,
                  repetitions: 0,
                  nextReviewAtMillis: Date.now() - 1000,
                })),
              ],
            }
          : d
      ),
      infoMessage: `3 flashcards added to ${topic}`,
    }));
  }, []);

  const reviewFlashcard = useCallback((deckId: string, cardId: string, quality: number) => {
    setState((s) => ({
      ...s,
      flashcardsReviewed: s.flashcardsReviewed + 1,
      decks: s.decks.map((d) =>
        d.id !== deckId
          ? d
          : {
              ...d,
              cards: d.cards.map((c) => (c.id === cardId ? updateCardSm2(c, quality) : c)),
            }
      ),
    }));
  }, []);

  // --- Mock Exams ---

  const createMockExam = useCallback(
    async (params: {
      title: string;
      subject: string;
      academicLevel: string;
      difficulty: string;
      questionCount: number;
      durationMinutes: number;
    }): Promise<MockExam> => {
      const bank = QUESTION_BANK[params.subject] ?? QUESTION_BANK.Mathematics;
      const topics = SeedCatalog.subjectTopics[params.subject] ?? SeedCatalog.subjectTopics.Mathematics;
      const questions: MockQuestion[] = [];

      for (let i = 0; i < params.questionCount; i++) {
        const seedQ = bank[i];
        if (seedQ) {
          questions.push({
            id: uid("q"),
            position: i + 1,
            topic: seedQ.topic,
            questionType: seedQ.questionType,
            prompt: seedQ.prompt,
            options: seedQ.options,
            correctAnswer: seedQ.correctAnswer,
            explanation: seedQ.explanation,
            points: 1,
          });
        } else {
          const topic = topics[i % topics.length];
          questions.push({
            id: uid("q"),
            position: i + 1,
            topic,
            questionType: "mcq",
            prompt: `[${params.academicLevel.replace("_", " ")}] Which strategy best applies when solving a ${params.difficulty} ${params.subject} problem on ${topic}?`,
            options: [
              { label: "A", text: `Apply core theorems of ${topic} and verify boundary values` },
              { label: "B", text: "Substitute arbitrary constants without checking constraints" },
              { label: "C", text: "Skip dimensional and sign verification" },
              { label: "D", text: "Assume linearity for all equations" },
            ],
            correctAnswer: "A",
            explanation: `In ${params.subject} (${topic}), rigorous application of foundational theorems and constraint checking guarantees valid solutions.`,
            points: 1,
          });
        }
      }

      const exam: MockExam = {
        id: uid("exam"),
        title: params.title.trim() || `${params.subject} Practice Exam`,
        subject: params.subject,
        academicLevel: params.academicLevel,
        difficulty: params.difficulty,
        durationMinutes: params.durationMinutes,
        status: "ready",
        serverQuestionCount: questions.length,
        questions,
        answers: {},
        answerResults: [],
        topicBreakdown: {},
        createdAtMillis: Date.now(),
      };

      setState((s) => ({
        ...s,
        mockExams: [exam, ...s.mockExams],
      }));
      return exam;
    },
    []
  );

  const startMockExam = useCallback((examId: string) => {
    setState((s) => ({
      ...s,
      mockExams: s.mockExams.map((e) => (e.id === examId && e.status === "ready" ? { ...e, status: "in_progress" } : e)),
    }));
  }, []);

  const saveExamAnswer = useCallback((examId: string, questionId: string, answer: string) => {
    setState((s) => ({
      ...s,
      mockExams: s.mockExams.map((e) =>
        e.id === examId ? { ...e, answers: { ...e.answers, [questionId]: answer } } : e
      ),
    }));
  }, []);

  const submitMockExam = useCallback(async (examId: string) => {
    setState((s) => {
      const target = s.mockExams.find((e) => e.id === examId);
      if (!target) return s;

      let correctCount = 0;
      let wrongCount = 0;
      let skippedCount = 0;
      const breakdown: Record<string, TopicStat> = {};

      const answerResults: AnswerResult[] = target.questions.map((q) => {
        const userAnswer = target.answers[q.id]?.trim() || null;
        const correctAnswer = q.correctAnswer || "A";
        const isCorrect = Boolean(userAnswer && userAnswer.toLowerCase() === correctAnswer.toLowerCase());
        if (!userAnswer) skippedCount++;
        else if (isCorrect) correctCount++;
        else wrongCount++;

        const prev = breakdown[q.topic] ?? { total: 0, correct: 0 };
        breakdown[q.topic] = {
          total: prev.total + 1,
          correct: prev.correct + (isCorrect ? 1 : 0),
        };

        return {
          questionId: q.id,
          userAnswer,
          isCorrect,
          correctAnswer,
          explanation: q.explanation ?? "Reviewed and graded.",
        };
      });

      const score =
        target.questions.length > 0 ? Math.round((correctCount / target.questions.length) * 100) : 0;

      const feedbackSummary =
        score >= 80
          ? "Excellent mastery across tested topics. Keep reinforcing speed under exam timing."
          : score >= 60
          ? "Solid foundation! Review the missed explanations below to push above 80%."
          : "Focus on the highlighted weak topics in your study planner and retry a targeted mock exam.";

      const updatedExam: MockExam = {
        ...target,
        status: "graded",
        score,
        correctCount,
        wrongCount,
        skippedCount,
        feedbackSummary,
        answerResults,
        topicBreakdown: breakdown,
      };

      const nextExams = s.mockExams.map((e) => (e.id === examId ? updatedExam : e));
      const graded = nextExams.filter((e) => e.status === "graded" && e.score != null);
      const avgScore =
        graded.length > 0
          ? graded.reduce((sum, e) => sum + (e.score ?? 0), 0) / graded.length
          : s.averageExamScore;

      return {
        ...s,
        mockExams: nextExams,
        mockExamsCompleted: graded.length,
        averageExamScore: avgScore,
      };
    });
  }, []);

  // --- Past Papers & Documents ---

  const downloadPaperPdf = useCallback(async (paper: PastPaper): Promise<PastPaper> => {
    const updated: PastPaper = {
      ...paper,
      localFilePath: `cached://${paper.fileName}`,
      downloadCount: paper.localFilePath ? paper.downloadCount : paper.downloadCount + 1,
    };
    setState((s) => ({
      ...s,
      pastPapers: s.pastPapers.map((p) => (p.id === paper.id ? updated : p)),
      creditsBalance: !paper.localFilePath && s.creditsBalance > 0 ? s.creditsBalance - 1 : s.creditsBalance,
    }));
    return updated;
  }, []);

  const uploadDocument = useCallback(
    async (params: {
      title: string;
      subject: string;
      examSystem: string;
      examLevel: string;
      description: string;
      contentText: string;
      fileName: string;
    }): Promise<ContributedDocument> => {
      const doc: ContributedDocument = {
        id: uid("doc"),
        title: params.title.trim(),
        subject: params.subject,
        examSystem: params.examSystem,
        examLevel: params.examLevel,
        description: params.description.trim() || params.title.trim(),
        contentText: params.contentText.trim(),
        fileName: params.fileName || "notes.txt",
        status: "approved",
        creditsAwarded: 5,
        createdAtMillis: Date.now(),
      };
      setState((s) => ({
        ...s,
        documents: [doc, ...s.documents],
        creditsBalance: s.creditsBalance + 5,
        infoMessage:
          s.language === "fr"
            ? "Document indexé pour le Tuteur IA (+5 crédits)"
            : "Document indexed for AI Tutor (+5 credits)",
      }));
      return doc;
    },
    []
  );

  // --- AI Tutor ---

  const startNewConversation = useCallback(() => {
    setState((s) => ({ ...s, activeConversationId: null }));
  }, []);

  const selectConversation = useCallback((id: string) => {
    setState((s) => ({ ...s, activeConversationId: id }));
  }, []);

  const deleteConversation = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      conversations: s.conversations.filter((c) => c.id !== id),
      activeConversationId: s.activeConversationId === id ? null : s.activeConversationId,
      infoMessage: s.language === "fr" ? "Conversation supprimée" : "Conversation deleted",
    }));
  }, []);

  const streamReplyToConversation = useCallback(
    async (
      convId: string,
      assistantMsgId: string,
      fullContent: string,
      toolsUsed: ChatMessage["toolsUsed"]
    ) => {
      const chunks = fullContent.split(/(\s+)/);
      let accumulated = "";
      for (let i = 0; i < chunks.length; i += 4) {
        accumulated += chunks.slice(i, i + 4).join("");
        const snapshotText = accumulated;
        setState((s) => ({
          ...s,
          conversations: s.conversations.map((c) =>
            c.id !== convId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: snapshotText } : m
                  ),
                }
          ),
        }));
        await new Promise((r) => setTimeout(r, 24));
      }
      setState((s) => ({
        ...s,
        aiSending: false,
        conversations: s.conversations.map((c) =>
          c.id !== convId
            ? c
            : {
                ...c,
                updatedAtMillis: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: fullContent, toolsUsed } : m
                ),
              }
        ),
      }));
    },
    []
  );

  const sendAiMessage = useCallback(
    async (prompt: string, attachmentLabel?: string | null) => {
      const clean = prompt.trim();
      if (!clean && !attachmentLabel) return;

      const userMsg: ChatMessage = {
        id: uid("msg"),
        role: "user",
        content: clean || `Explain this exercise: ${attachmentLabel}`,
        attachmentLabel: attachmentLabel ?? null,
        toolsUsed: [],
        createdAtMillis: Date.now(),
      };
      const assistantMsgId = uid("msg");
      const assistantPlaceholder: ChatMessage = {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        toolsUsed: [],
        createdAtMillis: Date.now(),
      };

      const targetConvId = state.activeConversationId ?? uid("conv");
      const snapshotState = state;

      setState((s) => {
        const exists = s.conversations.some((c) => c.id === targetConvId);
        const updatedConvs: Conversation[] = exists
          ? s.conversations.map((c) =>
              c.id === targetConvId
                ? { ...c, messages: [...c.messages, userMsg, assistantPlaceholder], updatedAtMillis: Date.now() }
                : c
            )
          : [
              {
                id: targetConvId,
                title: (clean || attachmentLabel || "Study chat").slice(0, 42),
                subject: s.profile.subjects[0] ?? null,
                messages: [userMsg, assistantPlaceholder],
                updatedAtMillis: Date.now(),
              },
              ...s.conversations,
            ];
        return {
          ...s,
          conversations: updatedConvs,
          activeConversationId: targetConvId,
          aiSending: true,
        };
      });

      const reply = generateLocalTutorReply({
        prompt: clean,
        language: snapshotState.language,
        profile: snapshotState.profile,
        documents: snapshotState.documents,
        attachmentName: attachmentLabel,
      });

      await streamReplyToConversation(targetConvId, assistantMsgId, reply.content, reply.toolsUsed);
    },
    [state, streamReplyToConversation]
  );

  const sendAiVisionMessage = useCallback(
    async (prompt: string, previewUrl: string, fileName: string) => {
      const effective = prompt.trim() || "Analyze this exercise photo";
      const userMsg: ChatMessage = {
        id: uid("msg"),
        role: "user",
        content: effective,
        attachmentLabel: fileName,
        attachmentPreviewUrl: previewUrl,
        toolsUsed: [],
        createdAtMillis: Date.now(),
      };
      const assistantMsgId = uid("msg");
      const assistantPlaceholder: ChatMessage = {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        toolsUsed: [],
        createdAtMillis: Date.now(),
      };
      const targetConvId = state.activeConversationId ?? uid("conv");
      const snapshotState = state;

      setState((s) => {
        const exists = s.conversations.some((c) => c.id === targetConvId);
        const updatedConvs: Conversation[] = exists
          ? s.conversations.map((c) =>
              c.id === targetConvId
                ? { ...c, messages: [...c.messages, userMsg, assistantPlaceholder], updatedAtMillis: Date.now() }
                : c
            )
          : [
              {
                id: targetConvId,
                title: `Photo: ${fileName}`.slice(0, 42),
                subject: s.profile.subjects[0] ?? null,
                messages: [userMsg, assistantPlaceholder],
                updatedAtMillis: Date.now(),
              },
              ...s.conversations,
            ];
        return {
          ...s,
          conversations: updatedConvs,
          activeConversationId: targetConvId,
          aiSending: true,
        };
      });

      const reply = generateLocalTutorReply({
        prompt: effective,
        language: snapshotState.language,
        profile: snapshotState.profile,
        documents: snapshotState.documents,
        attachmentName: fileName,
      });
      await streamReplyToConversation(targetConvId, assistantMsgId, reply.content, reply.toolsUsed);
    },
    [state, streamReplyToConversation]
  );

  const sendAiVoiceTranscript = useCallback(
    async (transcript: string) => {
      await sendAiMessage(transcript, "Voice");
    },
    [sendAiMessage]
  );

  const reportAiMessage = useCallback((messageId: string, excerpt: string, reason: string) => {
    const ticket: SupportTicket = {
      id: uid("tkt"),
      subject: `AI Tutor Report (${messageId})`,
      description: `Reason: ${reason.trim()}\nExcerpt: ${excerpt.slice(0, 280)}`,
      status: "open",
      priority: "medium",
      createdAt: new Date().toISOString(),
      messages: [],
    };
    setState((s) => ({
      ...s,
      tickets: [ticket, ...s.tickets],
      infoMessage:
        s.language === "fr" ? "Signalement envoyé au support" : "Report submitted to support",
    }));
  }, []);

  // --- Study Groups ---

  const createStudyGroup = useCallback((name: string, subject: string, examLevel: string) => {
    const group: StudyGroup = {
      id: uid("grp"),
      name: name.trim(),
      subject: subject.trim() || "General",
      examLevel: examLevel.trim() || "GCE A-Level",
      memberCount: 1,
      isMember: true,
      messages: [],
    };
    setState((s) => ({
      ...s,
      studyGroups: [group, ...s.studyGroups],
    }));
  }, []);

  const joinStudyGroup = useCallback((groupId: string) => {
    setState((s) => ({
      ...s,
      studyGroups: s.studyGroups.map((g) =>
        g.id === groupId && !g.isMember
          ? { ...g, isMember: true, memberCount: g.memberCount + 1 }
          : g
      ),
    }));
  }, []);

  const leaveStudyGroup = useCallback((groupId: string) => {
    setState((s) => ({
      ...s,
      studyGroups: s.studyGroups.map((g) =>
        g.id === groupId && g.isMember
          ? { ...g, isMember: false, memberCount: Math.max(0, g.memberCount - 1) }
          : g
      ),
      infoMessage: s.language === "fr" ? "Tu as quitté le groupe" : "Left study group",
    }));
  }, []);

  const sendGroupMessage = useCallback((groupId: string, content: string) => {
    const clean = content.trim();
    if (!clean) return;
    setState((s) => ({
      ...s,
      studyGroups: s.studyGroups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              isMember: true,
              messages: [
                ...g.messages,
                {
                  id: uid("gm"),
                  senderName: s.profile.fullName || "You",
                  content: clean,
                  isMe: true,
                  sentAtMillis: Date.now(),
                },
              ],
            }
          : g
      ),
    }));
  }, []);

  // --- Subscriptions (TODO placeholder for payment gateway integration) ---

  const confirmSubscriptionPlaceholder = useCallback((planCode: string) => {
    setState((s) => {
      const plan = s.plansCatalog.find((p) => p.code === planCode);
      if (!plan) return s;
      const periodEnd = new Date(Date.now() + 30 * 86_400_000).toISOString();
      const sub: ActiveSubscription = {
        id: uid("sub"),
        status: "active",
        planName: plan.name,
        tier: plan.tier,
        periodEnd,
      };
      return {
        ...s,
        activeSubscription: sub,
        infoMessage:
          s.language === "fr"
            ? `${plan.name} activé (aperçu facturation)`
            : `${plan.name} activated (billing placeholder)`,
      };
    });
  }, []);

  const cancelSubscription = useCallback(() => {
    setState((s) => ({
      ...s,
      activeSubscription: null,
      infoMessage: s.language === "fr" ? "Abonnement annulé" : "Subscription cancelled",
    }));
  }, []);

  // --- Notifications & Support ---

  const markNotificationRead = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  }, []);

  const updateNotificationPreferences = useCallback((prefs: NotificationPrefs) => {
    setState((s) => ({ ...s, notificationPrefs: prefs }));
  }, []);

  const createSupportTicket = useCallback((subject: string, description: string, priority: string) => {
    const ticket: SupportTicket = {
      id: uid("tkt"),
      subject: subject.trim(),
      description: description.trim(),
      status: "open",
      priority,
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: uid("tm"),
          authorEmail: "support@mindora.dev",
          body: "Thanks for reaching out! Our academic support team has received your request.",
          isAdmin: true,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    setState((s) => ({
      ...s,
      tickets: [ticket, ...s.tickets],
      infoMessage: s.language === "fr" ? "Ticket de support créé" : "Support ticket created",
    }));
  }, []);

  const replySupportTicket = useCallback((ticketId: string, body: string) => {
    const clean = body.trim();
    if (!clean) return;
    setState((s) => ({
      ...s,
      tickets: s.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              messages: [
                ...t.messages,
                {
                  id: uid("tm"),
                  authorEmail: s.profile.email,
                  body: clean,
                  isAdmin: false,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : t
      ),
    }));
  }, []);

  const dashboard = useMemo(() => buildDashboardFromState(state), [state]);

  const recommendation = useMemo<ProgressRecommendation>(() => {
    if (state.progressRecommendation) return state.progressRecommendation;
    const weak = dashboard.weakTopics[0];
    if (weak) {
      return {
        actionType: "mock_exam",
        subject: weak.subject,
        topic: weak.topic,
        title:
          state.language === "fr"
            ? `Examen ciblé : ${weak.topic}`
            : `Targeted practice: ${weak.topic}`,
        reason:
          state.language === "fr"
            ? `Renforce ce chapitre (${Math.round(weak.mastery * 100)}% de maîtrise).`
            : `Boost mastery from ${Math.round(weak.mastery * 100)}% with timed questions.`,
        estimatedMinutes: 15,
        deepLink: "/mock-exams",
      };
    }
    return {
      actionType: "flashcards",
      subject: state.profile.subjects[0] || "Mathematics",
      topic: "Spaced Repetition",
      title: state.language === "fr" ? "Réviser tes flashcards SM-2" : "Review SM-2 flashcards",
      reason:
        state.language === "fr"
          ? "Maintiens ta rétention avant le jour de l'examen."
          : "Keep long-term retention sharp before exam day.",
      estimatedMinutes: 10,
      deepLink: "/flashcards",
    };
  }, [dashboard.weakTopics, state.language, state.profile.subjects, state.progressRecommendation]);

  const value: MindoraContextValue = {
    state,
    apiBaseUrl,
    dashboard,
    recommendation,
    clearBannerMessages,
    setThemeMode,
    setLanguage,
    updateApiBaseUrl,
    refreshAllFromServer,
    checkMaintenance,
    signIn,
    register,
    resendOtp,
    verifyOtp,
    signOut,
    saveEducationProfile,
    saveLocalAvatar,
    createPlan,
    startSession,
    completeSession,
    createDeck,
    addFlashcard,
    generateFlashcardsForDeck,
    reviewFlashcard,
    createMockExam,
    startMockExam,
    saveExamAnswer,
    submitMockExam,
    downloadPaperPdf,
    uploadDocument,
    startNewConversation,
    selectConversation,
    deleteConversation,
    sendAiMessage,
    sendAiVisionMessage,
    sendAiVoiceTranscript,
    reportAiMessage,
    createStudyGroup,
    joinStudyGroup,
    leaveStudyGroup,
    sendGroupMessage,
    confirmSubscriptionPlaceholder,
    cancelSubscription,
    markNotificationRead,
    updateNotificationPreferences,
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
