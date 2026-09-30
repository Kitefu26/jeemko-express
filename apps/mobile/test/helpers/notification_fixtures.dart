Map<String, Object?> notificationJson({
  String id = '60000000-0000-4000-8000-000000000001',
  String type = 'DELIVERY_ACCEPTED',
  String title = 'Livraison acceptée',
  String message = 'Un livreur a accepté votre livraison.',
  String? deliveryId = '40000000-0000-4000-8000-000000000001',
  bool read = false,
  String createdAt = '2026-09-30T12:00:00.000Z',
  String? readAt,
}) => {
  'id': id,
  'type': type,
  'title': title,
  'message': message,
  'deliveryId': deliveryId,
  'read': read,
  'createdAt': createdAt,
  'readAt': readAt,
};
