import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../domain/locality.dart';

final locationsApiProvider = Provider<LocationsApi>(
  (ref) => LocationsApi(ref.watch(dioProvider)),
);

final localitiesProvider = FutureProvider<List<Locality>>(
  (ref) => ref.watch(locationsApiProvider).getLocalities(),
);

final class LocationsApi {
  const LocationsApi(this._dio);

  final Dio _dio;

  Future<List<Locality>> getLocalities() async {
    final response = await _dio.get<Object?>('/zones/localities');
    final data = response.data;
    if (data is! List) {
      throw const FormatException('Invalid localities response');
    }
    return data
        .map((item) {
          if (item is! Map) {
            throw const FormatException('Invalid locality');
          }
          return Locality.fromJson(Map<String, Object?>.from(item));
        })
        .where((locality) => locality.isActive)
        .toList(growable: false);
  }
}
