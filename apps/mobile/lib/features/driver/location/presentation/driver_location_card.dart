import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/widgets/app_layout.dart';
import '../data/location_service.dart';
import '../domain/driver_location.dart';

class DriverLocationCard extends ConsumerStatefulWidget {
  const DriverLocationCard({super.key});

  @override
  ConsumerState<DriverLocationCard> createState() => _DriverLocationCardState();
}

class _DriverLocationCardState extends ConsumerState<DriverLocationCard> {
  LocationAccessState? _latestAccess;
  String? _feedback;
  bool _busy = false;

  @override
  Widget build(BuildContext context) {
    final access = ref.watch(driverLocationAccessProvider);
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(Icons.my_location_rounded),
              const SizedBox(width: 10),
              Text(
                'Localisation',
                style: Theme.of(context).textTheme.titleMedium,
              ),
            ],
          ),
          const SizedBox(height: 8),
          access.when(
            loading: () => const LinearProgressIndicator(),
            error: (_, _) => _content(
              context,
              title: 'Localisation indisponible',
              description: 'Impossible de vérifier l’accès à la localisation.',
              actionLabel: 'Réessayer',
              onPressed: _reload,
            ),
            data: (initialAccess) =>
                _accessContent(context, _latestAccess ?? initialAccess),
          ),
        ],
      ),
    );
  }

  Widget _accessContent(BuildContext context, LocationAccessState access) {
    final content = switch (access) {
      LocationAccessState.serviceDisabled => (
        'GPS désactivé',
        'Activez le service de localisation dans les réglages.',
        'Ouvrir les réglages GPS',
        _openLocationSettings,
      ),
      LocationAccessState.permissionRequired => (
        'Permission requise',
        'Autorisez la localisation pendant l’utilisation de l’application.',
        'Autoriser la localisation',
        _requestPermission,
      ),
      LocationAccessState.permissionDenied => (
        'Permission refusée',
        'La localisation est nécessaire pour préparer le suivi livreur.',
        'Autoriser la localisation',
        _requestPermission,
      ),
      LocationAccessState.permissionDeniedForever => (
        'Permission refusée définitivement',
        'Autorisez la localisation depuis les réglages de l’application.',
        'Ouvrir les réglages',
        _openAppSettings,
      ),
      LocationAccessState.granted => (
        'Autorisée',
        _feedback ?? 'La localisation est prête pour une course.',
        'Vérifier le GPS',
        _verifyPosition,
      ),
    };
    return _content(
      context,
      title: content.$1,
      description: content.$2,
      actionLabel: content.$3,
      onPressed: content.$4,
    );
  }

  Widget _content(
    BuildContext context, {
    required String title,
    required String description,
    required String actionLabel,
    required VoidCallback onPressed,
  }) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Text(title, style: Theme.of(context).textTheme.bodyLarge),
      const SizedBox(height: 4),
      Text(description, style: Theme.of(context).textTheme.bodySmall),
      const SizedBox(height: 12),
      OutlinedButton(
        onPressed: _busy ? null : onPressed,
        child: _busy
            ? const SizedBox.square(
                dimension: 20,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : Text(actionLabel),
      ),
    ],
  );

  Future<void> _requestPermission() async {
    await _run(() async {
      final access = await ref.read(locationServiceProvider).requestAccess();
      if (mounted) setState(() => _latestAccess = access);
    });
  }

  Future<void> _verifyPosition() async {
    await _run(() async {
      try {
        await ref.read(locationServiceProvider).getCurrentPosition();
        if (mounted) setState(() => _feedback = 'Position GPS disponible.');
      } on LocationFailure catch (error) {
        if (!mounted) return;
        setState(() {
          _feedback = error.reason == LocationFailureReason.timeout
              ? 'La recherche de position a expiré. Réessayez.'
              : 'Impossible de récupérer la position. Réessayez.';
        });
      }
    });
  }

  Future<void> _openAppSettings() async {
    await ref.read(locationServiceProvider).openAppSettings();
  }

  Future<void> _openLocationSettings() async {
    await ref.read(locationServiceProvider).openLocationSettings();
  }

  void _reload() {
    setState(() {
      _latestAccess = null;
      _feedback = null;
    });
    ref.invalidate(driverLocationAccessProvider);
  }

  Future<void> _run(Future<void> Function() action) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await action();
    } catch (_) {
      if (mounted) {
        setState(() => _feedback = 'Une erreur de localisation est survenue.');
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }
}
