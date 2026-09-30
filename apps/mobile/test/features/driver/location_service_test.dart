import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/features/driver/location/data/location_service.dart';
import 'package:jeemko_express/features/driver/location/domain/driver_location.dart';

void main() {
  test('reports granted permission', () async {
    final service = LocationService(
      FakeLocationPlatform(permission: LocationPermissionState.granted),
    );

    expect(await service.checkAccess(), LocationAccessState.granted);
  });

  test(
    'reports disabled location service before checking permission',
    () async {
      final platform = FakeLocationPlatform(serviceEnabled: false);

      expect(
        await LocationService(platform).checkAccess(),
        LocationAccessState.serviceDisabled,
      );
      expect(platform.permissionChecks, 0);
    },
  );

  test(
    'distinguishes required, denied and permanently denied permission',
    () async {
      final denied = FakeLocationPlatform(
        permission: LocationPermissionState.denied,
        requestedPermission: LocationPermissionState.denied,
      );
      final service = LocationService(denied);

      expect(
        await service.checkAccess(),
        LocationAccessState.permissionRequired,
      );
      expect(
        await service.requestAccess(),
        LocationAccessState.permissionDenied,
      );

      final forever = LocationService(
        FakeLocationPlatform(permission: LocationPermissionState.deniedForever),
      );
      expect(
        await forever.requestAccess(),
        LocationAccessState.permissionDeniedForever,
      );
    },
  );

  test('returns typed coordinates without exposing plugin objects', () async {
    final service = LocationService(
      FakeLocationPlatform(permission: LocationPermissionState.granted),
    );

    final position = await service.getCurrentPosition();

    expect(position.latitude, 14.7167);
    expect(position.longitude, -17.4677);
  });

  test('maps position errors and timeouts to typed failures', () async {
    final unavailable = LocationService(
      FakeLocationPlatform(
        permission: LocationPermissionState.granted,
        positionError: Exception('sensor'),
      ),
    );
    await expectLater(
      unavailable.getCurrentPosition(),
      throwsA(
        isA<LocationFailure>().having(
          (error) => error.reason,
          'reason',
          LocationFailureReason.unavailable,
        ),
      ),
    );

    final timeout = LocationService(
      FakeLocationPlatform(
        permission: LocationPermissionState.granted,
        positionCompleter: Completer<DriverCoordinates>(),
      ),
      positionTimeout: const Duration(milliseconds: 1),
    );
    await expectLater(
      timeout.getCurrentPosition(),
      throwsA(
        isA<LocationFailure>().having(
          (error) => error.reason,
          'reason',
          LocationFailureReason.timeout,
        ),
      ),
    );
  });
}

final class FakeLocationPlatform implements LocationPlatformGateway {
  FakeLocationPlatform({
    this.serviceEnabled = true,
    this.permission = LocationPermissionState.notDetermined,
    this.requestedPermission = LocationPermissionState.granted,
    this.positionError,
    this.positionCompleter,
  });

  bool serviceEnabled;
  LocationPermissionState permission;
  LocationPermissionState requestedPermission;
  Object? positionError;
  Completer<DriverCoordinates>? positionCompleter;
  int permissionChecks = 0;

  @override
  Future<LocationPermissionState> checkPermission() async {
    permissionChecks++;
    return permission;
  }

  @override
  Future<DriverCoordinates> getCurrentPosition() async {
    if (positionError case final error?) throw error;
    return positionCompleter?.future ??
        const DriverCoordinates(latitude: 14.7167, longitude: -17.4677);
  }

  @override
  Stream<DriverCoordinates> getPositionStream() => const Stream.empty();

  @override
  Future<bool> isServiceEnabled() async => serviceEnabled;

  @override
  Future<bool> openAppSettings() async => true;

  @override
  Future<bool> openLocationSettings() async => true;

  @override
  Future<LocationPermissionState> requestPermission() async {
    permission = requestedPermission;
    return requestedPermission;
  }
}
