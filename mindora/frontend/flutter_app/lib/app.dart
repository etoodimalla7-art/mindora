import 'package:cupertino_ui/cupertino_ui.dart' show GlobalCupertinoLocalizations;
import 'package:flutter_localizations/flutter_localizations.dart'
    show GlobalWidgetsLocalizations;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:responsive_framework/responsive_framework.dart';

import 'core/config/app_config.dart';
import 'core/design/theme/app_theme.dart';
import 'core/design/theme/theme_mode_provider.dart';
import 'core/locale/locale_provider.dart';
import 'core/notifications/push_listener.dart';
import 'core/router/app_router.dart';
import 'l10n/app_strings.dart';

class MindoraApp extends ConsumerWidget {
  const MindoraApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);
    final locale = ref.watch(localeProvider);
    final themeMode = ref.watch(themeModeProvider);

    return MaterialApp.router(
      title: AppConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: themeMode,
      routerConfig: router,
      locale: locale,
      supportedLocales: AppStrings.supportedLocales,
      localizationsDelegates: const [
        AppStrings.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      builder: (context, child) {
        final media = MediaQuery.of(context);
        final clamped = media.textScaler.clamp(
          minScaleFactor: 0.9,
          maxScaleFactor: 1.4,
        );
        // Safety: clamp viewInsets/padding to non-negative (Flutter Web keyboard bug)
        final safeInsets = EdgeInsets.fromLTRB(
          media.viewInsets.left.clamp(0.0, double.infinity),
          media.viewInsets.top.clamp(0.0, double.infinity),
          media.viewInsets.right.clamp(0.0, double.infinity),
          media.viewInsets.bottom.clamp(0.0, double.infinity),
        );
        final safePadding = EdgeInsets.fromLTRB(
          media.padding.left.clamp(0.0, double.infinity),
          media.padding.top.clamp(0.0, double.infinity),
          media.padding.right.clamp(0.0, double.infinity),
          media.padding.bottom.clamp(0.0, double.infinity),
        );
        return MediaQuery(
          data: media.copyWith(
            textScaler: clamped,
            viewInsets: safeInsets,
            padding: safePadding,
          ),
          child: PushListener(
            child: ResponsiveBreakpoints.builder(
            child: child ?? const SizedBox.shrink(),
            breakpoints: const [
              Breakpoint(start: 0, end: 600, name: MOBILE),
              Breakpoint(start: 601, end: 1024, name: TABLET),
              Breakpoint(start: 1025, end: double.infinity, name: DESKTOP),
            ],
          ),
          ),
        );
      },
    );
  }
}
