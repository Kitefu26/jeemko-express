import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/errors/api_exception.dart';
import 'package:jeemko_express/features/deliveries/domain/delivery.dart';
import 'package:jeemko_express/features/driver/location/data/location_service.dart';
import 'package:jeemko_express/features/driver/location/domain/driver_location.dart';
import 'package:jeemko_express/features/tracking/application/driver_tracking_controller.dart';
import 'package:jeemko_express/features/tracking/data/tracking_api.dart';
import 'package:jeemko_express/features/tracking/domain/published_tracking_location.dart';

void main() {
  const deliveryId = '40000000-0000-4000-8000-000000000001';

  test('startTracking publishes and keeps one position stream', () async {
    final fixture = TrackingFixture();
    await fixture.controller.startTracking(deliveryId);
    await fixture.controller.startTracking(deliveryId);

    expect(fixture.publisher.calls, hasLength(1));
    expect(fixture.platform.streamListens, 1);
    expect(fixture.state.status, DriverTrackingStatus.active);
    await fixture.dispose();
  });

  test(
    'stopTracking cancels the stream and prevents later publication',
    () async {
      final fixture = TrackingFixture();
      await fixture.controller.startTracking(deliveryId);
      await fixture.controller.stopTracking();
      fixture.platform.emit(
        const DriverCoordinates(latitude: 14.72, longitude: -17.46),
      );
      await _flush();

      expect(fixture.platform.streamCancels, 1);
      expect(fixture.publisher.calls, hasLength(1));
      expect(fixture.state.status, DriverTrackingStatus.idle);
      await fixture.dispose();
    },
  );

  test('disposing the provider cancels the active position stream', () async {
    final fixture = TrackingFixture();
    await fixture.controller.startTracking(deliveryId);

    fixture.subscription.close();
    await _flush();

    expect(fixture.platform.streamCancels, 1);
    fixture.container.dispose();
    await fixture.platform.close();
  });

  for (final status in const [
    DeliveryStatus.accepted,
    DeliveryStatus.pickedUp,
    DeliveryStatus.inTransit,
  ]) {
    test('publishes while delivery is ${status.name}', () async {
      final fixture = TrackingFixture();
      await fixture.controller.syncDelivery(deliveryId, status);

      expect(fixture.publisher.calls, hasLength(1));
      expect(fixture.state.status, DriverTrackingStatus.active);
      await fixture.dispose();
    });
  }

  for (final status in const [
    DeliveryStatus.assigned,
    DeliveryStatus.delivered,
  ]) {
    test('does not track a ${status.name} delivery', () async {
      final fixture = TrackingFixture();
      await fixture.controller.syncDelivery(deliveryId, status);

      expect(fixture.publisher.calls, isEmpty);
      expect(fixture.platform.streamListens, 0);
      await fixture.dispose();
    });
  }

  test('automatically stops when delivery becomes DELIVERED', () async {
    final fixture = TrackingFixture();
    await fixture.controller.syncDelivery(deliveryId, DeliveryStatus.inTransit);
    await fixture.controller.syncDelivery(deliveryId, DeliveryStatus.delivered);
    fixture.platform.emit(
      const DriverCoordinates(latitude: 14.73, longitude: -17.45),
    );
    await _flush();

    expect(fixture.platform.streamCancels, 1);
    expect(fixture.publisher.calls, hasLength(1));
    expect(fixture.state.status, DriverTrackingStatus.idle);
    await fixture.dispose();
  });

  test('network errors are recoverable and keep one listener', () async {
    final fixture = TrackingFixture(publishError: const NetworkException());
    await fixture.controller.startTracking(deliveryId);

    expect(fixture.state.status, DriverTrackingStatus.networkError);
    expect(fixture.platform.streamCancels, 0);
    expect(fixture.platform.streamListens, 1);
    await fixture.dispose();
  });

  test('a lost GPS stream stops cleanly and can restart once', () async {
    final fixture = TrackingFixture();
    await fixture.controller.startTracking(deliveryId);

    fixture.platform.emitError(StateError('GPS unavailable'));
    await _flush();

    expect(fixture.state.status, DriverTrackingStatus.locationError);
    expect(fixture.platform.streamCancels, 1);

    await fixture.controller.startTracking(deliveryId);
    expect(fixture.state.status, DriverTrackingStatus.active);
    expect(fixture.platform.streamListens, 2);
    expect(fixture.publisher.calls, hasLength(2));
    await fixture.dispose();
  });

  test('409 stops tracking and exposes backend rejection', () async {
    final fixture = TrackingFixture(
      publishError: const ConflictException('course terminée'),
    );
    await fixture.controller.startTracking(deliveryId);

    expect(fixture.state.status, DriverTrackingStatus.backendRejected);
    expect(fixture.platform.streamCancels, 1);
    await fixture.dispose();
  });

  test(
    'reports denied permission and disabled GPS without publishing',
    () async {
      final denied = TrackingFixture(
        permission: LocationPermissionState.denied,
      );
      await denied.controller.startTracking(deliveryId);
      expect(denied.state.status, DriverTrackingStatus.permissionRequired);
      expect(denied.publisher.calls, isEmpty);
      await denied.dispose();

      final disabled = TrackingFixture(serviceEnabled: false);
      await disabled.controller.startTracking(deliveryId);
      expect(disabled.state.status, DriverTrackingStatus.serviceDisabled);
      expect(disabled.publisher.calls, isEmpty);
      await disabled.dispose();
    },
  );

  test(
    'simultaneous stream events do not create duplicate publications',
    () async {
      final completer = Completer<PublishedTrackingLocation>();
      final fixture = TrackingFixture(publishCompleter: completer);
      final start = fixture.controller.startTracking(deliveryId);
      await _flush();
      fixture.platform.emit(
        const DriverCoordinates(latitude: 14.72, longitude: -17.46),
      );
      fixture.platform.emit(
        const DriverCoordinates(latitude: 14.73, longitude: -17.45),
      );
      await _flush();

      expect(fixture.publisher.calls, hasLength(1));
      completer.complete(_published(deliveryId));
      await start;
      await fixture.dispose();
    },
  );
}

