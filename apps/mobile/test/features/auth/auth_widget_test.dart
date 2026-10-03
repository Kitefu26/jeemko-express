import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/app/app.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/core/storage/secure_token_storage.dart';
import 'package:jeemko_express/core/storage/token_storage.dart';
import 'package:jeemko_express/features/deliveries/data/deliveries_api.dart';
import 'package:jeemko_express/features/driver/data/driver_api.dart';
import 'package:jeemko_express/features/notifications/data/notifications_api.dart';

import '../../helpers/queue_http_adapter.dart';

void main() {
  Future<InMemoryTokenStorage> pumpWithApi(
    WidgetTester tester,
    RequestHandler handler,
  ) async {
    final dio = ApiClient.create(baseUrl: 'http://test');
    dio.httpClientAdapter = QueueHttpAdapter(handler);
    final storage = InMemoryTokenStorage();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          dioProvider.overrideWithValue(dio),
          tokenStorageProvider.overrideWithValue(storage),
          deliveriesProvider.overrideWith((_) async => const []),
          driverDeliveriesProvider.overrideWith((_) async => const []),
          unreadNotificationsCountProvider.overrideWith((_) async => 0),
        ],
        child: const JeemkoApp(),
      ),
    );
    await tester.pumpAndSettle();
    return storage;
  }

  testWidgets('Welcome opens the OTP phone flow without password fields', (
    tester,
  ) async {
    await pumpWithApi(tester, (_) async => jsonResponse({}, 500));
    expect(find.text('Continuer avec mon numéro'), findsOneWidget);

    await tester.tap(find.text('Continuer avec mon numéro'));
    await tester.pumpAndSettle();

    expect(find.text('Téléphone'), findsOneWidget);
    expect(find.textContaining('Mot de passe'), findsNothing);
    expect(find.text('Continuer'), findsOneWidget);
  });

  testWidgets('existing CLIENT completes OTP and opens Client Home', (
    tester,
  ) async {
    var call = 0;
    final storage = await pumpWithApi(tester, (options) async {
      call += 1;
      if (call == 1) return _requestResponse();
      expect(options.path, '/auth/otp/verify');
      return jsonResponse({'needsProfile': false, ..._session('CLIENT')}, 201);
    });

    await _openOtp(tester);
    await _enterCodeAndVerify(tester);

    expect(find.text('Accueil'), findsWidgets);
    expect(find.text('Livraisons'), findsOneWidget);
    expect(await storage.readAccessToken(), 'access');
    expect(await storage.readRefreshToken(), 'refresh');
  });

  testWidgets('OTP field accepts exactly six digits', (tester) async {
    await pumpWithApi(tester, (_) async => _requestResponse());
    await _openOtp(tester);
    await tester.enterText(find.byType(TextFormField), '123');
    await tester.tap(find.widgetWithText(FilledButton, 'Vérifier'));
    await tester.pump();
    expect(find.text('Saisissez les 6 chiffres du code.'), findsOneWidget);
  });

  testWidgets('existing DRIVER completes OTP and opens Driver Courses', (
    tester,
  ) async {
    var call = 0;
    await pumpWithApi(tester, (_) async {
      call += 1;
      return call == 1
          ? _requestResponse()
          : jsonResponse({'needsProfile': false, ..._session('DRIVER')}, 201);
    });

    await _openOtp(tester);
    await _enterCodeAndVerify(tester);

    expect(find.text('Courses'), findsWidgets);
    expect(find.text('Course active'), findsOneWidget);
  });

  testWidgets('new phone completes profile as CLIENT without password', (
    tester,
  ) async {
    var call = 0;
    await pumpWithApi(tester, (options) async {
      call += 1;
      if (call == 1) return _requestResponse();
      if (call == 2) {
        return jsonResponse({
          'needsProfile': true,
          'registrationToken': 'temporary-registration-token',
        }, 201);
      }
      expect(options.path, '/auth/otp/complete-registration');
      expect((options.data as Map).containsKey('phone'), isFalse);
      expect((options.data as Map).containsKey('password'), isFalse);
      return jsonResponse(_session('CLIENT'), 201);
    });

    await _openOtp(tester);
    await _enterCodeAndVerify(tester);
    expect(find.text('Finalisez votre compte'), findsOneWidget);
    expect(find.textContaining('Mot de passe'), findsNothing);

    await tester.tap(find.widgetWithText(FilledButton, 'Continuer'));
    await tester.pump();
    expect(find.text('Champ obligatoire.'), findsNWidgets(2));

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'Awa');
    await tester.enterText(fields.at(1), 'Diallo');
    await tester.tap(find.widgetWithText(FilledButton, 'Continuer'));
    await tester.pumpAndSettle();

    expect(find.text('Accueil'), findsWidgets);
  });

  testWidgets('invalid code and inactive account show safe OTP errors', (
    tester,
  ) async {
    for (final response in [
      jsonResponse({'message': 'Code invalide ou expiré'}, 401),
      jsonResponse({'message': 'Compte suspendu'}, 403),
    ]) {
      var call = 0;
      await pumpWithApi(tester, (_) async {
        call += 1;
        return call == 1 ? _requestResponse() : response;
      });
      await _openOtp(tester);
      await _enterCodeAndVerify(tester);
      expect(
        find.text(
          response.statusCode == 401
              ? 'Ce code est invalide ou a expiré.'
              : 'Ce compte ne peut pas se connecter.',
        ),
        findsOneWidget,
      );
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    }
  });

  testWidgets(
    'request loading and 429 are handled without account disclosure',
    (tester) async {
      final gate = Completer<void>();
      await pumpWithApi(tester, (_) async {
        await gate.future;
        return _requestResponse();
      });
      await tester.tap(find.text('Continuer avec mon numéro'));
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextFormField), '+221770000000');
      await tester.tap(find.widgetWithText(FilledButton, 'Continuer'));
      await tester.pump();
      expect(find.text('Envoi…'), findsOneWidget);
      gate.complete();
      await tester.pumpAndSettle();

      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();

      await pumpWithApi(
        tester,
        (_) async => jsonResponse({'message': 'Rate limit'}, 429),
      );
      await tester.tap(find.text('Continuer avec mon numéro'));
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextFormField), '+221770000000');
      await tester.tap(find.widgetWithText(FilledButton, 'Continuer'));
      await tester.pumpAndSettle();
      expect(
        find.text('Trop de demandes. Patientez avant de réessayer.'),
        findsOneWidget,
      );
    },
  );

  testWidgets('resend waits for countdown and modifying phone resets flow', (
    tester,
  ) async {
    var requestCount = 0;
    await pumpWithApi(tester, (options) async {
      expect(options.path, '/auth/otp/request');
      requestCount += 1;
      return _requestResponse(resendAfterSeconds: 1);
    });

    await _openOtp(tester);
    expect(find.text('Renvoyer le code dans 00:01'), findsOneWidget);
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('Renvoyer le code'), findsOneWidget);
    await tester.tap(find.widgetWithText(TextButton, 'Renvoyer le code'));
    await tester.pumpAndSettle();
    expect(requestCount, 2);

    await tester.tap(find.text('Modifier le numéro'));
    await tester.pumpAndSettle();
    expect(find.text('Votre numéro suffit.'), findsOneWidget);
  });

  testWidgets('unexpected ADMIN OTP session keeps mobile protection', (
    tester,
  ) async {
    var call = 0;
    await pumpWithApi(tester, (_) async {
      call += 1;
      return call == 1
          ? _requestResponse()
          : jsonResponse({'needsProfile': false, ..._session('ADMIN')}, 201);
    });
    await _openOtp(tester);
    await _enterCodeAndVerify(tester);
    expect(find.text('Compte administrateur'), findsOneWidget);
  });
}

