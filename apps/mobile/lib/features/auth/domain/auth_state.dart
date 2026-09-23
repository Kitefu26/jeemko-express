import 'app_user.dart';

enum AuthStatus { initializing, unauthenticated, authenticating, authenticated }

final class AuthState {
  const AuthState._({required this.status, this.user, this.errorMessage});

  const AuthState.initializing() : this._(status: AuthStatus.initializing);

  const AuthState.unauthenticated({String? errorMessage})
    : this._(status: AuthStatus.unauthenticated, errorMessage: errorMessage);

  const AuthState.authenticating() : this._(status: AuthStatus.authenticating);

  const AuthState.authenticated(AppUser user)
    : this._(status: AuthStatus.authenticated, user: user);

  final AuthStatus status;
  final AppUser? user;
  final String? errorMessage;

  bool get isBusy =>
      status == AuthStatus.initializing || status == AuthStatus.authenticating;
}
