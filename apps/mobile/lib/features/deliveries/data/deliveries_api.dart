import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/authenticated_client.dart';
import '../domain/create_delivery_request.dart';
import '../domain/delivery.dart';

final deliveriesApiProvider = Provider<DeliveriesApi>(
  (ref) => DeliveriesApi(ref.watch(authenticatedClientProvider).dio),
);

final deliveriesProvider = FutureProvider.autoDispose<List<Delivery>>(
  (ref) => ref.watch(deliveriesApiProvider).getMine(),
);

final deliveryDetailProvider = FutureProvider.autoDispose
    .family<Delivery, String>(
      (ref, id) => ref.watch(deliveriesApiProvider).getOne(id),
    );

final class DeliveriesApi {
  const DeliveriesApi(this._dio);

  final Dio _dio;

  Future<Delivery> create(CreateDeliveryRequest request) async {
    final response = await _dio.post<Object?>(
      '/deliveries',
      data: request.toJson(),
    );
    return Delivery.fromJson(_json(response.data));
  }

  Future<List<Delivery>> getMine() async {
    final response = await _dio.get<Object?>('/deliveries/me');
    final data = response.data;
    if (data is! List) {
      throw const FormatException('Invalid deliveries response');
    }
    return data.map((item) => Delivery.fromJson(_json(item))).toList();
  }

  Future<Delivery> getOne(String id) async {
    final response = await _dio.get<Object?>('/deliveries/$id');
    return Delivery.fromJson(_json(response.data));
  }
}

Map<String, Object?> _json(Object? data) {
  if (data is! Map) {
    throw const FormatException('Invalid delivery response');
  }
  return Map<String, Object?>.from(data);
}
