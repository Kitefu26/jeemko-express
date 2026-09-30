import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jeemko_express/app/theme/app_theme.dart';
import 'package:jeemko_express/core/constants/app_routes.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/auth/domain/app_user.dart';
import 'package:jeemko_express/features/deliveries/data/deliveries_api.dart';
import 'package:jeemko_express/features/driver/data/driver_api.dart';
import 'package:jeemko_express/features/notifications/data/notifications_api.dart';
import 'package:jeemko_express/features/notifications/domain/app_notification.dart';
import 'package:jeemko_express/features/notifications/presentation/notification_badge_icon.dart';
import 'package:jeemko_express/features/notifications/presentation/notifications_screen.dart';

import '../../helpers/delivery_fixtures.dart';
import '../../helpers/driver_fixtures.dart';
import '../../helpers/notification_fixtures.dart';
import '../../helpers/queue_http_adapter.dart';

void main() {
  testWidgets('supports loading, empty, success and read distinction', (
    tester,
  ) async {
    final pending = Completer<List<AppNotification>>();
    await _pump(
      tester,
      all: (_) => pending.future,
      unread: (_) async => const [],
    );
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    pending.complete([]);
    await tester.pumpAndSettle();
    expect(find.text('Aucune notification pour le moment.'), findsOneWidget);

    await _pump(
      tester,
      all: (_) async => [
        _notification(),
        _notification(
          id: '60000000-0000-4000-8000-000000000002',
          type: 'DELIVERY_DELIVERED',
          read: true,
        ),
      ],
      unread: (_) async => [_notification()],
      count: 1,
    );
    await tester.pumpAndSettle();
    expect(find.text('Livraison acceptée'), findsOneWidget);
    expect(find.text('Livraison effectuée'), findsOneWidget);
    expect(
      find.byKey(
        const ValueKey(
          'notification-unread-60000000-0000-4000-8000-000000000001',
        ),
      ),
      findsOneWidget,
    );
  });

  testWidgets('shows an error with retry', (tester) async {
    await _pump(
      tester,
      all: (_) async => throw Exception('offline'),
      unread: (_) async => const [],
    );
    await tester.pumpAndSettle();
    expect(
      find.text('Impossible de charger les notifications.'),
      findsOneWidget,
    );
    expect(find.text('Réessayer'), findsOneWidget);
  });

  testWidgets('uses the unread provider and its dedicated empty state', (
    tester,
  ) async {
    await _pump(
      tester,
      all: (_) async => [_notification()],
      unread: (_) async => const [],
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Non lues'));
    await tester.pumpAndSettle();
    expect(find.text('Aucune notification non lue.'), findsOneWidget);
  });

  testWidgets('marks one unread notification and refreshes the badge', (
    tester,
  ) async {
    var item = _notification(deliveryId: null);
    var count = 1;
    final api = _api((options) async {
      if (options.path.endsWith('/read')) {
        item = _notification(
          deliveryId: null,
          read: true,
          readAt: '2026-09-30T12:05:00.000Z',
        );
        count = 0;
        return jsonResponse(
          notificationJson(
            deliveryId: null,
            read: true,
            readAt: '2026-09-30T12:05:00.000Z',
          ),
          200,
        );
      }
      return jsonResponse({}, 500);
    });
    await _pump(
      tester,
      api: api,
      all: (_) async => [item],
      unread: (_) async => item.read ? [] : [item],
      countLoad: () async => count,
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Livraison acceptée'));
    await tester.pumpAndSettle();
    expect(
      find.byKey(
        const ValueKey(
          'notification-unread-60000000-0000-4000-8000-000000000001',
        ),
      ),
      findsNothing,
    );
  });

  testWidgets('read-all is protected and clears all unread items', (
    tester,
  ) async {
    var items = [_notification(), _notification(id: _secondId)];
    var calls = 0;
    final response = Completer<ResponseBody>();
    final api = _api((options) {
      calls++;
      return response.future;
    });
    await _pump(
      tester,
      api: api,
      all: (_) async => items,
      unread: (_) async => items.where((item) => !item.read).toList(),
      count: 2,
    );
    await tester.pumpAndSettle();
    final button = find.widgetWithText(TextButton, 'Tout marquer comme lu');
    final action = tester.widget<TextButton>(button).onPressed!;
    action();
    await tester.pump(const Duration(milliseconds: 100));
    action();
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump();
    expect(calls, 1);
    items = items
        .map(
          (item) => _notification(
            id: item.id,
            read: true,
            readAt: '2026-09-30T12:10:00.000Z',
          ),
        )
        .toList();
    response.complete(jsonResponse({'updated': 2}, 200));
    await tester.pumpAndSettle();
    expect(
      find.byKey(
        const ValueKey(
          'notification-unread-60000000-0000-4000-8000-000000000001',
        ),
      ),
      findsNothing,
    );
  });

  for (final entry in const [(0, null), (5, '5'), (100, '99+')]) {
    testWidgets('badge renders ${entry.$1} as ${entry.$2}', (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            unreadNotificationsCountProvider.overrideWith(
              (_) async => entry.$1,
            ),
          ],
          child: const MaterialApp(
            home: Scaffold(
              body: NotificationBadgeIcon(icon: Icons.notifications_outlined),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      if (entry.$2 == null) {
        expect(find.byType(Badge), findsNothing);
      } else {
        expect(find.text(entry.$2!), findsOneWidget);
      }
    });
  }

  testWidgets('Client notification opens the Client delivery detail', (
    tester,
  ) async {
    await _pumpRouter(tester, role: UserRole.client);
    await tester.tap(find.text('Livraison acceptée'));
    await tester.pumpAndSettle();
    expect(find.text('CLIENT DELIVERY'), findsOneWidget);
  });

  testWidgets('Driver notification opens the Driver delivery detail', (
    tester,
  ) async {
    await _pumpRouter(
      tester,
      role: UserRole.driver,
      notification: _notification(type: 'DELIVERY_ASSIGNED', read: true),
    );
    await tester.tap(find.text('Nouvelle livraison assignée'));
    await tester.pumpAndSettle();
    expect(find.text('DRIVER DELIVERY'), findsOneWidget);
  });

  testWidgets('inaccessible old Driver notification stays and explains', (
    tester,
  ) async {
    await _pumpRouter(
      tester,
      role: UserRole.driver,
      detailStatus: 404,
      notification: _notification(type: 'DELIVERY_ASSIGNED', read: true),
    );
    await tester.tap(find.text('Nouvelle livraison assignée'));
    await tester.pumpAndSettle();
    expect(find.text('Cette livraison n’est plus accessible.'), findsOneWidget);
    expect(find.text('Notifications'), findsOneWidget);
    expect(find.text('DRIVER DELIVERY'), findsNothing);
  });

  test('providers reset on logout and reload for a different user', () async {
    var calls = 0;
    final api = _api((_) async {
      calls++;
      return jsonResponse([
        notificationJson(id: '60000000-0000-4000-8000-00000000000$calls'),
      ], 200);
    });
    final container = ProviderContainer(
      overrides: [
        notificationsApiProvider.overrideWithValue(api),
        notificationSessionIdProvider.overrideWith(
          (ref) => ref.watch(_testSessionProvider),
        ),
      ],
    );
    addTearDown(container.dispose);

    expect(
      (await container.read(notificationsProvider(false).future)).length,
      1,
    );
    container.read(_testSessionProvider.notifier).state = null;
    await Future<void>.delayed(Duration.zero);
    expect(await container.read(notificationsProvider(false).future), isEmpty);
    container.read(_testSessionProvider.notifier).state = 'user-b';
    await Future<void>.delayed(Duration.zero);
    expect(
      (await container.read(notificationsProvider(false).future)).length,
      1,
    );
    expect(calls, 2);
  });
}

const _secondId = '60000000-0000-4000-8000-000000000002';

final _testSessionProvider = NotifierProvider<_TestSession, String?>(
  _TestSession.new,
);

final class _TestSession extends Notifier<String?> {
  @override
  String? build() => 'user-a';
}

AppNotification _notification({
  String id = '60000000-0000-4000-8000-000000000001',
  String type = 'DELIVERY_ACCEPTED',
  String? deliveryId = '40000000-0000-4000-8000-000000000001',
  bool read = false,
  String? readAt,
}) => AppNotification.fromJson(
  notificationJson(
    id: id,
    type: type,
    deliveryId: deliveryId,
    read: read,
    readAt: readAt,
  ),
);

NotificationsApi _api(RequestHandler handler) {
  final dio = ApiClient.create(baseUrl: 'http://test');
  dio.httpClientAdapter = QueueHttpAdapter(handler);
  return NotificationsApi(dio);
}

Future<void> _pump(
  WidgetTester tester, {
  NotificationsApi? api,
  required Future<List<AppNotification>> Function(Ref) all,
  required Future<List<AppNotification>> Function(Ref) unread,
  int count = 0,
  Future<int> Function()? countLoad,
}) async {
  await tester.pumpWidget(
    ProviderScope(
      key: UniqueKey(),
      overrides: [
        notificationSessionIdProvider.overrideWithValue('user-a'),
        notificationUserRoleProvider.overrideWithValue(UserRole.client),
        if (api != null) notificationsApiProvider.overrideWithValue(api),
        notificationsProvider(false).overrideWith(all),
        notificationsProvider(true).overrideWith(unread),
        unreadNotificationsCountProvider.overrideWith(
          (ref) => countLoad?.call() ?? Future.value(count),
        ),
      ],
      child: MaterialApp(
        theme: AppTheme.light,
        home: const Scaffold(body: NotificationsScreen()),
      ),
    ),
  );
}

Future<void> _pumpRouter(
  WidgetTester tester, {
  required UserRole role,
  int detailStatus = 200,
  AppNotification? notification,
}) async {
  final item = notification ?? _notification(read: true);
  final dio = ApiClient.create(baseUrl: 'http://test');
  dio.httpClientAdapter = QueueHttpAdapter((options) async {
    if (detailStatus != 200) {
      return jsonResponse({'message': 'Livraison introuvable'}, detailStatus);
    }
    if (options.path.startsWith('/deliveries/')) {
      return jsonResponse(deliveryJson(), 200);
    }
    if (options.path.startsWith('/drivers/deliveries/')) {
      return jsonResponse(driverDeliveryJson(), 200);
    }
    return jsonResponse({}, 500);
  });
  final router = GoRouter(
    initialLocation: '/notifications',
    routes: [
      GoRoute(
        path: '/notifications',
        builder: (_, _) => Scaffold(
          appBar: AppBar(title: const Text('Notifications')),
          body: const NotificationsScreen(),
        ),
      ),
      GoRoute(
        path: '${AppRoutes.clientDeliveries}/:id',
        builder: (_, _) => const Scaffold(body: Text('CLIENT DELIVERY')),
      ),
      GoRoute(
        path: '/driver/deliveries/:id',
        builder: (_, _) => const Scaffold(body: Text('DRIVER DELIVERY')),
      ),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        notificationSessionIdProvider.overrideWithValue('user-a'),
        notificationUserRoleProvider.overrideWithValue(role),
        notificationsProvider(false).overrideWith((_) async => [item]),
        notificationsProvider(true).overrideWith((_) async => [item]),
        unreadNotificationsCountProvider.overrideWith((_) async => 0),
        deliveriesApiProvider.overrideWithValue(DeliveriesApi(dio)),
        driverApiProvider.overrideWithValue(DriverApi(dio)),
      ],
      child: MaterialApp.router(theme: AppTheme.light, routerConfig: router),
    ),
  );
  await tester.pumpAndSettle();
}
