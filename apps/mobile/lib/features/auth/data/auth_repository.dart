import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/authenticated_client.dart';
import '../../../core/storage/secure_token_storage.dart';
import '../../../core/storage/token_storage.dart';
import '../domain/app_user.dart';
import '../domain/auth_session.dart';
import '../domain/otp_auth.dart';
import 'auth_api.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(
    authApi: ref.watch(authApiProvider),
    authenticatedClient: ref.watch(authenticatedClientProvider),
    tokenStorage: ref.watch(tokenStorageProvider),
  );
});

final class AuthRepository {
  const AuthRepository({
    required this._authApi,
    required this._authenticatedClient,
    required this._tokenStorage,
  });

  final AuthApi _authApi;
  final AuthenticatedClient _authenticatedClient;
  final TokenStorage _tokenStorage;

  Future<OtpRequestResult> requestOtp({required String phone}) =>
      _authApi.requestOtp(phone: phone);

  Future<OtpVerificationResult> verifyOtp({
    required String phone,
    required String code,
  }) async {
    final result = await _authApi.verifyOtp(phone: phone, code: code);
    if (result case ExistingOtpSession(:final session)) {
      await _saveSession(session);
    }
    return result;
  }

  Future<AppUser> completeOtpRegistration({
    required String registrationToken,
    required String firstName,
    required String lastName,
    String? email,
  }) async {
    final session = await _authApi.completeOtpRegistration(
      registrationToken: registrationToken,
      firstName: firstName,
      lastName: lastName,
      email: email,
    );
    await _saveSession(session);
    return session.user;
  }

  Future<AppUser> register({
    required String firstName,
    required String lastName,
    required String phone,
    required String password,
    String? email,
  }) => _authApi.register(
    firstName: firstName,
    lastName: lastName,
    phone: phone,
    password: password,
    email: email,
  );

  Future<AppUser> login({
    required String phone,
    required String password,
  }) async {
    final session = await _authApi.login(phone: phone, password: password);
    await _saveSession(session);
    return session.user;
  }

  Future<void> _saveSession(AuthSession session) => _tokenStorage.writeTokens(
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  );

  Future<AppUser> me() async {
    final response = await _authenticatedClient.dio.get<Object?>('/auth/me');
    final data = response.data;
    if (data is! Map) throw const FormatException('Invalid /auth/me response');
    return AppUser.fromJson(Map<String, Object?>.from(data));
  }

  Future<AppUser?> restoreSession() async {
    final accessToken = await _tokenStorage.readAccessToken();
    final refreshToken = await _tokenStorage.readRefreshToken();
    if (accessToken == null && refreshToken == null) return null;
    if (accessToken == null || refreshToken == null) {
      await _tokenStorage.clear();
      return null;
    }

    try {
      return await me();
    } catch (_) {
      await _tokenStorage.clear();
      rethrow;
    }
  }

  Future<void> logout() async {
    final accessToken = await _tokenStorage.readAccessToken();
    final refreshToken = await _tokenStorage.readRefreshToken();
    try {
      if (accessToken != null && refreshToken != null) {
        await _authApi.logout(
          accessToken: accessToken,
          refreshToken: refreshToken,
        );
      }
    } on DioException {
      // Local logout must remain possible while the server is unreachable.
    } finally {
      await _tokenStorage.clear();
    }
  }
}
