import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/errors/api_exception.dart';

void main() {
  DioException errorWithStatus(int statusCode, [Object? data]) {
    final request = RequestOptions(path: '/test');
    return DioException(
      requestOptions: request,
      response: Response(
        requestOptions: request,
        statusCode: statusCode,
        data: data,
      ),
    );
  }

  test('mappe les principaux statuts HTTP', () {
    expect(
      ApiErrorMapper.fromDioException(errorWithStatus(400)),
      isA<ValidationException>(),
    );
    expect(
      ApiErrorMapper.fromDioException(errorWithStatus(401)),
      isA<UnauthorizedException>(),
    );
    expect(
      ApiErrorMapper.fromDioException(errorWithStatus(403)),
      isA<ForbiddenException>(),
    );
    expect(
      ApiErrorMapper.fromDioException(errorWithStatus(404)),
      isA<NotFoundException>(),
    );
    expect(
      ApiErrorMapper.fromDioException(errorWithStatus(409)),
      isA<ConflictException>(),
    );
    expect(
      ApiErrorMapper.fromDioException(errorWithStatus(503)),
      isA<ServerException>(),
    );
  });

  test('préserve le message métier du backend', () {
    final exception = ApiErrorMapper.fromDioException(
      errorWithStatus(400, {'message': 'Localité invalide'}),
    );

    expect(exception.message, 'Localité invalide');
  });

  test('mappe une absence de réponse en erreur réseau', () {
    final exception = ApiErrorMapper.fromDioException(
      DioException(requestOptions: RequestOptions(path: '/test')),
    );

    expect(exception, isA<NetworkException>());
  });
}
