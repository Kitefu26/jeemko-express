import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/deliveries/domain/delivery.dart';
import 'package:jeemko_express/features/tracking/data/delivery_tracking_api.dart';
import 'package:jeemko_express/features/tracking/domain/delivery_tracking.dart';

import '../../helpers/queue_http_adapter.dart';

void main() {
  const deliveryId = '40000000-0000-4000-8000-000000000001';

  test('GET tracking parses the real response with a position', () async {
    final dio = ApiClient.create(baseUrl: 'http://test');
    dio.httpClientAdapter = QueueHttpAdapter((options) async {
      expect(options.method, 'GET');
      expect(options.path, '/deliveries/$deliveryId/tracking');
      return jsonResponse(_trackingJson(), 200);
    });

    final tracking = await DeliveryTrackingApi(dio)
        .getDeliveryTracking(deliveryId);

    expect(tracking.deliveryId, deliveryId);
    expect(tracking.trackingNumber, 'JEX-20260930-ABCDEF123456');
    expect(tracking.status, DeliveryStatus.accepted);
    expect(tracking.location?.latitude, 14.7167);
    expect(tracking.location?.longitude, -17.4677);
    expect(
      tracking.location?.recordedAt,
      DateTime.parse('2026-09-30T10:00:00.000Z'),
    );
  });

  test(
    'GET tracking parses location null without inventing a position',
    () async {
      final dio = ApiClient.create(baseUrl: 'http://test');
      dio.httpClientAdapter = QueueHttpAdapter(
        (_) async => jsonResponse(_trackingJson(location: null), 200),
      );

      final tracking = await DeliveryTrackingApi(dio)
          .getDeliveryTracking(deliveryId);

      expect(tracking.location, isNull);
    },
  );

  test('tracking parser rejects an incomplete location', () {
    expect(
      () => DeliveryTracking.fromJson(
        _trackingJson(
          location: {
            'latitude': 14.7167,
            'recordedAt': '2026-09-30T10:00:00.000Z',
          },
        ),
      ),
      throwsFormatException,
    );
  });
}

Map<String, Object?> _trackingJson({
  Object? location = const {
    'latitude': 14.7167,
    'longitude': -17.4677,
    'recordedAt': '2026-09-30T10:00:00.000Z',
  },
}) => {
  'deliveryId': '40000000-0000-4000-8000-000000000001',
  'trackingNumber': 'JEX-20260930-ABCDEF123456',
  'status': 'ACCEPTED',
  'location': location,
};
