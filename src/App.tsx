import React, { Suspense, lazy, useEffect } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { MindoraProvider, useMindora } from "./store/MindoraContext";
import {
  ErrorRetryCard,
  ToastContainer,
} from "./components/MindoraComponents";
import { DashboardSkeleton } from "./components/Skeletons";
import { LayoutShell } from "./components/LayoutShell";
import { AiConsentModal } from "./components/AiConsentModal";
import {
  LoginScreen,
  MaintenanceScreen,
  OnboardingWizardScreen,
  RegisterScreen,
  VerifyOtpScreen,
  WelcomeScreen,
} from "./screens/AuthAndOnboarding";
import { isCapacitorNative, isStudentWebAppEnabled } from "./utils/apiBase";
import { safeHideSplashScreen } from "./utils/capacitorSafe";
import { recordDiagnosticBreadcrumb } from "./utils/sentry";

const PublicHomeView = lazy(() =>
  import("./site/PublicHomeView").then((m) => ({ default: m.PublicHomeView }))
);
const FeaturesPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.FeaturesPage }))
);
const PricingPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.PricingPage }))
);
const PublicHelpPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.PublicHelpPage }))
);
const DownloadPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.DownloadPage }))
);
const HowItWorksPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.HowItWorksPage }))
);
const ReviewsPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.ReviewsPage }))
);
const NewsListPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.NewsListPage }))
);
const NewsDetailPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.NewsDetailPage }))
);
const PublicAboutPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.PublicAboutPage }))
);
const ContactPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.ContactPage }))
);
const LegalPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.LegalPage }))
);
const NotFoundPage = lazy(() =>
  import("./site/PublicPages").then((m) => ({ default: m.NotFoundPage }))
);
import { HomeView } from "./screens/HomeView";
import { GlobalSearchView } from "./screens/GlobalSearchView";
import { StudySessionFocusView } from "./screens/StudySessionFocusView";
import { AiTutorView, SharedChatView } from "./screens/AiTutorView";
import { ExpressRevisionView } from "./screens/ExpressRevisionView";
import {
  PlannerCreateView,
  PlannerDetailView,
  PlannerListView,
} from "./screens/PlannerViews";
import {
  ContributeDocumentView,
  ContributionDetailView,
  DocumentsView,
  LearnHubView,
  PastPapersView,
  QuizGeneratorView,
} from "./screens/LearnAndPapersViews";
import { FlashcardReviewView, FlashcardsListView } from "./screens/FlashcardsViews";
import {
  CreateMockExamView,
  MockExamResultsView,
  MockExamsListView,
  TakeMockExamView,
} from "./screens/MockExamViews";
import { MistakeNotebookView } from "./screens/MistakeNotebookView";
import {
  NotificationsView,
  SubscriptionsView,
  SupportView,
  TicketDetailView,
} from "./screens/AccountFeatureViews";
import {
  AdminStudyGroupsView,
  GroupChatView,
  GroupDetailInfoView,
  StudyGroupsView,
} from "./screens/StudyGroupsViews";
import { DmChatView, MessagesHubView } from "./screens/MessagesViews";
import { CommunityFeedView } from "./screens/CommunityFeedView";
import { AdminCommunityView } from "./screens/AdminCommunityView";
import {
  AchievementsView,
  BattleArenaView,
  BattlesListView,
  LeaderboardView,
} from "./screens/GamificationViews";
import {
  AboutView,
  EditProfileView,
  FeedbackView,
  ProfileView,
  ProgressAnalyticsView,
  PublicProfileView,
  SettingsView,
} from "./screens/ProfileAndSettingsViews";
import {
  AdminAboutView,
  AdminContributionDetailView,
  AdminContributionsView,
  AdminDashboardView,
  AdminFaqView,
  AdminFeedbackView,
  AdminSupportContactsView,
} from "./screens/AdminPhaseRViews";
import {
  AdminActivityView,
  AdminGroupsControlView,
  AdminMessagesModerationView,
  AdminMetricsView,
  AdminReportsView,
  AdminUserDetailView,
  AdminUsersListView,
} from "./screens/AdminControlViews";
import {
  AdminAnalyticsEventsView,
  AdminAnalyticsView,
} from "./screens/AdminAnalyticsViews";
import {
  AdminOfficialContentView,
  AdminOperationsView,
  AdminSubscriptionsView,
} from "./screens/AdminContentAndBillingViews";
import { AdminAuditLogsView, AdminRolesView } from "./screens/AdminAuditViews";
import { AdminReviewsView } from "./screens/AdminReviewsView";
import { AdminShowcaseView, type ShowcaseTab } from "./screens/AdminShowcaseViews";
import { AdminAssistantView } from "./screens/AdminAssistantView";
import { AppLanguage } from "./types/mindora";

