export type AppRoute =
  | { name: "maintenance" }
  | { name: "welcome" }
  | { name: "login" }
  | { name: "register" }
  | { name: "verify-otp"; email?: string }
  | { name: "onboarding" }
  | { name: "home" }
  | { name: "ai" }
  | { name: "planner" }
  | { name: "planner-create" }
  | { name: "planner-detail"; planId: string }
  | { name: "session"; sessionId: string }
  | { name: "learn" }
  | { name: "past-papers" }
  | { name: "flashcards" }
  | { name: "flashcards-review"; deckId: string }
  | { name: "mock-exams" }
  | { name: "mock-exams-create" }
  | { name: "mock-exams-take"; examId: string }
  | { name: "mock-exams-results"; examId: string }
  | { name: "documents" }
  | { name: "documents-contribute" }
  | { name: "groups" }
  | { name: "groups-chat"; groupId: string }
  | { name: "subscriptions" }
  | { name: "notifications" }
  | { name: "support" }
  | { name: "support-detail"; ticketId: string }
  | { name: "settings" }
  | { name: "progress" }
  | { name: "profile" };

export type TopLevelTab = "home" | "ai" | "planner" | "learn" | "profile";

export function routeToHash(route: AppRoute): string {
  switch (route.name) {
    case "maintenance":
      return "#/maintenance";
    case "welcome":
      return "#/welcome";
    case "login":
      return "#/login";
    case "register":
      return "#/register";
    case "verify-otp":
      return route.email ? `#/verify-otp/${encodeURIComponent(route.email)}` : "#/verify-otp";
    case "onboarding":
      return "#/onboarding";
    case "home":
      return "#/home";
    case "ai":
      return "#/ai";
    case "planner":
      return "#/planner";
    case "planner-create":
      return "#/planner/create";
    case "planner-detail":
      return `#/planner/detail/${encodeURIComponent(route.planId)}`;
    case "session":
      return `#/session/${encodeURIComponent(route.sessionId)}`;
    case "learn":
      return "#/learn";
    case "past-papers":
      return "#/past-papers";
    case "flashcards":
      return "#/flashcards";
    case "flashcards-review":
      return `#/flashcards/review/${encodeURIComponent(route.deckId)}`;
    case "mock-exams":
      return "#/mock-exams";
    case "mock-exams-create":
      return "#/mock-exams/create";
    case "mock-exams-take":
      return `#/mock-exams/take/${encodeURIComponent(route.examId)}`;
    case "mock-exams-results":
      return `#/mock-exams/results/${encodeURIComponent(route.examId)}`;
    case "documents":
      return "#/documents";
    case "documents-contribute":
      return "#/documents/contribute";
    case "groups":
      return "#/groups";
    case "groups-chat":
      return `#/groups/${encodeURIComponent(route.groupId)}`;
    case "subscriptions":
      return "#/subscriptions";
    case "notifications":
      return "#/notifications";
    case "support":
      return "#/support";
    case "support-detail":
      return `#/support/${encodeURIComponent(route.ticketId)}`;
    case "settings":
      return "#/settings";
    case "progress":
      return "#/progress";
    case "profile":
      return "#/profile";
  }
}

export function hashToRoute(hash: string): AppRoute | null {
  const clean = hash.replace(/^#\/?/, "");
  if (!clean) return null;
  const parts = clean.split("/");
  const [first, second, third] = parts;
  if (first === "maintenance") return { name: "maintenance" };
  if (first === "welcome") return { name: "welcome" };
  if (first === "login") return { name: "login" };
  if (first === "register") return { name: "register" };
  if (first === "verify-otp") {
    return { name: "verify-otp", email: second ? decodeURIComponent(second) : undefined };
  }
  if (first === "onboarding") return { name: "onboarding" };
  if (first === "home") return { name: "home" };
  if (first === "ai") return { name: "ai" };
  if (first === "planner" && !second) return { name: "planner" };
  if (first === "planner" && second === "create") return { name: "planner-create" };
  if (first === "planner" && second === "detail" && third) {
    return { name: "planner-detail", planId: decodeURIComponent(third) };
  }
  if (first === "session" && second) return { name: "session", sessionId: decodeURIComponent(second) };
  if (first === "learn") return { name: "learn" };
  if (first === "past-papers") return { name: "past-papers" };
  if (first === "flashcards" && !second) return { name: "flashcards" };
  if (first === "flashcards" && second === "review" && third) {
    return { name: "flashcards-review", deckId: decodeURIComponent(third) };
  }
  if (first === "mock-exams" && !second) return { name: "mock-exams" };
  if (first === "mock-exams" && second === "create") return { name: "mock-exams-create" };
  if (first === "mock-exams" && second === "take" && third) {
    return { name: "mock-exams-take", examId: decodeURIComponent(third) };
  }
  if (first === "mock-exams" && second === "results" && third) {
    return { name: "mock-exams-results", examId: decodeURIComponent(third) };
  }
  if (first === "documents" && !second) return { name: "documents" };
  if (first === "documents" && second === "contribute") return { name: "documents-contribute" };
  if (first === "groups" && !second) return { name: "groups" };
  if (first === "groups" && second) return { name: "groups-chat", groupId: decodeURIComponent(second) };
  if (first === "subscriptions") return { name: "subscriptions" };
  if (first === "notifications") return { name: "notifications" };
  if (first === "support" && !second) return { name: "support" };
  if (first === "support" && second) return { name: "support-detail", ticketId: decodeURIComponent(second) };
  if (first === "settings") return { name: "settings" };
  if (first === "progress") return { name: "progress" };
  if (first === "profile") return { name: "profile" };
  return null;
}

export function getActiveTab(route: AppRoute): TopLevelTab | null {
  switch (route.name) {
    case "home":
    case "progress":
    case "session":
      return "home";
    case "ai":
      return "ai";
    case "planner":
    case "planner-create":
    case "planner-detail":
      return "planner";
    case "learn":
    case "past-papers":
    case "flashcards":
    case "flashcards-review":
    case "mock-exams":
    case "mock-exams-create":
    case "mock-exams-take":
    case "mock-exams-results":
    case "documents":
    case "documents-contribute":
    case "groups":
    case "groups-chat":
      return "learn";
    case "profile":
    case "subscriptions":
    case "notifications":
    case "support":
    case "support-detail":
    case "settings":
      return "profile";
    default:
      return null;
  }
}
