import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../../../core/design/tokens/app_spacing.dart';
import '../../../../core/design/widgets/widgets.dart';
import '../../../../core/router/routes.dart';
import '../../../../l10n/app_strings.dart';
import '../../data/notifications_providers.dart';
import '../../domain/notification_models.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  Future<void> _markAllRead(BuildContext context, WidgetRef ref) async {
    try {
      await ref.read(notificationsRepositoryProvider).markRead();
      ref.invalidate(notificationsListProvider);
    } catch (_) {
      if (!context.mounted) return;
      final s = AppStrings.of(context);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            s.isFr
                ? 'Impossible de marquer comme lu.'
                : 'Could not mark notifications as read.',
          ),
        ),
      );
    }
  }

  Future<void> _openNotification(
    BuildContext context,
    WidgetRef ref,
    AppNotification item,
  ) async {
    if (!item.isRead) {
      try {
        await ref.read(notificationsRepositoryProvider).markSingleRead(item.id);
        ref.invalidate(notificationsListProvider);
      } catch (_) {
        // Non-blocking
      }
    }
    if (!context.mounted) return;
    final link = item.deepLink;
    if (link != null && link.startsWith('/') && link != '/notifications') {
      context.push(link);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final s = AppStrings.of(context);
    final listAsync = ref.watch(notificationsListProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(s.notificationsTitle),
        actions: [
          TextButton(
            onPressed: () => _markAllRead(context, ref),
            child: Text(s.markAllReadLabel),
          ),
          IconButton(
            tooltip: s.notificationPrefsTitle,
            icon: const Icon(Icons.tune_outlined),
            onPressed: () => context.push(AppRoutes.notificationPreferences),
          ),
        ],
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(notificationsListProvider);
            await ref.read(notificationsListProvider.future);
          },
          child: listAsync.when(
            loading: () => ListView(
              padding: const EdgeInsets.all(AppSpacing.xl),
              children: const [
                AppSkeleton(height: 82),
                SizedBox(height: AppSpacing.md),
                AppSkeleton(height: 82),
              ],
            ),
            error: (_, __) => ListView(
              padding: const EdgeInsets.all(AppSpacing.xl),
              children: [
                AppEmptyState(
                  icon: Icons.cloud_off_outlined,
                  title: s.isFr
                      ? 'Notifications indisponibles'
                      : 'Could not load notifications',
                  message: s.isFr ? 'Veuillez réessayer.' : 'Please try again.',
                  actionLabel: s.retry,
                  onAction: () => ref.invalidate(notificationsListProvider),
                ),
              ],
            ),
            data: (items) {
              if (items.isEmpty) {
                return ListView(
                  padding: const EdgeInsets.all(AppSpacing.xl),
                  children: [
                    AppEmptyState(
                      icon: Icons.notifications_none_outlined,
                      title: s.noNotificationsTitle,
                      message: s.noNotificationsBody,
                      actionLabel: s.notificationPrefsTitle,
                      onAction: () =>
                          context.push(AppRoutes.notificationPreferences),
                    ),
                  ],
                );
              }
              return ListView.separated(
                padding: const EdgeInsets.all(AppSpacing.xl),
                itemCount: items.length,
                separatorBuilder: (_, __) =>
                    const SizedBox(height: AppSpacing.md),
                itemBuilder: (context, i) => _NotificationTile(
                  item: items[i],
                  onTap: () => _openNotification(context, ref, items[i]),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}

class _NotificationTile extends StatelessWidget {
  const _NotificationTile({required this.item, required this.onTap});
  final AppNotification item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final unread = !item.isRead;
    return AppSurface(
      padding: const EdgeInsets.all(AppSpacing.lg),
      color: unread
          ? theme.colorScheme.primary.withValues(alpha: 0.06)
          : theme.colorScheme.surface,
      onTap: onTap,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Icon(
              unread ? Icons.notifications_active : Icons.notifications_none,
              size: 20,
              color: unread
                  ? theme.colorScheme.primary
                  : theme.colorScheme.outline,
            ),
          ),
          const SizedBox(width: AppSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        item.title,
                        style: theme.textTheme.titleSmall?.copyWith(
                          fontWeight: unread ? FontWeight.w700 : FontWeight.w600,
                        ),
                      ),
                    ),
                    if (unread)
                      Container(
                        width: 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: theme.colorScheme.primary,
                          shape: BoxShape.circle,
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(item.body, style: theme.textTheme.bodySmall),
                const SizedBox(height: 6),
                Text(
                  DateFormat.MMMd().add_Hm().format(item.createdAt.toLocal()),
                  style: theme.textTheme.labelSmall,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
