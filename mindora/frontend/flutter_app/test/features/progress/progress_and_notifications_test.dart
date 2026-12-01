import 'package:dio/dio.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:mindora_app/core/design/theme/app_theme.dart';
import 'package:mindora_app/core/router/routes.dart';
import 'package:mindora_app/features/home/domain/dashboard_models.dart';
import 'package:mindora_app/features/notifications/data/notifications_providers.dart';
import 'package:mindora_app/features/notifications/data/notifications_repository.dart';
import 'package:mindora_app/features/notifications/domain/notification_models.dart';
import 'package:mindora_app/features/notifications/presentation/screens/notification_preferences_screen.dart';
import 'package:mindora_app/features/notifications/presentation/screens/notifications_screen.dart';
import 'package:mindora_app/features/progress/data/progress_providers.dart';
import 'package:mindora_app/features/progress/data/progress_repository.dart';
import 'package:mindora_app/features/progress/domain/progress_models.dart';
import 'package:mindora_app/features/progress/presentation/screens/progress_screen.dart';
import 'package:mindora_app/l10n/app_strings.dart';

class _FakeProgressRepository extends ProgressRepository {
  _FakeProgressRepository() : super(Dio());

  int lastDaysRequested = 0;

  @override
  Future<UserProgressSummary> fetchMyProgress() async {
    return UserProgressSummary(
      userId: 'user-1',
      currentStreak: 5,
      longestStreak: 12,
      totalXp: 420,
      totalMinutes: 185,
      sessionsCompleted: 6,
      flashcardsReviewed: 32,
      examsCompleted: 2,
      readinessScore: 72,
      readinessBreakdown: const ReadinessBreakdown(
        knowledge: 0.75,
        practice: 0.68,
        retention: 0.80,
        consistency: 0.65,
      ),
      topics: [
        TopicMastery(
          subject: 'Mathematics',
          topic: 'Integrals',
          mastery: 0.82,
          minutesStudied: 90,
          lastReviewedAt: DateTime.utc(2026, 11, 20),
        ),
        TopicMastery(
          subject: 'Physics',
          topic: 'Waves',
          mastery: 0.45,
          minutesStudied: 45,
          lastReviewedAt: DateTime.utc(2026, 11, 19),
        ),
      ],
    );
  }

  @override
  Future<ProgressHistory> fetchHistory({int days = 30}) async {
    lastDaysRequested = days;
    return ProgressHistory(
      days: days,
      currentStreak: 5,
      longestStreak: 12,
      activeDays: days == 90 ? 18 : 9,
      heatmap: List.generate(
        days,
        (i) => HeatmapDay(
          date: '2026-11-${(i % 28 + 1).toString().padLeft(2, '0')}',
          minutes: i % 3 == 0 ? 35 : 0,
          activityLevel: i % 3 == 0 ? 2 : 0,
        ),
      ),
    );
  }

  @override
  Future<ProgressRecommendation> fetchRecommendation() async {
    return const ProgressRecommendation(
      actionType: 'review_weak_topic',
      subject: 'Physics',
      topic: 'Waves',
      title: 'Strengthen Waves (Physics)',
      reason: 'Current mastery is 45%. A 30-minute review will boost readiness.',
      estimatedMinutes: 30,
      deepLink: '/tutor',
    );
  }
}

class _FakeNotificationsRepository extends NotificationsRepository {
  _FakeNotificationsRepository() : super(Dio());

  bool markAllCalled = false;
  NotificationPreferences? savedPreferences;
  List<AppNotification> items = [
    AppNotification(
      id: 'notif-1',
      type: 'session_reminder',
      title: 'Time to study Calculus',
      body: 'Your 30-minute session starts in 15 min.',
      deepLink: '/planner',
      status: 'sent',
      createdAt: DateTime.utc(2026, 11, 20, 10),
    ),
  ];

