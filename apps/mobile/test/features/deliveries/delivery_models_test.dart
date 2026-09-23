import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/formatters/value_formatters.dart';
import 'package:jeemko_express/features/deliveries/domain/delivery.dart';
import 'package:jeemko_express/features/locations/domain/locality.dart';
import 'package:jeemko_express/features/pricing/domain/pricing_quote.dart';

import '../../helpers/delivery_fixtures.dart';

void main() {
  test('parses an active locality and its zone', () {
    final locality = Locality.fromJson(localityJson());
    expect(locality.name, 'Almadies');
    expect(locality.zone.name, 'Zone A');
    expect(locality.isActive, isTrue);
  });

  test('parses a numeric pricing quote', () {
    final quote = PricingQuote.fromJson(quoteJson());
    expect(quote.price, 2000);
    expect(quote.currency, 'XOF');
    expect(quote.pickup.locality, 'Liberté 6');
  });

  test('parses PostgreSQL numeric strings and nullable delivery fields', () {
    final delivery = Delivery.fromJson(deliveryJson());
    expect(delivery.price, 2000);
    expect(delivery.pickupLatitude, 14.716677);
    expect(delivery.driverId, isNull);
    expect(delivery.distanceKm, isNull);
  });

  test('supports every backend delivery status', () {
    const values = {
      'PENDING': DeliveryStatus.pending,
      'CONFIRMED': DeliveryStatus.confirmed,
      'ASSIGNED': DeliveryStatus.assigned,
      'ACCEPTED': DeliveryStatus.accepted,
      'PICKED_UP': DeliveryStatus.pickedUp,
      'IN_TRANSIT': DeliveryStatus.inTransit,
      'DELIVERED': DeliveryStatus.delivered,
      'CANCELLED': DeliveryStatus.cancelled,
      'FAILED': DeliveryStatus.failed,
    };
    for (final entry in values.entries) {
      expect(DeliveryStatus.fromApi(entry.key), entry.value);
    }
  });

  test('rejects an unknown delivery status', () {
    expect(
      () => DeliveryStatus.fromApi('UNKNOWN'),
      throwsA(isA<FormatException>()),
    );
  });

  test('formats XOF centrally', () {
    expect(ValueFormatters.xof(2000), '2 000 FCFA');
  });
}
