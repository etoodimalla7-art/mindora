import '../../features/documents/presentation/screens/upload_file_screen.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/admin/presentation/admin_shell.dart';
import '../../features/admin/presentation/screens/admin_dashboard_screen.dart';
import '../../features/admin/presentation/screens/admin_papers_screen.dart';
import '../../features/admin/presentation/screens/admin_users_screen.dart';
import '../../features/admin/presentation/screens/admin_document_detail_screen.dart';
import '../../features/admin/presentation/screens/admin_moderation_screen.dart';
import '../../features/ai/presentation/screens/chat_screen.dart';
import '../../features/auth/data/otp_api.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/register_screen.dart';
import '../../features/auth/presentation/otp_screen.dart';
import '../../core/network/api_client.dart';
import '../../l10n/app_strings.dart';
import '../../features/documents/presentation/screens/document_detail_screen.dart';
import '../../features/documents/presentation/screens/documents_home_screen.dart';
import '../../features/documents/presentation/screens/documents_library_screen.dart';
import '../../features/documents/presentation/screens/my_downloads_screen.dart';
import '../../features/flashcards/presentation/screens/flashcards_screen.dart';
import '../../features/flashcards/presentation/screens/review_screen.dart';
import '../../features/documents/presentation/screens/my_contributions_screen.dart';
import '../../features/documents/presentation/screens/upload_description_screen.dart';
import '../../features/documents/presentation/screens/upload_metadata_screen.dart';
import '../../features/documents/presentation/screens/upload_progress_screen.dart';
import '../../features/papers/presentation/screens/past_papers_screen.dart';
import '../../features/home/presentation/home_screen.dart';
import '../../features/mock_exams/presentation/screens/create_mock_exam_screen.dart';
import '../../features/mock_exams/presentation/screens/mock_exam_results_screen.dart';
import '../../features/mock_exams/presentation/screens/mock_exams_list_screen.dart';
import '../../features/mock_exams/presentation/screens/take_mock_exam_screen.dart';
import '../../features/notifications/presentation/screens/notification_preferences_screen.dart';
import '../../features/notifications/presentation/screens/notifications_screen.dart';
import '../../features/onboarding/presentation/onboarding_screen.dart';
import '../../features/onboarding/presentation/welcome_screen.dart';
import '../../features/planner/presentation/screens/create_exam_plan_screen.dart';
import '../../features/planner/presentation/screens/create_plan_screen.dart';
import '../../features/planner/presentation/screens/plan_detail_screen.dart';
import '../../features/planner/presentation/screens/planner_screen.dart';
import '../../features/profile/presentation/profile_screen.dart';
import '../../features/progress/presentation/screens/progress_screen.dart';
import '../../features/study_groups/presentation/screens/group_chat_screen.dart';
import '../../features/study_groups/presentation/screens/group_members_screen.dart';
import '../../features/direct_messages/presentation/screens/dm_chat_screen.dart';
import '../../features/direct_messages/presentation/screens/dm_list_screen.dart';
import '../../features/study_groups/presentation/screens/groups_list_screen.dart';
import '../../features/subscription/presentation/screens/checkout_screen.dart';
import '../../features/subscription/presentation/screens/manage_subscription_screen.dart';
import '../../features/subscription/presentation/screens/payment_result_screen.dart';
import '../../features/subscription/presentation/screens/plans_screen.dart';
import '../../features/shell/presentation/app_shell.dart';
import '../../features/splash/presentation/splash_screen.dart';
import '../../features/settings/presentation/screens/settings_screen.dart';
import '../../features/styleguide/presentation/styleguide_screen.dart';
import '../../features/debug/presentation/push_debug_screen.dart';
import 'routes.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: AppRoutes.splash,
    debugLogDiagnostics: false,
    routes: [
      GoRoute(
        path: AppRoutes.flashcards,
        name: 'flashcards',
        builder: (_, __) => const FlashcardsScreen(),
        routes: [
          GoRoute(
            path: 'decks/:deckId',
            name: 'reviewDeck',
            builder: (context, state) {
              final deckId = state.pathParameters['deckId']!;
              return ReviewScreen(deckId: deckId);
            },
          ),
        ],
      ),
      GoRoute(
        path: AppRoutes.splash,
        name: 'splash',
        builder: (_, __) => const SplashScreen(),
      ),
      GoRoute(
        path: AppRoutes.verifyEmail,
        name: 'verifyEmail',
        builder: (context, state) {
          final email = (state.uri.queryParameters['email'] ?? '').toString();
          final purpose =
              (state.uri.queryParameters['purpose'] ?? 'verify_email').toString();
          return OtpScreen(email: email, purpose: purpose);
        },
      ),
      GoRoute(
        path: AppRoutes.forgotPassword,
        name: 'forgotPassword',
        builder: (_, __) => const _ForgotPasswordScreen(),
      ),
      GoRoute(
        path: AppRoutes.register,
        name: 'register',
        builder: (_, __) => const RegisterScreen(),
      ),
      GoRoute(
        path: AppRoutes.login,
        name: 'login',
        builder: (_, __) => const LoginScreen(),
      ),
      GoRoute(
        path: AppRoutes.welcome,
        name: 'welcome',
        builder: (_, __) => const WelcomeScreen(),
      ),
      GoRoute(
        path: AppRoutes.onboarding,
        name: 'onboarding',
        builder: (_, __) => const OnboardingScreen(),
      ),
      GoRoute(
        path: AppRoutes.styleguide,
        name: 'styleguide',
        builder: (_, __) => const StyleguideScreen(),
      ),
      GoRoute(
        path: AppRoutes.settings,
        name: 'settings',
        builder: (_, __) => const SettingsScreen(),
      ),
      GoRoute(
        path: AppRoutes.debugPush,
        name: 'debugPush',
        builder: (_, __) => const PushDebugScreen(),
      ),
      GoRoute(
        path: AppRoutes.progress,
        name: 'progress',
        builder: (_, __) => const ProgressScreen(),
      ),
      GoRoute(
        path: AppRoutes.notifications,
        name: 'notifications',
        builder: (_, __) => const NotificationsScreen(),
      ),
      GoRoute(
        path: AppRoutes.notificationPreferences,
        name: 'notificationPreferences',
        builder: (_, __) => const NotificationPreferencesScreen(),
      ),

      // Documents
      GoRoute(
        path: '/documents/upload/file',
        builder: (_, __) => const UploadFileScreen(),
      ),
      GoRoute(
        path: '/documents/upload/metadata',
        builder: (_, state) {
          final file = state.extra as PickedFile;
          return UploadMetadataScreen(file: file);
        },
      ),
      GoRoute(
        path: '/documents/upload/description',
        builder: (_, state) {
          final payload = state.extra as Map<String, dynamic>;
          return UploadDescriptionScreen(payload: payload);
        },
      ),
      GoRoute(
        path: '/documents/progress/:id',
        builder: (_, state) =>
            UploadProgressScreen(documentId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: AppRoutes.pastPapers,
        builder: (_, __) => const PastPapersScreen(),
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
        path: '/documents/mine',
        builder: (_, __) => const MyContributionsScreen(),
      ),
      GoRoute(
        path: '/documents/:id',
        builder: (_, state) =>
            DocumentDetailScreen(documentId: state.pathParameters['id']!),
      ),

      // Phase 13 — Group chat (full screen, outside ShellRoute)
      GoRoute(
        path: '/groups/:id',
        name: 'groupChat',
        builder: (_, state) =>
            GroupChatScreen(groupId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/groups/:id/members',
        name: 'groupMembers',
        builder: (_, state) =>
            GroupMembersScreen(groupId: state.pathParameters['id']!),
      ),

      // Phase 13.7 — Direct messages
      GoRoute(
        path: '/messages',
        name: 'dmList',
        builder: (_, __) => const DmListScreen(),
      ),
      GoRoute(
        path: '/messages/:id',
        name: 'dmChat',
        builder: (_, state) =>
            DmChatScreen(conversationId: state.pathParameters['id']!),
      ),

      // Admin
      ShellRoute(
        builder: (_, __, child) => AdminShell(child: child),
        routes: [
          GoRoute(
            path: AppRoutes.adminDashboard,
            name: 'adminDashboard',
            builder: (_, __) => const AdminDashboardScreen(),
          ),
          GoRoute(
            path: AppRoutes.adminUsers,
            name: 'adminUsers',
            builder: (_, __) => const AdminUsersScreen(),
          ),
          GoRoute(
            path: AppRoutes.adminPapers,
            name: 'adminPapers',
            builder: (_, __) => const AdminPapersScreen(),
          ),
        ],
      ),
      GoRoute(
        path: '/admin/moderation',
        builder: (_, __) => const AdminModerationScreen(),
      ),
      GoRoute(
        path: '/admin/documents/:id',
        builder: (_, state) => AdminDocumentDetailScreen(
          documentId: state.pathParameters['id']!,
        ),
      ),

      GoRoute(
        path: '/mock-exams',
        builder: (_, __) => const MockExamsListScreen(),
        routes: [
          GoRoute(
            path: 'create',
            builder: (_, __) => const CreateMockExamScreen(),
          ),
          GoRoute(
            path: ':id',
            builder: (_, state) => TakeMockExamScreen(
              examId: state.pathParameters['id']!,
            ),
          ),
          GoRoute(
            path: ':id/take',
            builder: (_, state) => TakeMockExamScreen(
              examId: state.pathParameters['id']!,
            ),
          ),
          GoRoute(
            path: ':id/results',
            builder: (_, state) => MockExamResultsScreen(
              examId: state.pathParameters['id']!,
            ),
          ),
        ],
      ),
      GoRoute(
        path: '/subscription/plans',
        builder: (_, __) => const PlansScreen(),
      ),
      GoRoute(
        path: '/subscription/checkout/:planCode',
        builder: (_, state) => CheckoutScreen(
          planCode: state.pathParameters['planCode']!,
        ),
      ),
      GoRoute(
        path: '/subscription/return/:reference',
        builder: (_, state) => PaymentResultScreen(
          reference: state.pathParameters['reference']!,
        ),
      ),
      GoRoute(
        path: '/subscription/manage',
        builder: (_, __) => const ManageSubscriptionScreen(),
      ),
      ShellRoute(
        builder: (context, state, child) => AppShell(child: child),
        routes: [
          GoRoute(
            path: AppRoutes.home,
            name: 'home',
            builder: (_, __) => const HomeScreen(),
          ),
          GoRoute(
            path: AppRoutes.ai,
            name: 'ai',
            builder: (_, __) => const ChatScreen(),
          ),
          GoRoute(
            path: AppRoutes.planner,
            name: 'planner',
            builder: (_, __) => const PlannerScreen(),
            routes: [
              GoRoute(
                path: 'create',
                builder: (_, __) => const CreatePlanScreen(),
                routes: [
                  GoRoute(
                    path: 'exam',
                    builder: (_, __) => const CreateExamPlanScreen(),
                  ),
                  GoRoute(
                    path: 'subject',
                    builder: (_, __) => const CreateExamPlanScreen(),
                  ),
                ],
              ),
              GoRoute(
                path: 'plans/:id',
                builder: (_, state) =>
                    PlanDetailScreen(planId: state.pathParameters['id']!),
              ),
            ],
          ),
          GoRoute(
            path: AppRoutes.learn,
            name: 'learn',
            builder: (_, __) => const DocumentsHomeScreen(),
          ),
          // Phase 13 — Groups list (inside ShellRoute so bottom nav stays)
          GoRoute(
            path: AppRoutes.studyGroups,
            name: 'studyGroups',
            builder: (_, __) => const GroupsListScreen(),
          ),
          GoRoute(
            path: AppRoutes.profile,
            name: 'profile',
            builder: (_, __) => const ProfileScreen(),
          ),
        ],
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline, size: 40),
              const SizedBox(height: 12),
              Text('Page not found\n${state.uri}',
                  textAlign: TextAlign.center),
            ],
          ),
        ),
      ),
    ),
  );
});

