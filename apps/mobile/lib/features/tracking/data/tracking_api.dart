import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/authenticated_client.dart';
import '../domain/published_tracking_location.dart';

final trackingLocationPublisherProvider = Provider<TrackingLocationPublisher>(
  (ref) => TrackingApi(ref.watch(authenticatedClientProvider).dio),
);

abstract interface class TrackingLocationPublisher {
  Future<PublishedTrackingLocation> publish({
    required double latitude,
    required double longitude,
  });
}

final class TrackingApi implements TrackingLocationPublisher {
  const TrackingApi(this._dio);

  final Dio _dio;

  @override
  Future<PublishedTrackingLocation> publish({
    required double latitude,
    required double longitude,
  }) async {
    final response = await _dio.post<Object?>(
      '/tracking/location',
      data: {
        'latitude': _toBackendPrecision(latitude),
        'longitude': _toBackendPrecision(longitude),
      },
    );
    final data = response.data;
    if (data is! Map) {
      throw const FormatException('Invalid tracking location response');
    }
    return PublishedTrackingLocation.fromJson(Map<String, Object?>.from(data));
  }
}

double _toBackendPrecision(double coordinate) =>
    (coordinate * 1000000).round() / 1000000;
