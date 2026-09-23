enum DriverAvailability {
  offline,
  available,
  busy;

  static DriverAvailability fromApi(String value) => switch (value) {
    'OFFLINE' => offline,
    'AVAILABLE' => available,
    'BUSY' => busy,
    _ => throw FormatException('Unknown driver availability: $value'),
  };

  String get apiValue => switch (this) {
    offline => 'OFFLINE',
    available => 'AVAILABLE',
    busy => 'BUSY',
  };

  bool get isManuallySelectable => this != busy;
}

final class DriverProfile {
  const DriverProfile({
    required this.id,
    required this.userId,
    required this.firstName,
    required this.lastName,
    required this.phone,
    required this.vehicleType,
    required this.vehicleRegistration,
    required this.availability,
  });

  factory DriverProfile.fromJson(Map<String, Object?> json) => DriverProfile(
    id: _requiredString(json, 'id'),
    userId: _requiredString(json, 'userId'),
    firstName: _requiredString(json, 'firstName'),
    lastName: _requiredString(json, 'lastName'),
    phone: _requiredString(json, 'phone'),
    vehicleType: _nullableString(json, 'vehicleType'),
    vehicleRegistration: _nullableString(json, 'vehicleRegistration'),
    availability: DriverAvailability.fromApi(
      _requiredString(json, 'availability'),
    ),
  );

  final String id;
  final String userId;
  final String firstName;
  final String lastName;
  final String phone;
  final String? vehicleType;
  final String? vehicleRegistration;
  final DriverAvailability availability;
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
