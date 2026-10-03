import 'dart:async';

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
import '../data/tracking_socket_service.dart';
import '../domain/delivery_tracking.dart';

class ClientTrackingScreen extends ConsumerStatefulWidget {
  const ClientTrackingScreen({super.key, required this.deliveryId});

  final String deliveryId;

  @override
  ConsumerState<ClientTrackingScreen> createState() =>
      _ClientTrackingScreenState();
}

class _ClientTrackingScreenState extends ConsumerState<ClientTrackingScreen>
    with WidgetsBindingObserver {
  late final TrackingSocketConnection _socketConnection;
  late final StreamSubscription<TrackingSocketEvent> _socketSubscription;
  DeliveryTracking? _tracking;
  TrackingRealtimeStatus _realtimeStatus = TrackingRealtimeStatus.connecting;
  bool _refreshing = false;
  bool _ended = false;
  bool _socketStarted = false;
  bool _isForeground = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _socketConnection = ref.read(trackingSocketConnectionFactoryProvider)();
    _socketSubscription = _socketConnection.events.listen(_onSocketEvent);
    unawaited(_initialize());
  }

  Future<void> _initialize() async {
    try {
      final tracking = await ref.read(
        deliveryTrackingProvider(widget.deliveryId).future,
      );
      if (!mounted) return;
      setState(() => _tracking = tracking);
      await _startOrResumeSocket();
    } catch (_) {
      // The provider renders the initial HTTP error.
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    switch (state) {
      case AppLifecycleState.resumed:
        _isForeground = true;
        unawaited(_resumeTracking());
      case AppLifecycleState.inactive ||
          AppLifecycleState.hidden ||
          AppLifecycleState.paused ||
          AppLifecycleState.detached:
        _isForeground = false;
        unawaited(_socketConnection.pause());
    }
  }

  Future<void> _resumeTracking() async {
    if (!mounted || _ended) return;
    await _refresh();
    if (!mounted || !_isForeground || _ended) return;
    await _startOrResumeSocket();
  }

  Future<void> _startOrResumeSocket() async {
    if (!_isForeground || _ended) return;
    if (_socketStarted) {
      await _socketConnection.resume();
      return;
    }
    _socketStarted = true;
    await _socketConnection.start(widget.deliveryId);
  }

  void _onSocketEvent(TrackingSocketEvent event) {
    if (!mounted) return;
    switch (event) {
      case TrackingConnectionChanged(:final status):
        setState(() => _realtimeStatus = status);
      case TrackingLocationReceived(:final location):
        final current = _tracking;
        if (current == null ||
            current.location == null ||
            location.recordedAt.isAfter(current.location!.recordedAt)) {
          setState(() {
            _tracking = current == null
                ? null
                : DeliveryTracking(
                    deliveryId: current.deliveryId,
                    trackingNumber: current.trackingNumber,
                    status: current.status,
                    location: location,
                  );
          });
        }
      case TrackingEndedReceived():
        if (!_ended) {
          setState(() {
            _ended = true;
            _realtimeStatus = TrackingRealtimeStatus.ended;
          });
          ref.invalidate(deliveryDetailProvider(widget.deliveryId));
          ref.invalidate(deliveriesProvider);
        }
      case TrackingJoinRejected():
        setState(() => _realtimeStatus = TrackingRealtimeStatus.unavailable);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    unawaited(_socketSubscription.cancel());
    unawaited(_socketConnection.dispose());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final provider = deliveryTrackingProvider(widget.deliveryId);
    if (_ended) return const _TrackingEnded();

    return ref
        .watch(provider)
        .when(
          loading: () => const _TrackingLoading(),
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
          data: (initialTracking) => _TrackingContent(
            tracking: _tracking ?? initialTracking,
            realtimeStatus: _realtimeStatus,
            refreshing: _refreshing,
            onRefresh: _refresh,
          ),
        );
  }

  Future<void> _refresh() async {
    if (_refreshing) return;
    setState(() => _refreshing = true);
    try {
      final refreshedFuture = ref.refresh(
        deliveryTrackingProvider(widget.deliveryId).future,
      );
      final refreshed = await refreshedFuture;
      if (mounted) setState(() => _tracking = refreshed);
    } catch (error) {
      if (_apiError(error) is ConflictException && mounted) {
        setState(() {
          _ended = true;
          _realtimeStatus = TrackingRealtimeStatus.ended;
        });
        ref.invalidate(deliveryDetailProvider(widget.deliveryId));
        ref.invalidate(deliveriesProvider);
      }
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }
}

class _TrackingContent extends StatelessWidget {
  const _TrackingContent({
    required this.tracking,
    required this.realtimeStatus,
    required this.refreshing,
    required this.onRefresh,
  });

  final DeliveryTracking tracking;
  final TrackingRealtimeStatus realtimeStatus;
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
        _RealtimeIndicator(status: realtimeStatus),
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
          'Le suivi en direct actualise automatiquement la position. '
          'Actualiser reste disponible en cas de besoin.',
          textAlign: TextAlign.center,
          style: TextStyle(color: AppColors.muted, fontSize: 12),
        ),
      ],
    );
  }
}

