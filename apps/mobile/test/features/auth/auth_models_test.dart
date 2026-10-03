import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/features/auth/domain/app_user.dart';
import 'package:jeemko_express/features/auth/domain/auth_session.dart';
import 'package:jeemko_express/features/auth/domain/otp_auth.dart';

void main() {
  final userJson = <String, Object?>{
    'id': '30000000-0000-4000-8000-000000000001',
    'firstName': 'Awa',
    'lastName': 'Diallo',
    'phone': '+221770000000',
    'email': 'awa@example.sn',
    'role': 'CLIENT',
    'status': 'ACTIVE',
    'createdAt': '2026-09-23T00:00:00.000Z',
  };

  test('parses the real login response strictly', () {
    final session = AuthSession.fromJson({
      'user': userJson,
      'accessToken': 'access-token',
      'refreshToken': 'refresh-token',
    });

    expect(session.user.role, UserRole.client);
    expect(session.user.status, UserStatus.active);
    expect(session.user.firstName, 'Awa');
    expect(session.accessToken, 'access-token');
  });

  test('rejects unknown roles instead of defaulting to CLIENT', () {
    expect(
      () => AppUser.fromJson({...userJson, 'role': 'UNKNOWN'}),
      throwsFormatException,
    );
  });

  test('rejects unknown statuses', () {
    expect(
      () => AppUser.fromJson({...userJson, 'status': 'UNKNOWN'}),
      throwsFormatException,
    );
  });

  test('parses OTP request and both verification branches strictly', () {
    final request = OtpRequestResult.fromJson({
      'message': 'Code envoyé.',
      'expiresInSeconds': 300,
      'resendAfterSeconds': 60,
    });
    expect(request.resendAfterSeconds, 60);

    final existing = OtpVerificationResult.fromJson({
      'needsProfile': false,
      'user': userJson,
      'accessToken': 'access',
      'refreshToken': 'refresh',
    });
    expect(existing, isA<ExistingOtpSession>());

    final newcomer = OtpVerificationResult.fromJson({
      'needsProfile': true,
      'registrationToken': 'temporary-only',
    });
    expect(newcomer, isA<OtpProfileRequired>());
  });
}
