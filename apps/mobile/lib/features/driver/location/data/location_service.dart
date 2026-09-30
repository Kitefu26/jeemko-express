import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

import '../domain/driver_location.dart';

final locationPlatformProvider = Provider<LocationPlatformGateway>(
  (_) => const GeolocatorPlatformGateway(),
);

final locationServiceProvider = Provider<LocationService>(
  (ref) => LocationService(ref.watch(locationPlatformProvider)),
);

final driverLocationAccessProvider = FutureProvider.autoDispose(
  (ref) => ref.watch(locationServiceProvider).checkAccess(),
);

abstract interface class LocationPlatformGateway {
  Future<bool> isServiceEnabled();

  Future<LocationPermissionState> checkPermission();

  Future<LocationPermissionState> requestPermission();

  Future<DriverCoordinates> getCurrentPosition();

  Stream<DriverCoordinates> getPositionStream();

  Future<bool> openAppSettings();

  Future<bool> openLocationSettings();
}

final class GeolocatorPlatformGateway implements LocationPlatformGateway {
  const GeolocatorPlatformGateway();

  @override
  Future<LocationPermissionState> checkPermission() async =>
      _permission(await Geolocator.checkPermission());

  @override
  Future<DriverCoordinates> getCurrentPosition() async {
    final position = await Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(accuracy: LocationAccuracy.high),
    );
    return DriverCoordinates(
      latitude: position.latitude,
      longitude: position.longitude,
    );
  }

  @override
  Stream<DriverCoordinates> getPositionStream() =>
      Geolocator.getPositionStream(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          distanceFilter: 25,
        ),
      ).map(
        (position) => DriverCoordinates(
          latitude: position.latitude,
          longitude: position.longitude,
        ),
      );

  @override
  Future<bool> isServiceEnabled() => Geolocator.isLocationServiceEnabled();

  @override
  Future<bool> openAppSettings() => Geolocator.openAppSettings();

  @override
  Future<bool> openLocationSettings() => Geolocator.openLocationSettings();

  @override
  Future<LocationPermissionState> requestPermission() async =>
      _permission(await Geolocator.requestPermission());
}

LocationPermissionState _permission(LocationPermission permission) =>
    switch (permission) {
      LocationPermission.denied => LocationPermissionState.denied,
      LocationPermission.deniedForever => LocationPermissionState.deniedForever,
      LocationPermission.whileInUse ||
      LocationPermission.always => LocationPermissionState.granted,
      LocationPermission.unableToDetermine =>
        LocationPermissionState.notDetermined,
    };

final class LocationService {
  const LocationService(
    this._platform, {
    this.positionTimeout = const Duration(seconds: 12),
  });

  final LocationPlatformGateway _platform;
  final Duration positionTimeout;

  Future<LocationAccessState> checkAccess() async {
    if (!await _platform.isServiceEnabled()) {
      return LocationAccessState.serviceDisabled;
    }
    return _accessFor(await _platform.checkPermission(), initialCheck: true);
  }

  Future<LocationAccessState> requestAccess() async {
    if (!await _platform.isServiceEnabled()) {
      return LocationAccessState.serviceDisabled;
    }
    final current = await _platform.checkPermission();
    if (current == LocationPermissionState.granted ||
        current == LocationPermissionState.deniedForever) {
      return _accessFor(current);
    }
    return _accessFor(await _platform.requestPermission());
  }

  Future<DriverCoordinates> getCurrentPosition() async {
    final access = await checkAccess();
    switch (access) {
      case LocationAccessState.serviceDisabled:
        throw const LocationFailure(LocationFailureReason.serviceDisabled);
      case LocationAccessState.permissionDeniedForever:
        throw const LocationFailure(
          LocationFailureReason.permissionDeniedForever,
        );
      case LocationAccessState.permissionRequired ||
          LocationAccessState.permissionDenied:
        throw const LocationFailure(LocationFailureReason.permissionDenied);
      case LocationAccessState.granted:
        break;
    }
    try {
      return await _platform.getCurrentPosition().timeout(positionTimeout);
    } on TimeoutException {
      throw const LocationFailure(LocationFailureReason.timeout);
    } on LocationFailure {
      rethrow;
    } catch (_) {
      throw const LocationFailure(LocationFailureReason.unavailable);
    }
  }

  Future<bool> openAppSettings() => _platform.openAppSettings();

  Future<bool> openLocationSettings() => _platform.openLocationSettings();

  Stream<DriverCoordinates> getPositionStream() =>
      _platform.getPositionStream();
}

LocationAccessState _accessFor(
  LocationPermissionState permission, {
  bool initialCheck = false,
}) => switch (permission) {
  LocationPermissionState.notDetermined =>
    LocationAccessState.permissionRequired,
  LocationPermissionState.denied =>
    initialCheck
        ? LocationAccessState.permissionRequired
        : LocationAccessState.permissionDenied,
  LocationPermissionState.deniedForever =>
    LocationAccessState.permissionDeniedForever,
  LocationPermissionState.granted => LocationAccessState.granted,
};
