enum DeliveryStatus {
  pending,
  confirmed,
  assigned,
  accepted,
  pickedUp,
  inTransit,
  delivered,
  cancelled,
  failed;

  static DeliveryStatus fromApi(String value) => switch (value) {
    'PENDING' => pending,
    'CONFIRMED' => confirmed,
    'ASSIGNED' => assigned,
    'ACCEPTED' => accepted,
    'PICKED_UP' => pickedUp,
    'IN_TRANSIT' => inTransit,
    'DELIVERED' => delivered,
    'CANCELLED' => cancelled,
    'FAILED' => failed,
    _ => throw FormatException('Unknown delivery status: $value'),
  };
}

final class Delivery {
  const Delivery({
    required this.id,
    required this.trackingNumber,
    required this.customerId,
    required this.driverId,
    required this.pickupLocalityId,
    required this.pickupAddress,
    required this.pickupLatitude,
    required this.pickupLongitude,
    required this.deliveryLocalityId,
    required this.deliveryAddress,
    required this.deliveryLatitude,
    required this.deliveryLongitude,
    required this.recipientName,
    required this.recipientPhone,
    required this.packageType,
    required this.packageDescription,
    required this.packageWeight,
    required this.distanceKm,
    required this.estimatedDurationMinutes,
    required this.price,
    required this.status,
    required this.customerNotes,
    required this.createdAt,
    required this.updatedAt,
    required this.assignedAt,
    required this.pickedUpAt,
    required this.deliveredAt,
    required this.cancelledAt,
  });

  factory Delivery.fromJson(Map<String, Object?> json) => Delivery(
    id: _requiredString(json, 'id'),
    trackingNumber: _requiredString(json, 'trackingNumber'),
    customerId: _requiredString(json, 'customerId'),
    driverId: _nullableString(json, 'driverId'),
    pickupLocalityId: _requiredString(json, 'pickupLocalityId'),
    pickupAddress: _requiredString(json, 'pickupAddress'),
    pickupLatitude: _requiredNumericString(json, 'pickupLatitude'),
    pickupLongitude: _requiredNumericString(json, 'pickupLongitude'),
    deliveryLocalityId: _requiredString(json, 'deliveryLocalityId'),
    deliveryAddress: _requiredString(json, 'deliveryAddress'),
    deliveryLatitude: _requiredNumericString(json, 'deliveryLatitude'),
    deliveryLongitude: _requiredNumericString(json, 'deliveryLongitude'),
    recipientName: _requiredString(json, 'recipientName'),
    recipientPhone: _requiredString(json, 'recipientPhone'),
    packageType: _nullableString(json, 'packageType'),
    packageDescription: _nullableString(json, 'packageDescription'),
    packageWeight: _nullableNumericString(json, 'packageWeight'),
    distanceKm: _nullableNumericString(json, 'distanceKm'),
    estimatedDurationMinutes: _nullableInt(json, 'estimatedDurationMinutes'),
    price: _requiredNumericString(json, 'price'),
    status: DeliveryStatus.fromApi(_requiredString(json, 'status')),
    customerNotes: _nullableString(json, 'customerNotes'),
    createdAt: _requiredDate(json, 'createdAt'),
    updatedAt: _requiredDate(json, 'updatedAt'),
    assignedAt: _nullableDate(json, 'assignedAt'),
    pickedUpAt: _nullableDate(json, 'pickedUpAt'),
    deliveredAt: _nullableDate(json, 'deliveredAt'),
    cancelledAt: _nullableDate(json, 'cancelledAt'),
  );

  final String id;
  final String trackingNumber;
  final String customerId;
  final String? driverId;
  final String pickupLocalityId;
  final String pickupAddress;
  final double pickupLatitude;
  final double pickupLongitude;
  final String deliveryLocalityId;
  final String deliveryAddress;
  final double deliveryLatitude;
  final double deliveryLongitude;
  final String recipientName;
  final String recipientPhone;
  final String? packageType;
  final String? packageDescription;
  final double? packageWeight;
  final double? distanceKm;
  final int? estimatedDurationMinutes;
  final double price;
  final DeliveryStatus status;
  final String? customerNotes;
  final DateTime createdAt;
  final DateTime updatedAt;
  final DateTime? assignedAt;
  final DateTime? pickedUpAt;
  final DateTime? deliveredAt;
  final DateTime? cancelledAt;
}

String _requiredString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String || value.isEmpty) {
    throw FormatException('Missing or invalid $key');
  }
  return value;
}

String? _nullableString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value == null) return null;
  if (value is! String) throw FormatException('Invalid $key');
  return value;
}

double _requiredNumericString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String) throw FormatException('Invalid $key');
  final parsed = double.tryParse(value);
  if (parsed == null) throw FormatException('Invalid $key');
  return parsed;
}

double? _nullableNumericString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value == null) return null;
  if (value is! String) throw FormatException('Invalid $key');
  final parsed = double.tryParse(value);
  if (parsed == null) throw FormatException('Invalid $key');
  return parsed;
}

int? _nullableInt(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value == null) return null;
  if (value is! int) throw FormatException('Invalid $key');
  return value;
}

DateTime _requiredDate(Map<String, Object?> json, String key) =>
    DateTime.parse(_requiredString(json, key));

DateTime? _nullableDate(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value == null) return null;
  if (value is! String) throw FormatException('Invalid $key');
  return DateTime.parse(value);
}
