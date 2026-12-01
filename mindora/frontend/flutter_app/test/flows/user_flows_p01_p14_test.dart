import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mindora_app/core/design/theme/app_theme.dart';
import 'package:mindora_app/core/design/theme/theme_mode_provider.dart';
import 'package:mindora_app/core/locale/locale_provider.dart';
import 'package:mindora_app/core/router/routes.dart';
import 'package:mindora_app/features/ai/data/chat_providers.dart';
import 'package:mindora_app/features/ai/data/chat_repository.dart';
import 'package:mindora_app/features/ai/domain/chat_models.dart';
import 'package:mindora_app/features/ai/presentation/screens/chat_screen.dart';
import 'package:mindora_app/features/auth/data/auth_repository.dart';
import 'package:mindora_app/features/auth/domain/auth_models.dart';
import 'package:mindora_app/features/auth/presentation/auth_controller.dart';
import 'package:mindora_app/features/auth/presentation/login_screen.dart';
import 'package:mindora_app/features/auth/presentation/register_screen.dart';
import 'package:mindora_app/features/documents/data/documents_providers.dart';
import 'package:mindora_app/features/documents/data/documents_repository.dart';
import 'package:mindora_app/features/documents/data/local_downloads_store.dart';
import 'package:mindora_app/features/documents/domain/document_models.dart';
import 'package:mindora_app/features/documents/presentation/screens/document_detail_screen.dart';
import 'package:mindora_app/features/documents/presentation/screens/documents_library_screen.dart';
import 'package:mindora_app/features/documents/presentation/screens/my_downloads_screen.dart';
import 'package:mindora_app/features/flashcards/data/flashcard_api.dart';
import 'package:mindora_app/features/flashcards/data/flashcard_providers.dart';
import 'package:mindora_app/features/flashcards/domain/flashcard_models.dart';
import 'package:mindora_app/features/flashcards/presentation/screens/flashcards_screen.dart';
import 'package:mindora_app/features/flashcards/presentation/screens/review_screen.dart';
import 'package:mindora_app/features/home/data/dashboard_providers.dart';
import 'package:mindora_app/features/home/domain/dashboard_models.dart';
import 'package:mindora_app/features/home/presentation/home_screen.dart';
import 'package:mindora_app/features/mock_exams/data/mock_exam_providers.dart';
import 'package:mindora_app/features/mock_exams/data/mock_exam_repository.dart';
import 'package:mindora_app/features/mock_exams/domain/mock_exam_models.dart';
import 'package:mindora_app/features/mock_exams/presentation/screens/create_mock_exam_screen.dart';
import 'package:mindora_app/features/mock_exams/presentation/screens/mock_exam_results_screen.dart';
import 'package:mindora_app/features/mock_exams/presentation/screens/take_mock_exam_screen.dart';
import 'package:mindora_app/features/notifications/data/notifications_providers.dart';
import 'package:mindora_app/features/notifications/data/notifications_repository.dart';
import 'package:mindora_app/features/notifications/domain/notification_models.dart';
import 'package:mindora_app/features/notifications/presentation/screens/notification_preferences_screen.dart';
import 'package:mindora_app/features/notifications/presentation/screens/notifications_screen.dart';
import 'package:mindora_app/features/onboarding/presentation/welcome_screen.dart';
import 'package:mindora_app/features/papers/data/paper_api.dart';
import 'package:mindora_app/features/papers/domain/paper_models.dart';
import 'package:mindora_app/features/papers/presentation/screens/past_papers_screen.dart';
import 'package:mindora_app/features/planner/data/planner_providers.dart';
import 'package:mindora_app/features/planner/data/planner_repository.dart';
import 'package:mindora_app/features/planner/domain/planner_models.dart';
import 'package:mindora_app/features/planner/presentation/screens/planner_screen.dart';
import 'package:mindora_app/features/profile/presentation/profile_screen.dart';
import 'package:mindora_app/features/progress/data/progress_providers.dart';
import 'package:mindora_app/features/progress/data/progress_repository.dart';
import 'package:mindora_app/features/progress/domain/progress_models.dart';
import 'package:mindora_app/features/progress/presentation/screens/progress_screen.dart';
import 'package:mindora_app/features/settings/presentation/screens/settings_screen.dart';
import 'package:mindora_app/l10n/app_strings.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _FlowAuthRepository extends AuthRepository {
  _FlowAuthRepository() : super(Dio());

  static const completedUser = AuthUser(
    id: 'student-1',
    email: 'student@mindora.dev',
    fullName: 'Amina Ndi',
    preferredLanguage: 'en',
    countryCode: 'CM',
    isVerified: true,
    educationProfile: EducationProfile(
      educationSystem: 'BAC',
      level: 'Terminale',
      subjects: ['Mathematics', 'Physics'],
    ),
  );

  @override
  Future<AuthSession> login({
    required String email,
    required String password,
  }) async {
    return const AuthSession(
      tokens: AuthTokens(accessToken: 'acc', refreshToken: 'ref'),
      user: completedUser,
    );
  }

  @override
  Future<AuthSession> register({
    required String email,
    required String password,
    String? fullName,
    String preferredLanguage = 'en',
    String countryCode = 'CM',
  }) async {
    return AuthSession(
      tokens: const AuthTokens(accessToken: 'acc', refreshToken: 'ref'),
      user: AuthUser(
        id: 'student-new',
        email: email,
        fullName: fullName,
        preferredLanguage: preferredLanguage,
        countryCode: countryCode,
        isVerified: false,
      ),
    );
  }

  @override
  Future<void> logout() async {}
}

