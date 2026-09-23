import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/features/deliveries/domain/delivery.dart';
import 'package:jeemko_express/features/driver/domain/driver_delivery.dart';
import 'package:jeemko_express/features/driver/domain/driver_profile.dart';

import '../../helpers/driver_fixtures.dart';

void main() {
  test('parses OFFLINE, AVAILABLE and BUSY availability', () {
    expect(
      DriverProfile.fromJson(driverProfileJson(availability: 'OFFLINE'))
          .availability,
      DriverAvailability.offline,
    );
    expect(
      DriverProfile.fromJson(driverProfileJson()).availability,
      DriverAvailability.available,
    );
    expect(
      DriverProfile.fromJson(driverProfileJson(availability: 'BUSY'))
          .availability,
      DriverAvailability.busy,
    );
    expect(DriverAvailability.busy.isManuallySelectable, isFalse);
  });

  test('parses the exact driver delivery shape without a price', () {
    final delivery = DriverDelivery.fromJson(driverDeliveryJson());
    expect(delivery.status, DeliveryStatus.assigned);
    expect(delivery.pickupLocality?.name, 'Liberté 6');
    expect(delivery.deliveryLocality?.name, 'Almadies');
    expect(delivery.packageWeight, 1.25);
  });

  test('exposes only valid actions for every delivery status', () {
    expect(driverActionsFor(DeliveryStatus.assigned), [
      DriverDeliveryAction.accept,
      DriverDeliveryAction.refuse,
    ]);
    expect(driverActionsFor(DeliveryStatus.accepted), [
      DriverDeliveryAction.pickUp,
    ]);
    expect(driverActionsFor(DeliveryStatus.pickedUp), [
      DriverDeliveryAction.startTransit,
    ]);
    expect(driverActionsFor(DeliveryStatus.inTransit), [
      DriverDeliveryAction.deliver,
    ]);
    for (final status in const [
      DeliveryStatus.pending,
      DeliveryStatus.confirmed,
      DeliveryStatus.delivered,
      DeliveryStatus.cancelled,
      DeliveryStatus.failed,
    ]) {
      expect(driverActionsFor(status), isEmpty);
    }
  });

  test('active course statuses are exact', () {
    for (final status in DeliveryStatus.values) {
      expect(
        isActiveDriverDelivery(status),
        const {
          DeliveryStatus.accepted,
          DeliveryStatus.pickedUp,
          DeliveryStatus.inTransit,
        }.contains(status),
      );
    }
  });
}
