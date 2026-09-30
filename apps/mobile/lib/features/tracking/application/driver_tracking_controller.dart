import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/errors/api_exception.dart';
import '../../deliveries/domain/delivery.dart';
import '../../driver/data/driver_api.dart';
import '../../driver/domain/driver_delivery.dart';
import '../../driver/location/data/location_service.dart';
import '../../driver/location/domain/driver_location.dart';
import '../data/tracking_api.dart';

final driverTrackingControllerProvider =
    NotifierProvider.autoDispose<DriverTrackingController, DriverTrackingState>(
      DriverTrackingController.new,
    );

enum DriverTrackingStatus {
  idle,
  starting,
  active,
  permissionRequired,
  permissionDenied,
  permissionDeniedForever,
  serviceDisabled,
  locationError,
  networkError,
  authorizationError,
  backendRejected,
}

final class DriverTrackingState {
  const DriverTrackingState({
    required this.status,
    this.deliveryId,
    this.lastPublishedAt,
  });

  const DriverTrackingState.idle()
    : status = DriverTrackingStatus.idle,
      deliveryId = null,
      lastPublishedAt = null;

  final DriverTrackingStatus status;
  final String? deliveryId;
  final DateTime? lastPublishedAt;
}

final class DriverTrackingController extends Notifier<DriverTrackingState> {
  StreamSubscription<DriverCoordinates>? _subscription;
  String? _deliveryId;
  int _generation = 0;
  bool _publishing = false;

  @override
  DriverTrackingState build() {
    ref.onDispose(() {
      _generation++;
      final subscription = _subscription;
      if (subscription != null) unawaited(subscription.cancel());
    });
    return const DriverTrackingState.idle();
  }

  Future<void> syncDelivery(String? deliveryId, DeliveryStatus? status) async {
    if (deliveryId == null ||
        status == null ||
        !isActiveDriverDelivery(status)) {
      await stopTracking();
      return;
    }
    if (_deliveryId == deliveryId && _subscription != null) return;
    await startTracking(deliveryId);
  }

  Future<void> startTracking(String deliveryId) async {
    if (_deliveryId == deliveryId && _subscription != null) return;
    final generation = ++_generation;
    await _cancelSubscription();
    if (generation != _generation) return;

    _deliveryId = deliveryId;
    state = DriverTrackingState(
      status: DriverTrackingStatus.starting,
      deliveryId: deliveryId,
    );

    final locationService = ref.read(locationServiceProvider);
    try {
      final access = await locationService.checkAccess();
      if (generation != _generation) return;
      if (access != LocationAccessState.granted) {
        state = DriverTrackingState(
          status: _trackingStatus(access),
          deliveryId: deliveryId,
        );
        return;
      }

      final initialPosition = await locationService.getCurrentPosition();
      if (generation != _generation) return;
      state = DriverTrackingState(
        status: DriverTrackingStatus.active,
        deliveryId: deliveryId,
      );
      _subscription = locationService.getPositionStream().listen(
        (position) => _publish(position, deliveryId, generation),
        onError: (_) =>
            unawaited(_handleLocationStreamError(deliveryId, generation)),
      );
      await _publish(initialPosition, deliveryId, generation);
    } on LocationFailure catch (error) {
      if (generation != _generation) return;
      state = DriverTrackingState(
        status: _trackingStatusForFailure(error.reason),
        deliveryId: deliveryId,
      );
    } catch (_) {
      if (generation != _generation) return;
      state = DriverTrackingState(
        status: DriverTrackingStatus.locationError,
        deliveryId: deliveryId,
      );
    }
  }

  Future<void> requestPermissionAndStart() async {
    final deliveryId = _deliveryId;
    if (deliveryId == null) return;
    final access = await ref.read(locationServiceProvider).requestAccess();
    if (access == LocationAccessState.granted) {
      await startTracking(deliveryId);
      return;
    }
    state = DriverTrackingState(
      status: _trackingStatus(access),
      deliveryId: deliveryId,
    );
  }

  Future<void> stopTracking() async {
    _generation++;
    await _cancelSubscription();
    _deliveryId = null;
    _publishing = false;
    state = const DriverTrackingState.idle();
  }

  Future<void> _publish(
    DriverCoordinates position,
    String deliveryId,
    int generation,
  ) async {
    if (_publishing || generation != _generation) return;
    _publishing = true;
    try {
      final published = await ref
          .read(trackingLocationPublisherProvider)
          .publish(latitude: position.latitude, longitude: position.longitude);
      if (generation != _generation) return;
      if (published.deliveryId != deliveryId) {
        await _stopAfterBackendRejection(deliveryId);
        return;
      }
      state = DriverTrackingState(
        status: DriverTrackingStatus.active,
        deliveryId: deliveryId,
        lastPublishedAt: published.recordedAt,
      );
    } catch (error) {
      if (generation != _generation) return;
      final apiError = error is DioException ? error.error : error;
      if (apiError is ConflictException || apiError is NotFoundException) {
        await _stopAfterBackendRejection(deliveryId);
      } else if (apiError is UnauthorizedException ||
          apiError is ForbiddenException) {
        await _cancelSubscription();
        state = DriverTrackingState(
          status: DriverTrackingStatus.authorizationError,
          deliveryId: deliveryId,
        );
      } else {
        state = DriverTrackingState(
          status: DriverTrackingStatus.networkError,
          deliveryId: deliveryId,
        );
      }
    } finally {
      if (generation == _generation) _publishing = false;
    }
  }

  Future<void> _stopAfterBackendRejection(String deliveryId) async {
    _generation++;
    await _cancelSubscription();
    _deliveryId = null;
    _publishing = false;
    state = DriverTrackingState(
      status: DriverTrackingStatus.backendRejected,
      deliveryId: deliveryId,
    );
    ref.invalidate(driverDeliveriesProvider);
    ref.invalidate(driverDeliveryDetailProvider(deliveryId));
    ref.invalidate(driverProfileProvider);
  }

  Future<void> _handleLocationStreamError(
    String deliveryId,
    int generation,
  ) async {
    if (generation != _generation) return;
    await _cancelSubscription();
    if (generation != _generation) return;
    state = DriverTrackingState(
      status: DriverTrackingStatus.locationError,
      deliveryId: deliveryId,
    );
  }

  Future<void> _cancelSubscription() async {
    final subscription = _subscription;
    _subscription = null;
    if (subscription != null) await subscription.cancel();
  }
}

DriverTrackingStatus _trackingStatus(
  LocationAccessState access,
) => switch (access) {
  LocationAccessState.serviceDisabled => DriverTrackingStatus.serviceDisabled,
  LocationAccessState.permissionRequired =>
    DriverTrackingStatus.permissionRequired,
  LocationAccessState.permissionDenied => DriverTrackingStatus.permissionDenied,
  LocationAccessState.permissionDeniedForever =>
    DriverTrackingStatus.permissionDeniedForever,
  LocationAccessState.granted => DriverTrackingStatus.starting,
};

DriverTrackingStatus _trackingStatusForFailure(LocationFailureReason reason) =>
    switch (reason) {
      LocationFailureReason.serviceDisabled =>
        DriverTrackingStatus.serviceDisabled,
      LocationFailureReason.permissionDenied =>
        DriverTrackingStatus.permissionDenied,
      LocationFailureReason.permissionDeniedForever =>
        DriverTrackingStatus.permissionDeniedForever,
      LocationFailureReason.timeout ||
      LocationFailureReason.unavailable => DriverTrackingStatus.locationError,
    };
