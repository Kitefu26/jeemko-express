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
    this.email,
  });

  final String id;
  final String firstName;
  final String lastName;
  final String phone;
  final String? email;
  final UserRole role;
  final UserStatus status;
}
