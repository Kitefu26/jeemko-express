import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_layout.dart';

class DriverShell extends StatelessWidget {
  const DriverShell({
    super.key,
    required this.currentIndex,
    required this.title,
    required this.child,
  });

  static const paths = [
    AppRoutes.driverCourses,
    AppRoutes.driverActive,
    AppRoutes.driverNotifications,
    AppRoutes.driverProfile,
  ];

  final int currentIndex;
  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return MobileScaffold(
      title: title,
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: currentIndex,
        onDestinationSelected: (index) => context.go(paths[index]),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.route_outlined),
            selectedIcon: Icon(Icons.route_rounded),
            label: 'Courses',
          ),
          NavigationDestination(
            icon: Icon(Icons.delivery_dining_outlined),
            selectedIcon: Icon(Icons.delivery_dining_rounded),
            label: 'Course active',
          ),
          NavigationDestination(
            icon: Icon(Icons.notifications_outlined),
            selectedIcon: Icon(Icons.notifications_rounded),
            label: 'Notifications',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            selectedIcon: Icon(Icons.person_rounded),
            label: 'Profil',
          ),
        ],
      ),
    );
  }
}

class DriverPlaceholder extends StatelessWidget {
  const DriverPlaceholder({super.key, required this.section});

  final String section;

  @override
  Widget build(BuildContext context) {
    final (icon, description) = switch (section) {
      'Courses' => (
        Icons.route_outlined,
        'Les affectations disponibles seront chargées après l’intégration métier.',
      ),
      'Course active' => (
        Icons.delivery_dining_outlined,
        'Le cycle de livraison sera connecté dans une phase ultérieure.',
      ),
      'Notifications' => (
        Icons.notifications_none_rounded,
        'Les notifications Livreur ne sont pas encore connectées.',
      ),
      _ => (
        Icons.person_outline_rounded,
        'La disponibilité et le profil seront connectés après l’authentification.',
      ),
    };
    return Align(
      alignment: Alignment.topCenter,
      child: PlaceholderPanel(
        icon: icon,
        title: section,
        description: description,
      ),
    );
  }
}
