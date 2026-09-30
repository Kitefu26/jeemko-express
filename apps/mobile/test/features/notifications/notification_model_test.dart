import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/features/notifications/domain/app_notification.dart';
import 'package:jeemko_express/features/notifications/presentation/notification_copy.dart';

import '../../helpers/notification_fixtures.dart';

void main() {
  test('parses the exact notification response contract', () {
    final notification = AppNotification.fromJson(
      notificationJson(read: true, readAt: '2026-09-30T12:05:00.000Z'),
    );

    expect(notification.id, '60000000-0000-4000-8000-000000000001');
    expect(notification.type, AppNotificationType.deliveryAccepted);
    expect(notification.rawType, 'DELIVERY_ACCEPTED');
    expect(notification.deliveryId, '40000000-0000-4000-8000-000000000001');
    expect(notification.read, isTrue);
    expect(notification.readAt, DateTime.utc(2026, 9, 30, 12, 5));
  });

  for (final entry in const {
    'DELIVERY_ASSIGNED': AppNotificationType.deliveryAssigned,
    'DELIVERY_ACCEPTED': AppNotificationType.deliveryAccepted,
    'DELIVERY_REFUSED': AppNotificationType.deliveryRefused,
    'DELIVERY_PICKED_UP': AppNotificationType.deliveryPickedUp,
    'DELIVERY_IN_TRANSIT': AppNotificationType.deliveryInTransit,
    'DELIVERY_DELIVERED': AppNotificationType.deliveryDelivered,
  }.entries) {
    test('parses known type ${entry.key}', () {
      final notification = AppNotification.fromJson(
        notificationJson(type: entry.key),
      );
      expect(notification.type, entry.value);
    });
  }

  test('keeps an unknown type without assigning false business meaning', () {
    final notification = AppNotification.fromJson(
      notificationJson(
        type: 'DELIVERY_DELAYED',
        title: 'Information livraison',
        message: 'Une nouvelle information est disponible.',
      ),
    );

    expect(notification.type, isNull);
    expect(notification.rawType, 'DELIVERY_DELAYED');
    final copy = notificationCopy(notification);
    expect(copy.title, 'Information livraison');
    expect(copy.message, 'Une nouvelle information est disponible.');
  });

  test('rejects malformed required fields', () {
    expect(
      () => AppNotification.fromJson(notificationJson()..remove('read')),
      throwsFormatException,
    );
  });
}
