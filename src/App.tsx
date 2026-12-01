import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, Calendar, Home, Sparkles, User, WifiOff } from "lucide-react";
import {
  ConfettiBurstOverlay,
  MindoraBrandLogo,
  MindoraToastBanner,
} from "./components/MindoraComponents";
import { useStrings } from "./i18n/strings";
import {
  type AppRoute,
  type TopLevelTab,
  getActiveTab,
  hashToRoute,
  routeToHash,
} from "./navigation/routes";
import {
  NotificationsScreen,
  SubscriptionsScreen,
  SupportTicketDetailScreen,
  SupportTicketsScreen,
} from "./screens/AccountFeatureScreens";
import { AiTutorScreen } from "./screens/AiTutorScreen";
import {
  LoginScreen,
  MaintenanceScreen,
  OnboardingWizardScreen,
  RegisterScreen,
  VerifyOtpScreen,
  WelcomeScreen,
} from "./screens/AuthAndOnboardingScreens";
import { FlashcardReviewScreen, FlashcardsScreen } from "./screens/FlashcardsScreens";
import { HomeScreen, StudySessionFocusScreen } from "./screens/HomeScreen";
import {
  ContributeDocumentScreen,
  DocumentsScreen,
  LearnHubScreen,
  PastPapersScreen,
} from "./screens/LearnAndPapersScreens";
import {
  CreateMockExamScreen,
  MockExamResultsScreen,
  MockExamsListScreen,
  TakeMockExamScreen,
} from "./screens/MockExamScreens";
import { CreatePlanScreen, PlanDetailScreen, PlannerScreen } from "./screens/PlannerScreens";
import {
  ProfileScreen,
  SettingsScreen,
  StudyGroupChatScreen,
  StudyGroupsScreen,
} from "./screens/ProfileAndSettingsScreens";
import { ProgressAnalyticsScreen } from "./screens/ProgressAnalyticsScreen";
import { MindoraProvider, useMindora } from "./state/MindoraContext";

