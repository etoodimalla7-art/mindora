import React from "react";
import { MindoraProvider, useMindora } from "./store/MindoraContext";
import {
  ErrorRetryCard,
  LoadingSkeleton,
  ToastContainer,
} from "./components/MindoraComponents";
import { LayoutShell } from "./components/LayoutShell";
import {
  LoginScreen,
  MaintenanceScreen,
  OnboardingWizardScreen,
  RegisterScreen,
  VerifyOtpScreen,
  WelcomeScreen,
} from "./screens/AuthAndOnboarding";
import { HomeView } from "./screens/HomeView";
import { StudySessionFocusView } from "./screens/StudySessionFocusView";
import { AiTutorView, SharedChatView } from "./screens/AiTutorView";
import {
  PlannerCreateView,
  PlannerDetailView,
  PlannerListView,
} from "./screens/PlannerViews";
import {
  ContributeDocumentView,
  DocumentsView,
  LearnHubView,
  PastPapersView,
} from "./screens/LearnAndPapersViews";
import { FlashcardReviewView, FlashcardsListView } from "./screens/FlashcardsViews";
import {
  CreateMockExamView,
  MockExamResultsView,
  MockExamsListView,
  TakeMockExamView,
} from "./screens/MockExamViews";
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
import {
  AchievementsView,
  BattleArenaView,
  BattlesListView,
  LeaderboardView,
} from "./screens/GamificationViews";
import {
  AboutView,
  EditProfileView,
  ProfileView,
  ProgressAnalyticsView,
  SettingsView,
} from "./screens/ProfileAndSettingsViews";
import { AppLanguage } from "./types/mindora";

const MindoraRouter: React.FC = () => {
  const {
    state,
    isLoadingWorkspace,
    workspaceError,
    refreshWorkspace,
    currentPath,
  } = useMindora();

  if (currentPath.startsWith("/shared/")) {
    return <SharedChatView shareId={currentPath.replace("/shared/", "")} />;
  }

  if (isLoadingWorkspace) {
    return (
      <div className="mx-auto min-h-screen max-w-4xl px-4 py-12">
        <LoadingSkeleton cards={4} />
      </div>
    );
  }

  if (workspaceError && !state.isAuthenticated) {
    return (
      <div className="mx-auto flex min-h-screen max-w-xl items-center px-4 py-12">
        <div className="w-full">
          <ErrorRetryCard
            message={workspaceError}
            retryLabel={state.language === AppLanguage.FR ? "Réessayer" : "Retry"}
            onRetry={refreshWorkspace}
          />
        </div>
      </div>
    );
  }

  if (state.maintenance.enabled) {
    return <MaintenanceScreen />;
  }

  if (!state.isAuthenticated) {
    if (currentPath === "/login") return <LoginScreen />;
    if (currentPath === "/register") return <RegisterScreen />;
    if (currentPath === "/verify-otp") return <VerifyOtpScreen />;
    return <WelcomeScreen />;
  }

  if (!state.user.onboardingCompleted) {
    return <OnboardingWizardScreen />;
  }

  const renderMainScreen = () => {
    if (currentPath === "/home" || currentPath === "/") return <HomeView />;
    if (currentPath === "/progress") return <ProgressAnalyticsView />;
    if (currentPath === "/ai") return <AiTutorView />;

    if (currentPath === "/planner") return <PlannerListView />;
    if (currentPath === "/planner/create") return <PlannerCreateView />;
    if (currentPath.startsWith("/planner/detail/")) {
      return <PlannerDetailView planId={currentPath.replace("/planner/detail/", "")} />;
    }
    if (currentPath.startsWith("/session/")) {
      return <StudySessionFocusView sessionId={currentPath.replace("/session/", "")} />;
    }

    if (currentPath === "/learn") return <LearnHubView />;
    if (currentPath === "/past-papers") return <PastPapersView />;
    if (currentPath === "/documents") return <DocumentsView />;
    if (currentPath === "/documents/contribute") return <ContributeDocumentView />;

    if (currentPath === "/flashcards") return <FlashcardsListView />;
    if (currentPath.startsWith("/flashcards/review/")) {
      return <FlashcardReviewView deckId={currentPath.replace("/flashcards/review/", "")} />;
    }

    if (currentPath === "/mock-exams") return <MockExamsListView />;
    if (currentPath === "/mock-exams/create") return <CreateMockExamView />;
    if (currentPath.startsWith("/mock-exams/take/")) {
      return <TakeMockExamView examId={currentPath.replace("/mock-exams/take/", "")} />;
    }
    if (currentPath.startsWith("/mock-exams/results/")) {
      return <MockExamResultsView examId={currentPath.replace("/mock-exams/results/", "")} />;
    }

    if (currentPath === "/messages") return <MessagesHubView />;
    if (currentPath.startsWith("/messages/")) {
      return <DmChatView conversationId={currentPath.replace("/messages/", "")} />;
    }

    if (currentPath === "/groups") return <StudyGroupsView />;
    if (currentPath.startsWith("/groups/") && currentPath.endsWith("/info")) {
      const id = currentPath.slice("/groups/".length, -"/info".length);
      return <GroupDetailInfoView groupId={id} />;
    }
    if (currentPath.startsWith("/groups/")) {
      return <GroupChatView groupId={currentPath.replace("/groups/", "")} />;
    }
    if (currentPath === "/admin/study-groups") return <AdminStudyGroupsView />;

    if (currentPath === "/achievements") return <AchievementsView />;
    if (currentPath === "/battles") return <BattlesListView />;
    if (currentPath.startsWith("/battles/")) {
      return <BattleArenaView battleId={currentPath.replace("/battles/", "")} />;
    }
    if (currentPath === "/leaderboard") return <LeaderboardView />;

    if (currentPath === "/subscriptions") return <SubscriptionsView />;
    if (currentPath === "/notifications") return <NotificationsView />;
    if (currentPath === "/support") return <SupportView />;
    if (currentPath.startsWith("/support/")) {
      return <TicketDetailView ticketId={currentPath.replace("/support/", "")} />;
    }

    if (currentPath === "/profile") return <ProfileView />;
    if (currentPath === "/profile/edit") return <EditProfileView />;
    if (currentPath === "/settings") return <SettingsView />;
    if (currentPath === "/about") return <AboutView />;

    return <HomeView />;
  };

  return <LayoutShell>{renderMainScreen()}</LayoutShell>;
};

export function App() {
  return (
    <MindoraProvider>
      <MindoraRouter />
      <ToastContainer />
    </MindoraProvider>
  );
}

export default App;
