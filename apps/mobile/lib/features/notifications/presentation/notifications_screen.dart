import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_colors.dart';
import '../../../app/theme/app_radius.dart';
import '../../../app/theme/app_spacing.dart';
import '../../../core/constants/app_routes.dart';
import '../../../core/errors/api_exception.dart';
import '../../../core/formatters/value_formatters.dart';
import '../../../core/widgets/app_feedback.dart';
import '../../auth/domain/app_user.dart';
import '../../deliveries/data/deliveries_api.dart';
import '../../driver/data/driver_api.dart';
import '../data/notifications_api.dart';
import '../domain/app_notification.dart';
import 'notification_copy.dart';

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() =>
      _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  bool _unreadOnly = false;
  bool _markingAll = false;
  final Set<String> _opening = {};

  @override
  Widget build(BuildContext context) {
    final notifications = ref.watch(notificationsProvider(_unreadOnly));
    final unreadCount = ref.watch(unreadNotificationsCountProvider).value ?? 0;
    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: SegmentedButton<bool>(
                segments: const [
                  ButtonSegment(value: false, label: Text('Toutes')),
                  ButtonSegment(value: true, label: Text('Non lues')),
                ],
                selected: {_unreadOnly},
                onSelectionChanged: (selection) {
                  setState(() => _unreadOnly = selection.single);
                },
              ),
            ),
          ],
        ),
        if (unreadCount > 0) ...[
          const SizedBox(height: AppSpacing.sm),
          Align(
            alignment: Alignment.centerRight,
            child: TextButton.icon(
              onPressed: _markingAll ? null : _markAllRead,
              icon: _markingAll
                  ? const SizedBox.square(
                      dimension: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.done_all_rounded),
              label: const Text('Tout marquer comme lu'),
            ),
          ),
        ],
        const SizedBox(height: AppSpacing.sm),
        Expanded(
          child: notifications.when(
            loading: () => const AppLoadingIndicator(),
            error: (_, _) => AppErrorView(
              message: 'Impossible de charger les notifications.',
              onRetry: () => ref.invalidate(notificationsProvider(_unreadOnly)),
            ),
            data: (items) => _NotificationList(
              items: items,
              unreadOnly: _unreadOnly,
              opening: _opening,
              onRefresh: _refresh,
              onOpen: _open,
            ),
          ),
        ),
      ],
    );
  }

  Future<void> _refresh() async {
    ref.invalidate(notificationsProvider(_unreadOnly));
    ref.invalidate(unreadNotificationsCountProvider);
    await Future.wait([
      ref.read(notificationsProvider(_unreadOnly).future),
      ref.read(unreadNotificationsCountProvider.future),
    ]);
  }

  Future<void> _markAllRead() async {
    if (_markingAll) return;
    setState(() => _markingAll = true);
    try {
      await ref.read(notificationsApiProvider).markAllRead();
      ref.invalidate(notificationsProvider(false));
      ref.invalidate(notificationsProvider(true));
      ref.invalidate(unreadNotificationsCountProvider);
      await ref.read(notificationsProvider(_unreadOnly).future);
    } catch (_) {
      if (mounted) _showMessage('Impossible de marquer les notifications.');
    } finally {
      if (mounted) setState(() => _markingAll = false);
    }
  }

  Future<void> _open(AppNotification notification) async {
    if (_opening.contains(notification.id)) return;
    setState(() => _opening.add(notification.id));
    try {
      if (!notification.read) {
        try {
          await ref.read(notificationsApiProvider).markRead(notification.id);
          ref.invalidate(notificationsProvider(false));
          ref.invalidate(notificationsProvider(true));
          ref.invalidate(unreadNotificationsCountProvider);
        } catch (_) {
          if (mounted) {
            _showMessage('La notification n’a pas pu être marquée comme lue.');
          }
        }
      }
      final deliveryId = notification.deliveryId;
      if (deliveryId == null || !mounted) return;
      final role = ref.read(notificationUserRoleProvider);
      try {
        if (role == UserRole.client) {
          await ref.read(deliveriesApiProvider).getOne(deliveryId);
          if (mounted) context.push(AppRoutes.clientDeliveryDetail(deliveryId));
        } else if (role == UserRole.driver) {
          await ref.read(driverApiProvider).getDelivery(deliveryId);
          if (mounted) context.push(AppRoutes.driverDeliveryDetail(deliveryId));
        }
      } on DioException catch (error) {
        if (!mounted) return;
        final mapped = error.error;
        if (mapped is NotFoundException || mapped is ForbiddenException) {
          _showMessage('Cette livraison n’est plus accessible.');
        } else {
          _showMessage('Impossible d’ouvrir cette livraison.');
        }
      } catch (_) {
        if (mounted) _showMessage('Impossible d’ouvrir cette livraison.');
      }
    } finally {
      if (mounted) setState(() => _opening.remove(notification.id));
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }
}

class _NotificationList extends StatelessWidget {
  const _NotificationList({
    required this.items,
    required this.unreadOnly,
    required this.opening,
    required this.onRefresh,
    required this.onOpen,
  });

  final List<AppNotification> items;
  final bool unreadOnly;
  final Set<String> opening;
  final Future<void> Function() onRefresh;
  final ValueChanged<AppNotification> onOpen;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      return RefreshIndicator(
        onRefresh: onRefresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            const SizedBox(height: 72),
            Icon(
              Icons.notifications_none_rounded,
              size: 52,
              color: AppColors.muted.withValues(alpha: .7),
            ),
            const SizedBox(height: AppSpacing.md),
            Text(
              unreadOnly
                  ? 'Aucune notification non lue.'
                  : 'Aucune notification pour le moment.',
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppColors.muted),
            ),
          ],
        ),
      );
    }
    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView.separated(
        physics: const AlwaysScrollableScrollPhysics(),
        itemCount: items.length,
        separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.md),
        itemBuilder: (context, index) {
          final notification = items[index];
          final copy = notificationCopy(notification);
          return Material(
            color: notification.read
                ? AppColors.surface
                : AppColors.caramelLight,
            borderRadius: BorderRadius.circular(AppRadius.medium),
            child: InkWell(
              borderRadius: BorderRadius.circular(AppRadius.medium),
              onTap: opening.contains(notification.id)
                  ? null
                  : () => onOpen(notification),
              child: Container(
                padding: const EdgeInsets.all(AppSpacing.lg),
                decoration: BoxDecoration(
                  border: Border.all(color: AppColors.border),
                  borderRadius: BorderRadius.circular(AppRadius.medium),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(copy.icon, color: AppColors.primary),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  copy.title,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                              if (!notification.read)
                                Semantics(
                                  key: ValueKey(
                                    'notification-unread-${notification.id}',
                                  ),
                                  label: 'Non lue',
                                  child: const CircleAvatar(
                                    radius: 4,
                                    backgroundColor: AppColors.primary,
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: AppSpacing.xs),
                          Text(copy.message),
                          const SizedBox(height: AppSpacing.sm),
                          Text(
                            ValueFormatters.frenchDate(notification.createdAt),
                            style: const TextStyle(
                              color: AppColors.muted,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (opening.contains(notification.id)) ...[
                      const SizedBox(width: AppSpacing.sm),
                      const SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
