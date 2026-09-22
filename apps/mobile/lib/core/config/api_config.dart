abstract final class ApiConfig {
  static const defaultDevBaseUrl = 'http://10.0.2.2:3000';

  static const baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: defaultDevBaseUrl,
  );
}
