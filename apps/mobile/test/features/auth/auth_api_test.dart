import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/errors/api_exception.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/auth/data/auth_api.dart';
import 'package:jeemko_express/features/auth/domain/app_user.dart';
import 'package:jeemko_express/features/auth/domain/otp_auth.dart';

import '../../helpers/queue_http_adapter.dart';

void main() {
  late Dio dio;
  late AuthApi api;

  setUp(() {
    dio = ApiClient.create(baseUrl: 'http://test');
    api = AuthApi(dio);
  });

  test('request OTP sends only the phone and parses the cooldown', () async {
    dio.httpClientAdapter = QueueHttpAdapter((options) async {
      expect(options.path, '/auth/otp/request');
      expect(options.data, {'phone': '+221770000000'});
      return jsonResponse({
        'message': 'Code envoyé.',
        'expiresInSeconds': 300,
        'resendAfterSeconds': 60,
      }, 201);
    });

    final result = await api.requestOtp(phone: '+221770000000');
    expect(result.expiresInSeconds, 300);
    expect(result.resendAfterSeconds, 60);
  });

  test('request OTP maps network and 429 failures', () async {
    dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => throw DioException.connectionError(
        requestOptions: RequestOptions(path: '/auth/otp/request'),
        reason: 'offline',
      ),
    );
    await expectLater(
      api.requestOtp(phone: '+221770000000'),
      throwsA(
        isA<DioException>().having(
          (error) => error.error,
          'mapped error',
          isA<NetworkException>(),
        ),
      ),
    );

    dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({'message': 'Attendez'}, 429),
    );
    await expectLater(
      api.requestOtp(phone: '+221770000000'),
      throwsA(
        isA<DioException>().having(
          (error) => (error.error! as ApiException).statusCode,
          'status',
          429,
        ),
      ),
    );
  });

  test('verify OTP parses existing CLIENT and DRIVER sessions', () async {
    for (final role in ['CLIENT', 'DRIVER']) {
      dio.httpClientAdapter = QueueHttpAdapter((options) async {
        expect(options.path, '/auth/otp/verify');
        expect(options.data, {'phone': '+221770000000', 'code': '123456'});
        return jsonResponse({'needsProfile': false, ..._session(role)}, 201);
      });
      final result = await api.verifyOtp(
        phone: '+221770000000',
        code: '123456',
      );
      expect(result, isA<ExistingOtpSession>());
      expect(
        (result as ExistingOtpSession).session.user.role,
        role == 'CLIENT' ? UserRole.client : UserRole.driver,
      );
    }
  });

  test('verify OTP parses needsProfile without creating a session', () async {
    dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({
        'needsProfile': true,
        'registrationToken': 'registration-token',
      }, 201),
    );

    final result = await api.verifyOtp(phone: 'phone', code: '123456');
    expect(result, isA<OtpProfileRequired>());
    expect(
      (result as OtpProfileRequired).registrationToken,
      'registration-token',
    );
  });

  test(
    'complete registration sends no phone, password, role or status',
    () async {
      dio.httpClientAdapter = QueueHttpAdapter((options) async {
        expect(options.path, '/auth/otp/complete-registration');
        expect(options.data, {
          'registrationToken': 'registration-token',
          'firstName': 'Awa',
          'lastName': 'Diallo',
        });
        return jsonResponse(_session('CLIENT'), 201);
      });

      final session = await api.completeOtpRegistration(
        registrationToken: 'registration-token',
        firstName: 'Awa',
        lastName: 'Diallo',
      );
      expect(session.user.role, UserRole.client);
    },
  );
}

Map<String, Object?> _session(String role) => {
  'user': _user(role),
  'accessToken': 'access',
  'refreshToken': 'refresh',
};

Map<String, Object?> _user(String role) => {
  'id': '30000000-0000-4000-8000-000000000001',
  'firstName': 'Awa',
  'lastName': 'Diallo',
  'phone': '+221770000000',
  'email': null,
  'role': role,
  'status': 'ACTIVE',
  'createdAt': '2026-09-23T00:00:00.000Z',
};
