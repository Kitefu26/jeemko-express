import 'auth_session.dart';

final class OtpRequestResult {
  const OtpRequestResult({
    required this.message,
    required this.expiresInSeconds,
    required this.resendAfterSeconds,
  });

  factory OtpRequestResult.fromJson(Map<String, Object?> json) {
    return OtpRequestResult(
      message: _requiredString(json, 'message'),
      expiresInSeconds: _requiredPositiveInt(json, 'expiresInSeconds'),
      resendAfterSeconds: _requiredPositiveInt(json, 'resendAfterSeconds'),
    );
  }

  final String message;
  final int expiresInSeconds;
  final int resendAfterSeconds;
}

sealed class OtpVerificationResult {
  const OtpVerificationResult();

  factory OtpVerificationResult.fromJson(Map<String, Object?> json) {
    final needsProfile = json['needsProfile'];
    if (needsProfile == false) {
      return ExistingOtpSession(AuthSession.fromJson(json));
    }
    if (needsProfile == true) {
      return OtpProfileRequired(
        registrationToken: _requiredString(json, 'registrationToken'),
      );
    }
    throw const FormatException('Missing or invalid needsProfile');
  }
}

final class ExistingOtpSession extends OtpVerificationResult {
  const ExistingOtpSession(this.session);

  final AuthSession session;
}

final class OtpProfileRequired extends OtpVerificationResult {
  const OtpProfileRequired({required this.registrationToken});

  final String registrationToken;
}

String _requiredString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String || value.isEmpty) {
    throw FormatException('Missing or invalid $key');
  }
  return value;
}

int _requiredPositiveInt(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! int || value <= 0) {
    throw FormatException('Missing or invalid $key');
  }
  return value;
}
