final class DeliveryZone {
  const DeliveryZone({required this.id, required this.name});

  factory DeliveryZone.fromJson(Map<String, Object?> json) => DeliveryZone(
    id: _requiredString(json, 'id'),
    name: _requiredString(json, 'name'),
  );

  final String id;
  final String name;
}

final class Locality {
  const Locality({
    required this.id,
    required this.zoneId,
    required this.name,
    required this.isActive,
    required this.createdAt,
    required this.updatedAt,
    required this.zone,
  });

  factory Locality.fromJson(Map<String, Object?> json) {
    final zoneJson = json['zone'];
    if (zoneJson is! Map) throw const FormatException('Invalid locality zone');
    return Locality(
      id: _requiredString(json, 'id'),
      zoneId: _requiredString(json, 'zoneId'),
      name: _requiredString(json, 'name'),
      isActive: _requiredBool(json, 'isActive'),
      createdAt: DateTime.parse(_requiredString(json, 'createdAt')),
      updatedAt: DateTime.parse(_requiredString(json, 'updatedAt')),
      zone: DeliveryZone.fromJson(Map<String, Object?>.from(zoneJson)),
    );
  }

  final String id;
  final String zoneId;
  final String name;
  final bool isActive;
  final DateTime createdAt;
  final DateTime updatedAt;
  final DeliveryZone zone;
}

String _requiredString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String || value.isEmpty) {
    throw FormatException('Missing or invalid $key');
  }
  return value;
}

bool _requiredBool(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! bool) throw FormatException('Missing or invalid $key');
  return value;
}