const PublicPageFallback: React.FC = () => (
  <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0A0E1A]">
    <div className="mx-auto max-w-5xl px-4 py-12">
      <DashboardSkeleton />
    </div>
  </div>
);

const RedirectToRoute: React.FC<{ to: string }> = ({ to }) => {
  const { navigate } = useMindora();
  React.useEffect(() => {
    navigate(to);
  }, [navigate, to]);
  return null;
};

const RedirectToLogin: React.FC = () => {
  const { navigate } = useMindora();
  React.useEffect(() => {
    navigate("/login");
  }, [navigate]);
  return <LoginScreen />;
};

const PUBLIC_SHOWCASE_PATHS = [
  "/",
  "/welcome",
  "/features",
  "/how-it-works",
  "/download",
  "/faq",
  "/reviews",
  "/news",
  "/pricing",
  "/contact",
  "/help",
  "/about",
  "/privacy",
  "/terms",
  "/cookies",
  "/404",
];

const PROTECTED_ROUTE_PREFIXES = [
  "/home",
  "/search",
  "/ai",
  "/express-revision",
  "/planner",
  "/session/",
  "/learn",
  "/past-papers",
  "/documents",
  "/contribute",
  "/flashcards",
  "/mock-exams",
  "/mistakes",
  "/quiz",
  "/messages",
  "/groups",
  "/community",
  "/achievements",
  "/battles",
  "/leaderboard",
  "/subscriptions",
  "/notifications",
  "/support",
  "/profile",
  "/users/",
  "/settings",
  "/progress",
  "/onboarding",
  "/admin",
];

