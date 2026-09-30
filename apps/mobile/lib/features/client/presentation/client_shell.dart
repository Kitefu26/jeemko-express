import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_layout.dart';
import '../../auth/presentation/controllers/auth_controller.dart';
import '../../notifications/presentation/notification_badge_icon.dart';

class ClientShell extends StatelessWidget {
  const ClientShell({
    super.key,
    required this.currentIndex,
    required this.title,
    required this.child,
  });

  static const paths = [
    AppRoutes.clientHome,
    AppRoutes.clientDeliveries,
    AppRoutes.clientNotifications,
    AppRoutes.clientProfile,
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
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home_rounded),
            label: 'Accueil',
          ),
          NavigationDestination(
            icon: Icon(Icons.inventory_2_outlined),
            selectedIcon: Icon(Icons.inventory_2_rounded),
            label: 'Livraisons',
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

class ClientPlaceholder extends ConsumerWidget {
  const ClientPlaceholder({super.key, required this.section});

  final String section;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final (icon, description) = switch (section) {
      'Accueil' => (
        Icons.local_shipping_outlined,
        'Le tableau de bord Client sera connecté aux livraisons lors d’une prochaine phase.',
      ),
      'Livraisons' => (
        Icons.inventory_2_outlined,
        'Vos livraisons apparaîtront ici après l’intégration de l’API.',
      ),
      'Notifications' => (
        Icons.notifications_none_rounded,
        'Les notifications internes seront connectées dans une phase dédiée.',
      ),
      _ => (
        Icons.person_outline_rounded,
        'Les informations du compte seront chargées après l’authentification réelle.',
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