class _FlowDocumentsRepository extends DocumentsRepository {
  _FlowDocumentsRepository() : super(Dio());

  int balance = 3;
  final List<Document> docs = [
    Document(
      id: 'doc-1',
      ownerId: 'other',
      title: 'Baccalauréat C Mathématiques',
      description: 'Nombres complexes et probabilités',
      category: 'Mathematics',
      academicLevel: 'Terminale',
      language: 'fr',
      isExamRelated: true,
      originalFilename: 'bac_c_math.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 120000,
      pageCount: 10,
      status: 'approved',
      downloadCount: 14,
      qualityScore: 0.95,
      createdAt: DateTime.utc(2026, 11, 1),
      updatedAt: DateTime.utc(2026, 11, 1),
    ),
  ];

  @override
  Future<List<Document>> listLibrary({
    String? category,
    String? academicLevel,
    String? language,
    String? search,
  }) async =>
      docs;

  @override
  Future<Document> get(String id) async => docs.first;

  @override
  Future<CreditBalance> credits() async => CreditBalance(
        balance: balance,
        signupBonus: 3,
        contributionReward: 5,
        downloadCost: 1,
        history: const [],
      );

  @override
  Future<DownloadResult> download(String id) async {
    balance -= 1;
    return DownloadResult(
      download: DownloadRecord(
        id: 'dl-1',
        documentId: id,
        creditsSpent: 1,
        downloadedAt: DateTime.utc(2026, 11, 20),
        sizeBytes: 120000,
      ),
      remainingBalance: balance,
    );
  }

  @override
  Future<List<int>> fetchFileBytes(String id) async => [1, 2, 3, 4];
}

class _FlowDownloadsStore extends LocalDownloadsStore {
  final List<LocalDownloadedDocument> items = [];

  @override
  Future<List<LocalDownloadedDocument>> list() async => List.of(items);

  @override
  Future<LocalDownloadedDocument> save({
    required Document document,
    required List<int> bytes,
  }) async {
    final entry = LocalDownloadedDocument(
      documentId: document.id,
      title: document.title,
      originalFilename: document.originalFilename,
      mimeType: document.mimeType,
      sizeBytes: bytes.isNotEmpty ? bytes.length : document.sizeBytes,
      language: document.language,
      category: document.category,
      academicLevel: document.academicLevel,
      downloadedAt: DateTime.utc(2026, 11, 20),
    );
    items.removeWhere((e) => e.documentId == entry.documentId);
    items.insert(0, entry);
    return entry;
  }

  @override
  Future<void> remove(String documentId) async {
    items.removeWhere((e) => e.documentId == documentId);
  }
}

class _FlowPaperApi extends PublicPaperApi {
  _FlowPaperApi() : super(Dio());

