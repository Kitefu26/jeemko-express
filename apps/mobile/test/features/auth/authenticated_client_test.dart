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
    expect(await storage.readAccessToken(), 'access');
  });

  test('an active CLIENT keeps its session after a DRIVER role 403', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
    var expired = false;
    var meCalls = 0;
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    publicDio.httpClientAdapter = QueueHttpAdapter((options) async {
      expect(options.path, '/auth/me');
      expect(options.headers['Authorization'], 'Bearer access');
      meCalls++;
      return jsonResponse(_user(role: 'CLIENT'), 200);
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
      client.dio.get<Object?>('/drivers/me'),
      throwsA(isA<DioException>()),
    );
    expect(expired, isFalse);
    expect(meCalls, 1);
    expect(await storage.readAccessToken(), 'access');
    expect(await storage.readRefreshToken(), 'refresh');
  });

  test('an active DRIVER keeps its session after a CLIENT role 403', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'driver', refreshToken: 'refresh');
    var expired = false;
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    publicDio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse(_user(role: 'DRIVER'), 200),
    );
    final client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: AuthApi(publicDio),
      baseUrl: 'http://test',
    )..onSessionExpired = () => expired = true;
    client.dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({'message': 'Réservé aux clients'}, 403),
    );

    await expectLater(
      client.dio.get<Object?>('/deliveries/me'),
      throwsA(isA<DioException>()),
    );
    expect(expired, isFalse);
    expect(await storage.readAccessToken(), 'driver');
  });

  for (final status in ['SUSPENDED', 'DISABLED']) {
    test(
      'a $status account expires the session after a protected 403',
      () async {
        final storage = InMemoryTokenStorage();
        await storage.writeTokens(
          accessToken: 'access',
          refreshToken: 'refresh',
        );
        var expired = false;
        var meCalls = 0;
        final publicDio = ApiClient.create(baseUrl: 'http://test');
        publicDio.httpClientAdapter = QueueHttpAdapter((options) async {
          expect(options.path, '/auth/me');
          meCalls++;
          return jsonResponse({'message': 'Compte $status'}, 403);
        });
        final client = AuthenticatedClient(
          tokenStorage: storage,
          authApi: AuthApi(publicDio),
          baseUrl: 'http://test',
        )..onSessionExpired = () => expired = true;
        client.dio.httpClientAdapter = QueueHttpAdapter(
          (_) async => jsonResponse({'message': 'Forbidden'}, 403),
        );

        await expectLater(
          client.dio.get<Object?>('/protected'),
          throwsA(isA<DioException>()),
        );
        expect(meCalls, 1);
        expect(expired, isTrue);
        expect(await storage.readAccessToken(), isNull);
        expect(await storage.readRefreshToken(), isNull);
      },
    );
  }

  test(
    'an inactive /auth/me response does not recurse through interceptors',
    () async {
      final storage = InMemoryTokenStorage();
      await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
      var protectedMeCalls = 0;
      var rawMeCalls = 0;
      final publicDio = ApiClient.create(baseUrl: 'http://test');
      publicDio.httpClientAdapter = QueueHttpAdapter((options) async {
        expect(options.path, '/auth/me');
        rawMeCalls++;
        return jsonResponse({'message': 'Compte suspendu'}, 403);
      });
      final client = AuthenticatedClient(
        tokenStorage: storage,
        authApi: AuthApi(publicDio),
        baseUrl: 'http://test',
      );
      client.dio.httpClientAdapter = QueueHttpAdapter((options) async {
        expect(options.path, '/auth/me');
        protectedMeCalls++;
        return jsonResponse({'message': 'Compte suspendu'}, 403);
      });

      await expectLater(
        client.dio.get<Object?>('/auth/me'),
        throwsA(isA<DioException>()),
      );
      expect(protectedMeCalls, 1);
      expect(rawMeCalls, 1);
      expect(await storage.readAccessToken(), isNull);
    },
  );

  test('an ambiguous 403 with an ACTIVE /auth/me does not logout', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    publicDio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse(_user(), 200),
    );
    final client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: AuthApi(publicDio),
      baseUrl: 'http://test',
    );
    client.dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({'message': 'Business forbidden'}, 403),
    );

    await expectLater(
      client.dio.get<Object?>('/protected'),
      throwsA(isA<DioException>()),
    );
    expect(await storage.readAccessToken(), 'access');
  });

  test('a 401 during the 403 check uses the existing refresh flow', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(
      accessToken: 'expired-access',
      refreshToken: 'old-refresh',
    );
    var meCalls = 0;
    var expired = false;
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    publicDio.httpClientAdapter = QueueHttpAdapter((options) async {
      if (options.path == '/auth/refresh') {
        return jsonResponse({
          'accessToken': 'new-access',
          'refreshToken': 'new-refresh',
        }, 201);
      }
      meCalls++;
      return meCalls == 1
          ? jsonResponse({'message': 'Expired'}, 401)
          : jsonResponse(_user(), 200);
    });
    final client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: AuthApi(publicDio),
      baseUrl: 'http://test',
    )..onSessionExpired = () => expired = true;
    client.dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({'message': 'Forbidden'}, 403),
    );

    await expectLater(
      client.dio.get<Object?>('/protected'),
      throwsA(isA<DioException>()),
    );
    expect(meCalls, 2);
    expect(expired, isFalse);
    expect(await storage.readAccessToken(), 'new-access');
    expect(await storage.readRefreshToken(), 'new-refresh');
  });

  test('three simultaneous 403 responses share one /auth/me check', () async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
    var meCalls = 0;
    final publicDio = ApiClient.create(baseUrl: 'http://test');
    publicDio.httpClientAdapter = QueueHttpAdapter((_) async {
      meCalls++;
      await Future<void>.delayed(const Duration(milliseconds: 20));
      return jsonResponse(_user(), 200);
    });
    final client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: AuthApi(publicDio),
      baseUrl: 'http://test',
    );
    client.dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({'message': 'Forbidden'}, 403),
    );

    await Future.wait<void>([
      for (final path in ['/one', '/two', '/three'])
        expectLater(
          client.dio.get<Object?>(path),
          throwsA(isA<DioException>()),
        ),
    ]);
    expect(meCalls, 1);
    expect(await storage.readAccessToken(), 'access');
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

Map<String, Object?> _user({String role = 'CLIENT'}) => {
  'id': '30000000-0000-4000-8000-000000000001',
  'firstName': 'Awa',
  'lastName': 'Diallo',
  'phone': '+221770000000',
  'email': null,
  'role': role,
  'status': 'ACTIVE',
  'createdAt': '2026-09-23T00:00:00.000Z',
};
