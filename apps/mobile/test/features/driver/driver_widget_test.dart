import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jeemko_express/app/theme/app_theme.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/driver/data/driver_api.dart';
import 'package:jeemko_express/features/driver/domain/driver_delivery.dart';
import 'package:jeemko_express/features/driver/domain/driver_profile.dart';
import 'package:jeemko_express/features/driver/location/data/location_service.dart';
import 'package:jeemko_express/features/driver/location/domain/driver_location.dart';
import 'package:jeemko_express/features/driver/presentation/driver_active_screen.dart';
import 'package:jeemko_express/features/driver/presentation/driver_courses_screen.dart';
import 'package:jeemko_express/features/driver/presentation/driver_delivery_detail_screen.dart';
import 'package:jeemko_express/features/driver/presentation/driver_profile_screen.dart';
import 'package:jeemko_express/features/tracking/data/tracking_api.dart';
import 'package:jeemko_express/features/tracking/domain/published_tracking_location.dart';

import '../../helpers/driver_fixtures.dart';
import '../../helpers/queue_http_adapter.dart';

void main() {
  testWidgets('courses support loading, empty, success and error retry', (
    tester,
  ) async {
    final pending = Completer<List<DriverDelivery>>();
    await _pumpCourses(tester, (_) => pending.future);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    pending.complete([]);
    await tester.pumpAndSettle();
    expect(find.text('Aucune course ne vous est affectée.'), findsOneWidget);

    await _pumpCourses(tester, (_) async => [_delivery()]);
    await tester.pumpAndSettle();
    expect(find.text('JEX-20260923-ABCDEF123456'), findsOneWidget);
    expect(find.text('Liberté 6'), findsOneWidget);
    expect(find.text('Almadies'), findsOneWidget);

    await _pumpCourses(tester, (_) async => throw Exception('offline'));
    await tester.pumpAndSettle();
    expect(find.text('Impossible de charger vos courses.'), findsOneWidget);
    expect(find.text('Réessayer'), findsOneWidget);
  });

  for (final entry in const {
    'ASSIGNED': ['Accepter', 'Refuser'],
    'ACCEPTED': ['J’ai récupéré le colis'],
    'PICKED_UP': ['Démarrer la livraison'],
    'IN_TRANSIT': ['Marquer comme livrée'],
    'DELIVERED': <String>[],
  }.entries) {
    testWidgets('${entry.key} exposes only its valid actions', (tester) async {
      await _pumpDetail(
        tester,
        deliveryLoad: (_) async => _delivery(status: entry.key),
      );
      await tester.pumpAndSettle();
      await tester.drag(find.byType(ListView), const Offset(0, -3000));
      await tester.pumpAndSettle();
      for (final label in entry.value) {
        expect(find.text(label), findsOneWidget);
      }
      final allLabels = {
        'Accepter',
        'Refuser',
        'J’ai récupéré le colis',
        'Démarrer la livraison',
        'Marquer comme livrée',
      };
      for (final label in allLabels.difference(entry.value.toSet())) {
        expect(find.text(label), findsNothing);
      }
    });
  }

  testWidgets('double tap submits only one transition request', (tester) async {
    final response = Completer<ResponseBody>();
    var calls = 0;
    final api = _api((options) {
      calls++;
      return response.future;
    });
    await _pumpDetail(
      tester,
      api: api,
      deliveryLoad: (_) async => _delivery(status: 'ACCEPTED'),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.text('J’ai récupéré le colis'),
      500,
      scrollable: find.byType(Scrollable).first,
    );
    final action = find.byKey(const ValueKey('driver-action-pickUp'));
    await tester.pumpAndSettle();
    await tester.tap(action);
    await tester.tap(action, warnIfMissed: false);
    await tester.pump(const Duration(milliseconds: 100));
    expect(calls, 1);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    response.complete(jsonResponse({'status': 'PICKED_UP'}, 200));
    await tester.pumpAndSettle();
  });

  testWidgets('409 refreshes stale detail and shows a clear message', (
    tester,
  ) async {
    var detailCalls = 0;
    final api = _api(
      (_) async => jsonResponse({'message': 'Transition invalide'}, 409),
    );
    await _pumpDetail(
      tester,
      api: api,
      deliveryLoad: (_) async {
        detailCalls++;
        return _delivery(status: 'ACCEPTED');
      },
    );
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, -3000));
    await tester.pumpAndSettle();
    await tester.tap(find.text('J’ai récupéré le colis'));
    await tester.pumpAndSettle();
    expect(detailCalls, greaterThanOrEqualTo(2));
    expect(
      find.text('La course a changé. Les données ont été actualisées.'),
      findsOneWidget,
    );
  });

  testWidgets('active course screen distinguishes present and absent', (
    tester,
  ) async {
    await _pumpActive(tester, []);
    await tester.pumpAndSettle();
    expect(find.text('Vous n’avez aucune course active.'), findsOneWidget);
    expect(find.text('Suivi inactif'), findsOneWidget);

    final active = _delivery(status: 'IN_TRANSIT');
    await _pumpActive(tester, [active]);
    await tester.pumpAndSettle();
    expect(find.text('JEX-20260923-ABCDEF123456'), findsOneWidget);
    expect(find.text('Suivi de position actif'), findsOneWidget);
  });

  testWidgets('profile allows OFFLINE to AVAILABLE and refreshes', (
    tester,
  ) async {
    var availability = 'OFFLINE';
    final api = _api((options) async {
      if (options.method == 'PATCH') availability = 'AVAILABLE';
      return jsonResponse(driverProfileJson(availability: availability), 200);
    });
    await _pumpProfile(tester, api);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Disponible'));
    await tester.pumpAndSettle();
    expect(find.text('Disponibilité mise à jour.'), findsOneWidget);
    expect(availability, 'AVAILABLE');
  });

  testWidgets('BUSY availability cannot be changed manually', (tester) async {
    var patchCalls = 0;
    final api = _api((options) async {
      if (options.method == 'PATCH') patchCalls++;
      return jsonResponse(driverProfileJson(availability: 'BUSY'), 200);
    });
    await _pumpProfile(tester, api);
    await tester.pumpAndSettle();
    final segmented = tester.widget<SegmentedButton<DriverAvailability>>(
      find.byType(SegmentedButton<DriverAvailability>),
    );
    expect(segmented.onSelectionChanged, isNull);
    expect(find.textContaining('géré automatiquement'), findsOneWidget);
    expect(patchCalls, 0);
  });
}

