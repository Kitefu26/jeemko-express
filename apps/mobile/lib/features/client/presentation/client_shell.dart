import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_layout.dart';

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

class ClientPlaceholder extends StatelessWidget {
  const ClientPlaceholder({super.key, required this.section});

  final String section;

  @override
  Widget build(BuildContext context) {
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
