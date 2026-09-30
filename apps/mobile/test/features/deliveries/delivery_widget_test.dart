import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jeemko_express/app/theme/app_theme.dart';
import 'package:jeemko_express/core/constants/app_routes.dart';
import 'package:jeemko_express/core/errors/api_exception.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/deliveries/data/deliveries_api.dart';
import 'package:jeemko_express/features/deliveries/domain/delivery.dart';
import 'package:jeemko_express/features/deliveries/presentation/client_home_screen.dart';
import 'package:jeemko_express/features/deliveries/presentation/deliveries_list_screen.dart';
import 'package:jeemko_express/features/deliveries/presentation/delivery_detail_screen.dart';
import 'package:jeemko_express/features/deliveries/presentation/delivery_success_screen.dart';
import 'package:jeemko_express/features/deliveries/presentation/new_delivery_screen.dart';
import 'package:jeemko_express/features/locations/data/locations_api.dart';
import 'package:jeemko_express/features/locations/domain/locality.dart';
import 'package:jeemko_express/features/pricing/data/pricing_api.dart';

import '../../helpers/delivery_fixtures.dart';
import '../../helpers/queue_http_adapter.dart';

void main() {
  testWidgets('Client Home exposes loading, empty and recent states', (
    tester,
  ) async {
    final pending = Completer<List<Delivery>>();
    await _pumpHome(tester, () => pending.future);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    pending.complete([]);
    await tester.pumpAndSettle();
    expect(find.text('Aucune livraison pour le moment.'), findsOneWidget);

    await _pumpHome(tester, () async => [_delivery]);
    await tester.pumpAndSettle();
    expect(find.text('JEX-20260923-ABCDEF123456'), findsOneWidget);
    expect(find.text('2 000 FCFA'), findsOneWidget);
  });

  testWidgets('Client Home CTA navigates to new delivery', (tester) async {
    await _pumpHome(tester, () async => []);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Nouvelle livraison'));
    await tester.pumpAndSettle();
    expect(find.text('NEW DELIVERY'), findsOneWidget);
  });

  testWidgets('delivery list supports empty, success and error with retry', (
    tester,
  ) async {
    await _pumpList(tester, () async => []);
    await tester.pumpAndSettle();
    expect(find.text('Aucune livraison pour le moment.'), findsOneWidget);

    await _pumpList(tester, () async => [_delivery]);
    await tester.pumpAndSettle();
    expect(find.text('Route des Almadies'), findsOneWidget);

    await _pumpList(tester, () async => throw Exception('offline'));
    await tester.pumpAndSettle();
    expect(find.text('Impossible de charger vos livraisons.'), findsOneWidget);
    expect(find.text('Réessayer'), findsOneWidget);
  });

  testWidgets('delivery detail renders real route, tracking and server price', (
    tester,
  ) async {
    await _pumpDetail(tester, (_) async => _delivery);
    await tester.pumpAndSettle();
    expect(find.text('JEX-20260923-ABCDEF123456'), findsOneWidget);
    expect(find.text('En attente'), findsWidgets);
    expect(find.text('Liberté 6'), findsOneWidget);
    expect(find.text('Almadies'), findsOneWidget);
    expect(find.text('Historique'), findsNothing);
    await tester.scrollUntilVisible(
      find.text('Awa Ndiaye'),
      300,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Awa Ndiaye'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('2 000 FCFA'),
      300,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    expect(find.text('2 000 FCFA'), findsOneWidget);
  });

  for (final entry in const {
    'PENDING': 'pending',
    'ASSIGNED': 'assigned',
    'PICKED_UP': 'pickedUp',
    'IN_TRANSIT': 'inTransit',
    'DELIVERED': 'delivered',
    'CANCELLED': 'cancelled',
    'FAILED': 'failed',
  }.entries) {
    testWidgets('delivery detail marks ${entry.key} as current', (
      tester,
    ) async {
      final delivery = Delivery.fromJson(deliveryJson(status: entry.key));
      await _pumpDetail(tester, (_) async => delivery);
      await tester.pumpAndSettle();
      expect(
        find.byKey(ValueKey('progress-${entry.value}-current')),
        findsOneWidget,
      );
      expect(find.text('Actuelle'), findsOneWidget);
      if (entry.key == 'CANCELLED' || entry.key == 'FAILED') {
        expect(find.text('Livrée'), findsNothing);
      }
    });
  }

  testWidgets('delivery detail only displays timestamps supplied by backend', (
    tester,
  ) async {
    final delivery = Delivery.fromJson(
      deliveryJson(
        status: 'DELIVERED',
        driverId: '50000000-0000-4000-8000-000000000001',
        assignedAt: '2026-09-23T08:00:00.000Z',
        pickedUpAt: '2026-09-23T08:30:00.000Z',
        deliveredAt: '2026-09-23T09:00:00.000Z',
      ),
    );
    await _pumpDetail(tester, (_) async => delivery);
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, -2000));
    await tester.pumpAndSettle();
    expect(find.text('Assignée le'), findsOneWidget);
    expect(find.text('Récupérée le'), findsOneWidget);
    expect(find.text('Livrée le'), findsOneWidget);
    expect(find.text('Annulée le'), findsNothing);
    expect(find.text('Acceptée le'), findsNothing);
    expect(find.text('En transit le'), findsNothing);
    expect(find.text('Un livreur a été assigné.'), findsOneWidget);
  });

  testWidgets('delivery detail copies the server tracking number', (
    tester,
  ) async {
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async => null,
    );
    addTearDown(
      () => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        SystemChannels.platform,
        null,
      ),
    );
    await _pumpDetail(tester, (_) async => _delivery);
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Copier le numéro de suivi'));
    await tester.pumpAndSettle();
    expect(find.text('Numéro de suivi copié'), findsOneWidget);
  });

  for (final status in const ['ACCEPTED', 'PICKED_UP', 'IN_TRANSIT']) {
    testWidgets('delivery detail shows tracking CTA for $status', (
      tester,
    ) async {
      final delivery = Delivery.fromJson(deliveryJson(status: status));
      await _pumpDetail(tester, (_) async => delivery);
      await tester.pumpAndSettle();

      expect(find.text('Suivre la livraison'), findsOneWidget);
    });
  }

  for (final status in const [
    'PENDING',
    'CONFIRMED',
    'ASSIGNED',
    'DELIVERED',
    'CANCELLED',
    'FAILED',
  ]) {
    testWidgets('delivery detail hides tracking CTA for $status', (
      tester,
    ) async {
      final delivery = Delivery.fromJson(deliveryJson(status: status));
      await _pumpDetail(tester, (_) async => delivery);
      await tester.pumpAndSettle();

      expect(find.text('Suivre la livraison'), findsNothing);
    });
  }

  testWidgets('pull-to-refresh reloads detail with its latest status', (
    tester,
  ) async {
    var calls = 0;
    await _pumpDetail(tester, (_) async {
      calls++;
      return Delivery.fromJson(
        deliveryJson(status: calls == 1 ? 'PENDING' : 'ASSIGNED'),
      );
    });
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('progress-pending-current')),
      findsOneWidget,
    );
    await tester.drag(find.byType(ListView), const Offset(0, 500));
    await tester.pump();
    await tester.pumpAndSettle();
    expect(calls, 2);
    expect(
      find.byKey(const ValueKey('progress-assigned-current')),
      findsOneWidget,
    );
  });

  testWidgets('delivery detail exposes error and retry states', (tester) async {
    var calls = 0;
    await _pumpDetail(tester, (_) async {
      calls++;
      if (calls == 1) {
        throw const NotFoundException('not found');
      }
      return _delivery;
    });
    await tester.pumpAndSettle();
    expect(find.text('Livraison introuvable.'), findsOneWidget);
    await tester.tap(find.text('Réessayer'));
    await tester.pumpAndSettle();
    expect(calls, 2);
    expect(find.text('JEX-20260923-ABCDEF123456'), findsOneWidget);
  });

  testWidgets('new delivery refuses an incomplete form', (tester) async {
    await _pumpNewDelivery(tester);
    await _selectRoute(tester);
    final summaryButton = find.widgetWithText(
      FilledButton,
      'Voir le récapitulatif',
    );
    await tester.drag(find.byType(ListView), const Offset(0, -2000));
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, -400));
    await tester.pumpAndSettle();
    await tester.tap(summaryButton);
    await tester.pump();
    expect(find.text('Ce champ est obligatoire.'), findsWidgets);
    expect(find.text('Vérifier et confirmer'), findsNothing);
  });

  testWidgets('new delivery shows quote, loading and server confirmation', (
    tester,
  ) async {
    final createResponse = Completer<ResponseBody>();
    await _pumpNewDelivery(tester, createResponse: createResponse);
    await _selectRoute(tester);
    expect(find.text('2 000 FCFA'), findsOneWidget);

    final fields = find.byType(TextFormField);
    for (final entry in <(int, String)>[
      (0, 'Liberté 6 Extension'),
      (1, '14.716677'),
      (2, '-17.467686'),
      (3, 'Route des Almadies'),
      (4, '14.744927'),
      (5, '-17.525482'),
      (6, 'Awa Ndiaye'),
      (7, '+221770000000'),
    ]) {
      await tester.enterText(fields.at(entry.$1), entry.$2);
    }
    final summaryButton = find.widgetWithText(
      FilledButton,
      'Voir le récapitulatif',
    );
    await tester.drag(find.byType(ListView), const Offset(0, -2000));
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, -400));
    await tester.pumpAndSettle();
    await tester.tap(summaryButton);
    await tester.pumpAndSettle();
    expect(find.text('Vérifier et confirmer'), findsOneWidget);
    expect(find.text('Tarif serveur'), findsOneWidget);

    await tester.tap(find.text('Confirmer la livraison'));
    await tester.pump();
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    createResponse.complete(jsonResponse(deliveryJson(), 201));
    await tester.pumpAndSettle();
    expect(find.text('Livraison créée !'), findsOneWidget);
    expect(find.text('JEX-20260923-ABCDEF123456'), findsOneWidget);
    expect(find.text('2 000 FCFA'), findsOneWidget);
    await tester.tap(find.text('Voir la livraison'));
    await tester.pumpAndSettle();
    expect(find.text('DETAIL'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.text('Livraison créée !'), findsOneWidget);
  });
}

