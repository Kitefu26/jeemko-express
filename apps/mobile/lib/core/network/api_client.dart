import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../config/api_config.dart';
import '../errors/api_exception.dart';

final dioProvider = Provider<Dio>((ref) => ApiClient.create());

abstract final class ApiClient {
  static Dio create({String baseUrl = ApiConfig.baseUrl}) {
    final dio = Dio(
      BaseOptions(
        baseUrl: baseUrl,
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 15),
        sendTimeout: const Duration(seconds: 15),
        headers: const {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      ),
    );

    // Phase 2 will add JWT attachment and refresh handling here.
    dio.interceptors.add(
      InterceptorsWrapper(
        onError: (error, handler) => handler.reject(
          DioException(
            requestOptions: error.requestOptions,
            response: error.response,
            type: error.type,
            error: ApiErrorMapper.fromDioException(error),
            message: error.message,
          ),
        ),
      ),
    );
    return dio;
  }
}