const MindoraShell: React.FC = () => {
  const { state, clearBannerMessages } = useMindora();
  const s = useStrings(state.language);
  const [confettiCount, setConfettiCount] = useState(0);

  const initialRoute = (): AppRoute => {
    const fromHash = typeof window !== "undefined" ? hashToRoute(window.location.hash) : null;
    if (state.maintenance.enabled) return { name: "maintenance" };
    if (!state.isAuthenticated) {
      if (fromHash && (fromHash.name === "welcome" || fromHash.name === "login" || fromHash.name === "register")) {
        return fromHash;
      }
      return { name: "welcome" };
    }
    if (!state.profile.onboardingCompleted) return { name: "onboarding" };
    if (fromHash && fromHash.name !== "welcome" && fromHash.name !== "login" && fromHash.name !== "register") {
      return fromHash;
    }
    return { name: "home" };
  };

  const [history, setHistory] = useState<AppRoute[]>(() => [initialRoute()]);
  const current = history[history.length - 1];

  const navigate = useCallback((next: AppRoute) => {
    setHistory((prev) => {
      const top = prev[prev.length - 1];
      if (routeToHash(top) === routeToHash(next)) return prev;
      return [...prev, next];
    });
    if (typeof window !== "undefined") {
      window.location.hash = routeToHash(next);
    }
  }, []);

  const goBack = useCallback(() => {
    setHistory((prev) => {
      if (prev.length > 1) {
        const nextList = prev.slice(0, -1);
        const top = nextList[nextList.length - 1];
        if (typeof window !== "undefined") window.location.hash = routeToHash(top);
        return nextList;
      }
      return [{ name: state.isAuthenticated ? "home" : "welcome" }];
    });
  }, [state.isAuthenticated]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = hashToRoute(window.location.hash);
      if (parsed) {
        setHistory((prev) => {
          const top = prev[prev.length - 1];
          if (routeToHash(top) === routeToHash(parsed)) return prev;
          return [...prev, parsed];
        });
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Auth / maintenance route enforcement
  useEffect(() => {
    if (state.maintenance.enabled && current.name !== "maintenance") {
      navigate({ name: "maintenance" });
    }
  }, [state.maintenance.enabled, current.name, navigate]);

  const activeTab = getActiveTab(current);
  const unreadAlerts = state.notifications.filter((n) => !n.isRead).length;
  const triggerCelebration = () => setConfettiCount((c) => c + 1);

  const navItems: Array<{ tab: TopLevelTab; label: string; route: AppRoute; icon: React.ReactNode; badge?: number }> = [
    { tab: "home", label: s.tabHome, route: { name: "home" }, icon: <Home className="w-5 h-5" /> },
    { tab: "ai", label: s.tabAiTutor, route: { name: "ai" }, icon: <Sparkles className="w-5 h-5" /> },
    { tab: "planner", label: s.tabPlanner, route: { name: "planner" }, icon: <Calendar className="w-5 h-5" /> },
    { tab: "learn", label: s.tabLearn, route: { name: "learn" }, icon: <BookOpen className="w-5 h-5" /> },
    {
      tab: "profile",
      label: s.tabProfile,
      route: { name: "profile" },
      icon: <User className="w-5 h-5" />,
      badge: unreadAlerts > 0 ? unreadAlerts : undefined,
    },
  ];

  const renderScreen = () => {
    switch (current.name) {
      case "maintenance":
        return <MaintenanceScreen />;
      case "welcome":
        return <WelcomeScreen onNavigate={navigate} />;
      case "login":
        return <LoginScreen onNavigate={navigate} />;
      case "register":
        return <RegisterScreen onNavigate={navigate} />;
      case "verify-otp":
        return <VerifyOtpScreen emailProp={current.email} onNavigate={navigate} />;
      case "onboarding":
        return <OnboardingWizardScreen onNavigate={navigate} onCelebrate={triggerCelebration} />;
      case "home":
        return <HomeScreen onNavigate={navigate} />;
      case "session":
        return (
          <StudySessionFocusScreen
            sessionId={current.sessionId}
            onNavigate={navigate}
            onBack={goBack}
            onCelebrate={triggerCelebration}
          />
        );
      case "ai":
        return <AiTutorScreen />;
      case "planner":
        return <PlannerScreen onNavigate={navigate} />;
      case "planner-create":
        return <CreatePlanScreen onNavigate={navigate} onBack={goBack} />;
      case "planner-detail":
        return <PlanDetailScreen planId={current.planId} onNavigate={navigate} onBack={goBack} />;
      case "learn":
        return <LearnHubScreen onNavigate={navigate} />;
      case "past-papers":
        return <PastPapersScreen onBack={goBack} />;
      case "documents":
        return <DocumentsScreen onNavigate={navigate} onBack={goBack} />;
      case "documents-contribute":
        return <ContributeDocumentScreen onBack={goBack} />;
      case "flashcards":
        return <FlashcardsScreen onNavigate={navigate} onBack={goBack} />;
      case "flashcards-review":
        return (
          <FlashcardReviewScreen
            deckId={current.deckId}
            onBack={goBack}
            onCelebrate={triggerCelebration}
          />
        );
      case "mock-exams":
        return <MockExamsListScreen onNavigate={navigate} onBack={goBack} />;
      case "mock-exams-create":
        return <CreateMockExamScreen onNavigate={navigate} onBack={goBack} />;
      case "mock-exams-take":
        return (
          <TakeMockExamScreen
            examId={current.examId}
            onNavigate={navigate}
            onBack={goBack}
            onCelebrate={triggerCelebration}
          />
        );
      case "mock-exams-results":
        return <MockExamResultsScreen examId={current.examId} onNavigate={navigate} onBack={goBack} />;
      case "progress":
        return <ProgressAnalyticsScreen onNavigate={navigate} onBack={goBack} />;
      case "groups":
        return <StudyGroupsScreen onNavigate={navigate} onBack={goBack} />;
      case "groups-chat":
        return <StudyGroupChatScreen groupId={current.groupId} onBack={goBack} />;
      case "subscriptions":
        return <SubscriptionsScreen onBack={goBack} />;
      case "notifications":
        return <NotificationsScreen onBack={goBack} />;
      case "support":
        return <SupportTicketsScreen onNavigate={navigate} onBack={goBack} />;
      case "support-detail":
        return <SupportTicketDetailScreen ticketId={current.ticketId} onBack={goBack} />;
      case "settings":
        return <SettingsScreen onBack={goBack} />;
      case "profile":
        return <ProfileScreen onNavigate={navigate} />;
    }
  };

  const showChrome = Boolean(activeTab && state.isAuthenticated);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar Navigation */}
      {showChrome && (
        <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen p-4 justify-between">
          <div className="space-y-6">
            <div className="px-2 pt-1">
              <MindoraBrandLogo size={32} withWordmark />
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = activeTab === item.tab;
                return (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-semibold transition ${
                      active
                        ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </div>
                    {item.badge != null && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {state.profile.fullName || state.profile.email}
            </div>
            <div className="text-slate-500 dark:text-slate-400 truncate">
              {state.profile.educationSystem} · {state.profile.level}
            </div>
          </div>
        </aside>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col pb-16 md:pb-0">
        {state.isOffline && showChrome && (
          <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-900 px-4 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-200 flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            <span>{s.offlineBanner}</span>
          </div>
        )}
        <div className="flex-1">{renderScreen()}</div>
      </div>

      {/* Mobile Bottom Tab Bar */}
      {showChrome && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md h-16 px-2 flex items-center justify-around">
          {navItems.map((item) => {
            const active = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => navigate(item.route)}
                className={`relative flex flex-col items-center justify-center gap-1 px-3 py-1 rounded-xl text-[11px] font-semibold transition ${
                  active
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge != null && (
                    <span className="absolute -top-1 -right-2 px-1 min-w-[16px] h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <ConfettiBurstOverlay trigger={confettiCount} />
      <MindoraToastBanner
        message={state.errorMessage || state.infoMessage}
        isError={Boolean(state.errorMessage)}
        onDismiss={clearBannerMessages}
      />
    </div>
  );
};

export function App() {
  return (
    <MindoraProvider>
      <MindoraShell />
    </MindoraProvider>
  );
}

export default App;
