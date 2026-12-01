import 'package:equatable/equatable.dart';

class AppNotification extends Equatable {
  const AppNotification({
    required this.id,
    required this.type,
    required this.title,
    required this.body,
    this.deepLink,
    required this.status,
    this.sentAt,
    this.readAt,
    required this.createdAt,
  });

  final String id;
  final String type;
  final String title;
  final String body;
  final String? deepLink;
  final String status;
  final DateTime? sentAt;
  final DateTime? readAt;
  final DateTime createdAt;

  bool get isRead => readAt != null;

  factory AppNotification.fromJson(Map<String, dynamic> j) => AppNotification(
        id: j['id'].toString(),
        type: j['type'] as String? ?? 'system',
        title: j['title'] as String? ?? '',
        body: j['body'] as String? ?? '',
        deepLink: j['deep_link'] as String?,
        status: j['status'] as String? ?? 'sent',
        sentAt: j['sent_at'] != null
            ? DateTime.tryParse(j['sent_at'].toString())
            : null,
        readAt: j['read_at'] != null
            ? DateTime.tryParse(j['read_at'].toString())
            : null,
        createdAt: DateTime.parse(j['created_at'].toString()),
      );

  AppNotification copyWith({DateTime? readAt}) => AppNotification(
        id: id,
        type: type,
        title: title,
        body: body,
        deepLink: deepLink,
        status: status,
        sentAt: sentAt,
        readAt: readAt ?? this.readAt,
        createdAt: createdAt,
      );

  @override
  List<Object?> get props => [id, type, readAt, createdAt];
}

class NotificationPreferences extends Equatable {
  const NotificationPreferences({
    this.enabled = true,
    this.sessionReminders = true,
    this.examCountdown = true,
    this.streakReminders = true,
    this.milestones = true,
    this.inactivityNudges = true,
    this.weakTopicAlerts = true,
    this.maxPerDay = 3,
    this.quietHoursStart = 22,
    this.quietHoursEnd = 7,
    this.reminderMinutesBefore = 30,
    this.timezone = 'Africa/Douala',
    this.pushEnabled = false,
    this.pushBlockedReason,
  });

  final bool enabled;
  final bool sessionReminders;
  final bool examCountdown;
  final bool streakReminders;
  final bool milestones;
  final bool inactivityNudges;
  final bool weakTopicAlerts;
  final int maxPerDay;
  final int quietHoursStart;
  final int quietHoursEnd;
  final int reminderMinutesBefore;
  final String timezone;
  final bool pushEnabled;
  final String? pushBlockedReason;

  factory NotificationPreferences.fromJson(Map<String, dynamic> j) =>
      NotificationPreferences(
        enabled: j['enabled'] as bool? ?? true,
        sessionReminders: j['session_reminders'] as bool? ?? true,
        examCountdown: j['exam_countdown'] as bool? ?? true,
        streakReminders: j['streak_reminders'] as bool? ?? true,
        milestones: j['milestones'] as bool? ?? true,
        inactivityNudges: j['inactivity_nudges'] as bool? ?? true,
        weakTopicAlerts: j['weak_topic_alerts'] as bool? ?? true,
        maxPerDay: j['max_per_day'] as int? ?? 3,
        quietHoursStart: j['quiet_hours_start'] as int? ?? 22,
        quietHoursEnd: j['quiet_hours_end'] as int? ?? 7,
        reminderMinutesBefore: j['reminder_minutes_before'] as int? ?? 30,
        timezone: j['timezone'] as String? ?? 'Africa/Douala',
        pushEnabled: j['push_enabled'] as bool? ?? false,
        pushBlockedReason: j['push_blocked_reason'] as String?,
      );

  Map<String, dynamic> toUpdateJson() => {
        'enabled': enabled,
        'session_reminders': sessionReminders,
        'exam_countdown': examCountdown,
        'streak_reminders': streakReminders,
        'milestones': milestones,
        'inactivity_nudges': inactivityNudges,
        'weak_topic_alerts': weakTopicAlerts,
        'max_per_day': maxPerDay,
        'quiet_hours_start': quietHoursStart,
        'quiet_hours_end': quietHoursEnd,
        'reminder_minutes_before': reminderMinutesBefore,
        'timezone': timezone,
      };

  NotificationPreferences copyWith({
    bool? enabled,
    bool? sessionReminders,
    bool? examCountdown,
    bool? streakReminders,
    bool? milestones,
    bool? inactivityNudges,
    bool? weakTopicAlerts,
    int? maxPerDay,
    int? quietHoursStart,
    int? quietHoursEnd,
    int? reminderMinutesBefore,
    String? timezone,
  }) =>
      NotificationPreferences(
        enabled: enabled ?? this.enabled,
        sessionReminders: sessionReminders ?? this.sessionReminders,
        examCountdown: examCountdown ?? this.examCountdown,
        streakReminders: streakReminders ?? this.streakReminders,
        milestones: milestones ?? this.milestones,
        inactivityNudges: inactivityNudges ?? this.inactivityNudges,
        weakTopicAlerts: weakTopicAlerts ?? this.weakTopicAlerts,
        maxPerDay: maxPerDay ?? this.maxPerDay,
        quietHoursStart: quietHoursStart ?? this.quietHoursStart,
        quietHoursEnd: quietHoursEnd ?? this.quietHoursEnd,
        reminderMinutesBefore:
            reminderMinutesBefore ?? this.reminderMinutesBefore,
        timezone: timezone ?? this.timezone,
        pushEnabled: pushEnabled,
        pushBlockedReason: pushBlockedReason,
      );

  @override
  List<Object?> get props => [
        enabled,
        sessionReminders,
        examCountdown,
        streakReminders,
        milestones,
        inactivityNudges,
        weakTopicAlerts,
        maxPerDay,
        quietHoursStart,
        quietHoursEnd,
        reminderMinutesBefore,
        timezone,
        pushEnabled,
        pushBlockedReason,
      ];
}
