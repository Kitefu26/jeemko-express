import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../features/auth/data/auth_api.dart';
import '../config/api_config.dart';
import '../storage/secure_token_storage.dart';
import '../storage/token_storage.dart';
import 'api_client.dart';

final authenticatedClientProvider = Provider<AuthenticatedClient>((ref) {
  return AuthenticatedClient(
    tokenStorage: ref.watch(tokenStorageProvider),
    authApi: ref.watch(authApiProvider),
  );
});

final class AuthenticatedClient {
  AuthenticatedClient({
    required this._tokenStorage,
    required this._authApi,
    String baseUrl = ApiConfig.baseUrl,
  }) : dio = ApiClient.createBase(baseUrl: baseUrl) {
    dio.interceptors.add(
      InterceptorsWrapper(onRequest: _onRequest, onError: _onError),
    );
    ApiClient.addErrorMapper(dio);
  }

  static const _retriedKey = 'auth_retry_attempted';
  final TokenStorage _tokenStorage;
  final AuthApi _authApi;
  final Dio dio;
  Future<String>? _refreshFuture;
  void Function()? onSessionExpired;

  Future<void> _onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final token = await _tokenStorage.readAccessToken();
    if (token != null) options.headers['Authorization'] = 'Bearer $token';
    handler.next(options);
  }

  Future<void> _onError(
    DioException error,
    ErrorInterceptorHandler handler,
  ) async {
    if (error.response?.statusCode == 403) {
      await _expireSession();
      handler.next(error);
      return;
    }
    if (error.response?.statusCode != 401 ||
        error.requestOptions.extra[_retriedKey] == true) {
      handler.next(error);
      return;
    }

    try {
      final accessToken = await _refreshSingleFlight();
      final request = error.requestOptions;
      request.extra[_retriedKey] = true;
      request.headers['Authorization'] = 'Bearer $accessToken';
      handler.resolve(await dio.fetch<Object?>(request));
    } catch (_) {
      await _expireSession();
      handler.next(error);
    }
  }

  Future<String> _refreshSingleFlight() {
    final activeRefresh = _refreshFuture;
    if (activeRefresh != null) return activeRefresh;

    final refresh = _performRefresh();
    _refreshFuture = refresh;
    return refresh.whenComplete(() {
      if (identical(_refreshFuture, refresh)) _refreshFuture = null;
    });
  }

  Future<String> _performRefresh() async {
    final refreshToken = await _tokenStorage.readRefreshToken();
    if (refreshToken == null) throw StateError('Missing refresh token');
    final tokens = await _authApi.refresh(refreshToken);
    await _tokenStorage.writeTokens(
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    );
    return tokens.accessToken;
  }

  Future<void> _expireSession() async {
    await _tokenStorage.clear();
    onSessionExpired?.call();
  }
}
