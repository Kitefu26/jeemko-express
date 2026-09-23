import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/deliveries/presentation/controllers/new_delivery_controller.dart';
import 'package:jeemko_express/features/locations/domain/locality.dart';
import 'package:jeemko_express/features/pricing/data/pricing_api.dart';

import '../../helpers/delivery_fixtures.dart';
import '../../helpers/queue_http_adapter.dart';

void main() {
  test(
    'changing a locality invalidates the previous quote immediately',
    () async {
      final pending = Completer<ResponseBody>();
      var calls = 0;
      final container = _container((_) async {
        calls++;
        if (calls == 1) return jsonResponse(quoteJson(), 200);
        return pending.future;
      });
      addTearDown(container.dispose);
      final controller = container.read(newDeliveryControllerProvider.notifier);
      await controller.selectPickup(_locality('pickup', 'Liberté 6'));
      await controller.selectDelivery(_locality('delivery', 'Almadies'));
      expect(container.read(newDeliveryControllerProvider).quote, isNotNull);

      final changing = controller.selectDelivery(_locality('new', 'Ngor'));
      expect(container.read(newDeliveryControllerProvider).quote, isNull);
      expect(
        container.read(newDeliveryControllerProvider).quoteStatus,
        QuoteStatus.loading,
      );
      pending.complete(
        jsonResponse(quoteJson(deliveryId: 'new', delivery: 'Ngor'), 200),
      );
      await changing;
    },
  );

  test('a stale quote response cannot replace the newest route', () async {
    final oldResponse = Completer<ResponseBody>();
    final newResponse = Completer<ResponseBody>();
    final container = _container((options) {
      final id = options.queryParameters['deliveryLocalityId'];
      return id == 'old' ? oldResponse.future : newResponse.future;
    });
    addTearDown(container.dispose);
    final controller = container.read(newDeliveryControllerProvider.notifier);
    await controller.selectPickup(_locality('pickup', 'Liberté 6'));
    final oldCall = controller.selectDelivery(_locality('old', 'Almadies'));
    await Future<void>.delayed(Duration.zero);
    final newCall = controller.selectDelivery(_locality('new', 'Ngor'));
    newResponse.complete(
      jsonResponse(
        quoteJson(deliveryId: 'new', delivery: 'Ngor', price: 2500),
        200,
      ),
    );
    await newCall;
    oldResponse.complete(jsonResponse(quoteJson(), 200));
    await oldCall;

    final state = container.read(newDeliveryControllerProvider);
    expect(state.quote?.delivery.localityId, 'new');
    expect(state.quote?.price, 2500);
  });
}

ProviderContainer _container(RequestHandler handler) {
  final dio = ApiClient.create(baseUrl: 'http://test');
  dio.httpClientAdapter = QueueHttpAdapter(handler);
  return ProviderContainer(
    overrides: [pricingApiProvider.overrideWithValue(PricingApi(dio))],
  );
}

Locality _locality(String id, String name) =>
    Locality.fromJson(localityJson(id: id, name: name));
