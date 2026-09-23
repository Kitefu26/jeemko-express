import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/formatters/value_formatters.dart';
import 'package:jeemko_express/features/deliveries/domain/delivery.dart';
import 'package:jeemko_express/features/deliveries/domain/delivery_progress.dart';

import '../../helpers/delivery_fixtures.dart';

void main() {
  group('delivery progression', () {
    for (final status in const [
      DeliveryStatus.pending,
      DeliveryStatus.confirmed,
      DeliveryStatus.assigned,
      DeliveryStatus.accepted,
      DeliveryStatus.pickedUp,
      DeliveryStatus.inTransit,
      DeliveryStatus.delivered,
    ]) {
      test('marks ${status.name} as the current normal step', () {
        final progress = deliveryProgress(status);
        expect(
          progress
              .singleWhere((step) => step.state == DeliveryStepState.current)
              .status,
          status,
        );
        expect(progress.last.status, DeliveryStatus.delivered);
      });
    }

    test('does not claim CONFIRMED was completed after direct assignment', () {
      final progress = deliveryProgress(DeliveryStatus.assigned);
      expect(
        progress
            .singleWhere((step) => step.status == DeliveryStatus.confirmed)
            .state,
        DeliveryStepState.optional,
      );
      expect(progress.first.state, DeliveryStepState.completed);
    });

    for (final status in const [
      DeliveryStatus.cancelled,
      DeliveryStatus.failed,
    ]) {
      test('${status.name} is a terminal branch without DELIVERED', () {
        final progress = deliveryProgress(status);
        expect(progress.map((step) => step.status), [
          DeliveryStatus.pending,
          status,
        ]);
        expect(progress.last.state, DeliveryStepState.current);
        expect(
          progress.any((step) => step.status == DeliveryStatus.delivered),
          isFalse,
        );
      });
    }
  });

  test('canTrackDelivery exactly matches the backend tracking contract', () {
    const trackable = {
      DeliveryStatus.accepted,
      DeliveryStatus.pickedUp,
      DeliveryStatus.inTransit,
    };
    for (final status in DeliveryStatus.values) {
      expect(canTrackDelivery(status), trackable.contains(status));
    }
  });

  test('parses nullable timestamps without inventing missing values', () {
    final delivery = Delivery.fromJson(deliveryJson(status: 'ASSIGNED'));
    expect(delivery.assignedAt, isNull);
    expect(delivery.pickedUpAt, isNull);
    expect(delivery.deliveredAt, isNull);
    expect(delivery.cancelledAt, isNull);
  });

  test('parses timestamps that the backend actually supplies', () {
    final delivery = Delivery.fromJson(
      deliveryJson(
        status: 'DELIVERED',
        assignedAt: '2026-09-23T08:00:00.000Z',
        pickedUpAt: '2026-09-23T08:30:00.000Z',
        deliveredAt: '2026-09-23T09:00:00.000Z',
      ),
    );
    expect(delivery.assignedAt, DateTime.parse('2026-09-23T08:00:00.000Z'));
    expect(delivery.pickedUpAt, DateTime.parse('2026-09-23T08:30:00.000Z'));
    expect(delivery.deliveredAt, DateTime.parse('2026-09-23T09:00:00.000Z'));
  });

  test('formats a backend timestamp with the shared French formatter', () {
    final date = DateTime(2026, 9, 23, 14, 5);
    expect(ValueFormatters.frenchDate(date), '23 sept. 2026 à 14:05');
  });
}
