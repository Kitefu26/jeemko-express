import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/app/theme/app_theme.dart';
import 'package:jeemko_express/core/errors/api_exception.dart';
import 'package:jeemko_express/features/deliveries/domain/delivery.dart';
import 'package:jeemko_express/features/tracking/data/delivery_tracking_api.dart';
import 'package:jeemko_express/features/tracking/domain/delivery_tracking.dart';
import 'package:jeemko_express/features/tracking/presentation/client_tracking_screen.dart';

void main() {
  testWidgets('tracking screen exposes its loading state', (tester) async {
    final completer = Completer<DeliveryTracking>();
    await _pump(tester, _FakeTrackingReader([() => completer.future]));

    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('tracking screen handles a missing position without a map', (
    tester,
  ) async {
    await _pump(tester, _FakeTrackingReader([() async => _tracking()]));
    await tester.pumpAndSettle();

    expect(
      find.text('Position du livreur pas encore disponible.'),
      findsOneWidget,
    );
    expect(find.byType(FlutterMap), findsNothing);
    expect(find.text('Actualiser'), findsOneWidget);
  });

  testWidgets('tracking screen displays the latest position on a map', (
    tester,
  ) async {
    await _pump(
      tester,
      _FakeTrackingReader([() async => _tracking(location: _positionA)]),
    );
    await tester.pumpAndSettle();

    expect(find.byType(FlutterMap), findsOneWidget);
    expect(find.byKey(const ValueKey('client-tracking-map')), findsOneWidget);
    expect(
      find.byKey(const ValueKey('driver-marker-14.7167--17.4677')),
      findsOneWidget,
    );
    expect(find.text('OpenStreetMap contributors'), findsOneWidget);
    expect(find.text('Dernière position connue'), findsOneWidget);
    expect(find.textContaining('12 min'), findsNothing);
  });

  testWidgets('manual refresh replaces position A with position B', (
    tester,
  ) async {
    final reader = _FakeTrackingReader([
      () async => _tracking(location: _positionA),
      () async => _tracking(location: _positionB),
    ]);
    await _pump(tester, reader);
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('driver-marker-14.7167--17.4677')),
      findsOneWidget,
    );

    await tester.drag(find.byType(ListView), const Offset(0, -350));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('client-tracking-refresh')));
    await tester.pumpAndSettle();

    expect(reader.calls, 2);
    expect(
      find.byKey(const ValueKey('driver-marker-14.7172--17.4682')),
      findsOneWidget,
    );
  });

  testWidgets('409 exposes a non-trackable state without an auth error', (
    tester,
  ) async {
    await _pump(
      tester,
      _FakeTrackingReader([
        () async => throw const ConflictException('not trackable'),
      ]),
    );
    await tester.pumpAndSettle();

    expect(
      find.text('Le suivi de cette livraison n’est plus actif.'),
      findsOneWidget,
    );
    expect(find.text('Retour au détail'), findsOneWidget);
  });

  testWidgets('404 does not expose another customer delivery', (tester) async {
    await _pump(
      tester,
      _FakeTrackingReader([
        () async => throw const NotFoundException('not found'),
      ]),
    );
    await tester.pumpAndSettle();

    expect(find.text('Livraison introuvable.'), findsOneWidget);
  });

  testWidgets('tracking performs no automatic request or polling', (
    tester,
  ) async {
    final reader = _FakeTrackingReader([
      () async => _tracking(location: _positionA),
    ]);
    await _pump(tester, reader);
    await tester.pumpAndSettle();
    await tester.pump(const Duration(minutes: 2));

    expect(reader.calls, 1);
  });
}

const _deliveryId = '40000000-0000-4000-8000-000000000001';
final _positionA = DeliveryTrackingLocation(
  latitude: 14.7167,
  longitude: -17.4677,
  recordedAt: DateTime.utc(2026, 9, 30, 10),
);
final _positionB = DeliveryTrackingLocation(
  latitude: 14.7172,
  longitude: -17.4682,
  recordedAt: DateTime.utc(2026, 9, 30, 10, 5),
);

DeliveryTracking _tracking({DeliveryTrackingLocation? location}) =>
    DeliveryTracking(
      deliveryId: _deliveryId,
      trackingNumber: 'JEX-20260930-ABCDEF123456',
      status: DeliveryStatus.accepted,
      location: location,
    );

Future<void> _pump(WidgetTester tester, DeliveryTrackingReader reader) async {
  tester.view.physicalSize = const Size(800, 1000);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [deliveryTrackingReaderProvider.overrideWithValue(reader)],
      child: MaterialApp(
        theme: AppTheme.light,
        home: const Scaffold(
          body: ClientTrackingScreen(deliveryId: _deliveryId),
        ),
      ),
    ),
  );
}

final class _FakeTrackingReader implements DeliveryTrackingReader {
  _FakeTrackingReader(this.responses);

  final List<Future<DeliveryTracking> Function()> responses;
  int calls = 0;

  @override
  Future<DeliveryTracking> getDeliveryTracking(String deliveryId) {
    expect(deliveryId, _deliveryId);
    return responses[calls++]();
  }
}
