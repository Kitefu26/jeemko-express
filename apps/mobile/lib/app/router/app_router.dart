import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_routes.dart';
import '../../features/auth/domain/auth_state.dart';
import '../../features/auth/domain/app_user.dart';
import '../../features/auth/presentation/admin_unsupported_screen.dart';
import '../../features/auth/presentation/controllers/auth_controller.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/register_screen.dart';
import '../../features/auth/presentation/session_splash_screen.dart';
import '../../features/auth/presentation/welcome_screen.dart';
import '../../features/client/presentation/client_shell.dart';
import '../../features/driver/presentation/driver_shell.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  final refresh = _RouterRefreshNotifier();
  ref.listen(authControllerProvider, (_, _) => refresh.notify());
  ref.onDispose(refresh.dispose);
  final router = createAppRouter(
    readAuthState: () => ref.read(authControllerProvider),
    refreshListenable: refresh,
  );
  ref.onDispose(router.dispose);
  return router;
});

GoRouter createAppRouter({
  String initialLocation = AppRoutes.welcome,
  AuthState Function()? readAuthState,
  Listenable? refreshListenable,
}) {
  return GoRouter(
    initialLocation: initialLocation,
    refreshListenable: refreshListenable,
    redirect: readAuthState == null
        ? null
        : (context, routerState) =>
              _authRedirect(readAuthState(), routerState.uri.path),
    routes: [
      GoRoute(path: '/', redirect: (context, state) => AppRoutes.welcome),
      GoRoute(
        path: AppRoutes.welcome,
        builder: (context, state) => const WelcomeScreen(),
      ),
      GoRoute(
        path: AppRoutes.login,
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: AppRoutes.register,
        builder: (context, state) => const RegisterScreen(),
      ),
      GoRoute(
        path: AppRoutes.sessionSplash,
        builder: (context, state) => const SessionSplashScreen(),
      ),
      GoRoute(
        path: AppRoutes.adminUnsupported,
        builder: (context, state) => const AdminUnsupportedScreen(),
      ),
      if (kDebugMode) ...[
        GoRoute(
          path: AppRoutes.devClient,
          redirect: (context, state) => AppRoutes.clientHome,
        ),
        GoRoute(
          path: AppRoutes.devDriver,
          redirect: (context, state) => AppRoutes.driverCourses,
        ),
      ],
      ..._clientRoutes,
      ..._driverRoutes,
    ],
    errorBuilder: (context, state) => Scaffold(
      body: Center(child: Text('Écran introuvable : ${state.uri.path}')),
    ),
  );
}

String? _authRedirect(AuthState auth, String path) {
  if (kDebugMode &&
      (path == AppRoutes.devClient || path == AppRoutes.devDriver)) {
    return null;
  }
  if (auth.status == AuthStatus.initializing) {
    return path == AppRoutes.sessionSplash ? null : AppRoutes.sessionSplash;
  }
  if (auth.status == AuthStatus.authenticating) return null;

  const publicRoutes = {AppRoutes.welcome, AppRoutes.login, AppRoutes.register};
  if (auth.status == AuthStatus.unauthenticated) {
    return publicRoutes.contains(path) ? null : AppRoutes.welcome;
  }

  final role = auth.user!.role;
  if (role == UserRole.admin) {
    return path == AppRoutes.adminUnsupported
        ? null
        : AppRoutes.adminUnsupported;
  }
  if (role == UserRole.client) {
    return path.startsWith('/client/') ? null : AppRoutes.clientHome;
  }
  return path.startsWith('/driver/') ? null : AppRoutes.driverCourses;
}

final class _RouterRefreshNotifier extends ChangeNotifier {
  void notify() => notifyListeners();
}

final _clientRoutes = <RouteBase>[
  _clientRoute(AppRoutes.clientHome, 0, 'Accueil'),
  _clientRoute(AppRoutes.clientDeliveries, 1, 'Livraisons'),
  _clientRoute(AppRoutes.clientNotifications, 2, 'Notifications'),
  _clientRoute(AppRoutes.clientProfile, 3, 'Profil'),
];

final _driverRoutes = <RouteBase>[
  _driverRoute(AppRoutes.driverCourses, 0, 'Courses'),
  _driverRoute(AppRoutes.driverActive, 1, 'Course active'),
  _driverRoute(AppRoutes.driverNotifications, 2, 'Notifications'),
  _driverRoute(AppRoutes.driverProfile, 3, 'Profil'),
];

GoRoute _clientRoute(String path, int index, String title) => GoRoute(
  path: path,
  builder: (context, state) => ClientShell(
    currentIndex: index,
    title: title,
    child: ClientPlaceholder(section: title),
  ),
);

GoRoute _driverRoute(String path, int index, String title) => GoRoute(
  path: path,
  builder: (context, state) => DriverShell(
    currentIndex: index,
    title: title,
    child: DriverPlaceholder(section: title),
  ),
);
