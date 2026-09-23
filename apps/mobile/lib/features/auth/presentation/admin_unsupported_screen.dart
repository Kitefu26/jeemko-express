import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_buttons.dart';
import '../../../core/widgets/app_layout.dart';
import 'controllers/auth_controller.dart';

class AdminUnsupportedScreen extends ConsumerWidget {
  const AdminUnsupportedScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MobileScaffold(
      title: 'Compte administrateur',
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.admin_panel_settings_outlined, size: 56),
              const SizedBox(height: 20),
              Text(
                "Ce compte administrateur doit utiliser l'interface d'administration.",
                style: Theme.of(context).textTheme.titleMedium,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              PrimaryButton(
                label: 'Se déconnecter',
                onPressed: () =>
                    ref.read(authControllerProvider.notifier).logout(),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
