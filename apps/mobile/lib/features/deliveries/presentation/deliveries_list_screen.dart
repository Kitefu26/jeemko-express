import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_feedback.dart';
import '../data/deliveries_api.dart';
import 'widgets/delivery_widgets.dart';

class DeliveriesListScreen extends ConsumerWidget {
  const DeliveriesListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final deliveries = ref.watch(deliveriesProvider);
    return RefreshIndicator(
      onRefresh: () => ref.refresh(deliveriesProvider.future),
      child: deliveries.when(
        loading: () => ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: const [SizedBox(height: 240), AppLoadingIndicator()],
        ),
        error: (_, _) => ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            const SizedBox(height: 130),
            AppErrorView(
              message: 'Impossible de charger vos livraisons.',
              onRetry: () => ref.invalidate(deliveriesProvider),
            ),
          ],
        ),
        data: (items) => ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(20),
          children: items.isEmpty
              ? [
                  DeliveryEmptyState(
                    onCreate: () => context.push(AppRoutes.clientNewDelivery),
                  ),
                ]
              : items
                    .map(
                      (delivery) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: DeliveryCard(
                          delivery: delivery,
                          onTap: () => context.push(
                            AppRoutes.clientDeliveryDetail(delivery.id),
                          ),
                        ),
                      ),
                    )
                    .toList(),
        ),
      ),
    );
  }
}