final class TrackingFixture {
  TrackingFixture({
    bool serviceEnabled = true,
    LocationPermissionState permission = LocationPermissionState.granted,
    Object? publishError,
    Completer<PublishedTrackingLocation>? publishCompleter,
  }) : platform = FakeLocationPlatform(
         serviceEnabled: serviceEnabled,
         permission: permission,
       ),
       publisher = FakePublisher(
         error: publishError,
         completer: publishCompleter,
       ) {
    container = ProviderContainer(
      overrides: [
        locationPlatformProvider.overrideWithValue(platform),
        trackingLocationPublisherProvider.overrideWithValue(publisher),
      ],
    );
    subscription = container.listen(
      driverTrackingControllerProvider,
      (_, _) {},
      fireImmediately: true,
    );
  }

  final FakeLocationPlatform platform;
  final FakePublisher publisher;
  late final ProviderContainer container;
  late final ProviderSubscription<DriverTrackingState> subscription;

  DriverTrackingController get controller =>
      container.read(driverTrackingControllerProvider.notifier);

  DriverTrackingState get state =>
      container.read(driverTrackingControllerProvider);

  Future<void> dispose() async {
    subscription.close();
    container.dispose();
    await platform.close();
  }
}

final class FakeLocationPlatform implements LocationPlatformGateway {
  FakeLocationPlatform({
    required this.serviceEnabled,
    required this.permission,
  }) {
    _positions = StreamController<DriverCoordinates>.broadcast(
      onListen: () => streamListens++,
      onCancel: () => streamCancels++,
    );
  }

  final bool serviceEnabled;
  final LocationPermissionState permission;
  late final StreamController<DriverCoordinates> _positions;
  int streamListens = 0;
  int streamCancels = 0;

  void emit(DriverCoordinates position) => _positions.add(position);

  void emitError(Object error) => _positions.addError(error);

  Future<void> close() => _positions.close();

  @override
  Future<LocationPermissionState> checkPermission() async => permission;

  @override
  Future<DriverCoordinates> getCurrentPosition() async =>
      const DriverCoordinates(latitude: 14.7167, longitude: -17.4677);

  @override
  Stream<DriverCoordinates> getPositionStream() => _positions.stream;

  @override
  Future<bool> isServiceEnabled() async => serviceEnabled;

  @override
  Future<bool> openAppSettings() async => true;

  @override
  Future<bool> openLocationSettings() async => true;

  @override
  Future<LocationPermissionState> requestPermission() async => permission;
}

final class FakePublisher implements TrackingLocationPublisher {
  FakePublisher({this.error, this.completer});

  final Object? error;
  final Completer<PublishedTrackingLocation>? completer;
  final List<(double, double)> calls = [];

  @override
  Future<PublishedTrackingLocation> publish({
    required double latitude,
    required double longitude,
  }) async {
    calls.add((latitude, longitude));
    if (error case final value?) throw value;
    if (completer case final pending?) return pending.future;
    return _published('40000000-0000-4000-8000-000000000001');
  }
}

PublishedTrackingLocation _published(String deliveryId) =>
    PublishedTrackingLocation(
      deliveryId: deliveryId,
      latitude: 14.7167,
      longitude: -17.4677,
      recordedAt: DateTime.utc(2026, 9, 30, 10),
    );

Future<void> _flush() => Future<void>.delayed(Duration.zero);
