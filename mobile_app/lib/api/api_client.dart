import 'package:dio/dio.dart';

/// Lightweight wrapper around Dio that injects base URL and headers.
class ApiClient {
  ApiClient({Dio? dio}) : _dio = dio ?? Dio(BaseOptions(baseUrl: _defaultBaseUrl));

  final Dio _dio;

  static const _defaultBaseUrl = 'http://localhost:8000/api';

  Dio get raw => _dio;

  Future<Response<T>> get<T>(String path, {Map<String, dynamic>? query}) =>
      _dio.get<T>(path, queryParameters: query);

  Future<Response<T>> post<T>(String path, {Object? data}) => _dio.post<T>(path, data: data);

  // Additional verbs as needed...
}

