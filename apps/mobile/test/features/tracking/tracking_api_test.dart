import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/tracking/data/tracking_api.dart';

import '../../helpers/queue_http_adapter.dart';

void main() {
  test('POST /tracking/location sends coordinates only', () async {
    final dio = ApiClient.create(baseUrl: 'http://test');
    dio.httpClientAdapter = QueueHttpAdapter((options) async {
      expect(options.method, 'POST');
      expect(options.path, '/tracking/location');
      expect(options.data, {'latitude': 14.7167, 'longitude': -17.4677});
      expect((options.data as Map).keys, {'latitude', 'longitude'});
      return jsonResponse({
        'deliveryId': '40000000-0000-4000-8000-000000000001',
        'latitude': 14.7167,
        'longitude': -17.4677,
        'recordedAt': '2026-09-30T10:00:00.000Z',
      }, 201);
    });

    final result = await TrackingApi(dio)
        .publish(latitude: 14.7167, longitude: -17.4677);

    expect(result.deliveryId, '40000000-0000-4000-8000-000000000001');
    expect(result.recordedAt, DateTime.utc(2026, 9, 30, 10));
  });

  test('payload remains valid JSON numbers', () {
    expect(
      jsonEncode({'latitude': 14.7167, 'longitude': -17.4677}),
      '{"latitude":14.7167,"longitude":-17.4677}',
    );
  });

  test(
    'coordinates are normalized to the backend six-decimal contract',
    () async {
      final dio = ApiClient.create(baseUrl: 'http://test');
      dio.httpClientAdapter = QueueHttpAdapter((options) async {
        expect(options.data, {'latitude': 14.716701, 'longitude': -17.467702});
        return jsonResponse({
          'deliveryId': '40000000-0000-4000-8000-000000000001',
          'latitude': 14.716701,
          'longitude': -17.467702,
          'recordedAt': '2026-09-30T10:00:00.000Z',
        }, 201);
      });

      await TrackingApi(dio)
          .publish(latitude: 14.7167009, longitude: -17.4677016);
    },
  );
}