  @override
  Future<List<Paper>> listPapers({
    String? subject,
    String? examSystem,
    String? examLevel,
  }) async =>
      [
        Paper(
          id: 'paper-1',
          title: 'GCE A-Level Physics Paper 2',
          subject: 'Physics',
          examSystem: 'GCE',
          examLevel: 'A-Level',
          examYear: 2024,
          language: 'en',
          fileName: 'gce_al_physics_2024.pdf',
          fileSize: 204800,
          mimeType: 'application/pdf',
          downloadCount: 22,
        ),
      ];
}

class _FlowChatRepository extends ChatRepository {
  _FlowChatRepository() : super(Dio());

  @override
  Stream<ChatStreamEvent> streamMessage({
    required String message,
    String? conversationId,
    String? subject,
    String? imageBase64,
    String? imageMimeType,
  }) {
    final c = StreamController<ChatStreamEvent>();
    scheduleMicrotask(() {
      c.add(ChatMeta('conv-flow'));
      c.add(ChatToken('F = ma.\n\n**Sources**\n- Bac C Cours [1]'));
      c.add(
        ChatDone(
          messageId: 'msg-flow',
          toolsUsed: const [],
          model: 'gemini',
          provider: 'mock',
        ),
      );
      c.close();
    });
    return c.stream;
  }

  @override
  Future<List<Conversation>> listConversations() async => const [];

  @override
  Future<void> reportMessage({
    required String messageId,
    String? conversationId,
    required String reason,
    String? details,
    required String excerpt,
  }) async {}
}

class _FlowPlannerRepository extends PlannerRepository {
  _FlowPlannerRepository() : super(Dio());

  @override
  Future<List<StudyPlan>> listPlans() async => [
        StudyPlan(
          id: 'plan-1',
          planType: 'exam',
          title: 'Sprint Baccalauréat C',
          subject: 'Mathematics',
          examSystem: 'BAC',
          examLevel: 'Terminale',
          examName: 'Baccalauréat C',
          startDate: DateTime.utc(2026, 11, 1),
          targetDate: DateTime.now().add(const Duration(days: 30)),
          dailyMinutes: 60,
          isActive: true,
          createdAt: DateTime.utc(2026, 11, 1),
        ),
      ];
}

class _FlowFlashcardApi extends FlashcardApi {
  _FlowFlashcardApi() : super(Dio());

  int? lastQuality;

  @override
  Future<List<Deck>> listDecks() async => [
        Deck(
          id: 'deck-1',
          title: 'Complex Numbers',
          subject: 'Mathematics',
          cardCount: 1,
          dueCount: 1,
        ),
      ];

  @override
  Future<List<Flashcard>> getDueCards(String deckId) async => [
        Flashcard(
          id: 'card-1',
          deckId: deckId,
          front: 'What is i^2?',
          back: '-1',
          easeFactor: 2.5,
          intervalDays: 1,
          repetitions: 0,
        ),
      ];

  @override
  Future<ReviewResult> reviewCard({
    required String cardId,
    required int quality,
  }) async {
    lastQuality = quality;
    return ReviewResult(
      cardId: cardId,
      easeFactor: 2.6,
      intervalDays: 1,
      repetitions: 1,
      nextReviewAt: DateTime.utc(2026, 11, 26),
    );
  }
}

class _FlowMockExamRepository extends MockExamRepository {
  _FlowMockExamRepository() : super(Dio());

  static const _q = MockQuestion(
    id: 'q1',
    position: 1,
    questionType: 'mcq',
    prompt: '2 + 2 = ?',
    options: [
      MockQuestionOption(label: 'A', text: '4'),
      MockQuestionOption(label: 'B', text: '5'),
    ],
    difficulty: 'easy',
    points: 1,
  );

  @override
  Future<MockExam> create({
    required String title,
    required String subject,
    String? academicLevel,
    int questionCount = 10,
    int durationMinutes = 30,
    String difficulty = 'medium',
    String questionMode = 'mixed',
    List<String> sourceDocumentIds = const [],
  }) async =>
      MockExam(
        id: 'me-1',
        title: title,
        subject: subject,
        questionCount: 1,
        durationMinutes: durationMinutes,
        difficulty: difficulty,
        status: 'ready',
        createdAt: DateTime.utc(2026, 11, 20),
        questions: const [_q],
      );

