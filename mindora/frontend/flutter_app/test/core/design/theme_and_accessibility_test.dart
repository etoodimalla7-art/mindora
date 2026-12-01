import 'dart:math' as math;

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mindora_app/core/design/theme/app_theme.dart';
import 'package:mindora_app/core/design/widgets/widgets.dart';
import 'package:mindora_app/features/home/data/dashboard_providers.dart';
import 'package:mindora_app/features/home/domain/dashboard_models.dart';
import 'package:mindora_app/features/home/presentation/home_screen.dart';
import 'package:mindora_app/features/notifications/data/notifications_providers.dart';
import 'package:mindora_app/features/notifications/data/notifications_repository.dart';
import 'package:mindora_app/features/notifications/domain/notification_models.dart';
import 'package:mindora_app/features/notifications/presentation/screens/notification_preferences_screen.dart';
import 'package:mindora_app/features/notifications/presentation/screens/notifications_screen.dart';
import 'package:mindora_app/features/progress/data/progress_providers.dart';
import 'package:mindora_app/features/progress/data/progress_repository.dart';
import 'package:mindora_app/features/progress/domain/progress_models.dart';
import 'package:mindora_app/features/progress/presentation/screens/progress_screen.dart';
import 'package:mindora_app/features/settings/presentation/screens/settings_screen.dart';
import 'package:mindora_app/l10n/app_strings.dart';

