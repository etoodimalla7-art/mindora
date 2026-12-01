class AppRoutes {
  AppRoutes._();

  static const String splash = '/';
  static const String welcome = '/welcome';
  static const String onboarding = '/onboarding';
  static const String login = '/login';
  static const String register = '/register';
  static const String forgotPassword = '/forgot-password';
  static const String verifyEmail = '/verify-email';

  static const String home = '/home';
  static const String ai = '/ai';
  static const String planner = '/planner';
  static const String learn = '/learn';
  static const String documentsLibrary = '/documents/library';
  static const String myDownloads = '/documents/downloads';
  static String documentDetail(String id) => '/documents/$id';
  static const String pastPapers = '/past-papers';
  static const String flashcards = '/flashcards';
  static const String progress = '/progress';
  static const String notifications = '/notifications';
  static const String notificationPreferences = '/notifications/preferences';
  static const String profile = '/profile';

  // Phase 13 — Study Groups
  static const String studyGroups = '/groups';
  static String studyGroupChat(String id) => '/groups/$id';

  static const String plannerCreate = '/planner/create';
  static const String plannerCreateExam = '/planner/create/exam';
  static const String plannerCreateSubject = '/planner/create/subject';

  static const String styleguide = '/styleguide';

  // Debug
  static const String debugPush = '/debug/push';
  static const String settings = '/settings';

  // Admin
  static const String adminDashboard = '/admin/dashboard';
  static const String adminUsers = '/admin/users';
  static const String adminPapers = '/admin/papers';
}