  @override
  Future<MockExam> get(String id) async => start(id);

  @override
  Future<MockExam> start(String id) async => MockExam(
        id: id,
        title: 'Quick Quiz',
        subject: 'Mathematics',
        questionCount: 1,
        durationMinutes: 10,
        difficulty: 'easy',
        status: 'in_progress',
        createdAt: DateTime.utc(2026, 11, 20),
        questions: const [_q],
      );

  @override
  Future<MockExam> submitAnswer({
    required String examId,
    required String questionId,
    required String answer,
    int? timeSpentSeconds,
  }) async =>
      start(examId);

  @override
  Future<MockExamResults> submit(String id) async => results(id);

  @override
  Future<MockExamResults> results(String id) async => MockExamResults(
        exam: MockExam(
          id: id,
          title: 'Quick Quiz',
          subject: 'Mathematics',
          questionCount: 1,
          durationMinutes: 10,
          difficulty: 'easy',
          status: 'graded',
          score: 100,
          correctCount: 1,
          wrongCount: 0,
          skippedCount: 0,
          createdAt: DateTime.utc(2026, 11, 20),
          questions: const [_q],
        ),
        answers: const [
          AnswerResult(
            questionId: 'q1',
            userAnswer: 'A',
            isCorrect: true,
            pointsAwarded: 1,
            correctAnswer: 'A',
            explanation: '2 + 2 equals 4.',
          ),
        ],
        feedbackSummary: 'Perfect score.',
        topicBreakdown: const {
          'Arithmetic': {'correct': 1, 'total': 1},
        },
      );
}

class _FlowProgressRepository extends ProgressRepository {
  _FlowProgressRepository() : super(Dio());

  @override
  Future<UserProgressSummary> fetchMyProgress() async =>
      const UserProgressSummary(
        userId: 'student-1',
        currentStreak: 7,
        longestStreak: 14,
        totalXp: 640,
        totalMinutes: 210,
        sessionsCompleted: 9,
        flashcardsReviewed: 45,
        examsCompleted: 3,
        readinessScore: 81,
        readinessBreakdown: ReadinessBreakdown(
          knowledge: 0.85,
          practice: 0.78,
          retention: 0.82,
          consistency: 0.79,
        ),
        topics: [
          TopicMastery(
            subject: 'Mathematics',
            topic: 'Algebra',
            mastery: 0.88,
            minutesStudied: 90,
          ),
        ],
      );

  @override
  Future<ProgressHistory> fetchHistory({int days = 30}) async =>
      ProgressHistory(
        days: days,
        currentStreak: 7,
        longestStreak: 14,
        activeDays: 10,
        heatmap: List.generate(
          days,
          (i) => HeatmapDay(
            date: '2026-11-${(i % 28 + 1).toString().padLeft(2, '0')}',
            minutes: 25,
            activityLevel: 2,
          ),
        ),
      );

  @override
  Future<ProgressRecommendation> fetchRecommendation() async =>
      const ProgressRecommendation(
        actionType: 'review_weak_topic',
        subject: 'Physics',
        topic: 'Kinematics',
        title: 'Revise Kinematics',
        reason: 'Keep momentum on mechanics',
        estimatedMinutes: 20,
        deepLink: '/tutor',
      );
}

class _FlowNotificationsRepository extends NotificationsRepository {
  _FlowNotificationsRepository() : super(Dio());

  bool markedAll = false;

  @override
  Future<List<AppNotification>> listNotifications({int limit = 50}) async => [
        AppNotification(
          id: 'n-1',
          type: 'streak_alert',
          title: 'Protect your 7-day streak',
          body: 'Complete 15 minutes today.',
          status: 'sent',
          createdAt: DateTime.utc(2026, 11, 20),
        ),
      ];

  @override
  Future<int> markRead({List<String>? notificationIds}) async {
    markedAll = true;
    return 1;
  }

