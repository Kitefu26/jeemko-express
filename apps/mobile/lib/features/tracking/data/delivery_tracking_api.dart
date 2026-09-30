import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/authenticated_client.dart';
import '../domain/delivery_tracking.dart';

final deliveryTrackingReaderProvider = Provider<DeliveryTrackingReader>(
  (ref) => DeliveryTrackingApi(ref.watch(authenticatedClientProvider).dio),
);

final deliveryTrackingProvider = FutureProvider.autoDispose
    .family<DeliveryTracking, String>(
      (ref, deliveryId) => ref
          .watch(deliveryTrackingReaderProvider)
          .getDeliveryTracking(deliveryId),
      retry: (_, _) => null,
    );

abstract interface class DeliveryTrackingReader {
  Future<DeliveryTracking> getDeliveryTracking(String deliveryId);
}

final class DeliveryTrackingApi implements DeliveryTrackingReader {
  const DeliveryTrackingApi(this._dio);

  final Dio _dio;

  @override
  Future<DeliveryTracking> getDeliveryTracking(String deliveryId) async {
    final response = await _dio.get<Object?>(
      '/deliveries/$deliveryId/tracking',
    );
    final data = response.data;
    if (data is! Map) {
      throw const FormatException('Invalid delivery tracking response');
    }
    return DeliveryTracking.fromJson(Map<String, Object?>.from(data));
  }
}