class _ForgotPasswordScreen extends ConsumerStatefulWidget {
  const _ForgotPasswordScreen();

  @override
  ConsumerState<_ForgotPasswordScreen> createState() =>
      _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<_ForgotPasswordScreen> {
  final _emailCtrl = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _emailCtrl.dispose();
    super.dispose();
  }

  Future<void> _sendCode() async {
    final email = _emailCtrl.text.trim();
    if (!email.contains('@')) {
      setState(() {
        _error = AppStrings.of(context).isFr
            ? 'Entrez une adresse e-mail valide.'
            : 'Enter a valid email address.';
      });
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await OtpApi(ref.read(dioProvider)).sendOtp(
        email: email,
        purpose: 'reset_password',
      );
      if (!mounted) return;
      context.push(
        '${AppRoutes.verifyEmail}?email=${Uri.encodeComponent(email)}&purpose=reset_password',
      );
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = AppStrings.of(context).isFr
            ? 'Impossible d’envoyer le code pour le moment.'
            : 'Could not send reset code right now.';
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = AppStrings.of(context);
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        title: Text(s.isFr ? 'Mot de passe oublié' : 'Forgot password'),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                s.isFr
                    ? 'Saisissez votre adresse e-mail pour recevoir un code de vérification à 6 chiffres.'
                    : 'Enter your email address to receive a 6-digit verification code.',
                style: theme.textTheme.bodyMedium,
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _emailCtrl,
                keyboardType: TextInputType.emailAddress,
                decoration: InputDecoration(
                  labelText: 'Email',
                  hintText: 'student@mindora.dev',
                  errorText: _error,
                ),
              ),
              const SizedBox(height: 20),
              FilledButton(
                onPressed: _busy ? null : _sendCode,
                child: _busy
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : Text(s.isFr ? 'Envoyer le code' : 'Send code'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
