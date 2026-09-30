import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_layout.dart';
import '../../auth/presentation/controllers/auth_controller.dart';
import '../../notifications/presentation/notification_badge_icon.dart';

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
            icon: NotificationBadgeIcon(icon: Icons.notifications_outlined),
            selectedIcon: NotificationBadgeIcon(
              icon: Icons.notifications_rounded,
            ),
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

class DriverPlaceholder extends ConsumerWidget {
  const DriverPlaceholder({super.key, required this.section});

  final String section;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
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
    return Column(
      children: [
        PlaceholderPanel(icon: icon, title: section, description: description),
        if (section == 'Profil') ...[
          const SizedBox(height: 20),
          TextButton.icon(
            onPressed: () => ref.read(authControllerProvider.notifier).logout(),
            icon: const Icon(Icons.logout_rounded),
            label: const Text('Se déconnecter'),
          ),
        ],
      ],
    );
  }
}