final _delivery = Delivery.fromJson(deliveryJson());

Future<void> _pumpHome(
  WidgetTester tester,
  Future<List<Delivery>> Function() load,
) async {
  final router = GoRouter(
    routes: [
      GoRoute(path: '/', builder: (_, _) => const ClientHomeScreen()),
      GoRoute(
        path: AppRoutes.clientNewDelivery,
        builder: (_, _) => const Scaffold(body: Text('NEW DELIVERY')),
      ),
      GoRoute(
        path: '/client/deliveries/:id',
        builder: (_, _) =>
            Scaffold(appBar: AppBar(), body: const Text('DETAIL')),
      ),
      GoRoute(
        path: AppRoutes.clientDeliveries,
        builder: (_, _) => const Scaffold(body: Text('ALL')),
      ),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      key: UniqueKey(),
      overrides: [deliveriesProvider.overrideWith((ref) => load())],
      child: MaterialApp.router(theme: AppTheme.light, routerConfig: router),
    ),
  );
}

Future<void> _pumpList(
  WidgetTester tester,
  Future<List<Delivery>> Function() load,
) => tester.pumpWidget(
  ProviderScope(
    key: UniqueKey(),
    overrides: [deliveriesProvider.overrideWith((ref) => load())],
    child: _material(const DeliveriesListScreen()),
  ),
);

