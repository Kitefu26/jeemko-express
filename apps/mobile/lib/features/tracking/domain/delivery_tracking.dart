import '../../deliveries/domain/delivery.dart';

final class DeliveryTrackingLocation {
  const DeliveryTrackingLocation({
    required this.latitude,
    required this.longitude,
    required this.recordedAt,
  });

  factory DeliveryTrackingLocation.fromJson(Map<String, Object?> json) {
    final latitude = json['latitude'];
    final longitude = json['longitude'];
    final recordedAt = json['recordedAt'];
    if (latitude is! num || longitude is! num || recordedAt is! String) {
      throw const FormatException('Invalid delivery tracking location');
    }
    return DeliveryTrackingLocation(
      latitude: latitude.toDouble(),
      longitude: longitude.toDouble(),
      recordedAt: DateTime.parse(recordedAt),
    );
  }

  final double latitude;
  final double longitude;
  final DateTime recordedAt;
}

final class DeliveryTracking {
  const DeliveryTracking({
    required this.deliveryId,
    required this.trackingNumber,
    required this.status,
    required this.location,
  });

  factory DeliveryTracking.fromJson(Map<String, Object?> json) {
    final deliveryId = json['deliveryId'];
    final trackingNumber = json['trackingNumber'];
    final status = json['status'];
    final location = json['location'];
    if (deliveryId is! String ||
        deliveryId.isEmpty ||
        trackingNumber is! String ||
        trackingNumber.isEmpty ||
        status is! String) {
      throw const FormatException('Invalid delivery tracking response');
    }
    final parsedLocation = switch (location) {
      null => null,
      Map<dynamic, dynamic>() => DeliveryTrackingLocation.fromJson(
        Map<String, Object?>.from(location),
      ),
      _ => throw const FormatException('Invalid delivery tracking response'),
    };
    return DeliveryTracking(
      deliveryId: deliveryId,
      trackingNumber: trackingNumber,
      status: DeliveryStatus.fromApi(status),
      location: parsedLocation,
    );
  }

  final String deliveryId;
  final String trackingNumber;
  final DeliveryStatus status;
  final DeliveryTrackingLocation? location;
}
