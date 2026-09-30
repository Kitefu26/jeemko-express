enum AppNotificationType {
  deliveryAssigned('DELIVERY_ASSIGNED'),
  deliveryAccepted('DELIVERY_ACCEPTED'),
  deliveryRefused('DELIVERY_REFUSED'),
  deliveryPickedUp('DELIVERY_PICKED_UP'),
  deliveryInTransit('DELIVERY_IN_TRANSIT'),
  deliveryDelivered('DELIVERY_DELIVERED');

  const AppNotificationType(this.apiValue);

  final String apiValue;

  static AppNotificationType? tryParse(String value) {
    for (final type in values) {
      if (type.apiValue == value) return type;
    }
    return null;
  }
}

final class AppNotification {
  const AppNotification({
    required this.id,
    required this.rawType,
    required this.type,
    required this.title,
    required this.message,
    required this.deliveryId,
    required this.read,
    required this.createdAt,
    required this.readAt,
  });

  factory AppNotification.fromJson(Map<String, Object?> json) {
    final rawType = _requiredString(json, 'type');
    return AppNotification(
      id: _requiredString(json, 'id'),
      rawType: rawType,
      type: AppNotificationType.tryParse(rawType),
      title: _requiredString(json, 'title'),
      message: _requiredString(json, 'message'),
      deliveryId: _nullableString(json, 'deliveryId'),
      read: _requiredBool(json, 'read'),
      createdAt: DateTime.parse(_requiredString(json, 'createdAt')),
      readAt: _nullableDate(json, 'readAt'),
    );
  }

  final String id;
  final String rawType;
  final AppNotificationType? type;
  final String title;
  final String message;
  final String? deliveryId;
  final bool read;
  final DateTime createdAt;
  final DateTime? readAt;
}

String _requiredString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String || value.isEmpty) {
    throw FormatException('Invalid notification $key');
  }
  return value;
}

String? _nullableString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value == null) return null;
  if (value is! String || value.isEmpty) {
    throw FormatException('Invalid notification $key');
  }
  return value;
}

bool _requiredBool(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! bool) throw FormatException('Invalid notification $key');
  return value;
}

DateTime? _nullableDate(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value == null) return null;
  if (value is! String || value.isEmpty) {
    throw FormatException('Invalid notification $key');
  }
  return DateTime.parse(value);
}
