import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/app/theme/app_theme.dart';
import 'package:jeemko_express/features/driver/location/data/location_service.dart';
import 'package:jeemko_express/features/driver/location/domain/driver_location.dart';
import 'package:jeemko_express/features/driver/location/presentation/driver_location_card.dart';

void main() {
  testWidgets('shows disabled GPS and opens location settings', (tester) async {
    final platform = FakeLocationPlatform(serviceEnabled: false);
    await _pump(tester, platform);

    expect(find.text('GPS désactivé'), findsOneWidget);
    await tester.tap(find.text('Ouvrir les réglages GPS'));
    await tester.pumpAndSettle();
    expect(platform.locationSettingsCalls, 1);
  });

  testWidgets('requests permission and reports granted access', (tester) async {
    final platform = FakeLocationPlatform();
    await _pump(tester, platform);

    expect(find.text('Permission requise'), findsOneWidget);
    await tester.tap(find.text('Autoriser la localisation'));
    await tester.pumpAndSettle();
    expect(find.text('Autorisée'), findsOneWidget);
  });

  testWidgets('shows denied and permanently denied states', (tester) async {
    final denied = FakeLocationPlatform(
      requestedPermission: LocationPermissionState.denied,
    );
    await _pump(tester, denied);
    await tester.tap(find.text('Autoriser la localisation'));
    await tester.pumpAndSettle();
    expect(find.text('Permission refusée'), findsOneWidget);

    final forever = FakeLocationPlatform(
      permission: LocationPermissionState.deniedForever,
    );
    await _pump(tester, forever);
    expect(find.text('Permission refusée définitivement'), findsOneWidget);
    await tester.tap(find.text('Ouvrir les réglages'));
    await tester.pumpAndSettle();
    expect(forever.appSettingsCalls, 1);
  });

  testWidgets('verifies a position locally without a tracking request', (
    tester,
  ) async {
    final platform = FakeLocationPlatform(
      permission: LocationPermissionState.granted,
    );
    await _pump(tester, platform);

    await tester.tap(find.text('Vérifier le GPS'));
    await tester.pumpAndSettle();

    expect(find.text('Position GPS disponible.'), findsOneWidget);
    expect(platform.positionCalls, 1);
  });

  testWidgets('shows a recoverable position error', (tester) async {
    final platform = FakeLocationPlatform(
      permission: LocationPermissionState.granted,
      positionError: Exception('sensor'),
    );
    await _pump(tester, platform);

    await tester.tap(find.text('Vérifier le GPS'));
    await tester.pumpAndSettle();

    expect(
      find.text('Impossible de récupérer la position. Réessayez.'),
      findsOneWidget,
    );
  });
}

Future<void> _pump(WidgetTester tester, FakeLocationPlatform platform) async {
  await tester.pumpWidget(
    ProviderScope(
      key: UniqueKey(),
      overrides: [locationPlatformProvider.overrideWithValue(platform)],
      child: MaterialApp(
        theme: AppTheme.light,
        home: const Scaffold(
          body: Padding(
            padding: EdgeInsets.all(20),
            child: DriverLocationCard(),
          ),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

final class FakeLocationPlatform implements LocationPlatformGateway {
  FakeLocationPlatform({
    this.serviceEnabled = true,
    this.permission = LocationPermissionState.notDetermined,
    this.requestedPermission = LocationPermissionState.granted,
    this.positionError,
  });

  bool serviceEnabled;
  LocationPermissionState permission;
  LocationPermissionState requestedPermission;
  Object? positionError;
  int positionCalls = 0;
  int appSettingsCalls = 0;
  int locationSettingsCalls = 0;

  @override
  Future<LocationPermissionState> checkPermission() async => permission;

  @override
  Future<DriverCoordinates> getCurrentPosition() async {
    positionCalls++;
    if (positionError case final error?) throw error;
    return const DriverCoordinates(latitude: 14.7167, longitude: -17.4677);
  }

  @override
  Future<bool> isServiceEnabled() async => serviceEnabled;

  @override
  Future<bool> openAppSettings() async {
    appSettingsCalls++;
    return true;
  }

  @override
  Future<bool> openLocationSettings() async {
    locationSettingsCalls++;
    return true;
  }

  @override
  Future<LocationPermissionState> requestPermission() async {
    permission = requestedPermission;
    return requestedPermission;
  }
}
