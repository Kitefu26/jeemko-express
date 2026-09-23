import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/driver/data/driver_api.dart';
import 'package:jeemko_express/features/driver/domain/driver_delivery.dart';
import 'package:jeemko_express/features/driver/domain/driver_profile.dart';

import '../../helpers/driver_fixtures.dart';
import '../../helpers/queue_http_adapter.dart';

void main() {
  test(
    'GET profile and PATCH manual availability use exact contracts',
    () async {
      final requests = <RequestOptions>[];
      final dio = _dio((options) async {
        requests.add(options);
        return jsonResponse(
          driverProfileJson(
            availability: options.method == 'PATCH' ? 'OFFLINE' : 'AVAILABLE',
          ),
          200,
        );
      });
      final api = DriverApi(dio);
      expect(
        (await api.getProfile()).availability,
        DriverAvailability.available,
      );
      expect(
        (await api.updateAvailability(DriverAvailability.offline)).availability,
        DriverAvailability.offline,
      );
      expect(requests.map((request) => request.path), [
        '/drivers/me',
        '/drivers/me/availability',
      ]);
      expect(requests.last.data, {'availability': 'OFFLINE'});
    },
  );

  test('GET courses and detail parse their real response shapes', () async {
    final dio = _dio(
      (options) async => options.path.endsWith('/delivery-id')
          ? jsonResponse(driverDeliveryJson(), 200)
          : jsonResponse([driverDeliveryJson()], 200),
    );
    final api = DriverApi(dio);
    expect((await api.getDeliveries()).single.status.name, 'assigned');
    expect((await api.getDelivery('delivery-id')).recipientName, 'Awa Ndiaye');
  });

  test('every action uses its exact directional backend route', () async {
    final paths = <String>[];
    final dio = _dio((options) async {
      paths.add(options.path);
      return jsonResponse({'status': 'ok'}, 200);
    });
    final api = DriverApi(dio);
    for (final action in DriverDeliveryAction.values) {
      await api.performAction('delivery-id', action);
    }
    expect(paths, [
      '/drivers/deliveries/delivery-id/accept',
      '/drivers/deliveries/delivery-id/refuse',
      '/drivers/deliveries/delivery-id/pick-up',
      '/drivers/deliveries/delivery-id/start-transit',
      '/drivers/deliveries/delivery-id/deliver',
    ]);
  });
}

Dio _dio(RequestHandler handler) {
  final dio = ApiClient.create(baseUrl: 'http://test');
  dio.httpClientAdapter = QueueHttpAdapter(handler);
  return dio;
}