  @override
  Future<NotificationPreferences> getPreferences() async =>
      const NotificationPreferences(
        enabled: true,
        sessionReminders: true,
        examCountdown: true,
        streakReminders: true,
        milestones: true,
        inactivityNudges: true,
        weakTopicAlerts: true,
        maxPerDay: 3,
        quietHoursStart: 22,
        quietHoursEnd: 7,
        pushEnabled: false,
        pushBlockedReason: 'BLOQUÉ PAR : clé Firebase',
      );
}

Widget _appHarness({
  required String initialLocation,
  List<Override> overrides = const [],
}) {
  final router = GoRouter(
    initialLocation: initialLocation,
    routes: [
      GoRoute(
        path: AppRoutes.welcome,
        builder: (_, __) => const WelcomeScreen(),
      ),
      GoRoute(
        path: AppRoutes.onboarding,
        builder: (_, __) => const Scaffold(body: Text('Onboarding Wizard')),
      ),
      GoRoute(
        path: AppRoutes.login,
        builder: (_, __) => const LoginScreen(),
      ),
      GoRoute(
        path: AppRoutes.register,
        builder: (_, __) => const RegisterScreen(),
      ),
      GoRoute(
        path: AppRoutes.forgotPassword,
        builder: (_, __) =>
            const Scaffold(body: Text('Forgot Password Screen')),
      ),
      GoRoute(
        path: AppRoutes.verifyEmail,
        builder: (_, s) => Scaffold(
          body: Text('OTP ${s.uri.queryParameters['email'] ?? ''}'),
        ),
      ),
      GoRoute(
        path: AppRoutes.home,
        builder: (_, __) => const HomeScreen(),
      ),
      GoRoute(
        path: AppRoutes.ai,
        builder: (_, __) => const ChatScreen(),
      ),
      GoRoute(
        path: AppRoutes.planner,
        builder: (_, __) => const PlannerScreen(),
      ),
      GoRoute(
        path: AppRoutes.plannerCreate,
        builder: (_, __) => const Scaffold(body: Text('Create Plan')),
      ),
      GoRoute(
        path: AppRoutes.documentsLibrary,
        builder: (_, __) => const DocumentsLibraryScreen(),
      ),
      GoRoute(
        path: AppRoutes.myDownloads,
        builder: (_, __) => const MyDownloadsScreen(),
      ),
      GoRoute(
        path: '/documents/:id',
        builder: (_, s) =>
            DocumentDetailScreen(documentId: s.pathParameters['id']!),
      ),
      GoRoute(
        path: AppRoutes.pastPapers,
        builder: (_, __) => const PastPapersScreen(),
      ),
      GoRoute(
        path: AppRoutes.flashcards,
        builder: (_, __) => const FlashcardsScreen(),
        routes: [
          GoRoute(
            path: 'decks/:deckId',
            builder: (_, s) => ReviewScreen(deckId: s.pathParameters['deckId']!),
          ),
        ],
      ),
      GoRoute(
        path: '/mock-exams/create',
        builder: (_, __) => const CreateMockExamScreen(),
      ),
      GoRoute(
        path: '/mock-exams/:id/take',
        builder: (_, s) => TakeMockExamScreen(examId: s.pathParameters['id']!),
      ),
      GoRoute(
        path: '/mock-exams/:id/results',
        builder: (_, s) =>
            MockExamResultsScreen(examId: s.pathParameters['id']!),
      ),
      GoRoute(
        path: AppRoutes.progress,
        builder: (_, __) => const ProgressScreen(),
      ),
      GoRoute(
        path: AppRoutes.notifications,
        builder: (_, __) => const NotificationsScreen(),
      ),
      GoRoute(
        path: AppRoutes.notificationPreferences,
        builder: (_, __) => const NotificationPreferencesScreen(),
      ),
      GoRoute(
        path: AppRoutes.profile,
        builder: (_, __) => const ProfileScreen(),
      ),
      GoRoute(
        path: AppRoutes.settings,
        builder: (_, __) => const SettingsScreen(),
      ),
    ],
  );

  return ProviderScope(
    overrides: overrides,
    child: Consumer(
      builder: (context, ref, _) {
        final mode = ref.watch(themeModeProvider);
        final locale = ref.watch(localeProvider);
        return MaterialApp.router(
          theme: AppTheme.light,
          darkTheme: AppTheme.dark,
          themeMode: mode,
          locale: locale,
          supportedLocales: AppStrings.supportedLocales,
          localizationsDelegates: const [
            ...GlobalMaterialLocalizations.delegates,
            AppStrings.delegate,
          ],
          routerConfig: router,
        );
      },
    ),
  );
}

