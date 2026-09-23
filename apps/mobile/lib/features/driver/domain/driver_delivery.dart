import '../../deliveries/domain/delivery.dart';

final class DriverLocality {
  const DriverLocality({required this.id, required this.name});

  factory DriverLocality.fromJson(Map<String, Object?> json) => DriverLocality(
    id: _requiredString(json, 'id'),
    name: _requiredString(json, 'name'),
  );

  final String id;
  final String name;
}

final class DriverDelivery {
  const DriverDelivery({
    required this.id,
    required this.trackingNumber,
    required this.status,
    required this.pickupLocality,
    required this.pickupAddress,
    required this.pickupLatitude,
    required this.pickupLongitude,
    required this.deliveryLocality,
    required this.deliveryAddress,
    required this.deliveryLatitude,
    required this.deliveryLongitude,
    required this.recipientName,
    required this.recipientPhone,
    required this.packageType,
    required this.packageDescription,
    required this.packageWeight,
    required this.customerNotes,
    required this.assignedAt,
    required this.pickedUpAt,
    required this.deliveredAt,
    required this.createdAt,
  });

  factory DriverDelivery.fromJson(Map<String, Object?> json) => DriverDelivery(
    id: _requiredString(json, 'id'),
    trackingNumber: _requiredString(json, 'trackingNumber'),
    status: DeliveryStatus.fromApi(_requiredString(json, 'status')),
    pickupLocality: _nullableLocality(json['pickupLocality']),
    pickupAddress: _requiredString(json, 'pickupAddress'),
    pickupLatitude: _requiredNumericString(json, 'pickupLatitude'),
    pickupLongitude: _requiredNumericString(json, 'pickupLongitude'),
    deliveryLocality: _nullableLocality(json['deliveryLocality']),
    deliveryAddress: _requiredString(json, 'deliveryAddress'),
    deliveryLatitude: _requiredNumericString(json, 'deliveryLatitude'),
    deliveryLongitude: _requiredNumericString(json, 'deliveryLongitude'),
    recipientName: _requiredString(json, 'recipientName'),
    recipientPhone: _requiredString(json, 'recipientPhone'),
    packageType: _nullableString(json, 'packageType'),
    packageDescription: _nullableString(json, 'packageDescription'),
    packageWeight: _nullableNumericString(json, 'packageWeight'),
    customerNotes: _nullableString(json, 'customerNotes'),
    assignedAt: _nullableDate(json, 'assignedAt'),
    pickedUpAt: _nullableDate(json, 'pickedUpAt'),
    deliveredAt: _nullableDate(json, 'deliveredAt'),
    createdAt: DateTime.parse(_requiredString(json, 'createdAt')),
  );

  final String id;
  final String trackingNumber;
  final DeliveryStatus status;
  final DriverLocality? pickupLocality;
  final String pickupAddress;
  final double pickupLatitude;
  final double pickupLongitude;
  final DriverLocality? deliveryLocality;
  final String deliveryAddress;
  final double deliveryLatitude;
  final double deliveryLongitude;
  final String recipientName;
  final String recipientPhone;
  final String? packageType;
  final String? packageDescription;
  final double? packageWeight;
  final String? customerNotes;
  final DateTime? assignedAt;
  final DateTime? pickedUpAt;
  final DateTime? deliveredAt;
  final DateTime createdAt;
}

enum DriverDeliveryAction { accept, refuse, pickUp, startTransit, deliver }

List<DriverDeliveryAction> driverActionsFor(DeliveryStatus status) =>
    switch (status) {
      DeliveryStatus.assigned => const [
        DriverDeliveryAction.accept,
        DriverDeliveryAction.refuse,
      ],
      DeliveryStatus.accepted => const [DriverDeliveryAction.pickUp],
      DeliveryStatus.pickedUp => const [DriverDeliveryAction.startTransit],
      DeliveryStatus.inTransit => const [DriverDeliveryAction.deliver],
      _ => const [],
    };

bool isActiveDriverDelivery(DeliveryStatus status) =>
    status == DeliveryStatus.accepted ||
    status == DeliveryStatus.pickedUp ||
    status == DeliveryStatus.inTransit;

DriverLocality? _nullableLocality(Object? value) {
  if (value == null) return null;
  if (value is! Map) throw const FormatException('Invalid locality');
  return DriverLocality.fromJson(Map<String, Object?>.from(value));
}

String _requiredString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String || value.isEmpty) throw FormatException('Invalid $key');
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

DateTime? _nullableDate(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value == null) return null;
  if (value is! String) throw FormatException('Invalid $key');
  return DateTime.parse(value);
}
