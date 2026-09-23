enum UserRole { client, driver, admin }

enum UserStatus { active, suspended, disabled }

final class AppUser {
  const AppUser({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.phone,
    required this.role,
    required this.status,
    required this.createdAt,
    this.email,
  });

  factory AppUser.fromJson(Map<String, Object?> json) {
    return AppUser(
      id: _requiredString(json, 'id'),
      firstName: _requiredString(json, 'firstName'),
      lastName: _requiredString(json, 'lastName'),
      phone: _requiredString(json, 'phone'),
      email: json['email'] as String?,
      role: switch (_requiredString(json, 'role')) {
        'CLIENT' => UserRole.client,
        'DRIVER' => UserRole.driver,
        'ADMIN' => UserRole.admin,
        final value => throw FormatException('Unknown user role: $value'),
      },
      status: switch (_requiredString(json, 'status')) {
        'ACTIVE' => UserStatus.active,
        'SUSPENDED' => UserStatus.suspended,
        'DISABLED' => UserStatus.disabled,
        final value => throw FormatException('Unknown user status: $value'),
      },
      createdAt: DateTime.parse(_requiredString(json, 'createdAt')),
    );
  }

  final String id;
  final String firstName;
  final String lastName;
  final String phone;
  final String? email;
  final UserRole role;
  final UserStatus status;
  final DateTime createdAt;
}

String _requiredString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String || value.isEmpty) {
    throw FormatException('Missing or invalid $key');
  }
  return value;
}
