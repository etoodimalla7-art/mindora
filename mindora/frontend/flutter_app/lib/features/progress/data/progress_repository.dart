import 'package:dio/dio.dart';

import '../domain/progress_models.dart';

class ProgressRepository {
  ProgressRepository(this._dio);
  final Dio _dio;

  Future<UserProgressSummary> fetchMyProgress() async {
    final r = await _dio.get('/progress/me');
    return UserProgressSummary.fromJson(r.data as Map<String, dynamic>);
  }

  Future<ProgressHistory> fetchHistory({int days = 30}) async {
    final r = await _dio.get(
      '/progress/history',
      queryParameters: {'days': days},
    );
    return ProgressHistory.fromJson(r.data as Map<String, dynamic>);
  }

  Future<ProgressRecommendation> fetchRecommendation() async {
    final r = await _dio.get('/progress/recommendation');
    return ProgressRecommendation.fromJson(r.data as Map<String, dynamic>);
  }
}