Future<void> _openOtp(WidgetTester tester) async {
  await tester.tap(find.text('Continuer avec mon numéro'));
  await tester.pumpAndSettle();
  await tester.enterText(find.byType(TextFormField), '+221770000000');
  await tester.tap(find.widgetWithText(FilledButton, 'Continuer'));
  await tester.pumpAndSettle();
  expect(find.text('Entrez votre code'), findsOneWidget);
}

Future<void> _enterCodeAndVerify(WidgetTester tester) async {
  await tester.enterText(find.byType(TextFormField), '123456');
  await tester.tap(find.widgetWithText(FilledButton, 'Vérifier'));
  await tester.pumpAndSettle();
}

ResponseBody _requestResponse({int resendAfterSeconds = 60}) => jsonResponse({
  'message': 'Code envoyé.',
  'expiresInSeconds': 300,
  'resendAfterSeconds': resendAfterSeconds,
}, 201);

Map<String, Object?> _session(String role) => {
  'user': {
    'id': '30000000-0000-4000-8000-000000000001',
    'firstName': 'Awa',
    'lastName': 'Diallo',
    'phone': '+221770000000',
    'email': null,
    'role': role,
    'status': 'ACTIVE',
    'createdAt': '2026-09-23T00:00:00.000Z',
  },
  'accessToken': 'access',
  'refreshToken': 'refresh',
};
