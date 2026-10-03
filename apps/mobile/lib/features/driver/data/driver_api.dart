import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/authenticated_client.dart';
import '../domain/driver_delivery.dart';
import '../domain/driver_profile.dart';

final driverApiProvider = Provider<DriverApi>(
  (ref) => DriverApi(ref.watch(authenticatedClientProvider).dio),
);

final driverProfileProvider = FutureProvider.autoDispose<DriverProfile>(
  (ref) => ref.watch(driverApiProvider).getProfile(),
);

final driverDeliveriesProvider =
    FutureProvider.autoDispose<List<DriverDelivery>>(
      (ref) => ref.watch(driverApiProvider).getDeliveries(),
    );

final driverDeliveryDetailProvider = FutureProvider.autoDispose
    .family<DriverDelivery, String>(
      (ref, id) => ref.watch(driverApiProvider).getDelivery(id),
    );

final activeDriverDeliveryProvider = Provider<AsyncValue<DriverDelivery?>>((
  ref,
) {
  return ref.watch(driverDeliveriesProvider).whenData((deliveries) {
    for (final delivery in deliveries) {
      if (isActiveDriverDelivery(delivery.status)) return delivery;
    }
    return null;
  });
});

final class DriverApi {
  const DriverApi(this._dio);

  final Dio _dio;

  Future<DriverProfile> getProfile() async {
    final response = await _dio.get<Object?>('/drivers/me');
    return DriverProfile.fromJson(_json(response.data));
  }

  Future<DriverProfile> updateAvailability(
    DriverAvailability availability,
  ) async {
    final response = await _dio.patch<Object?>(
      '/drivers/me/availability',
      data: {'availability': availability.apiValue},
    );
    return DriverProfile.fromJson(_json(response.data));
  }

  Future<List<DriverDelivery>> getDeliveries() async {
    final response = await _dio.get<Object?>('/drivers/deliveries');
    final data = response.data;
    if (data is! List) throw const FormatException('Invalid deliveries');
    return data.map((item) => DriverDelivery.fromJson(_json(item))).toList();
  }

  Future<DriverDelivery> getDelivery(String id) async {
    final response = await _dio.get<Object?>('/drivers/deliveries/$id');
    return DriverDelivery.fromJson(_json(response.data));
  }

  Future<void> performAction(String id, DriverDeliveryAction action) async {
    final path = switch (action) {
      DriverDeliveryAction.accept => 'accept',
      DriverDeliveryAction.refuse => 'refuse',
      DriverDeliveryAction.pickUp => 'pick-up',
      DriverDeliveryAction.startTransit => 'start-transit',
      DriverDeliveryAction.deliver => 'deliver',
    };
    await _dio.patch<Object?>('/drivers/deliveries/$id/$path', data: const {});
  }
}

Map<String, Object?> _json(Object? data) {
  if (data is! Map) throw const FormatException('Invalid driver response');
  return Map<String, Object?>.from(data);
}
