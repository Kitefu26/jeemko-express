import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_routes.dart';
import '../../core/widgets/app_layout.dart';
import '../../features/auth/domain/auth_state.dart';
import '../../features/auth/domain/app_user.dart';
import '../../features/auth/presentation/admin_unsupported_screen.dart';
import '../../features/auth/presentation/complete_profile_screen.dart';
import '../../features/auth/presentation/controllers/auth_controller.dart';
import '../../features/auth/presentation/controllers/otp_flow_controller.dart';
import '../../features/auth/presentation/otp_verification_screen.dart';
import '../../features/auth/presentation/phone_auth_screen.dart';
import '../../features/auth/presentation/session_splash_screen.dart';
import '../../features/auth/presentation/welcome_screen.dart';
import '../../features/client/presentation/client_shell.dart';
import '../../features/deliveries/presentation/client_home_screen.dart';
import '../../features/deliveries/presentation/deliveries_list_screen.dart';
import '../../features/deliveries/presentation/delivery_detail_screen.dart';
import '../../features/deliveries/presentation/delivery_success_screen.dart';
import '../../features/deliveries/presentation/new_delivery_screen.dart';
import '../../features/driver/presentation/driver_shell.dart';
import '../../features/driver/presentation/driver_active_screen.dart';
import '../../features/driver/presentation/driver_courses_screen.dart';
import '../../features/driver/presentation/driver_delivery_detail_screen.dart';
import '../../features/driver/presentation/driver_profile_screen.dart';
import '../../features/notifications/presentation/notifications_screen.dart';
import '../../features/tracking/presentation/client_tracking_screen.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  final refresh = _RouterRefreshNotifier();
  ref.listen(authControllerProvider, (_, _) => refresh.notify());
  ref.listen(otpFlowControllerProvider, (_, _) => refresh.notify());
  ref.onDispose(refresh.dispose);
  final router = createAppRouter(
    readAuthState: () => ref.read(authControllerProvider),
    readOtpFlowState: () => ref.read(otpFlowControllerProvider),
    refreshListenable: refresh,
  );
  ref.onDispose(router.dispose);
  return router;
});

GoRouter createAppRouter({
  String initialLocation = AppRoutes.welcome,
  AuthState Function()? readAuthState,
  OtpFlowState Function()? readOtpFlowState,
  Listenable? refreshListenable,
}) {
  return GoRouter(
    initialLocation: initialLocation,
    refreshListenable: refreshListenable,
    redirect: readAuthState == null
        ? null
        : (context, routerState) => _authRedirect(
            readAuthState(),
            readOtpFlowState?.call(),
            routerState.uri.path,
          ),
    routes: [
      GoRoute(path: '/', redirect: (context, state) => AppRoutes.welcome),
      GoRoute(
        path: AppRoutes.welcome,
        builder: (context, state) => const WelcomeScreen(),
      ),
      GoRoute(
        path: AppRoutes.authPhone,
        builder: (context, state) => const PhoneAuthScreen(),
      ),
      GoRoute(
        path: AppRoutes.authOtp,
        builder: (context, state) => const OtpVerificationScreen(),
      ),
      GoRoute(
        path: AppRoutes.authCompleteProfile,
        builder: (context, state) => const CompleteProfileScreen(),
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

String? _authRedirect(AuthState auth, OtpFlowState? otpFlow, String path) {
  if (kDebugMode &&
      (path == AppRoutes.devClient || path == AppRoutes.devDriver)) {
    return null;
  }
  if (auth.status == AuthStatus.initializing) {
    return path == AppRoutes.sessionSplash ? null : AppRoutes.sessionSplash;
  }
  if (auth.status == AuthStatus.authenticating) return null;

  const publicRoutes = {
    AppRoutes.welcome,
    AppRoutes.authPhone,
    AppRoutes.authOtp,
    AppRoutes.authCompleteProfile,
  };
  if (auth.status == AuthStatus.unauthenticated) {
    if (path == AppRoutes.authOtp && otpFlow?.phone == null) {
      return AppRoutes.authPhone;
    }
    if (path == AppRoutes.authCompleteProfile &&
        otpFlow?.registrationToken == null) {
      return AppRoutes.authPhone;
    }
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
  GoRoute(
    path: AppRoutes.clientHome,
    builder: (context, state) => const ClientShell(
      currentIndex: 0,
      title: 'Accueil',
      child: ClientHomeScreen(),
    ),
  ),
  GoRoute(
    path: AppRoutes.clientNewDelivery,
    builder: (context, state) => const MobileScaffold(
      title: 'Nouvelle livraison',
      showBackButton: true,
      body: NewDeliveryScreen(),
    ),
  ),
  GoRoute(
    path: AppRoutes.clientDeliverySuccess,
    redirect: (context, state) =>
        state.extra is DeliverySuccessData ? null : AppRoutes.clientHome,
    builder: (context, state) => MobileScaffold(
      title: 'Confirmation',
      body: DeliverySuccessScreen(data: state.extra! as DeliverySuccessData),
    ),
  ),
  GoRoute(
    path: '${AppRoutes.clientDeliveries}/:id/tracking',
    builder: (context, state) => MobileScaffold(
      title: 'Suivi de la livraison',
      showBackButton: true,
      body: ClientTrackingScreen(deliveryId: state.pathParameters['id']!),
    ),
  ),
  GoRoute(
    path: '${AppRoutes.clientDeliveries}/:id',
    builder: (context, state) => MobileScaffold(
      title: 'Détail de la livraison',
      showBackButton: true,
      body: DeliveryDetailScreen(deliveryId: state.pathParameters['id']!),
    ),
  ),
  GoRoute(
    path: AppRoutes.clientDeliveries,
    builder: (context, state) => const ClientShell(
      currentIndex: 1,
      title: 'Mes livraisons',
      child: DeliveriesListScreen(),
    ),
  ),
  GoRoute(
    path: AppRoutes.clientNotifications,
    builder: (context, state) => const ClientShell(
      currentIndex: 2,
      title: 'Notifications',
      child: NotificationsScreen(),
    ),
  ),
  _clientRoute(AppRoutes.clientProfile, 3, 'Profil'),
];

final _driverRoutes = <RouteBase>[
  GoRoute(
    path: AppRoutes.driverCourses,
    builder: (context, state) => const DriverShell(
      currentIndex: 0,
      title: 'Courses',
      child: DriverCoursesScreen(),
    ),
  ),
  GoRoute(
    path: '/driver/deliveries/:id',
    builder: (context, state) => MobileScaffold(
      title: 'Détail de la course',
      showBackButton: true,
      body: DriverDeliveryDetailScreen(deliveryId: state.pathParameters['id']!),
    ),
  ),
  GoRoute(
    path: AppRoutes.driverActive,
    builder: (context, state) => const DriverShell(
      currentIndex: 1,
      title: 'Course active',
      child: DriverActiveScreen(),
    ),
  ),
  GoRoute(
    path: AppRoutes.driverNotifications,
    builder: (context, state) => const DriverShell(
      currentIndex: 2,
      title: 'Notifications',
      child: NotificationsScreen(),
    ),
  ),
  GoRoute(
    path: AppRoutes.driverProfile,
    builder: (context, state) => const DriverShell(
      currentIndex: 3,
      title: 'Profil',
      child: DriverProfileScreen(),
    ),
  ),
];

GoRoute _clientRoute(String path, int index, String title) => GoRoute(
  path: path,
  builder: (context, state) => ClientShell(
    currentIndex: index,
    title: title,
    child: ClientPlaceholder(section: title),
  ),
);
