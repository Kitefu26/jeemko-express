final class PublishedTrackingLocation {
  const PublishedTrackingLocation({
    required this.deliveryId,
    required this.latitude,
    required this.longitude,
    required this.recordedAt,
  });

  factory PublishedTrackingLocation.fromJson(Map<String, Object?> json) {
    final deliveryId = json['deliveryId'];
    final latitude = json['latitude'];
    final longitude = json['longitude'];
    final recordedAt = json['recordedAt'];
    if (deliveryId is! String ||
        latitude is! num ||
        longitude is! num ||
        recordedAt is! String) {
      throw const FormatException('Invalid tracking location response');
    }
    return PublishedTrackingLocation(
      deliveryId: deliveryId,
      latitude: latitude.toDouble(),
      longitude: longitude.toDouble(),
      recordedAt: DateTime.parse(recordedAt),
    );
  }

  final String deliveryId;
  final double latitude;
  final double longitude;
  final DateTime recordedAt;
}