DriverDelivery _delivery({String status = 'ASSIGNED'}) =>
    DriverDelivery.fromJson(
      driverDeliveryJson(
        status: status,
        pickedUpAt:
            status == 'PICKED_UP' ||
                status == 'IN_TRANSIT' ||
                status == 'DELIVERED'
            ? '2026-09-23T08:30:00.000Z'
            : null,
        deliveredAt: status == 'DELIVERED' ? '2026-09-23T09:00:00.000Z' : null,
      ),
    );

DriverApi _api(RequestHandler handler) {
  final dio = ApiClient.create(baseUrl: 'http://test');
  dio.httpClientAdapter = QueueHttpAdapter(handler);
  return DriverApi(dio);
}

Future<void> _pumpCourses(
  WidgetTester tester,
  Future<List<DriverDelivery>> Function(Ref ref) load,
) => tester.pumpWidget(
  ProviderScope(
    key: UniqueKey(),
    retry: (_, _) => null,
    overrides: [driverDeliveriesProvider.overrideWith(load)],
    child: _material(const DriverCoursesScreen()),
  ),
);

Future<void> _pumpDetail(
  WidgetTester tester, {
  required Future<DriverDelivery> Function(Ref ref) deliveryLoad,
  DriverApi? api,
}) async {
  final router = GoRouter(
    initialLocation: '/driver/deliveries/${_delivery().id}',
    routes: [
      GoRoute(
        path: '/driver/deliveries/:id',
        builder: (_, state) => Scaffold(
          body: DriverDeliveryDetailScreen(
            deliveryId: state.pathParameters['id']!,
          ),
        ),
      ),
      GoRoute(
        path: '/driver/courses',
        builder: (_, _) => const Scaffold(body: Text('COURSES')),
      ),
      GoRoute(
        path: '/driver/active',
        builder: (_, _) => const Scaffold(body: Text('ACTIVE')),
      ),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      retry: (_, _) => null,
      overrides: [
        if (api != null) driverApiProvider.overrideWithValue(api),
        driverDeliveryDetailProvider(_delivery().id).overrideWith(deliveryLoad),
        driverDeliveriesProvider.overrideWith((_) async => [_delivery()]),
        driverProfileProvider.overrideWith(
          (_) async => DriverProfile.fromJson(driverProfileJson()),
        ),
      ],
      child: MaterialApp.router(theme: AppTheme.light, routerConfig: router),
    ),
  );
}

Future<void> _pumpActive(
  WidgetTester tester,
  List<DriverDelivery> deliveries,
) => tester.pumpWidget(
  ProviderScope(
    key: UniqueKey(),
    overrides: [
      driverDeliveriesProvider.overrideWith((_) async => deliveries),
      driverLocationAccessProvider.overrideWith(
        (_) async => LocationAccessState.granted,
      ),
      locationPlatformProvider.overrideWithValue(
        const _DriverTestLocationPlatform(),
      ),
      trackingLocationPublisherProvider.overrideWithValue(
        const _DriverTestPublisher(),
      ),
      if (deliveries.isNotEmpty)
        driverDeliveryDetailProvider(deliveries.first.id)
            .overrideWith((_) async => deliveries.first),
    ],
    child: _material(const DriverActiveScreen()),
  ),
);

Future<void> _pumpProfile(WidgetTester tester, DriverApi api) =>
    tester.pumpWidget(
      ProviderScope(
        key: UniqueKey(),
        overrides: [driverApiProvider.overrideWithValue(api)],
        child: _material(const DriverProfileScreen()),
      ),
    );

Widget _material(Widget child) => MaterialApp(
  theme: AppTheme.light,
  home: Scaffold(body: child),
);

final class _DriverTestLocationPlatform implements LocationPlatformGateway {
  const _DriverTestLocationPlatform();

  @override
  Future<LocationPermissionState> checkPermission() async =>
      LocationPermissionState.granted;

  @override
  Future<DriverCoordinates> getCurrentPosition() async =>
      const DriverCoordinates(latitude: 14.7167, longitude: -17.4677);

  @override
  Stream<DriverCoordinates> getPositionStream() => const Stream.empty();

  @override
  Future<bool> isServiceEnabled() async => true;

  @override
  Future<bool> openAppSettings() async => true;

  @override
  Future<bool> openLocationSettings() async => true;

  @override
  Future<LocationPermissionState> requestPermission() async =>
      LocationPermissionState.granted;
}

final class _DriverTestPublisher implements TrackingLocationPublisher {
  const _DriverTestPublisher();

  @override
  Future<PublishedTrackingLocation> publish({
    required double latitude,
    required double longitude,
  }) async => PublishedTrackingLocation(
    deliveryId: _delivery().id,
    latitude: latitude,
    longitude: longitude,
    recordedAt: DateTime.utc(2026, 9, 30, 10),
  );
}
