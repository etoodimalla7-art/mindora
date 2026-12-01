import 'package:material_ui/material_ui.dart';

import '../tokens/app_colors.dart';

enum AppBadgeTone { primary, success, warning, danger, info, neutral }

class AppBadge extends StatelessWidget {
  const AppBadge({super.key, required this.label, this.tone = AppBadgeTone.primary});

  final String label;
  final AppBadgeTone tone;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final (bg, fg) = switch (tone) {
      AppBadgeTone.primary => (
          theme.colorScheme.primary.withValues(alpha: 0.12),
          theme.colorScheme.primary,
        ),
      AppBadgeTone.success => (
          AppPalette.success.withValues(alpha: 0.12),
          AppPalette.success,
        ),
      AppBadgeTone.warning => (
          AppPalette.warning.withValues(alpha: 0.12),
          AppPalette.warning,
        ),
      AppBadgeTone.danger => (
          AppPalette.danger.withValues(alpha: 0.12),
          AppPalette.danger,
        ),
      AppBadgeTone.info => (
          AppPalette.info.withValues(alpha: 0.12),
          AppPalette.info,
        ),
      AppBadgeTone.neutral => (
          theme.colorScheme.surfaceContainerHighest,
          theme.colorScheme.onSurface.withValues(alpha: 0.7),
        ),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(6)),
      child: Text(
        label,
        style: theme.textTheme.labelSmall?.copyWith(color: fg, fontWeight: FontWeight.w600),
      ),
    );
  }
}
