import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/authenticated_client.dart';
import '../../auth/domain/app_user.dart';
import '../../auth/presentation/controllers/auth_controller.dart';
import '../domain/app_notification.dart';

final notificationsApiProvider = Provider<NotificationsApi>(
  (ref) => NotificationsApi(ref.watch(authenticatedClientProvider).dio),
);

final notificationSessionIdProvider = Provider<String?>((ref) {
  return ref.watch(authControllerProvider.select((auth) => auth.user?.id));
});

final notificationUserRoleProvider = Provider<UserRole?>((ref) {
  return ref.watch(authControllerProvider.select((auth) => auth.user?.role));
});

final notificationsProvider = FutureProvider.autoDispose
    .family<List<AppNotification>, bool>((ref, unreadOnly) {
      final userId = ref.watch(notificationSessionIdProvider);
      if (userId == null) return const [];
      return ref
          .watch(notificationsApiProvider)
          .getMine(unreadOnly: unreadOnly);
    });

final unreadNotificationsCountProvider = FutureProvider.autoDispose<int>((ref) {
  final userId = ref.watch(notificationSessionIdProvider);
  if (userId == null) return 0;
  return ref.watch(notificationsApiProvider).getUnreadCount();
});

final class NotificationsApi {
  const NotificationsApi(this._dio);

  final Dio _dio;

  Future<List<AppNotification>> getMine({bool unreadOnly = false}) async {
    final response = await _dio.get<Object?>(
      '/notifications',
      queryParameters: unreadOnly ? const {'unread': true} : null,
    );
    final data = response.data;
    if (data is! List) {
      throw const FormatException('Invalid notifications response');
    }
    return data.map((item) => AppNotification.fromJson(_json(item))).toList();
  }

  Future<int> getUnreadCount() async {
    final response = await _dio.get<Object?>('/notifications/unread-count');
    final data = _json(response.data);
    final count = data['count'];
    if (count is! int || count < 0) {
      throw const FormatException('Invalid unread count response');
    }
    return count;
  }

  Future<AppNotification> markRead(String id) async {
    final response = await _dio.patch<Object?>(
      '/notifications/$id/read',
      data: const {},
    );
    return AppNotification.fromJson(_json(response.data));
  }

  Future<int> markAllRead() async {
    final response = await _dio.patch<Object?>(
      '/notifications/read-all',
      data: const {},
    );
    final data = _json(response.data);
    final updated = data['updated'];
    if (updated is! int || updated < 0) {
      throw const FormatException('Invalid read-all response');
    }
    return updated;
  }
}

Map<String, Object?> _json(Object? data) {
  if (data is! Map) {
    throw const FormatException('Invalid notification response');
  }
  return Map<String, Object?>.from(data);
}
