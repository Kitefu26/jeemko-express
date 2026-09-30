abstract final class AppRoutes {
  static const welcome = '/welcome';
  static const login = '/login';
  static const register = '/register';
  static const sessionSplash = '/session';
  static const adminUnsupported = '/admin-not-supported';

  static const clientHome = '/client/home';
  static const clientDeliveries = '/client/deliveries';
  static const clientNotifications = '/client/notifications';
  static const clientProfile = '/client/profile';
  static const clientNewDelivery = '/client/deliveries/new';
  static const clientDeliverySuccess = '/client/deliveries/success';
  static String clientDeliveryDetail(String id) => '/client/deliveries/$id';
  static String clientDeliveryTracking(String id) =>
      '/client/deliveries/$id/tracking';

  static const driverCourses = '/driver/courses';
  static const driverActive = '/driver/active';
  static const driverNotifications = '/driver/notifications';
  static const driverProfile = '/driver/profile';
  static String driverDeliveryDetail(String id) => '/driver/deliveries/$id';

  // Development-only entry points: no session is persisted or simulated.
  static const devClient = '/dev/client';
  static const devDriver = '/dev/driver';
}
