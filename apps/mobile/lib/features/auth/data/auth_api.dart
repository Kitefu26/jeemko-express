import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../auth/domain/app_user.dart';
import '../../auth/domain/auth_session.dart';
import '../../auth/domain/otp_auth.dart';

final authApiProvider = Provider<AuthApi>(
  (ref) => AuthApi(ref.watch(dioProvider)),
);

final class AuthApi {
  const AuthApi(this._dio);

  final Dio _dio;

  Future<OtpRequestResult> requestOtp({required String phone}) async {
    final response = await _dio.post<Object?>(
      '/auth/otp/request',
      data: {'phone': phone},
    );
    return OtpRequestResult.fromJson(_json(response.data));
  }

  Future<OtpVerificationResult> verifyOtp({
    required String phone,
    required String code,
  }) async {
    final response = await _dio.post<Object?>(
      '/auth/otp/verify',
      data: {'phone': phone, 'code': code},
    );
    return OtpVerificationResult.fromJson(_json(response.data));
  }

  Future<AuthSession> completeOtpRegistration({
    required String registrationToken,
    required String firstName,
    required String lastName,
    String? email,
  }) async {
    final response = await _dio.post<Object?>(
      '/auth/otp/complete-registration',
      data: {
        'registrationToken': registrationToken,
        'firstName': firstName,
        'lastName': lastName,
        if (email != null && email.isNotEmpty) 'email': email,
      },
    );
    return AuthSession.fromJson(_json(response.data));
  }

  Future<AppUser> register({
    required String firstName,
    required String lastName,
    required String phone,
    required String password,
    String? email,
  }) async {
    final response = await _dio.post<Object?>(
      '/auth/register',
      data: {
        'firstName': firstName,
        'lastName': lastName,
        'phone': phone,
        if (email != null && email.isNotEmpty) 'email': email,
        'password': password,
      },
    );
    return AppUser.fromJson(_json(response.data));
  }

  Future<AuthSession> login({
    required String phone,
    required String password,
  }) async {
    final response = await _dio.post<Object?>(
      '/auth/login',
      data: {'phone': phone, 'password': password},
    );
    return AuthSession.fromJson(_json(response.data));
  }

  Future<AuthTokens> refresh(String refreshToken) async {
    final response = await _dio.post<Object?>(
      '/auth/refresh',
      data: {'refreshToken': refreshToken},
    );
    return AuthTokens.fromJson(_json(response.data));
  }

  Future<AppUser> me(String accessToken) async {
    final response = await _dio.get<Object?>(
      '/auth/me',
      options: Options(headers: {'Authorization': 'Bearer $accessToken'}),
    );
    return AppUser.fromJson(_json(response.data));
  }

  Future<void> logout({
    required String accessToken,
    required String refreshToken,
  }) async {
    await _dio.post<Object?>(
      '/auth/logout',
      data: {'refreshToken': refreshToken},
      options: Options(headers: {'Authorization': 'Bearer $accessToken'}),
    );
  }
}

Map<String, Object?> _json(Object? data) {
  if (data is! Map) throw const FormatException('Invalid API response');
  return Map<String, Object?>.from(data);
}
