import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_layout.dart';
import '../../driver/location/data/location_service.dart';
import '../application/driver_tracking_controller.dart';

class DriverTrackingCard extends ConsumerWidget {
  const DriverTrackingCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(driverTrackingControllerProvider);
    final content = _content(state.status);
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(Icons.my_location_rounded),
              const SizedBox(width: 10),
              Text('Suivi GPS', style: Theme.of(context).textTheme.titleMedium),
            ],
          ),
          const SizedBox(height: 8),
          Text(content.$1, style: Theme.of(context).textTheme.bodyLarge),
          const SizedBox(height: 4),
          Text(content.$2, style: Theme.of(context).textTheme.bodySmall),
          if (state.status == DriverTrackingStatus.starting) ...[
            const SizedBox(height: 12),
            const LinearProgressIndicator(),
          ],
          if (_action(state.status) case final action?) ...[
            const SizedBox(height: 12),
            OutlinedButton(
              onPressed: () => _runAction(ref, action),
              child: Text(action),
            ),
          ],
        ],
      ),
    );
  }

  Future<void> _runAction(WidgetRef ref, String action) async {
    if (action == 'Autoriser la localisation' || action == 'Réessayer') {
      await ref
          .read(driverTrackingControllerProvider.notifier)
          .requestPermissionAndStart();
    } else if (action == 'Ouvrir les réglages GPS') {
      await ref.read(locationServiceProvider).openLocationSettings();
    } else {
      await ref.read(locationServiceProvider).openAppSettings();
    }
  }
}

(String, String) _content(DriverTrackingStatus status) => switch (status) {
  DriverTrackingStatus.idle => (
    'Suivi inactif',
    'Le suivi démarre uniquement pendant une course active.',
  ),
  DriverTrackingStatus.starting => (
    'Démarrage du suivi',
    'Recherche de la position courante…',
  ),
  DriverTrackingStatus.active => (
    'Suivi de position actif',
    'La position est transmise lors d’un déplacement significatif.',
  ),
  DriverTrackingStatus.permissionRequired => (
    'Localisation requise',
    'Autorisez la localisation pendant l’utilisation de l’application.',
  ),
  DriverTrackingStatus.permissionDenied => (
    'Permission refusée',
    'La localisation est nécessaire pendant la course.',
  ),
  DriverTrackingStatus.permissionDeniedForever => (
    'Permission refusée définitivement',
    'Autorisez la localisation depuis les réglages de l’application.',
  ),
  DriverTrackingStatus.serviceDisabled => (
    'GPS désactivé',
    'Activez le service de localisation dans les réglages.',
  ),
  DriverTrackingStatus.locationError => (
    'Position indisponible',
    'Impossible de récupérer la position. Réessayez.',
  ),
  DriverTrackingStatus.networkError => (
    'Connexion momentanément indisponible',
    'La prochaine position pourra être envoyée, sans replay hors ligne.',
  ),
  DriverTrackingStatus.authorizationError => (
    'Suivi non autorisé',
    'La session ou le rôle ne permet plus de publier la position.',
  ),
  DriverTrackingStatus.backendRejected => (
    'Suivi arrêté',
    'La course n’est plus éligible au suivi GPS.',
  ),
};

String? _action(DriverTrackingStatus status) => switch (status) {
  DriverTrackingStatus.permissionRequired ||
  DriverTrackingStatus.permissionDenied => 'Autoriser la localisation',
  DriverTrackingStatus.permissionDeniedForever => 'Ouvrir les réglages',
  DriverTrackingStatus.serviceDisabled => 'Ouvrir les réglages GPS',
  DriverTrackingStatus.locationError => 'Réessayer',
  _ => null,
};