  NotificationPreferences prefs = const NotificationPreferences(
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

  @override
  Future<List<AppNotification>> listNotifications({int limit = 50}) async =>
      items;

  @override
  Future<int> markRead({List<String>? notificationIds}) async {
    markAllCalled = true;
    items = [
      for (final n in items) n.copyWith(readAt: DateTime.utc(2026, 11, 20, 12)),
    ];
    return items.length;
  }

  @override
  Future<AppNotification> markSingleRead(String id) async {
    items = [
      for (final n in items)
        n.id == id ? n.copyWith(readAt: DateTime.utc(2026, 11, 20, 12)) : n,
    ];
    return items.firstWhere((n) => n.id == id);
  }

  @override
  Future<NotificationPreferences> getPreferences() async => prefs;

  @override
  Future<NotificationPreferences> updatePreferences(
    NotificationPreferences updated,
  ) async {
    savedPreferences = updated;
    prefs = updated;
    return prefs;
  }
}

Widget _wrapRouter(
  _FakeProgressRepository progressRepo,
  _FakeNotificationsRepository notifRepo, {
  required String initialLocation,
}) {
  final router = GoRouter(
    initialLocation: initialLocation,
    routes: [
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
        path: AppRoutes.ai,
        builder: (_, __) => const Scaffold(body: Text('AI Tutor Screen')),
      ),
      GoRoute(
        path: AppRoutes.planner,
        builder: (_, __) => const Scaffold(body: Text('Planner Screen')),
      ),
    ],
  );

  return ProviderScope(
    overrides: [
      progressRepositoryProvider.overrideWithValue(progressRepo),
      notificationsRepositoryProvider.overrideWithValue(notifRepo),
    ],
    child: MaterialApp.router(
      theme: AppTheme.light,
      locale: const Locale('en'),
      supportedLocales: AppStrings.supportedLocales,
      localizationsDelegates: const [AppStrings.delegate],
      routerConfig: router,
    ),
  );
}

void main() {
  testWidgets(
      'C4 ProgressScreen displays streaks, readiness, recommendation, and 30d/90d heatmap',
      (tester) async {
    final progressRepo = _FakeProgressRepository();
    final notifRepo = _FakeNotificationsRepository();

    await tester.pumpWidget(
      _wrapRouter(
        progressRepo,
        notifRepo,
        initialLocation: AppRoutes.progress,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('5 d'), findsOneWidget);
    expect(find.text('12 d'), findsOneWidget);
    expect(find.text('420'), findsOneWidget);
    expect(find.text('185 min'), findsOneWidget);
    expect(find.text('72%'), findsOneWidget);

    final recTitle = find.text('Strengthen Waves (Physics)');
    await tester.scrollUntilVisible(
      recTitle,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(recTitle, findsOneWidget);

    final active30 = find.text('9 active days (30d)');
    await tester.scrollUntilVisible(
      active30,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(active30, findsOneWidget);

    final days90Btn = find.text('90 days');
    await tester.scrollUntilVisible(
      days90Btn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(days90Btn);
    await tester.pumpAndSettle();
    await tester.tap(days90Btn, warnIfMissed: false);
    await tester.pumpAndSettle();
    expect(progressRepo.lastDaysRequested, 90);
    expect(find.text('18 active days (90d)'), findsOneWidget);

    final masteryHeading = find.text('Integrals');
    await tester.scrollUntilVisible(
      masteryHeading,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(masteryHeading, findsOneWidget);
    expect(find.text('82%'), findsOneWidget);
  });

  testWidgets(
      'C4 Notifications inbox marks all read and preferences update daily cap & Firebase notice',
      (tester) async {
    final progressRepo = _FakeProgressRepository();
    final notifRepo = _FakeNotificationsRepository();

    await tester.pumpWidget(
      _wrapRouter(
        progressRepo,
        notifRepo,
        initialLocation: AppRoutes.notifications,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Time to study Calculus'), findsOneWidget);

    await tester.tap(find.text('Mark all read'));
    await tester.pumpAndSettle();
    expect(notifRepo.markAllCalled, isTrue);

    await tester.tap(find.byIcon(Icons.tune_outlined));
    await tester.pumpAndSettle();

    expect(find.text('BLOQUÉ PAR : clé Firebase'), findsOneWidget);

    final countdownSwitch = find.text('Exam countdown alerts');
    await tester.scrollUntilVisible(
      countdownSwitch,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(countdownSwitch);
    await tester.tap(countdownSwitch);
    await tester.pumpAndSettle();

    final capText = find.text('Daily notification cap: 3');
    await tester.scrollUntilVisible(
      capText,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(capText, findsOneWidget);

    final saveBtn = find.text('Save');
    await tester.scrollUntilVisible(
      saveBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(saveBtn);
    await tester.pumpAndSettle();
    await tester.tap(saveBtn);
    await tester.pumpAndSettle();

    expect(notifRepo.savedPreferences?.examCountdown, isFalse);
    expect(find.text('Notification preferences saved.'), findsOneWidget);
  });
}
