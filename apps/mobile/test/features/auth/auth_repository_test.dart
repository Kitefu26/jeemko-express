import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/core/network/authenticated_client.dart';
import 'package:jeemko_express/core/storage/token_storage.dart';
import 'package:jeemko_express/features/auth/data/auth_api.dart';
import 'package:jeemko_express/features/auth/data/auth_repository.dart';

import '../../helpers/queue_http_adapter.dart';

void main() {
  late InMemoryTokenStorage storage;
  late Dio publicDio;
  late AuthApi authApi;
  late AuthenticatedClient client;
  late AuthRepository repository;

  setUp(() {
    storage = InMemoryTokenStorage();
    publicDio = ApiClient.create(baseUrl: 'http://test');
    authApi = AuthApi(publicDio);
    client = AuthenticatedClient(
      tokenStorage: storage,
      authApi: authApi,
      baseUrl: 'http://test',
    );
    repository = AuthRepository(
      authApi: authApi,
      authenticatedClient: client,
      tokenStorage: storage,
    );
  });

  test('existing OTP session saves both returned tokens', () async {
    publicDio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({
        'needsProfile': false,
        'user': _user,
        'accessToken': 'access',
        'refreshToken': 'refresh',
      }, 201),
    );

    final result = await repository.verifyOtp(phone: 'phone', code: '123456');
    expect(result, isNotNull);
    expect(await storage.readAccessToken(), 'access');
    expect(await storage.readRefreshToken(), 'refresh');
  });

  test(
    'registrationToken is not persisted before profile completion',
    () async {
      publicDio.httpClientAdapter = QueueHttpAdapter(
        (_) async => jsonResponse({
          'needsProfile': true,
          'registrationToken': 'temporary-registration-token',
        }, 201),
      );

      await repository.verifyOtp(phone: 'phone', code: '123456');
      expect(await storage.readAccessToken(), isNull);
      expect(await storage.readRefreshToken(), isNull);
    },
  );

  test('complete OTP registration saves the new CLIENT session', () async {
    publicDio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({
        'user': _user,
        'accessToken': 'access',
        'refreshToken': 'refresh',
      }, 201),
    );

    final user = await repository.completeOtpRegistration(
      registrationToken: 'temporary-registration-token',
      firstName: 'Awa',
      lastName: 'Diallo',
    );
    expect(user.role.name, 'client');
    expect(await storage.readAccessToken(), 'access');
    expect(await storage.readRefreshToken(), 'refresh');
  });

  test('/auth/me restores a valid stored session', () async {
    await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
    client.dio.httpClientAdapter = QueueHttpAdapter((options) async {
      expect(options.path, '/auth/me');
      return jsonResponse(_user, 200);
    });

    final user = await repository.restoreSession();
    expect(user?.phone, '+221770000000');
  });

  test('a partial local session is cleared and rejected', () async {
    await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
    final partialStorage = _PartialStorage(accessToken: 'access');
    final partialClient = AuthenticatedClient(
      tokenStorage: partialStorage,
      authApi: authApi,
      baseUrl: 'http://test',
    );
    final partialRepository = AuthRepository(
      authApi: authApi,
      authenticatedClient: partialClient,
      tokenStorage: partialStorage,
    );

    expect(await partialRepository.restoreSession(), isNull);
    expect(partialStorage.cleared, isTrue);
  });

  test('logout clears tokens even when the server is unreachable', () async {
    await storage.writeTokens(accessToken: 'access', refreshToken: 'refresh');
    publicDio.httpClientAdapter = QueueHttpAdapter(
      (_) async => throw DioException.connectionError(
        requestOptions: RequestOptions(path: '/auth/logout'),
        reason: 'offline',
      ),
    );

    await repository.logout();
    expect(await storage.readAccessToken(), isNull);
    expect(await storage.readRefreshToken(), isNull);
  });
}

final _user = <String, Object?>{
  'id': '30000000-0000-4000-8000-000000000001',
  'firstName': 'Awa',
  'lastName': 'Diallo',
  'phone': '+221770000000',
  'email': null,
  'role': 'CLIENT',
  'status': 'ACTIVE',
  'createdAt': '2026-09-23T00:00:00.000Z',
};

final class _PartialStorage implements TokenStorage {
  _PartialStorage({this.accessToken});

  String? accessToken;
  bool cleared = false;

  @override
  Future<void> clear() async {
    cleared = true;
    accessToken = null;
  }

  @override
  Future<String?> readAccessToken() async => accessToken;

  @override
  Future<String?> readRefreshToken() async => null;

  @override
  Future<void> writeTokens({
    required String accessToken,
    required String refreshToken,
  }) async {}
}
