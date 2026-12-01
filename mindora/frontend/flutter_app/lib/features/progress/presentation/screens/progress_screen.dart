import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/design/tokens/app_colors.dart';
import '../../../../core/design/tokens/app_spacing.dart';
import '../../../../core/design/widgets/widgets.dart';
import '../../../../core/router/routes.dart';
import '../../../../l10n/app_strings.dart';
import '../../../home/presentation/widgets/dashboard_cards.dart';
import '../../data/progress_providers.dart';
import '../../domain/progress_models.dart';

class ProgressScreen extends ConsumerWidget {
  const ProgressScreen({super.key});

  String _mapDeepLink(String deepLink) {
    return switch (deepLink) {
      '/tutor' => AppRoutes.ai,
      '/learn/flashcards' => AppRoutes.flashcards,
      '/learn/mock-exams' => '/mock-exams',
      _ => deepLink.startsWith('/') ? deepLink : AppRoutes.planner,
    };
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final s = AppStrings.of(context);
    final theme = Theme.of(context);
    final progressAsync = ref.watch(myProgressProvider);
    final historyAsync = ref.watch(progressHistoryProvider);
    final recAsync = ref.watch(progressRecommendationProvider);
    final selectedDays = ref.watch(progressHistoryDaysProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(s.progressTitle),
        actions: [
          IconButton(
            tooltip: s.notificationsTitle,
            icon: const Icon(Icons.notifications_none),
            onPressed: () => context.push(AppRoutes.notifications),
          ),
        ],
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(myProgressProvider);
            ref.invalidate(progressHistoryProvider);
            ref.invalidate(progressRecommendationProvider);
            await ref.read(myProgressProvider.future);
          },
          child: progressAsync.when(
            loading: () => ListView(
              padding: const EdgeInsets.all(AppSpacing.xl),
              children: const [
                AppSkeleton(height: 110),
                SizedBox(height: AppSpacing.md),
                AppSkeleton(height: 140),
                SizedBox(height: AppSpacing.md),
                AppSkeleton(height: 180),
              ],
            ),
            error: (_, __) => ListView(
              padding: const EdgeInsets.all(AppSpacing.xl),
              children: [
                AppEmptyState(
                  icon: Icons.cloud_off_outlined,
                  title: s.isFr
                      ? 'Impossible de charger la progression'
                      : 'Could not load progress',
                  message: s.isFr
                      ? 'Vérifiez votre connexion et réessayez.'
                      : 'Please check your connection and try again.',
                  actionLabel: s.retry,
                  onAction: () {
                    ref.invalidate(myProgressProvider);
                    ref.invalidate(progressHistoryProvider);
                    ref.invalidate(progressRecommendationProvider);
                  },
                ),
              ],
            ),
            data: (summary) => ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(AppSpacing.xl),
              children: [
                _MetricsGrid(summary: summary),
                const SizedBox(height: AppSpacing.lg),

                ReadinessCard(
                  score: summary.readinessScore,
                  breakdown: summary.readinessBreakdown,
                ),
                const SizedBox(height: AppSpacing.lg),

                recAsync.when(
                  loading: () => const AppSkeleton(height: 100),
                  error: (_, __) => const SizedBox.shrink(),
                  data: (rec) => _RecommendationCard(
                    recommendation: rec,
                    onStart: () => context.push(_mapDeepLink(rec.deepLink)),
                  ),
                ),
                const SizedBox(height: AppSpacing.xl),

                Row(
                  children: [
                    Expanded(
                      child: Text(
                        s.activityHeatmapTitle,
                        style: theme.textTheme.titleMedium,
                      ),
                    ),
                    SegmentedButton<int>(
                      segments: [
                        ButtonSegment(value: 30, label: Text(s.days30Label)),
                        ButtonSegment(value: 90, label: Text(s.days90Label)),
                      ],
                      selected: {selectedDays},
                      onSelectionChanged: (sel) => ref
                          .read(progressHistoryDaysProvider.notifier)
                          .state = sel.first,
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),

                historyAsync.when(
                  loading: () => const AppSkeleton(height: 120),
                  error: (_, __) => AppSurface(
                    padding: const EdgeInsets.all(AppSpacing.lg),
                    child: Text(
                      s.isFr
                          ? 'Historique indisponible.'
                          : 'Activity history unavailable.',
                      style: theme.textTheme.bodySmall,
                    ),
                  ),
                  data: (history) => _HeatmapCard(history: history),
                ),
                const SizedBox(height: AppSpacing.xl),

                Text(s.topicMasteryTitle, style: theme.textTheme.titleMedium),
                const SizedBox(height: AppSpacing.md),
                if (summary.topics.isEmpty)
                  AppSurface(
                    padding: const EdgeInsets.all(AppSpacing.lg),
                    child: Text(s.noTopicsYet, style: theme.textTheme.bodySmall),
                  )
                else
                  AppSurface(
                    padding: const EdgeInsets.all(AppSpacing.lg),
                    child: Column(
                      children: [
                        for (var i = 0; i < summary.topics.length; i++) ...[
                          _TopicMasteryTile(topic: summary.topics[i]),
                          if (i < summary.topics.length - 1)
                            const Padding(
                              padding: EdgeInsets.symmetric(vertical: 8),
                              child: AppDivider(),
                            ),
                        ],
                      ],
                    ),
                  ),
                const SizedBox(height: AppSpacing.massive),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _MetricsGrid extends StatelessWidget {
  const _MetricsGrid({required this.summary});
  final UserProgressSummary summary;

  @override
  Widget build(BuildContext context) {
    final s = AppStrings.of(context);
    final items = [
      (
        Icons.local_fire_department,
        AppPalette.warning,
        '${summary.currentStreak} d',
        s.streakDaysLabel,
      ),
      (
        Icons.emoji_events_outlined,
        AppPalette.success,
        '${summary.longestStreak} d',
        s.longestStreakLabel,
      ),
      (
        Icons.bolt_outlined,
        Theme.of(context).colorScheme.primary,
        '${summary.totalXp}',
        s.totalXpLabel,
      ),
      (
        Icons.schedule_outlined,
        AppPalette.info,
        '${summary.totalMinutes} min',
        s.studyTimeLabel,
      ),
    ];

    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: AppSpacing.md,
      crossAxisSpacing: AppSpacing.md,
      childAspectRatio: 1.9,
      children: [
        for (final (icon, color, value, label) in items)
          AppSurface(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Row(
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  alignment: Alignment.center,
                  child: Icon(icon, color: color, size: 20),
                ),
                const SizedBox(width: AppSpacing.md),
                Expanded(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        value,
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      Text(
                        label,
                        style: Theme.of(context).textTheme.labelSmall,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class _RecommendationCard extends StatelessWidget {
  const _RecommendationCard({
    required this.recommendation,
    required this.onStart,
  });

  final ProgressRecommendation recommendation;
  final VoidCallback onStart;

  @override
  Widget build(BuildContext context) {
    final s = AppStrings.of(context);
    final theme = Theme.of(context);
    return AppSurface(
      padding: const EdgeInsets.all(AppSpacing.xl),
      color: theme.colorScheme.primary.withValues(alpha: 0.06),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.tips_and_updates_outlined,
                size: 18,
                color: theme.colorScheme.primary,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  s.nextBestActionTitle,
                  style: theme.textTheme.labelLarge?.copyWith(
                    color: theme.colorScheme.primary,
                  ),
                ),
              ),
              AppBadge(
                label: '${recommendation.estimatedMinutes} min',
                tone: AppBadgeTone.primary,
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(recommendation.title, style: theme.textTheme.titleMedium),
          const SizedBox(height: 4),
          Text(recommendation.reason, style: theme.textTheme.bodySmall),
          const SizedBox(height: AppSpacing.md),
          AppButton(
            label: s.startActionCta,
            icon: Icons.play_arrow_outlined,
            onPressed: onStart,
            expand: false,
          ),
        ],
      ),
    );
  }
}

class _HeatmapCard extends StatelessWidget {
  const _HeatmapCard({required this.history});
  final ProgressHistory history;

  Color _cellColor(BuildContext context, int level) {
    final theme = Theme.of(context);
    return switch (level) {
      1 => AppPalette.success.withValues(alpha: 0.28),
      2 => AppPalette.success.withValues(alpha: 0.52),
      3 => AppPalette.success.withValues(alpha: 0.76),
      4 => AppPalette.success,
      _ => theme.colorScheme.surfaceContainerHighest,
    };
  }

  @override
  Widget build(BuildContext context) {
    final s = AppStrings.of(context);
    final theme = Theme.of(context);
    return AppSurface(
      padding: const EdgeInsets.all(AppSpacing.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '${history.activeDays} ${s.activeDaysLabel} (${history.days}d)',
            style: theme.textTheme.labelMedium,
          ),
          const SizedBox(height: AppSpacing.md),
          Wrap(
            spacing: 4,
            runSpacing: 4,
            children: [
              for (final day in history.heatmap)
                Tooltip(
                  message: '${day.date}: ${day.minutes} min',
                  child: Semantics(
                    label: '${day.date} ${day.minutes} min',
                    child: Container(
                      width: 14,
                      height: 14,
                      decoration: BoxDecoration(
                        color: _cellColor(context, day.activityLevel),
                        borderRadius: BorderRadius.circular(3),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _TopicMasteryTile extends StatelessWidget {
  const _TopicMasteryTile({required this.topic});
  final TopicMastery topic;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final pct = (topic.mastery * 100).round().clamp(0, 100);
    final color = topic.mastery >= 0.7
        ? AppPalette.success
        : topic.mastery >= 0.4
            ? AppPalette.warning
            : theme.colorScheme.error;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                topic.topic,
                style: theme.textTheme.bodyMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            Text(
              '$pct%',
              style: theme.textTheme.labelMedium?.copyWith(
                color: color,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const SizedBox(height: 2),
        Text(
          '${topic.subject} · ${topic.minutesStudied} min',
          style: theme.textTheme.labelSmall,
        ),
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(999),
          child: LinearProgressIndicator(
            value: topic.mastery.clamp(0.0, 1.0),
            minHeight: 5,
            backgroundColor: theme.colorScheme.surfaceContainerHighest,
            valueColor: AlwaysStoppedAnimation(color),
          ),
        ),
      ],
    );
  }
}
