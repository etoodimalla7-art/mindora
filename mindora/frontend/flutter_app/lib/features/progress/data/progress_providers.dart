import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../domain/progress_models.dart';
import 'progress_repository.dart';

final progressRepositoryProvider = Provider<ProgressRepository>(
  (ref) => ProgressRepository(ref.watch(dioProvider)),
);

final myProgressProvider = FutureProvider<UserProgressSummary>((ref) async {
  return ref.watch(progressRepositoryProvider).fetchMyProgress();
});

final progressHistoryDaysProvider = StateProvider<int>((ref) => 30);

final progressHistoryProvider = FutureProvider<ProgressHistory>((ref) async {
  final days = ref.watch(progressHistoryDaysProvider);
  return ref.watch(progressRepositoryProvider).fetchHistory(days: days);
});

final progressRecommendationProvider =
    FutureProvider<ProgressRecommendation>((ref) async {
  return ref.watch(progressRepositoryProvider).fetchRecommendation();
});
