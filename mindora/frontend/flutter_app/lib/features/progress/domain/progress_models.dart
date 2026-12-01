import 'package:equatable/equatable.dart';

import '../../home/domain/dashboard_models.dart';

class TopicMastery extends Equatable {
  const TopicMastery({
    required this.subject,
    required this.topic,
    required this.mastery,
    this.confidence = 0,
    this.questionsSeen = 0,
    this.questionsCorrect = 0,
    this.minutesStudied = 0,
    this.lastReviewedAt,
  });

  final String subject;
  final String topic;
  final double mastery;
  final double confidence;
  final int questionsSeen;
  final int questionsCorrect;
  final int minutesStudied;
  final DateTime? lastReviewedAt;

  factory TopicMastery.fromJson(Map<String, dynamic> j) => TopicMastery(
        subject: j['subject'] as String? ?? '',
        topic: j['topic'] as String? ?? '',
        mastery: (j['mastery'] as num?)?.toDouble() ?? 0,
        confidence: (j['confidence'] as num?)?.toDouble() ?? 0,
        questionsSeen: j['questions_seen'] as int? ?? 0,
        questionsCorrect: j['questions_correct'] as int? ?? 0,
        minutesStudied: j['minutes_studied'] as int? ?? 0,
        lastReviewedAt: j['last_reviewed_at'] != null
            ? DateTime.tryParse(j['last_reviewed_at'].toString())
            : null,
      );

  @override
  List<Object?> get props => [subject, topic, mastery, questionsSeen];
}

class UserProgressSummary extends Equatable {
  const UserProgressSummary({
    required this.userId,
    this.currentStreak = 0,
    this.longestStreak = 0,
    this.totalXp = 0,
    this.totalMinutes = 0,
    this.sessionsCompleted = 0,
    this.flashcardsReviewed = 0,
    this.examsCompleted = 0,
    this.lastActivityDate,
    this.readinessScore = 0,
    this.readinessBreakdown = const ReadinessBreakdown(),
    this.weakTopics = const [],
    this.topics = const [],
  });

  final String userId;
  final int currentStreak;
  final int longestStreak;
  final int totalXp;
  final int totalMinutes;
  final int sessionsCompleted;
  final int flashcardsReviewed;
  final int examsCompleted;
  final DateTime? lastActivityDate;
  final int readinessScore;
  final ReadinessBreakdown readinessBreakdown;
  final List<WeakTopic> weakTopics;
  final List<TopicMastery> topics;

  factory UserProgressSummary.fromJson(Map<String, dynamic> j) =>
      UserProgressSummary(
        userId: j['user_id']?.toString() ?? '',
        currentStreak: j['current_streak'] as int? ?? 0,
        longestStreak: j['longest_streak'] as int? ?? 0,
        totalXp: j['total_xp'] as int? ?? 0,
        totalMinutes: j['total_minutes'] as int? ?? 0,
        sessionsCompleted: j['sessions_completed'] as int? ?? 0,
        flashcardsReviewed: j['flashcards_reviewed'] as int? ?? 0,
        examsCompleted: j['exams_completed'] as int? ?? 0,
        lastActivityDate: j['last_activity_date'] != null
            ? DateTime.tryParse(j['last_activity_date'].toString())
            : null,
        readinessScore: j['readiness_score'] as int? ?? 0,
        readinessBreakdown: j['readiness_breakdown'] is Map<String, dynamic>
            ? ReadinessBreakdown.fromJson(
                j['readiness_breakdown'] as Map<String, dynamic>,
              )
            : const ReadinessBreakdown(),
        weakTopics: (j['weak_topics'] as List? ?? const [])
            .map((e) => WeakTopic.fromJson(e as Map<String, dynamic>))
            .toList(),
        topics: (j['topics'] as List? ?? const [])
            .map((e) => TopicMastery.fromJson(e as Map<String, dynamic>))
            .toList(),
      );

  @override
  List<Object?> get props => [
        userId,
        currentStreak,
        longestStreak,
        totalXp,
        totalMinutes,
        readinessScore,
      ];
}

class HeatmapDay extends Equatable {
  const HeatmapDay({
    required this.date,
    this.minutes = 0,
    this.sessions = 0,
    this.flashcards = 0,
    this.exams = 0,
    this.activityLevel = 0,
  });

  final String date;
  final int minutes;
  final int sessions;
  final int flashcards;
  final int exams;
  final int activityLevel;

  factory HeatmapDay.fromJson(Map<String, dynamic> j) => HeatmapDay(
        date: j['date']?.toString() ?? '',
        minutes: j['minutes'] as int? ?? 0,
        sessions: j['sessions'] as int? ?? 0,
        flashcards: j['flashcards'] as int? ?? 0,
        exams: j['exams'] as int? ?? 0,
        activityLevel: j['activity_level'] as int? ?? 0,
      );

  @override
  List<Object?> get props => [date, minutes, activityLevel];
}

class ProgressHistory extends Equatable {
  const ProgressHistory({
    required this.days,
    this.currentStreak = 0,
    this.longestStreak = 0,
    this.activeDays = 0,
    this.heatmap = const [],
  });

  final int days;
  final int currentStreak;
  final int longestStreak;
  final int activeDays;
  final List<HeatmapDay> heatmap;

  factory ProgressHistory.fromJson(Map<String, dynamic> j) => ProgressHistory(
        days: j['days'] as int? ?? 30,
        currentStreak: j['current_streak'] as int? ?? 0,
        longestStreak: j['longest_streak'] as int? ?? 0,
        activeDays: j['active_days'] as int? ?? 0,
        heatmap: (j['heatmap'] as List? ?? const [])
            .map((e) => HeatmapDay.fromJson(e as Map<String, dynamic>))
            .toList(),
      );

  @override
  List<Object?> get props => [days, activeDays, heatmap.length];
}

class ProgressRecommendation extends Equatable {
  const ProgressRecommendation({
    required this.actionType,
    required this.subject,
    required this.topic,
    required this.title,
    required this.reason,
    required this.estimatedMinutes,
    required this.deepLink,
  });

  final String actionType;
  final String subject;
  final String topic;
  final String title;
  final String reason;
  final int estimatedMinutes;
  final String deepLink;

  factory ProgressRecommendation.fromJson(Map<String, dynamic> j) =>
      ProgressRecommendation(
        actionType: j['action_type'] as String? ?? 'take_mock_exam',
        subject: j['subject'] as String? ?? '',
        topic: j['topic'] as String? ?? '',
        title: j['title'] as String? ?? '',
        reason: j['reason'] as String? ?? '',
        estimatedMinutes: j['estimated_minutes'] as int? ?? 15,
        deepLink: j['deep_link'] as String? ?? '/planner',
      );

  @override
  List<Object?> get props => [actionType, title, deepLink];
}