void main() {
  setUpAll(() {
    TestWidgetsFlutterBinding.ensureInitialized();
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('P-01 Welcome carousel advances and routes to onboarding',
      (tester) async {
    await tester.pumpWidget(_appHarness(initialLocation: AppRoutes.welcome));
    await tester.pumpAndSettle();

    expect(find.text('Bienvenue sur MINDORA'), findsOneWidget);
    await tester.tap(find.text('Passer'));
    await tester.pumpAndSettle();
    expect(find.text('Onboarding Wizard'), findsOneWidget);
  });

  testWidgets('P-02 Login authenticates user and lands on Home dashboard',
      (tester) async {
    final authRepo = _FlowAuthRepository();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.login,
        overrides: [
          authRepositoryProvider.overrideWithValue(authRepo),
          dashboardProvider.overrideWith(
            (_) async => const Dashboard(
              greetingName: 'Amina',
              streakDays: 7,
              readinessScore: 81,
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextField);
    await tester.enterText(fields.at(0), 'student@mindora.dev');
    await tester.enterText(fields.at(1), 'MindoraStudent2026!');
    await tester.pumpAndSettle();

    final signInBtn = find.text('Sign in');
    await tester.scrollUntilVisible(
      signInBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(signInBtn);
    await tester.tap(signInBtn);
    await tester.pumpAndSettle();

    expect(find.text('Welcome, Amina'), findsOneWidget);
  });

  testWidgets('P-03 Register validates form and navigates to OTP verification',
      (tester) async {
    final authRepo = _FlowAuthRepository();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.register,
        overrides: [authRepositoryProvider.overrideWithValue(authRepo)],
      ),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextField);
    await tester.enterText(fields.at(0), 'Jean Paul');
    await tester.enterText(fields.at(1), 'jean@mindora.dev');
    await tester.enterText(fields.at(2), 'StrongPass2026!');
    await tester.enterText(fields.at(3), 'StrongPass2026!');
    await tester.pumpAndSettle();

    final checkbox = find.byType(Checkbox);
    await tester.scrollUntilVisible(
      checkbox,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(checkbox);
    await tester.tap(checkbox);
    await tester.pumpAndSettle();

    final createBtn = find.text('Create account');
    await tester.scrollUntilVisible(
      createBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(createBtn);
    await tester.tap(createBtn);
    await tester.pumpAndSettle();

    expect(find.text('OTP jean@mindora.dev'), findsOneWidget);
  });

  testWidgets('P-04 & P-05 Home dashboard renders countdown, streak & quick actions',
      (tester) async {
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.home,
        overrides: [
          dashboardProvider.overrideWith(
            (_) async => Dashboard(
              greetingName: 'Amina',
              streakDays: 7,
              readinessScore: 81,
              examCountdown: ExamCountdown(
                examName: 'Baccalauréat C',
                targetDate: DateTime.now().add(const Duration(days: 30)),
                daysRemaining: 30,
              ),
              todayFocus: const TodayFocus(
                sessionId: 's1',
                title: 'Nombres complexes',
                subject: 'Mathematics',
                durationMinutes: 45,
              ),
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Baccalauréat C'), findsOneWidget);
    expect(find.text('7 days'), findsOneWidget);
    expect(find.text('Nombres complexes'), findsOneWidget);
  });

  testWidgets('P-06 Document library browses, downloads with credits, shows My Downloads',
      (tester) async {
    final docRepo = _FlowDocumentsRepository();
    final dlStore = _FlowDownloadsStore();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.documentsLibrary,
        overrides: [
          documentsRepositoryProvider.overrideWithValue(docRepo),
          localDownloadsStoreProvider.overrideWithValue(dlStore),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Baccalauréat C Mathématiques'), findsOneWidget);
    await tester.tap(find.text('Baccalauréat C Mathématiques'));
    await tester.pumpAndSettle();

    final downloadBtn = find.text('Download');
    await tester.scrollUntilVisible(
      downloadBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(downloadBtn);
    await tester.pumpAndSettle();

    expect(docRepo.balance, 2);
    expect(dlStore.items.length, 1);
  });

  testWidgets('P-07 Past Papers lists published exam sheets', (tester) async {
    final paperApi = _FlowPaperApi();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.pastPapers,
        overrides: [publicPaperApiProvider.overrideWithValue(paperApi)],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('GCE A-Level Physics Paper 2'), findsOneWidget);
  });

  testWidgets('P-08 AI Tutor streams SSE tokens and renders RAG sources',
      (tester) async {
    final chatRepo = _FlowChatRepository();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.ai,
        overrides: [chatRepositoryProvider.overrideWithValue(chatRepo)],
      ),
    );
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), 'Newton second law?');
    await tester.tap(find.byIcon(Icons.send));
    await tester.pumpAndSettle();

    expect(find.textContaining('F = ma.'), findsOneWidget);
    expect(find.text('Sources from your documents'), findsOneWidget);
  });

  testWidgets('P-09 Planner lists active study plans', (tester) async {
    final plannerRepo = _FlowPlannerRepository();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.planner,
        overrides: [plannerRepositoryProvider.overrideWithValue(plannerRepo)],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Sprint Baccalauréat C'), findsOneWidget);
  });

  testWidgets('P-10 Flashcards SM-2 deck opens review and submits quality rating',
      (tester) async {
    final flashApi = _FlowFlashcardApi();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.flashcards,
        overrides: [flashcardApiProvider.overrideWithValue(flashApi)],
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Complex Numbers'));
    await tester.pumpAndSettle();

    expect(find.text('What is i^2?'), findsOneWidget);
    await tester.tap(find.text('Voir la réponse'));
    await tester.pumpAndSettle();
    expect(find.text('-1'), findsOneWidget);

    await tester.tap(find.text('Facile'));
    await tester.pumpAndSettle();
    expect(flashApi.lastQuality, 5);
  });

  testWidgets('P-11 Mock exam runs timer, locks answer, and renders server results',
      (tester) async {
    final examRepo = _FlowMockExamRepository();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: '/mock-exams/me-1/take',
        overrides: [mockExamRepositoryProvider.overrideWithValue(examRepo)],
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('4'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Lock answer'));
    await tester.pumpAndSettle();
    expect(find.text('Locked'), findsOneWidget);

    await tester.tap(find.text('Finish'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Finish').last);
    await tester.pumpAndSettle();

    expect(find.text('100%'), findsOneWidget);
    expect(find.text('Arithmetic'), findsOneWidget);
  });

  testWidgets('P-12 Progress screen shows streak, readiness and 30d/90d activity',
      (tester) async {
    final progressRepo = _FlowProgressRepository();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.progress,
        overrides: [progressRepositoryProvider.overrideWithValue(progressRepo)],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('7 d'), findsOneWidget);
    expect(find.text('81%'), findsOneWidget);
  });

  testWidgets('P-13 Notifications inbox marks read and displays Firebase notice',
      (tester) async {
    final notifRepo = _FlowNotificationsRepository();
    await tester.pumpWidget(
      _appHarness(
        initialLocation: AppRoutes.notifications,
        overrides: [
          notificationsRepositoryProvider.overrideWithValue(notifRepo),
        ],
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Mark all read'));
    await tester.pumpAndSettle();
    expect(notifRepo.markedAll, isTrue);

    await tester.tap(find.byIcon(Icons.tune_outlined));
    await tester.pumpAndSettle();
    expect(find.text('BLOQUÉ PAR : clé Firebase'), findsOneWidget);
  });

  testWidgets('P-14 Settings switches ThemeMode and Locale FR/EN cleanly',
      (tester) async {
    await tester.pumpWidget(_appHarness(initialLocation: AppRoutes.settings));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Dark'));
    await tester.pumpAndSettle();

    final frenchTile = find.text('Français');
    await tester.scrollUntilVisible(
      frenchTile,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(frenchTile);
    await tester.pumpAndSettle();

    expect(find.text('Paramètres'), findsOneWidget);
  });
}
