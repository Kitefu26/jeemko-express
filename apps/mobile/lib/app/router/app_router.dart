import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_routes.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/register_screen.dart';
import '../../features/auth/presentation/welcome_screen.dart';
import '../../features/client/presentation/client_shell.dart';
import '../../features/driver/presentation/driver_shell.dart';

GoRouter createAppRouter({String initialLocation = AppRoutes.welcome}) {
  return GoRouter(
    initialLocation: initialLocation,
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
        path: AppRoutes.devClient,
        redirect: (context, state) => AppRoutes.clientHome,
      ),
      GoRoute(
        path: AppRoutes.devDriver,
        redirect: (context, state) => AppRoutes.driverCourses,
      ),
      ..._clientRoutes,
      ..._driverRoutes,
    ],
    errorBuilder: (context, state) => Scaffold(
      body: Center(child: Text('Écran introuvable : ${state.uri.path}')),
    ),
  );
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
