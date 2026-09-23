import 'app_user.dart';

final class AuthSession {
  const AuthSession({
    required this.accessToken,
    required this.refreshToken,
    required this.user,
  });

  final String accessToken;
  final String refreshToken;
  final AppUser user;

  factory AuthSession.fromJson(Map<String, Object?> json) {
    final user = json['user'];
    if (user is! Map) throw const FormatException('Invalid user payload');
    return AuthSession(
      accessToken: _requiredToken(json, 'accessToken'),
      refreshToken: _requiredToken(json, 'refreshToken'),
      user: AppUser.fromJson(Map<String, Object?>.from(user)),
    );
  }
}

final class AuthTokens {
  const AuthTokens({required this.accessToken, required this.refreshToken});

  factory AuthTokens.fromJson(Map<String, Object?> json) => AuthTokens(
    accessToken: _requiredToken(json, 'accessToken'),
    refreshToken: _requiredToken(json, 'refreshToken'),
  );

  final String accessToken;
  final String refreshToken;
}

String _requiredToken(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String || value.isEmpty) {
    throw FormatException('Missing or invalid $key');
  }
  return value;
}