class _TrackingMap extends StatefulWidget {
  const _TrackingMap({required this.location});

  final DeliveryTrackingLocation location;

  @override
  State<_TrackingMap> createState() => _TrackingMapState();
}

class _TrackingMapState extends State<_TrackingMap> {
  final MapController _controller = MapController();
  bool _followDriver = true;

  @override
  void didUpdateWidget(covariant _TrackingMap oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_followDriver &&
        oldWidget.location.recordedAt != widget.location.recordedAt) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _controller.move(
            LatLng(widget.location.latitude, widget.location.longitude),
            _controller.camera.zoom,
          );
        }
      });
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final location = widget.location;
    final point = LatLng(location.latitude, location.longitude);
    return ClipRRect(
      borderRadius: BorderRadius.circular(18),
      child: SizedBox(
        key: const ValueKey('client-tracking-map'),
        height: 360,
        child: Stack(
          children: [
            FlutterMap(
              mapController: _controller,
              options: MapOptions(
                initialCenter: point,
                initialZoom: 15,
                onPositionChanged: (_, hasGesture) {
                  if (hasGesture && _followDriver) {
                    setState(() => _followDriver = false);
                  }
                },
              ),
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
            if (!_followDriver)
              Positioned(
                top: 12,
                right: 12,
                child: SizedBox(
                  width: 150,
                  child: FilledButton.tonalIcon(
                    key: const ValueKey('client-tracking-recenter'),
                    onPressed: () {
                      _controller.move(point, _controller.camera.zoom);
                      setState(() => _followDriver = true);
                    },
                    icon: const Icon(Icons.my_location_rounded, size: 18),
                    label: const Text('Recentrer'),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _RealtimeIndicator extends StatelessWidget {
  const _RealtimeIndicator({required this.status});

  final TrackingRealtimeStatus status;

  @override
  Widget build(BuildContext context) {
    final (label, color, icon) = switch (status) {
      TrackingRealtimeStatus.connecting => (
        'Connexion au suivi...',
        AppColors.muted,
        Icons.sync_rounded,
      ),
      TrackingRealtimeStatus.live => (
        'Suivi en direct',
        AppColors.success,
        Icons.wifi_tethering_rounded,
      ),
      TrackingRealtimeStatus.reconnecting => (
        'Reconnexion...',
        AppColors.warning,
        Icons.sync_rounded,
      ),
      TrackingRealtimeStatus.unavailable => (
        'Temps réel indisponible',
        AppColors.warning,
        Icons.cloud_off_rounded,
      ),
      TrackingRealtimeStatus.ended => (
        'Livraison terminée',
        AppColors.success,
        Icons.check_circle_rounded,
      ),
    };
    return AppCard(
      child: Row(
        children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(width: 10),
          Text(
            label,
            style: TextStyle(color: color, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}

class _TrackingLoading extends StatelessWidget {
  const _TrackingLoading();

  @override
  Widget build(BuildContext context) => const Center(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        AppLoadingIndicator(),
        SizedBox(height: 12),
        Text('Connexion au suivi...'),
      ],
    ),
  );
}

class _TrackingEnded extends StatelessWidget {
  const _TrackingEnded();

  @override
  Widget build(BuildContext context) => const Center(
    child: Padding(
      padding: EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.check_circle_rounded, color: AppColors.success, size: 48),
          SizedBox(height: 12),
          Text(
            'Livraison terminée',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    ),
  );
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
