import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/app/app.dart';
import 'package:jeemko_express/app/router/app_router.dart';
import 'package:jeemko_express/core/constants/app_routes.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/core/storage/secure_token_storage.dart';
import 'package:jeemko_express/core/storage/token_storage.dart';
import 'package:jeemko_express/features/auth/domain/app_user.dart';
import 'package:jeemko_express/features/auth/domain/auth_state.dart';
import 'package:jeemko_express/features/deliveries/data/deliveries_api.dart';
import 'package:jeemko_express/features/driver/data/driver_api.dart';
import 'package:jeemko_express/features/notifications/data/notifications_api.dart';

import '../../helpers/queue_http_adapter.dart';

void main() {
  Future<void> pumpWithApi(WidgetTester tester, RequestHandler handler) async {
    final dio = ApiClient.create(baseUrl: 'http://test');
    dio.httpClientAdapter = QueueHttpAdapter(handler);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          dioProvider.overrideWithValue(dio),
          tokenStorageProvider.overrideWithValue(InMemoryTokenStorage()),
          unreadNotificationsCountProvider.overrideWith((_) async => 0),
        ],
        child: const JeemkoApp(),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('login validates empty fields', (tester) async {
    await pumpWithApi(tester, (_) async => jsonResponse({}, 500));
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Se connecter'));
    await tester.pump();

    expect(find.text('Le téléphone est obligatoire.'), findsOneWidget);
    expect(find.text('Le mot de passe est obligatoire.'), findsOneWidget);
  });

  testWidgets('successful CLIENT login opens the Client shell', (tester) async {
    await pumpWithApi(tester, (options) async {
      expect(options.path, '/auth/login');
      return jsonResponse(_session('CLIENT'), 201);
    });
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();
    await _fillLogin(tester);
    await tester.tap(find.widgetWithText(FilledButton, 'Se connecter'));
    await tester.pumpAndSettle();

    expect(find.text('Accueil'), findsWidgets);
    expect(find.text('Livraisons'), findsOneWidget);
  });

  testWidgets('successful DRIVER login opens the Driver shell', (tester) async {
    await pumpWithApi(
      tester,
      (_) async => jsonResponse(_session('DRIVER'), 201),
    );
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();
    await _fillLogin(tester);
    await tester.tap(find.widgetWithText(FilledButton, 'Se connecter'));
    await tester.pumpAndSettle();

    expect(find.text('Courses'), findsWidgets);
    expect(find.text('Course active'), findsOneWidget);
  });

  testWidgets('invalid credentials show a safe error', (tester) async {
    await pumpWithApi(
      tester,
      (_) async => jsonResponse({'message': 'Identifiants incorrects'}, 401),
    );
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();
    await _fillLogin(tester);
    await tester.tap(find.widgetWithText(FilledButton, 'Se connecter'));
    await tester.pumpAndSettle();

    expect(find.text('Téléphone ou mot de passe incorrect.'), findsOneWidget);
  });

  testWidgets('register validates password confirmation', (tester) async {
    await pumpWithApi(tester, (_) async => jsonResponse(_user('CLIENT'), 201));
    await tester.tap(find.text('Créer un compte'));
    await tester.pumpAndSettle();
    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'Awa');
    await tester.enterText(fields.at(1), 'Diallo');
    await tester.enterText(fields.at(2), '+221770000000');
    await tester.enterText(fields.at(4), 'password');
    await tester.enterText(fields.at(5), 'different');
    await tester.tap(find.text('Créer mon compte'));
    await tester.pump();

    expect(
      find.text('Les mots de passe ne correspondent pas.'),
      findsOneWidget,
    );
  });

  testWidgets('register conflict is displayed', (tester) async {
    await pumpWithApi(
      tester,
      (_) async => jsonResponse({'message': 'Existe déjà'}, 409),
    );
    await tester.tap(find.text('Créer un compte'));
    await tester.pumpAndSettle();
    await _fillRegister(tester);
    await tester.tap(find.text('Créer mon compte'));
    await tester.pumpAndSettle();

    expect(
      find.text('Un compte utilise déjà ces informations.'),
      findsOneWidget,
    );
  });

  testWidgets('register success returns to Login without auto-login', (
    tester,
  ) async {
    await pumpWithApi(tester, (_) async => jsonResponse(_user('CLIENT'), 201));
    await tester.tap(find.text('Créer un compte'));
    await tester.pumpAndSettle();
    await _fillRegister(tester);
    await tester.tap(find.text('Créer mon compte'));
    await tester.pumpAndSettle();

    expect(find.text('Heureux de vous revoir.'), findsOneWidget);
  });

  testWidgets('role routing protects Client, Driver and Admin destinations', (
    tester,
  ) async {
    for (final entry in <(AuthState, String, String)>[
      (
        AuthState.authenticated(_appUser(UserRole.client)),
        AppRoutes.driverCourses,
        'Accueil',
      ),
      (
        AuthState.authenticated(_appUser(UserRole.driver)),
        AppRoutes.clientHome,
        'Courses',
      ),
      (
        AuthState.authenticated(_appUser(UserRole.admin)),
        AppRoutes.clientHome,
        'Compte administrateur',
      ),
      (
        const AuthState.unauthenticated(),
        AppRoutes.clientHome,
        'Vos livraisons,',
      ),
    ]) {
      final router = createAppRouter(
        initialLocation: entry.$2,
        readAuthState: () => entry.$1,
      );
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            deliveriesProvider.overrideWith((ref) async => const []),
            driverDeliveriesProvider.overrideWith((ref) async => const []),
          ],
          child: JeemkoApp(router: router),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text(entry.$3), findsWidgets);
      router.dispose();
    }
  });
}

Future<void> _fillLogin(WidgetTester tester) async {
  final fields = find.byType(TextFormField);
  await tester.enterText(fields.at(0), '+221770000000');
  await tester.enterText(fields.at(1), 'password');
}

Future<void> _fillRegister(WidgetTester tester) async {
  final fields = find.byType(TextFormField);
  await tester.enterText(fields.at(0), 'Awa');
  await tester.enterText(fields.at(1), 'Diallo');
  await tester.enterText(fields.at(2), '+221770000000');
  await tester.enterText(fields.at(4), 'password');
  await tester.enterText(fields.at(5), 'password');
}

Map<String, Object?> _session(String role) => {
  'user': _user(role),
  'accessToken': 'access',
  'refreshToken': 'refresh',
};

Map<String, Object?> _user(String role) => {
  'id': '30000000-0000-4000-8000-000000000001',
  'firstName': 'Awa',
  'lastName': 'Diallo',
  'phone': '+221770000000',
  'email': null,
  'role': role,
  'status': 'ACTIVE',
  'createdAt': '2026-09-23T00:00:00.000Z',
};

AppUser _appUser(UserRole role) => AppUser(
  id: 'id',
  firstName: 'Awa',
  lastName: 'Diallo',
  phone: '+221770000000',
  role: role,
  status: UserStatus.active,
  createdAt: DateTime.utc(2026),
);
