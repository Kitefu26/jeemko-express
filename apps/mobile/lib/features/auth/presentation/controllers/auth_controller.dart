import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/errors/api_exception.dart';
import '../../../../core/network/authenticated_client.dart';
import '../../data/auth_repository.dart';
import '../../domain/app_user.dart';
import '../../domain/auth_state.dart';

final authControllerProvider = NotifierProvider<AuthController, AuthState>(
  AuthController.new,
);

final class AuthController extends Notifier<AuthState> {
  late final AuthRepository _repository;

  @override
  AuthState build() {
    _repository = ref.read(authRepositoryProvider);
    final client = ref.read(authenticatedClientProvider);
    client.onSessionExpired = expireSession;
    ref.onDispose(() => client.onSessionExpired = null);
    Future<void>.microtask(_restore);
    return const AuthState.initializing();
  }

  Future<void> _restore() async {
    try {
      final user = await _repository.restoreSession();
      state = user == null
          ? const AuthState.unauthenticated()
          : AuthState.authenticated(_requireActive(user));
    } catch (_) {
      state = const AuthState.unauthenticated();
    }
  }

  Future<bool> login({required String phone, required String password}) async {
    if (state.status == AuthStatus.authenticating) return false;
    state = const AuthState.authenticating();
    try {
      final user = await _repository.login(phone: phone, password: password);
      state = AuthState.authenticated(_requireActive(user));
      return true;
    } catch (error) {
      state = AuthState.unauthenticated(errorMessage: authErrorMessage(error));
      return false;
    }
  }

  Future<String?> register({
    required String firstName,
    required String lastName,
    required String phone,
    required String password,
    String? email,
  }) async {
    if (state.status == AuthStatus.authenticating) return null;
    state = const AuthState.authenticating();
    try {
      await _repository.register(
        firstName: firstName,
        lastName: lastName,
        phone: phone,
        password: password,
        email: email,
      );
      state = const AuthState.unauthenticated();
      return null;
    } catch (error) {
      final message = authErrorMessage(error);
      state = AuthState.unauthenticated(errorMessage: message);
      return message;
    }
  }

  Future<void> logout() async {
    await _repository.logout();
    state = const AuthState.unauthenticated();
  }

  void establishSession(AppUser user) {
    state = AuthState.authenticated(_requireActive(user));
  }

  void expireSession() {
    state = const AuthState.unauthenticated(
      errorMessage: 'Votre session a expiré. Veuillez vous reconnecter.',
    );
  }

  AppUser _requireActive(AppUser user) {
    if (user.status != UserStatus.active) {
      throw const ForbiddenException('Compte suspendu ou désactivé.');
    }
    return user;
  }
}

String authErrorMessage(Object error) {
  final apiError = error is DioException && error.error is ApiException
      ? error.error! as ApiException
      : error is ApiException
      ? error
      : null;
  return switch (apiError?.statusCode) {
    400 => 'Données invalides.',
    401 => 'Téléphone ou mot de passe incorrect.',
    403 => 'Ce compte est suspendu ou désactivé.',
    409 => 'Un compte utilise déjà ces informations.',
    final _ when apiError is NetworkException =>
      'Impossible de contacter le serveur.',
    final code when code != null && code >= 500 =>
      'Une erreur serveur est survenue.',
    _ => 'Une erreur inattendue est survenue.',
  };
}
