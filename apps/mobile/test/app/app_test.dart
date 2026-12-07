import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jeemko_express/app/app.dart';
import 'package:jeemko_express/app/router/app_router.dart';
import 'package:jeemko_express/app/theme/app_colors.dart';
import 'package:jeemko_express/core/constants/app_routes.dart';
import 'package:jeemko_express/core/storage/secure_token_storage.dart';
import 'package:jeemko_express/core/storage/token_storage.dart';
import 'package:jeemko_express/features/auth/domain/auth_state.dart';
import 'package:jeemko_express/features/auth/presentation/controllers/otp_flow_controller.dart';
import 'package:jeemko_express/features/driver/data/driver_api.dart';

void main() {
  Future<GoRouter> pumpApp(
    WidgetTester tester, {
    String initialLocation = AppRoutes.welcome,
  }) async {
    final router = createAppRouter(initialLocation: initialLocation);
    addTearDown(router.dispose);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          tokenStorageProvider.overrideWithValue(InMemoryTokenStorage()),
          driverDeliveriesProvider.overrideWith((_) async => []),
        ],
        child: JeemkoApp(router: router),
      ),
    );
    await tester.pumpAndSettle();
    return router;
  }

  testWidgets('app démarre et affiche Welcome', (tester) async {
    await pumpApp(tester);

    expect(find.text('Vos livraisons,'), findsOneWidget);
    expect(find.text('en toute confiance.'), findsOneWidget);
    expect(find.text('Rapide  •  Fiable  •  Partout à Dakar'), findsOneWidget);
  });

  testWidgets('Welcome navigue vers la saisie téléphone OTP', (tester) async {
    await pumpApp(tester);

    await tester.tap(find.text('Continuer avec mon numéro'));
    await tester.pumpAndSettle();

    expect(find.text('Votre numéro suffit.'), findsOneWidget);
    expect(find.text('Téléphone'), findsOneWidget);
    expect(find.textContaining('Mot de passe'), findsNothing);
  });

  testWidgets('le thème applique les couleurs principales', (tester) async {
    await pumpApp(tester);

    final context = tester.element(find.text('Vos livraisons,'));
    final theme = Theme.of(context);
    expect(theme.colorScheme.primary, AppColors.primary);
    expect(theme.scaffoldBackgroundColor, AppColors.background);
  });

  testWidgets('les routes OTP exigent leur état temporaire en mémoire', (
    tester,
  ) async {
    final router = createAppRouter(
      initialLocation: AppRoutes.authCompleteProfile,
      readAuthState: () => const AuthState.unauthenticated(),
      readOtpFlowState: () => const OtpFlowState(),
    );
    addTearDown(router.dispose);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          tokenStorageProvider.overrideWithValue(InMemoryTokenStorage()),
        ],
        child: JeemkoApp(router: router),
      ),
    );
    await tester.pumpAndSettle();
    expect(router.state.uri.path, AppRoutes.authPhone);
  });

  testWidgets('le shell Client possède quatre destinations', (tester) async {
    await pumpApp(tester, initialLocation: AppRoutes.clientHome);

    expect(find.byType(NavigationDestination), findsNWidgets(4));
    expect(find.text('Accueil'), findsWidgets);
    expect(find.text('Livraisons'), findsOneWidget);
    expect(find.text('Notifications'), findsOneWidget);
    expect(find.text('Profil'), findsOneWidget);
  });

  testWidgets('le shell Driver possède quatre destinations', (tester) async {
    await pumpApp(tester, initialLocation: AppRoutes.driverCourses);

    expect(find.byType(NavigationDestination), findsNWidgets(4));
    expect(find.text('Courses'), findsWidgets);
    expect(find.text('Course active'), findsOneWidget);
    expect(find.text('Notifications'), findsOneWidget);
    expect(find.text('Profil'), findsOneWidget);
  });

  testWidgets('les routes dev ouvrent les shells sans session', (tester) async {
    final router = await pumpApp(tester, initialLocation: AppRoutes.devDriver);

    expect(router.state.uri.path, AppRoutes.driverCourses);
    expect(find.byType(NavigationDestination), findsNWidgets(4));
  });

  testWidgets('Welcome donne accès aux espaces de test sans OTP', (
    tester,
  ) async {
    final router = await pumpApp(tester);

    await tester.tap(find.text('Tester l’espace Client (sans OTP)'));
    await tester.pumpAndSettle();
    expect(find.text('Livraisons'), findsOneWidget);

    router.go(AppRoutes.welcome);
    await tester.pumpAndSettle();
    final driverShortcut = find.text('Tester l’espace Livreur (sans OTP)');
    await tester.ensureVisible(driverShortcut);
    await tester.tap(driverShortcut);
    await tester.pumpAndSettle();
    expect(find.text('Course active'), findsOneWidget);
  });

  testWidgets('écran OTP permet de rejoindre les espaces de test en debug', (
    tester,
  ) async {
    final router = await pumpApp(tester, initialLocation: AppRoutes.authOtp);

    final clientShortcut = find.text('Ignorer l’OTP — tester Client');
    await tester.ensureVisible(clientShortcut);
    await tester.tap(clientShortcut);
    await tester.pumpAndSettle();
    expect(find.text('Livraisons'), findsOneWidget);

    router.go(AppRoutes.authOtp);
    await tester.pumpAndSettle();
    final driverShortcut = find.text('Ignorer l’OTP — tester Livreur');
    await tester.ensureVisible(driverShortcut);
    await tester.tap(driverShortcut);
    await tester.pumpAndSettle();
    expect(find.text('Course active'), findsOneWidget);
  });

  testWidgets('les écrans structurants se rendent à 390 × 844', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    for (final route in [
      AppRoutes.welcome,
      AppRoutes.authPhone,
      AppRoutes.authOtp,
      AppRoutes.authCompleteProfile,
      AppRoutes.clientHome,
      AppRoutes.driverCourses,
    ]) {
      final router = createAppRouter(initialLocation: route);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            tokenStorageProvider.overrideWithValue(InMemoryTokenStorage()),
            driverDeliveriesProvider.overrideWith((_) async => []),
          ],
          child: JeemkoApp(router: router),
        ),
      );
      await tester.pumpAndSettle();
      expect(
        tester.takeException(),
        isNull,
        reason: 'Échec de rendu sur $route',
      );
      router.dispose();
    }
  });
}