const MindoraRouter: React.FC = () => {
  const {
    state,
    isLoadingWorkspace,
    isSlowServerWakeup,
    welcomeOnboardingDone,
    workspaceError,
    refreshWorkspace,
    enterOfflineMode,
    currentPath,
  } = useMindora();

  const [rawRoutePath, queryString] = currentPath.split("?");
  const routePath =
    rawRoutePath.length > 1 && rawRoutePath.endsWith("/")
      ? rawRoutePath.slice(0, -1)
      : rawRoutePath;
  const searchParams = new URLSearchParams(queryString || "");

  const isNativeMobile = isCapacitorNative();
  const webAppEnabled = isStudentWebAppEnabled();
  const isAdminRoute = routePath === "/admin" || routePath.startsWith("/admin/");
  const isPublicShowcaseRoute =
    !isNativeMobile && (PUBLIC_SHOWCASE_PATHS.includes(routePath) || routePath.startsWith("/news/"));

  useEffect(() => {
    if (!isNativeMobile) return;
    if (!isLoadingWorkspace) {
      recordDiagnosticBreadcrumb("splash_hide_workspace_ready");
      safeHideSplashScreen().catch(() => {});
      return;
    }
    const maxTimer = window.setTimeout(() => {
      recordDiagnosticBreadcrumb("splash_hide_timeout_fallback");
      safeHideSplashScreen().catch(() => {});
    }, 2200);
    return () => {
      window.clearTimeout(maxTimer);
    };
  }, [isNativeMobile, isLoadingWorkspace]);

  if (routePath.startsWith("/shared/")) {
    return <SharedChatView shareId={routePath.replace("/shared/", "")} />;
  }

  // Public showcase must NEVER be blocked by backend cold start or offline state
  if (isLoadingWorkspace && !isPublicShowcaseRoute) {
    const isFr = state.language === AppLanguage.FR;
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0A0E1A]">
        <div className="mx-auto max-w-4xl space-y-5 px-4 py-12">
          {isSlowServerWakeup && (
            <div
              role="status"
              className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-4 text-sm text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-100 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-semibold">
                  {isFr
                    ? "Réveil du serveur MINDORA en cours..."
                    : "Waking up MINDORA cloud server..."}
                </p>
                <p className="mt-0.5 text-xs opacity-80">
                  {isFr
                    ? "Le serveur démarre (jusqu'à 30–60s). Vos cours hors-ligne restent accessibles."
                    : "Cold start in progress (up to 30–60s). Your offline notes remain accessible."}
                </p>
              </div>
              {isNativeMobile && (
                <button
                  type="button"
                  onClick={enterOfflineMode}
                  className="shrink-0 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {isFr ? "Ouvrir hors-ligne" : "Continue offline"}
                </button>
              )}
            </div>
          )}
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  if (workspaceError && !state.isAuthenticated && !isNativeMobile && !isPublicShowcaseRoute) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12 dark:bg-[#0A0E1A]">
        <div className="w-full max-w-xl">
          <ErrorRetryCard
            message={workspaceError}
            retryLabel={state.language === AppLanguage.FR ? "Réessayer" : "Retry"}
            onRetry={refreshWorkspace}
          />
        </div>
      </div>
    );
  }

  if (state.maintenance.enabled && !isPublicShowcaseRoute) {
    return <MaintenanceScreen />;
  }

  const renderPublicStandalone = () => {
    if (routePath === "/privacy") return <LegalPage variant="privacy" />;
    if (routePath === "/terms") return <LegalPage variant="terms" />;
    if (routePath === "/cookies") return <LegalPage variant="cookies" />;
    if (isNativeMobile) return null;
    if (routePath === "/" || routePath === "/welcome") return <PublicHomeView />;
    if (routePath === "/features") return <FeaturesPage />;
    if (routePath === "/how-it-works") return <HowItWorksPage />;
    if (routePath === "/download") return <DownloadPage />;
    if (routePath === "/faq") return <PublicHelpPage />;
    if (routePath === "/reviews") return <ReviewsPage />;
    if (routePath === "/news") return <NewsListPage />;
    if (routePath.startsWith("/news/")) {
      return <NewsDetailPage slug={routePath.replace("/news/", "")} />;
    }
    if (routePath === "/pricing") return <PricingPage />;
    if (routePath === "/contact") return <ContactPage />;
    if (routePath === "/404") return <NotFoundPage />;
    return null;
  };

  if (!state.isAuthenticated) {
    let authScreen: React.ReactNode = null;
    if (isNativeMobile || webAppEnabled) {
      if (routePath === "/register") authScreen = <RegisterScreen />;
      else if (routePath === "/verify-otp") authScreen = <VerifyOtpScreen />;
      else if (isNativeMobile) {
        if (!welcomeOnboardingDone && !["/login", "/register", "/verify-otp"].includes(routePath)) {
          authScreen = <WelcomeScreen />;
        } else {
          authScreen = <LoginScreen />;
        }
      } else if (routePath === "/login" || isAdminRoute) {
        authScreen = <LoginScreen />;
      }
    } else if (routePath === "/login" || isAdminRoute) {
      // On public web, login is reserved for the Admin web console
      authScreen = <LoginScreen />;
    } else if (routePath === "/register" || routePath === "/verify-otp") {
      return <RedirectToRoute to="/download" />;
    }

    if (authScreen) {
      return (
        <MotionConfig reducedMotion="user">
          <AnimatePresence mode="wait">
            <motion.div
              key={routePath}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="min-h-screen"
            >
              {authScreen}
            </motion.div>
          </AnimatePresence>
        </MotionConfig>
      );
    }

    const isProtected = PROTECTED_ROUTE_PREFIXES.some(
      (prefix) => routePath === prefix || routePath.startsWith(`${prefix}/`) || (prefix.endsWith("/") && routePath.startsWith(prefix))
    );
    if (isProtected) {
      if (!webAppEnabled && !isAdminRoute) {
        return <RedirectToRoute to="/download" />;
      }
      return <RedirectToLogin />;
    }

    const pub =
      renderPublicStandalone() ||
      (routePath === "/help" || routePath === "/faq" ? (
        <PublicHelpPage />
      ) : routePath === "/about" ? (
        <PublicAboutPage />
      ) : (
        <NotFoundPage />
      ));
    return <Suspense fallback={<PublicPageFallback />}>{pub}</Suspense>;
  }

  if (!state.user.onboardingCompleted) {
    return (
      <MotionConfig reducedMotion="user">
        <motion.div
          key="/onboarding"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <OnboardingWizardScreen />
        </motion.div>
      </MotionConfig>
    );
  }

  const isLegalRoute = ["/privacy", "/terms", "/cookies"].includes(routePath);
  const standaloneForAuthed =
    isLegalRoute ||
    (!isNativeMobile &&
      routePath !== "/" &&
      routePath !== "/welcome" &&
      ["/features", "/how-it-works", "/download", "/faq", "/reviews", "/pricing", "/contact", "/404"].includes(routePath))
      ? renderPublicStandalone()
      : null;

  if (standaloneForAuthed) {
    return <Suspense fallback={<PublicPageFallback />}>{standaloneForAuthed}</Suspense>;
  }

  // On public web (without VITE_ENABLE_WEB_APP=true), non-admin routes redirect to /download
  if (!webAppEnabled && !isAdminRoute && !isPublicShowcaseRoute) {
    const isAdminUser = Boolean(state.user.role && state.user.role !== "student");
    return <RedirectToRoute to={isAdminUser ? "/admin" : "/download"} />;
  }

  const renderMainScreen = () => {
    if (routePath === "/home" || routePath === "/") return <HomeView />;
    if (routePath === "/search") return <GlobalSearchView />;
    if (routePath === "/progress") return <ProgressAnalyticsView />;
    if (routePath === "/ai") return <AiTutorView />;
    if (routePath === "/express-revision") return <ExpressRevisionView />;

    if (routePath === "/planner") return <PlannerListView />;
    if (routePath === "/planner/create") return <PlannerCreateView />;
    if (routePath.startsWith("/planner/detail/")) {
      return <PlannerDetailView planId={routePath.replace("/planner/detail/", "")} />;
    }
    if (routePath.startsWith("/session/")) {
      return <StudySessionFocusView sessionId={routePath.replace("/session/", "")} />;
    }

    if (routePath === "/learn") return <LearnHubView />;
    if (routePath === "/past-papers") return <PastPapersView />;
    if (routePath === "/documents") return <DocumentsView />;
    if (routePath === "/documents/contribute" || routePath === "/contribute") {
      return (
        <ContributeDocumentView resubmitId={searchParams.get("resubmit") || undefined} />
      );
    }
    if (routePath.startsWith("/contribute/")) {
      return (
        <ContributionDetailView
          docId={routePath.replace("/contribute/", "")}
          celebrate={searchParams.get("celebrate") === "1"}
        />
      );
    }

    if (routePath === "/flashcards") return <FlashcardsListView />;
    if (routePath.startsWith("/flashcards/review/")) {
      return <FlashcardReviewView deckId={routePath.replace("/flashcards/review/", "")} />;
    }

    if (routePath === "/mock-exams") return <MockExamsListView />;
    if (routePath === "/mock-exams/create") return <CreateMockExamView />;
    if (routePath === "/mistakes") return <MistakeNotebookView />;
    if (routePath === "/quiz/generate" || routePath === "/quiz") return <QuizGeneratorView />;
    if (routePath.startsWith("/mock-exams/take/")) {
      return <TakeMockExamView examId={routePath.replace("/mock-exams/take/", "")} />;
    }
    if (routePath.startsWith("/mock-exams/results/")) {
      return <MockExamResultsView examId={routePath.replace("/mock-exams/results/", "")} />;
    }

    if (routePath === "/messages") return <MessagesHubView />;
    if (routePath.startsWith("/messages/")) {
      return <DmChatView conversationId={routePath.replace("/messages/", "")} />;
    }

    if (routePath === "/groups") return <StudyGroupsView />;
    if (routePath.startsWith("/groups/") && routePath.endsWith("/info")) {
      const id = routePath.slice("/groups/".length, -"/info".length);
      return <GroupDetailInfoView groupId={id} />;
    }
    if (routePath.startsWith("/groups/")) {
      return <GroupChatView groupId={routePath.replace("/groups/", "")} />;
    }

    if (routePath === "/community") return <CommunityFeedView />;

    if (routePath === "/admin") return <AdminDashboardView />;
    if (routePath === "/admin/community") return <AdminCommunityView />;
    if (routePath === "/admin/audit-logs") return <AdminAuditLogsView />;
    if (routePath === "/admin/roles") return <AdminRolesView />;
    if (routePath === "/admin/activity") return <AdminActivityView />;
    if (routePath === "/admin/groups") return <AdminGroupsControlView />;
    if (routePath === "/admin/study-groups") return <AdminStudyGroupsView />;
    if (routePath === "/admin/messages") return <AdminMessagesModerationView />;
    if (routePath === "/admin/reports") return <AdminReportsView />;
    if (routePath === "/admin/users") return <AdminUsersListView />;
    if (routePath.startsWith("/admin/users/")) {
      return <AdminUserDetailView userId={routePath.replace("/admin/users/", "")} />;
    }
    if (routePath === "/admin/metrics") return <AdminMetricsView />;
    if (routePath === "/admin/analytics") return <AdminAnalyticsView />;
    if (routePath === "/admin/analytics/events") return <AdminAnalyticsEventsView />;
    if (routePath === "/admin/support-contacts") return <AdminSupportContactsView />;
    if (routePath === "/admin/faq") return <AdminFaqView />;
    if (routePath === "/admin/about") return <AdminAboutView />;
    if (routePath === "/admin/feedback") return <AdminFeedbackView />;
    if (routePath === "/admin/reviews") return <AdminReviewsView />;
    if (routePath === "/admin/showcase") return <AdminShowcaseView initialTab="reviews" />;
    if (routePath.startsWith("/admin/showcase/")) {
      const requestedTab = routePath.replace("/admin/showcase/", "") as ShowcaseTab;
      const validTabs: ShowcaseTab[] = [
        "reviews",
        "testimonials",
        "news",
        "faq",
        "legal",
        "about",
        "contact",
        "settings",
      ];
      return (
        <AdminShowcaseView
          initialTab={validTabs.includes(requestedTab) ? requestedTab : "reviews"}
        />
      );
    }
    if (routePath === "/admin/assistant") return <AdminAssistantView />;
    if (routePath === "/admin/content") return <AdminOfficialContentView />;
    if (routePath === "/admin/subscriptions") return <AdminSubscriptionsView />;
    if (routePath === "/admin/operations") return <AdminOperationsView />;
    if (routePath === "/admin/contributions") return <AdminContributionsView />;
    if (routePath.startsWith("/admin/contributions/")) {
      return (
        <AdminContributionDetailView
          docId={routePath.replace("/admin/contributions/", "")}
        />
      );
    }

    if (routePath === "/achievements") return <AchievementsView />;
    if (routePath === "/battles") return <BattlesListView />;
    if (routePath.startsWith("/battles/")) {
      return <BattleArenaView battleId={routePath.replace("/battles/", "")} />;
    }
    if (routePath === "/leaderboard") return <LeaderboardView />;

    if (routePath === "/subscriptions") return <SubscriptionsView />;
    if (routePath === "/notifications") return <NotificationsView />;
    if (routePath === "/support" || routePath === "/help") return <SupportView />;
    if (routePath.startsWith("/support/")) {
      return <TicketDetailView ticketId={routePath.replace("/support/", "")} />;
    }

    if (routePath === "/profile") return <ProfileView />;
    if (routePath === "/profile/edit") return <EditProfileView />;
    if (routePath === "/profile/feedback") return <FeedbackView />;
    if (routePath.startsWith("/users/")) {
      return <PublicProfileView userId={routePath.replace("/users/", "")} />;
    }
    if (routePath === "/settings") return <SettingsView />;
    if (routePath === "/about") return <AboutView />;

    return <HomeView />;
  };

  return <LayoutShell fullBleed={routePath === "/ai"}>{renderMainScreen()}</LayoutShell>;
};

export function App() {
  return (
    <MindoraProvider>
      <MindoraRouter />
      <AiConsentModal />
      <ToastContainer />
    </MindoraProvider>
  );
}

export default App;
