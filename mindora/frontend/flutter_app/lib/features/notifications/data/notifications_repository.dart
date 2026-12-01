import 'package:dio/dio.dart';

import '../domain/notification_models.dart';

class NotificationsRepository {
  NotificationsRepository(this._dio);
  final Dio _dio;

  Future<List<AppNotification>> listNotifications({int limit = 50}) async {
    final r = await _dio.get(
      '/notifications',
      queryParameters: {'limit': limit},
    );
    return (r.data as List? ?? const [])
        .map((e) => AppNotification.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<int> markRead({List<String>? notificationIds}) async {
    final r = await _dio.post(
      '/notifications/mark-read',
      data: notificationIds == null
          ? null
          : {'notification_ids': notificationIds},
    );
    final data = r.data as Map<String, dynamic>?;
    return data?['marked_count'] as int? ?? 0;
  }

  Future<AppNotification> markSingleRead(String id) async {
    final r = await _dio.post('/notifications/$id/read');
    return AppNotification.fromJson(r.data as Map<String, dynamic>);
  }

  Future<NotificationPreferences> getPreferences() async {
    final r = await _dio.get('/notifications/preferences');
    return NotificationPreferences.fromJson(r.data as Map<String, dynamic>);
  }

  Future<NotificationPreferences> updatePreferences(
    NotificationPreferences prefs,
  ) async {
    final r = await _dio.put(
      '/notifications/preferences',
      data: prefs.toUpdateJson(),
    );
    return NotificationPreferences.fromJson(r.data as Map<String, dynamic>);
  }
}
