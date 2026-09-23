import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_feedback.dart';
import '../data/driver_api.dart';
import 'widgets/driver_delivery_widgets.dart';

class DriverCoursesScreen extends ConsumerWidget {
  const DriverCoursesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final deliveries = ref.watch(driverDeliveriesProvider);
    return deliveries.when(
      loading: () => const AppLoadingIndicator(),
      error: (_, _) => AppErrorView(
        message: 'Impossible de charger vos courses.',
        onRetry: () => ref.invalidate(driverDeliveriesProvider),
      ),
      data: (items) => RefreshIndicator(
        onRefresh: () => ref.refresh(driverDeliveriesProvider.future),
        child: items.isEmpty
            ? const DriverDeliveryEmpty(
                message: 'Aucune course ne vous est affectée.',
              )
            : ListView.separated(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
                itemCount: items.length,
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final delivery = items[index];
                  return DriverDeliveryCard(
                    delivery: delivery,
                    onTap: () => context.push(
                      AppRoutes.driverDeliveryDetail(delivery.id),
                    ),
                  );
                },
              ),
      ),
    );
  }
}
