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
