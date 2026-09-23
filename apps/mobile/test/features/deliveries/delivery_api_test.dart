import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/deliveries/data/deliveries_api.dart';
import 'package:jeemko_express/features/deliveries/domain/create_delivery_request.dart';
import 'package:jeemko_express/features/locations/data/locations_api.dart';
import 'package:jeemko_express/features/pricing/data/pricing_api.dart';

import '../../helpers/delivery_fixtures.dart';
import '../../helpers/queue_http_adapter.dart';

void main() {
  test('GET /zones/localities parses the real list shape', () async {
    final dio = _dio((options) async {
      expect(options.path, '/zones/localities');
      return jsonResponse([localityJson()], 200);
    });
    final result = await LocationsApi(dio).getLocalities();
    expect(result.single.name, 'Almadies');
  });

  test('quote sends exact locality query parameters', () async {
    final dio = _dio((options) async {
      expect(options.path, '/pricing/quote');
      expect(options.queryParameters, {
        'pickupLocalityId': 'pickup',
        'deliveryLocalityId': 'delivery',
      });
      return jsonResponse(quoteJson(), 200);
    });
    final quote = await PricingApi(dio)
        .getQuote(pickupLocalityId: 'pickup', deliveryLocalityId: 'delivery');
    expect(quote.price, 2000);
  });

  test('quote propagates a backend error', () async {
    final dio = _dio(
      (_) async => jsonResponse({'message': 'Aucun tarif'}, 404),
    );
    await expectLater(
      PricingApi(dio)
          .getQuote(pickupLocalityId: 'pickup', deliveryLocalityId: 'delivery'),
      throwsA(isA<DioException>()),
    );
  });

  test(
    'POST delivery contains only the DTO fields and no server-only field',
    () async {
      final dio = _dio((options) async {
        expect(options.path, '/deliveries');
        final payload = Map<String, Object?>.from(options.data as Map);
        for (final forbidden in [
          'price',
          'status',
          'customerId',
          'driverId',
          'trackingNumber',
        ]) {
          expect(payload, isNot(contains(forbidden)));
        }
        expect(payload['pickupLocalityId'], 'pickup');
        return jsonResponse(deliveryJson(), 201);
      });
      final result = await DeliveriesApi(dio).create(_request);
      expect(result.trackingNumber, 'JEX-20260923-ABCDEF123456');
    },
  );

  test('GET /deliveries/me and /deliveries/:id parse deliveries', () async {
    final paths = <String>[];
    final dio = _dio((options) async {
      paths.add(options.path);
      return options.path == '/deliveries/me'
          ? jsonResponse([deliveryJson()], 200)
          : jsonResponse(deliveryJson(), 200);
    });
    final api = DeliveriesApi(dio);
    expect((await api.getMine()).single.price, 2000);
    expect((await api.getOne('delivery-id')).status.name, 'pending');
    expect(paths, ['/deliveries/me', '/deliveries/delivery-id']);
  });
}

Dio _dio(RequestHandler handler) {
  final dio = ApiClient.create(baseUrl: 'http://test');
  dio.httpClientAdapter = QueueHttpAdapter(handler);
  return dio;
}

const _request = CreateDeliveryRequest(
  pickupLocalityId: 'pickup',
  pickupAddress: 'Départ',
  pickupLatitude: 14.7,
  pickupLongitude: -17.4,
  deliveryLocalityId: 'delivery',
  deliveryAddress: 'Arrivée',
  deliveryLatitude: 14.8,
  deliveryLongitude: -17.5,
  recipientName: 'Awa',
  recipientPhone: '+221770000000',
);
