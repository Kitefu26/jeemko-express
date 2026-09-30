import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/core/network/api_client.dart';
import 'package:jeemko_express/features/notifications/data/notifications_api.dart';

import '../../helpers/notification_fixtures.dart';
import '../../helpers/queue_http_adapter.dart';

void main() {
  test('lists all notifications without client-side reordering', () async {
    final paths = <String>[];
    final api = _api((options) async {
      paths.add(options.uri.toString());
      return jsonResponse([
        notificationJson(id: '60000000-0000-4000-8000-000000000002'),
        notificationJson(id: '60000000-0000-4000-8000-000000000001'),
      ], 200);
    });

    final result = await api.getMine();

    expect(paths, ['http://test/notifications']);
    expect(result.map((item) => item.id), [
      '60000000-0000-4000-8000-000000000002',
      '60000000-0000-4000-8000-000000000001',
    ]);
  });

  test('uses the backend unread=true filter', () async {
    late RequestOptions request;
    final api = _api((options) async {
      request = options;
      return jsonResponse([notificationJson()], 200);
    });

    await api.getMine(unreadOnly: true);

    expect(request.path, '/notifications');
    expect(request.queryParameters, {'unread': true});
  });

  test('reads unread count', () async {
    final api = _api((options) async => jsonResponse({'count': 4}, 200));
    expect(await api.getUnreadCount(), 4);
  });

  test('marks one notification as read with an empty body', () async {
    late RequestOptions request;
    final api = _api((options) async {
      request = options;
      return jsonResponse(
        notificationJson(read: true, readAt: '2026-09-30T12:05:00.000Z'),
        200,
      );
    });

    final result = await api.markRead('60000000-0000-4000-8000-000000000001');

    expect(request.method, 'PATCH');
    expect(
      request.path,
      '/notifications/60000000-0000-4000-8000-000000000001/read',
    );
    expect(request.data, isEmpty);
    expect(result.read, isTrue);
    expect(result.readAt, isNotNull);
  });

  test('marks every notification as read', () async {
    late RequestOptions request;
    final api = _api((options) async {
      request = options;
      return jsonResponse({'updated': 3}, 200);
    });

    expect(await api.markAllRead(), 3);
    expect(request.method, 'PATCH');
    expect(request.path, '/notifications/read-all');
    expect(request.data, isEmpty);
  });
}

NotificationsApi _api(RequestHandler handler) {
  final dio = ApiClient.create(baseUrl: 'http://test');
  dio.httpClientAdapter = QueueHttpAdapter(handler);
  return NotificationsApi(dio);
}
