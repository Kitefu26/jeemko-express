enum LocationPermissionState { notDetermined, denied, deniedForever, granted }

enum LocationAccessState {
  serviceDisabled,
  permissionRequired,
  permissionDenied,
  permissionDeniedForever,
  granted,
}

final class DriverCoordinates {
  const DriverCoordinates({required this.latitude, required this.longitude});

  final double latitude;
  final double longitude;
}

enum LocationFailureReason {
  serviceDisabled,
  permissionDenied,
  permissionDeniedForever,
  timeout,
  unavailable,
}

final class LocationFailure implements Exception {
  const LocationFailure(this.reason);

  final LocationFailureReason reason;
}
