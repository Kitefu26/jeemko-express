import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/core/network/authenticated_client.dart';
import 'package:jeemko_express/core/storage/token_storage.dart';
import 'package:jeemko_express/features/auth/data/auth_api.dart';

import '../../helpers/queue_http_adapter.dart';

void main() {
  test('adds the Authorization bearer header', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    final client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: AuthApi(publicDio),
      baseUrl: 'http://test',
    );
    client.dio.httpClientAdapter = QueueHttpAdapter((options) async {
      expect(options.headers['Authorization'], 'Bearer access');
      return jsonResponse({'ok': true}, 200);
    });

    await client.dio.get<Object?>('/protected');
  });

  test('a 403 expires the global session without attempting refresh', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
    var expired = false;
    var refreshCalls = 0;
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    publicDio.httpClientAdapter = QueueHttpAdapter((_) async {
      refreshCalls++;
      return jsonResponse({}, 500);
    });
    final client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: AuthApi(publicDio),
      baseUrl: 'http://test',
    )..onSessionExpired = () => expired = true;
    client.dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({'message': 'Compte suspendu'}, 403),
    );

    await expectLater(
      client.dio.get<Object?>('/deliveries/me'),
      throwsA(isA<DioException>()),
    );
    expect(expired, isTrue);
    expect(refreshCalls, 0);
    expect(await storage.readAccessToken(), isNull);
  });

  test('rotates tokens and retries once after a 401', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(
      accessToken: 'expired-access',
      refreshToken: 'old-refresh',
    );
    var refreshCalls = 0;
    var protectedCalls = 0;
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    publicDio.httpClientAdapter = QueueHttpAdapter((options) async {
      refreshCalls++;
      expect(options.path, '/auth/refresh');
      expect(options.data, {'refreshToken': 'old-refresh'});
      return jsonResponse({
        'accessToken': 'new-access',
        'refreshToken': 'new-refresh',
      }, 201);
    });
    final client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: AuthApi(publicDio),
      baseUrl: 'http://test',
    );
    client.dio.httpClientAdapter = QueueHttpAdapter((options) async {
      protectedCalls++;
      if (options.headers['Authorization'] == 'Bearer expired-access') {
        return jsonResponse({'message': 'expired'}, 401);
      }
      expect(options.headers['Authorization'], 'Bearer new-access');
      return jsonResponse({'ok': true}, 200);
    });

    final response = await client.dio.get<Object?>('/protected');
    expect(response.statusCode, 200);
    expect(refreshCalls, 1);
    expect(protectedCalls, 2);
    expect(await storage.readAccessToken(), 'new-access');
    expect(await storage.readRefreshToken(), 'new-refresh');
  });

  test('three simultaneous 401 responses trigger one refresh', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(
      accessToken: 'expired-access',
      refreshToken: 'old-refresh',
    );
    var refreshCalls = 0;
    var expiredRequests = 0;
    final allExpiredStarted = Completer<void>();
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    publicDio.httpClientAdapter = QueueHttpAdapter((_) async {
      refreshCalls++;
      await Future<void>.delayed(const Duration(milliseconds: 20));
      return jsonResponse({
        'accessToken': 'new-access',
        'refreshToken': 'new-refresh',
      }, 201);
    });
    final client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: AuthApi(publicDio),
      baseUrl: 'http://test',
    );
    client.dio.httpClientAdapter = QueueHttpAdapter((options) async {
      if (options.headers['Authorization'] == 'Bearer expired-access') {
        expiredRequests++;
        if (expiredRequests == 3) allExpiredStarted.complete();
        await allExpiredStarted.future;
        return jsonResponse({'message': 'expired'}, 401);
      }
      return jsonResponse({'ok': true}, 200);
    });

    final responses = await Future.wait([
      client.dio.get<Object?>('/one'),
      client.dio.get<Object?>('/two'),
      client.dio.get<Object?>('/three'),
    ]);
    expect(responses.every((response) => response.statusCode == 200), isTrue);
    expect(refreshCalls, 1);
  });

  test('refresh failure clears local tokens without a refresh loop', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(
      accessToken: 'expired-access',
      refreshToken: 'invalid-refresh',
    );
    var refreshCalls = 0;
    var expired = false;
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    publicDio.httpClientAdapter = QueueHttpAdapter((_) async {
      refreshCalls++;
      return jsonResponse({'message': 'invalid refresh'}, 401);
    });
    final client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: AuthApi(publicDio),
      baseUrl: 'http://test',
    )..onSessionExpired = () => expired = true;
    client.dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({'message': 'expired'}, 401),
    );

    await expectLater(
      client.dio.get<Object?>('/protected'),
      throwsA(isA<DioException>()),
    );
    expect(refreshCalls, 1);
    expect(await storage.readAccessToken(), isNull);
    expect(await storage.readRefreshToken(), isNull);
    expect(expired, isTrue);
  });
}
