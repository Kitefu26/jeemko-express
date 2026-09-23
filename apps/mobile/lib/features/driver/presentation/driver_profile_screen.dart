import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_colors.dart';
import '../../../core/widgets/app_feedback.dart';
import '../../../core/widgets/app_layout.dart';
import '../../auth/presentation/controllers/auth_controller.dart';
import '../data/driver_api.dart';
import '../domain/driver_profile.dart';

class DriverProfileScreen extends ConsumerStatefulWidget {
  const DriverProfileScreen({super.key});

  @override
  ConsumerState<DriverProfileScreen> createState() =>
      _DriverProfileScreenState();
}

class _DriverProfileScreenState extends ConsumerState<DriverProfileScreen> {
  bool _saving = false;

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(driverProfileProvider);
    return profile.when(
      loading: () => const AppLoadingIndicator(),
      error: (_, _) => AppErrorView(
        message: 'Impossible de charger votre profil livreur.',
        onRetry: () => ref.invalidate(driverProfileProvider),
      ),
      data: (item) => RefreshIndicator(
        onRefresh: () => ref.refresh(driverProfileProvider.future),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
          children: [
            AppCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${item.firstName} ${item.lastName}',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 6),
                  Text(item.phone),
                  if (item.vehicleType != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      [
                        item.vehicleType,
                        item.vehicleRegistration,
                      ].whereType<String>().join(' · '),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 14),
            AppCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Disponibilité',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _availabilityDescription(item.availability),
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  const SizedBox(height: 16),
                  SegmentedButton<DriverAvailability>(
                    segments: const [
                      ButtonSegment(
                        value: DriverAvailability.offline,
                        label: Text('Hors ligne'),
                        icon: Icon(Icons.pause_circle_outline_rounded),
                      ),
                      ButtonSegment(
                        value: DriverAvailability.available,
                        label: Text('Disponible'),
                        icon: Icon(Icons.check_circle_outline_rounded),
                      ),
                      ButtonSegment(
                        value: DriverAvailability.busy,
                        label: Text('Occupé'),
                        icon: Icon(Icons.delivery_dining_rounded),
                        enabled: false,
                      ),
                    ],
                    selected: {item.availability},
                    onSelectionChanged:
                        item.availability == DriverAvailability.busy || _saving
                        ? null
                        : (selection) => _update(selection.single),
                  ),
                  if (_saving) ...[
                    const SizedBox(height: 14),
                    const LinearProgressIndicator(),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 20),
            TextButton.icon(
              onPressed: _saving
                  ? null
                  : () => ref.read(authControllerProvider.notifier).logout(),
              icon: const Icon(Icons.logout_rounded, color: AppColors.error),
              label: const Text('Se déconnecter'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _update(DriverAvailability availability) async {
    if (_saving || !availability.isManuallySelectable) return;
    setState(() => _saving = true);
    try {
      await ref.read(driverApiProvider).updateAvailability(availability);
      ref.invalidate(driverProfileProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Disponibilité mise à jour.')),
      );
    } catch (_) {
      ref.invalidate(driverProfileProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Impossible de modifier la disponibilité.'),
        ),
      );
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }
}

String _availabilityDescription(DriverAvailability availability) =>
    switch (availability) {
      DriverAvailability.offline =>
        'Vous ne recevez pas de nouvelle affectation.',
      DriverAvailability.available => 'Vous pouvez recevoir une affectation.',
      DriverAvailability.busy =>
        'Une course est en cours. Ce statut est géré automatiquement.',
    };
