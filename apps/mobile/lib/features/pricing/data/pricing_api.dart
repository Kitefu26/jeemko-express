import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../domain/pricing_quote.dart';

final pricingApiProvider = Provider<PricingApi>(
  (ref) => PricingApi(ref.watch(dioProvider)),
);

final class PricingApi {
  const PricingApi(this._dio);

  final Dio _dio;

  Future<PricingQuote> getQuote({
    required String pickupLocalityId,
    required String deliveryLocalityId,
  }) async {
    final response = await _dio.get<Object?>(
      '/pricing/quote',
      queryParameters: {
        'pickupLocalityId': pickupLocalityId,
        'deliveryLocalityId': deliveryLocalityId,
      },
    );
    final data = response.data;
    if (data is! Map) throw const FormatException('Invalid pricing response');
    return PricingQuote.fromJson(Map<String, Object?>.from(data));
  }
}
