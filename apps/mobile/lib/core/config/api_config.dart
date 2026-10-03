import 'package:flutter/foundation.dart';

abstract final class ApiConfig {
  static const defaultDevBaseUrl = 'http://10.0.2.2:3000';

  static const configuredBaseUrl = String.fromEnvironment('API_BASE_URL');

  static const baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: defaultDevBaseUrl,
  );

  static void validateForBuild({
    bool releaseMode = kReleaseMode,
    String configuredUrl = configuredBaseUrl,
  }) {
    if (!releaseMode) return;

    final uri = Uri.tryParse(configuredUrl);
    if (configuredUrl.isEmpty ||
        uri == null ||
        uri.scheme != 'https' ||
        uri.host.isEmpty) {
      throw StateError(
        'API_BASE_URL doit être une URL HTTPS explicite en production.',
      );
    }
  }
}
