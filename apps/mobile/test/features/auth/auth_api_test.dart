import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/errors/api_exception.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/auth/data/auth_api.dart';
import 'package:jeemko_express/features/auth/domain/app_user.dart';

import '../../helpers/queue_http_adapter.dart';

void main() {
  late Dio dio;
  late AuthApi api;

  setUp(() {
    dio = ApiClient.create(baseUrl: 'http://test');
    api = AuthApi(dio);
  });

  test('login sends phone/password and parses a successful session', () async {
    dio.httpClientAdapter = QueueHttpAdapter((options) async {
      expect(options.path, '/auth/login');
      expect(options.data, {'phone': '+221770000000', 'password': 'password'});
      return jsonResponse({
        'user': _user,
        'accessToken': 'access',
        'refreshToken': 'refresh',
      }, 201);
    });

    final session = await api.login(
      phone: '+221770000000',
      password: 'password',
    );
    expect(session.user.role, UserRole.client);
    expect(session.refreshToken, 'refresh');
  });

  test('login failure is mapped to an unauthorized API error', () async {
    dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({'message': 'Identifiants incorrects'}, 401),
    );

    await expectLater(
      api.login(phone: 'bad', password: 'bad'),
      throwsA(
        isA<DioException>().having(
          (error) => error.error,
          'mapped error',
          isA<UnauthorizedException>(),
        ),
      ),
    );
  });

  test('register omits an empty optional email and parses the user', () async {
    dio.httpClientAdapter = QueueHttpAdapter((options) async {
      expect(options.path, '/auth/register');
      expect((options.data as Map).containsKey('email'), isFalse);
      expect((options.data as Map).containsKey('confirmation'), isFalse);
      return jsonResponse(_user, 201);
    });

    final user = await api.register(
      firstName: 'Awa',
      lastName: 'Diallo',
      phone: '+221770000000',
      password: 'password',
    );
    expect(user.firstName, 'Awa');
  });

  test('register conflict is mapped', () async {
    dio.httpClientAdapter = QueueHttpAdapter(
      (_) async => jsonResponse({'message': 'Existe déjà'}, 409),
    );
    await expectLater(
      api.register(
        firstName: 'Awa',
        lastName: 'Diallo',
        phone: '+221770000000',
        password: 'password',
      ),
      throwsA(
        isA<DioException>().having(
          (error) => error.error,
          'mapped error',
          isA<ConflictException>(),
        ),
      ),
    );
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