double _contrastRatio(Color a, Color b) {
  final l1 = a.computeLuminance();
  final l2 = b.computeLuminance();
  final bright = math.max(l1, l2);
  final dark = math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

class _StubProgressRepo extends ProgressRepository {
  _StubProgressRepo() : super(Dio());

  @override
  Future<UserProgressSummary> fetchMyProgress() async =>
      const UserProgressSummary(
        userId: 'u-1',
        currentStreak: 4,
        longestStreak: 10,
        totalXp: 250,
        totalMinutes: 120,
        sessionsCompleted: 5,
        flashcardsReviewed: 20,
        examsCompleted: 1,
        readinessScore: 76,
        readinessBreakdown: ReadinessBreakdown(
          knowledge: 0.78,
          practice: 0.72,
          retention: 0.80,
          consistency: 0.74,
        ),
        topics: [
          TopicMastery(
            subject: 'Mathematics',
            topic: 'Derivatives',
            mastery: 0.85,
            minutesStudied: 60,
          ),
        ],
      );

  @override
  Future<ProgressHistory> fetchHistory({int days = 30}) async =>
      ProgressHistory(
        days: days,
        currentStreak: 4,
        longestStreak: 10,
        activeDays: 6,
        heatmap: List.generate(
          days,
          (i) => HeatmapDay(
            date: '2026-11-${(i % 28 + 1).toString().padLeft(2, '0')}',
            minutes: i.isEven ? 30 : 0,
            activityLevel: i.isEven ? 2 : 0,
          ),
        ),
      );

  @override
  Future<ProgressRecommendation> fetchRecommendation() async =>
      const ProgressRecommendation(
        actionType: 'review_weak_topic',
        subject: 'Physics',
        topic: 'Optics',
        title: 'Review Optics',
        reason: 'Strengthen ray diagrams',
        estimatedMinutes: 25,
        deepLink: '/tutor',
      );
}

class _StubNotificationsRepo extends NotificationsRepository {
  _StubNotificationsRepo() : super(Dio());

  @override
  Future<List<AppNotification>> listNotifications({int limit = 50}) async =>
      const [];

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

Widget _buildThemedHarness(
  Widget child, {
  required ThemeData theme,
  double textScale = 1.0,
  List<Override> overrides = const [],
}) {
  final router = GoRouter(
    initialLocation: '/test',
    routes: [
      GoRoute(path: '/test', builder: (_, __) => child),
      GoRoute(path: '/ai', builder: (_, __) => const Scaffold()),
      GoRoute(path: '/planner', builder: (_, __) => const Scaffold()),
      GoRoute(path: '/planner/create', builder: (_, __) => const Scaffold()),
      GoRoute(path: '/mock-exams', builder: (_, __) => const Scaffold()),
      GoRoute(path: '/flashcards', builder: (_, __) => const Scaffold()),
      GoRoute(path: '/progress', builder: (_, __) => const Scaffold()),
      GoRoute(path: '/notifications', builder: (_, __) => const Scaffold()),
      GoRoute(
        path: '/notifications/preferences',
        builder: (_, __) => const Scaffold(),
      ),
    ],
  );
  return ProviderScope(
    overrides: overrides,
    child: MaterialApp.router(
      theme: theme,
      locale: const Locale('fr'),
      supportedLocales: AppStrings.supportedLocales,
      localizationsDelegates: const [
        ...GlobalMaterialLocalizations.delegates,
        AppStrings.delegate,
      ],
      builder: (context, widget) => MediaQuery(
        data: MediaQuery.of(context).copyWith(
          textScaler: TextScaler.linear(textScale),
        ),
        child: widget!,
      ),
      routerConfig: router,
    ),
  );
}

void main() {
  testWidgets('C5 WCAG 4.5:1 contrast passes on Light and Dark AppTheme',
      (tester) async {
    for (final theme in [AppTheme.light, AppTheme.dark]) {
      final cs = theme.colorScheme;
      expect(
        _contrastRatio(cs.onSurface, cs.surface),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        _contrastRatio(cs.onPrimary, cs.primary),
        greaterThanOrEqualTo(4.5),
      );
    }
  });

  testWidgets('C5 interactive controls satisfy 48px minimum tap target',
      (tester) async {
    await tester.pumpWidget(
      _buildThemedHarness(
        Scaffold(
          body: Column(
            children: [
              AppButton(label: 'Action', onPressed: () {}),
              TextButton(onPressed: () {}, child: const Text('Lien')),
              IconButton(
                onPressed: () {},
                icon: const Icon(Icons.notifications_none),
              ),
              AppListTile(
                title: 'Profil',
                subtitle: 'Voir les détails',
                onTap: () {},
              ),
            ],
          ),
        ),
        theme: AppTheme.light,
      ),
    );
    await tester.pumpAndSettle();

    expect(
      tester.getSize(find.byType(FilledButton)).height,
      greaterThanOrEqualTo(48),
    );
    expect(
      tester.getSize(find.byType(TextButton)).height,
      greaterThanOrEqualTo(48),
    );
    expect(
      tester.getSize(find.byType(IconButton)).height,
      greaterThanOrEqualTo(48),
    );
    expect(
      tester.getSize(find.byType(IconButton)).width,
      greaterThanOrEqualTo(48),
    );
    expect(
      tester.getSize(find.byType(AppListTile)).height,
      greaterThanOrEqualTo(48),
    );
  });

  testWidgets(
      'C5 key screens render cleanly in Light & Dark themes at 130% text scale',
      (tester) async {
    final progressRepo = _StubProgressRepo();
    final notifRepo = _StubNotificationsRepo();

    final screens = <Widget>[
      const HomeScreen(),
      const ProgressScreen(),
      const NotificationsScreen(),
      const NotificationPreferencesScreen(),
      const SettingsScreen(),
    ];

    for (final theme in [AppTheme.light, AppTheme.dark]) {
      for (final screen in screens) {
        await tester.pumpWidget(
          _buildThemedHarness(
            screen,
            theme: theme,
            textScale: 1.3,
            overrides: [
              dashboardProvider.overrideWith(
                (_) async => const Dashboard(
                  greetingName: 'Amina',
                  streakDays: 4,
                  readinessScore: 76,
                ),
              ),
              progressRepositoryProvider.overrideWithValue(progressRepo),
              notificationsRepositoryProvider.overrideWithValue(notifRepo),
            ],
          ),
        );
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);
      }
    }
  });

  testWidgets('C5 SettingsScreen opens Terms and Privacy dialogs cleanly',
      (tester) async {
    await tester.pumpWidget(
      _buildThemedHarness(
        const SettingsScreen(),
        theme: AppTheme.dark,
        textScale: 1.3,
      ),
    );
    await tester.pumpAndSettle();

    final termsTile = find.text('Conditions d’utilisation');
    await tester.scrollUntilVisible(
      termsTile,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(termsTile);
    await tester.pumpAndSettle();

    expect(find.textContaining('mindora.dev/terms'), findsOneWidget);
    await tester.tap(find.text('Fermer'));
    await tester.pumpAndSettle();

    final privacyTile = find.text('Politique de confidentialité');
    await tester.scrollUntilVisible(
      privacyTile,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(privacyTile);
    await tester.pumpAndSettle();
    expect(find.textContaining('mindora.dev/privacy'), findsOneWidget);
  });
}