Future<void> _pumpNewDelivery(
  WidgetTester tester, {
  Completer<ResponseBody>? createResponse,
}) async {
  final dio = ApiClient.create(baseUrl: 'http://test');
  dio.httpClientAdapter = QueueHttpAdapter((options) async {
    if (options.path == '/pricing/quote') {
      return jsonResponse(quoteJson(), 200);
    }
    if (options.path == '/deliveries') {
      return createResponse?.future ?? jsonResponse(deliveryJson(), 201);
    }
    throw StateError('Unexpected ${options.path}');
  });
  final localities = <Locality>[
    Locality.fromJson(
      localityJson(
        id: '20000000-0000-4000-8000-000000000002',
        name: 'Liberté 6',
        zoneName: 'Zone B',
      ),
    ),
    Locality.fromJson(localityJson()),
  ];
  final router = GoRouter(
    routes: [
      GoRoute(
        path: '/',
        builder: (_, _) => const Scaffold(body: NewDeliveryScreen()),
      ),
      GoRoute(
        path: AppRoutes.clientDeliverySuccess,
        builder: (_, state) => Scaffold(
          body: DeliverySuccessScreen(
            data: state.extra! as DeliverySuccessData,
          ),
        ),
      ),
      GoRoute(
        path: '/client/deliveries/:id',
        builder: (_, _) =>
            Scaffold(appBar: AppBar(), body: const Text('DETAIL')),
      ),
      GoRoute(
        path: AppRoutes.clientHome,
        builder: (_, _) => const Scaffold(body: Text('HOME')),
      ),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        localitiesProvider.overrideWith((ref) async => localities),
        pricingApiProvider.overrideWithValue(PricingApi(dio)),
        deliveriesApiProvider.overrideWithValue(DeliveriesApi(dio)),
      ],
      child: MaterialApp.router(theme: AppTheme.light, routerConfig: router),
    ),
  );
  await tester.pumpAndSettle();
}

Future<void> _pumpDetail(
  WidgetTester tester,
  Future<Delivery> Function(Ref ref) load,
) async {
  final localities = <Locality>[
    Locality.fromJson(
      localityJson(
        id: '20000000-0000-4000-8000-000000000002',
        name: 'Liberté 6',
        zoneName: 'Zone B',
      ),
    ),
    Locality.fromJson(localityJson()),
  ];
  await tester.pumpWidget(
    ProviderScope(
      key: UniqueKey(),
      retry: (_, _) => null,
      overrides: [
        deliveryDetailProvider(_delivery.id).overrideWith(load),
        localitiesProvider.overrideWith((ref) async => localities),
      ],
      child: _material(DeliveryDetailScreen(deliveryId: _delivery.id)),
    ),
  );
}

Future<void> _selectRoute(WidgetTester tester) async {
  final selects = find.byType(DropdownButtonFormField<Locality>);
  await tester.ensureVisible(selects.first);
  await tester.tap(selects.first);
  await tester.pumpAndSettle();
  await tester.tap(find.text('Liberté 6 · Zone B').last);
  await tester.pumpAndSettle();
  await tester.ensureVisible(selects.last);
  await tester.tap(selects.last);
  await tester.pumpAndSettle();
  await tester.tap(find.text('Almadies · Zone A').last);
  await tester.pumpAndSettle();
}

Widget _material(Widget child) => MaterialApp(
  theme: AppTheme.light,
  home: Scaffold(body: child),
);
