import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../domain/notification_models.dart';
import 'notifications_repository.dart';

final notificationsRepositoryProvider = Provider<NotificationsRepository>(
  (ref) => NotificationsRepository(ref.watch(dioProvider)),
);

final notificationsListProvider = FutureProvider<List<AppNotification>>((ref) async {
  return ref.watch(notificationsRepositoryProvider).listNotifications();
});

final unreadNotificationsCountProvider = Provider<int>((ref) {
  final list = ref.watch(notificationsListProvider).valueOrNull ?? const [];
  return list.where((n) => !n.isRead).length;
});

final notificationPreferencesProvider =
    FutureProvider<NotificationPreferences>((ref) async {
  return ref.watch(notificationsRepositoryProvider).getPreferences();
});
