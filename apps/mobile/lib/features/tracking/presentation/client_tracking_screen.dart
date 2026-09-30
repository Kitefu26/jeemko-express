import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';

import '../../../app/theme/app_colors.dart';
import '../../../core/constants/app_routes.dart';
import '../../../core/errors/api_exception.dart';
import '../../../core/formatters/value_formatters.dart';
import '../../../core/widgets/app_feedback.dart';
import '../../../core/widgets/app_layout.dart';
import '../../deliveries/data/deliveries_api.dart';
import '../../deliveries/presentation/widgets/delivery_widgets.dart';
import '../data/delivery_tracking_api.dart';
import '../domain/delivery_tracking.dart';

class ClientTrackingScreen extends ConsumerStatefulWidget {
  const ClientTrackingScreen({super.key, required this.deliveryId});

  final String deliveryId;

  @override
  ConsumerState<ClientTrackingScreen> createState() =>
      _ClientTrackingScreenState();
}

class _ClientTrackingScreenState extends ConsumerState<ClientTrackingScreen> {
  bool _refreshing = false;

  @override
  Widget build(BuildContext context) {
    final provider = deliveryTrackingProvider(widget.deliveryId);
    ref.listen(provider, (_, next) {
      if (next.hasError && _apiError(next.error) is ConflictException) {
        ref.invalidate(deliveryDetailProvider(widget.deliveryId));
        ref.invalidate(deliveriesProvider);
      }
    });

    return ref
        .watch(provider)
        .when(
          loading: () => const AppLoadingIndicator(),
          error: (error, _) => _TrackingError(
            error: error,
            onRetry: _refresh,
            onBack: () {
              if (context.canPop()) {
                context.pop();
              } else {
                context.go(AppRoutes.clientDeliveryDetail(widget.deliveryId));
              }
            },
          ),
          data: (tracking) => _TrackingContent(
            tracking: tracking,
            refreshing: _refreshing,
            onRefresh: _refresh,
          ),
        );
  }

  Future<void> _refresh() async {
    if (_refreshing) return;
    setState(() => _refreshing = true);
    try {
      final refreshed = ref.refresh(
        deliveryTrackingProvider(widget.deliveryId).future,
      );
      await refreshed;
    } catch (_) {
      // L'erreur est rendue par l'AsyncValue du provider.
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }
}

class _TrackingContent extends StatelessWidget {
  const _TrackingContent({
    required this.tracking,
    required this.refreshing,
    required this.onRefresh,
  });

  final DeliveryTracking tracking;
  final bool refreshing;
  final Future<void> Function() onRefresh;

  @override
  Widget build(BuildContext context) {
    final location = tracking.location;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
      children: [
        AppCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                tracking.trackingNumber,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 10),
              Align(
                alignment: Alignment.centerLeft,
                child: StatusBadge(
                  label: tracking.status.label,
                  color: tracking.status.color,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        if (location == null)
          const AppCard(
            child: Column(
              children: [
                Icon(
                  Icons.location_searching_rounded,
                  color: AppColors.muted,
                  size: 38,
                ),
                SizedBox(height: 12),
                Text(
                  'Position du livreur pas encore disponible.',
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          )
        else ...[
          _TrackingMap(location: location),
          const SizedBox(height: 14),
          AppCard(
            child: Row(
              children: [
                const Icon(Icons.schedule_rounded, color: AppColors.primary),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Dernière position connue',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      const SizedBox(height: 3),
                      Text(
                        ValueFormatters.frenchDate(location.recordedAt),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 16),
        FilledButton.icon(
          key: const ValueKey('client-tracking-refresh'),
          onPressed: refreshing ? null : onRefresh,
          icon: refreshing
              ? const SizedBox.square(
                  dimension: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Icon(Icons.refresh_rounded),
          label: const Text('Actualiser'),
        ),
        const SizedBox(height: 10),
        const Text(
          'La position est mise à jour uniquement lorsque vous appuyez sur Actualiser.',
          textAlign: TextAlign.center,
          style: TextStyle(color: AppColors.muted, fontSize: 12),
        ),
      ],
    );
  }
}

class _TrackingMap extends StatelessWidget {
  const _TrackingMap({required this.location});

  final DeliveryTrackingLocation location;

  @override
  Widget build(BuildContext context) {
    final point = LatLng(location.latitude, location.longitude);
    return ClipRRect(
      borderRadius: BorderRadius.circular(18),
      child: SizedBox(
        key: const ValueKey('client-tracking-map'),
        height: 360,
        child: FlutterMap(
          key: ValueKey(
            '${location.latitude}:${location.longitude}:${location.recordedAt.toIso8601String()}',
          ),
          options: MapOptions(initialCenter: point, initialZoom: 15),
          children: [
            TileLayer(
              urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              userAgentPackageName: 'sn.jeemko.jeemko_express',
            ),
            MarkerLayer(
              markers: [
                Marker(
                  key: ValueKey(
                    'driver-marker-${location.latitude}-${location.longitude}',
                  ),
                  point: point,
                  width: 54,
                  height: 54,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: AppColors.primary,
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white, width: 3),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x33000000),
                          blurRadius: 8,
                          offset: Offset(0, 3),
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.delivery_dining_rounded,
                      color: Colors.white,
                      size: 29,
                    ),
                  ),
                ),
              ],
            ),
            SimpleAttributionWidget(
              source: const Text('OpenStreetMap contributors'),
              backgroundColor: Colors.white.withValues(alpha: .86),
            ),
          ],
        ),
      ),
    );
  }
}

class _TrackingError extends StatelessWidget {
  const _TrackingError({
    required this.error,
    required this.onRetry,
    required this.onBack,
  });

  final Object error;
  final Future<void> Function() onRetry;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final apiError = _apiError(error);
    if (apiError is ConflictException) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.flag_rounded,
                size: 42,
                color: AppColors.success,
              ),
              const SizedBox(height: 12),
              const Text(
                'Le suivi de cette livraison n’est plus actif.',
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              FilledButton.tonal(
                onPressed: onBack,
                child: const Text('Retour au détail'),
              ),
            ],
          ),
        ),
      );
    }
    return AppErrorView(
      message: apiError is NotFoundException
          ? 'Livraison introuvable.'
          : 'Impossible de charger la position du livreur.',
      onRetry: onRetry,
    );
  }
}

ApiException? _apiError(Object? error) {
  var current = error;
  while (current is ProviderException) {
    current = current.exception;
  }
  if (current is DioException && current.error is ApiException) {
    return current.error! as ApiException;
  }
  return current is ApiException ? current : null;
}
