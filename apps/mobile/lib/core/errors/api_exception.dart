import 'package:dio/dio.dart';

sealed class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

final class NetworkException extends ApiException {
  const NetworkException([super.message = 'Connexion au serveur impossible.']);
}

final class ValidationException extends ApiException {
  const ValidationException(super.message) : super(statusCode: 400);
}

final class UnauthorizedException extends ApiException {
  const UnauthorizedException(super.message) : super(statusCode: 401);
}

final class ForbiddenException extends ApiException {
  const ForbiddenException(super.message) : super(statusCode: 403);
}

final class NotFoundException extends ApiException {
  const NotFoundException(super.message) : super(statusCode: 404);
}

final class ConflictException extends ApiException {
  const ConflictException(super.message) : super(statusCode: 409);
}

final class ServerException extends ApiException {
  const ServerException(super.message, {super.statusCode});
}

abstract final class ApiErrorMapper {
  static ApiException fromDioException(DioException error) {
    final response = error.response;
    if (response == null) {
      return const NetworkException();
    }

    final statusCode = response.statusCode;
    final message = _readMessage(response.data);
    return switch (statusCode) {
      400 => ValidationException(message),
      401 => UnauthorizedException(message),
      403 => ForbiddenException(message),
      404 => NotFoundException(message),
      409 => ConflictException(message),
      _ when statusCode != null && statusCode >= 500 => ServerException(
        message,
        statusCode: statusCode,
      ),
      _ => ServerException(message, statusCode: statusCode),
    };
  }

  static String _readMessage(Object? data) {
    if (data case {'message': final Object message}) {
      if (message is List) return message.join('\n');
      return message.toString();
    }
    return 'Une erreur inattendue est survenue.';
  }
}
