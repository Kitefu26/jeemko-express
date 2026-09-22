import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/config/api_config.dart';
import 'package:jeemko_express/core/network/api_client.dart';

void main() {
  test('la configuration API fournit le défaut Android Emulator', () {
    expect(ApiConfig.defaultDevBaseUrl, 'http://10.0.2.2:3000');
    expect(
      ApiConfig.baseUrl,
      const String.fromEnvironment(
        'API_BASE_URL',
        defaultValue: ApiConfig.defaultDevBaseUrl,
      ),
    );
  });

  test('le client HTTP accepte une base URL centralisée', () {
    final dio = ApiClient.create(baseUrl: 'http://127.0.0.1:3000');

    expect(dio.options.baseUrl, 'http://127.0.0.1:3000');
    expect(dio.options.headers['Accept'], 'application/json');
    expect(dio.options.connectTimeout, const Duration(seconds: 15));
  });
}
