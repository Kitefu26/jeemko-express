import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_colors.dart';
import '../../../core/constants/app_routes.dart';
import '../../../core/widgets/app_feedback.dart';
import '../../../core/widgets/app_layout.dart';
import '../../auth/presentation/controllers/auth_controller.dart';
import '../data/deliveries_api.dart';
import 'widgets/delivery_widgets.dart';

class ClientHomeScreen extends ConsumerWidget {
  const ClientHomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    final deliveries = ref.watch(deliveriesProvider);
    return RefreshIndicator(
      onRefresh: () => ref.refresh(deliveriesProvider.future),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
        children: [
          Text('Bonjour,', style: Theme.of(context).textTheme.bodyMedium),
          Text(
            user?.firstName ?? 'Client',
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 20),
          AppCard(
            child: Container(
              decoration: BoxDecoration(
                color: AppColors.primary,
                borderRadius: BorderRadius.circular(18),
              ),
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Besoin d’envoyer un colis ?',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 23,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Choisissez les localités et obtenez le tarif serveur.',
                    style: TextStyle(color: Colors.white70),
                  ),
                  const SizedBox(height: 18),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.surface,
                      foregroundColor: AppColors.primary,
                    ),
                    onPressed: () => context.push(AppRoutes.clientNewDelivery),
                    icon: const Icon(Icons.add_rounded),
                    label: const Text('Nouvelle livraison'),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          Row(
            children: [
              Expanded(
                child: Text(
                  'Livraisons récentes',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
              ),
              TextButton(
                onPressed: () => context.go(AppRoutes.clientDeliveries),
                child: const Text('Voir tout'),
              ),
            ],
          ),
          const SizedBox(height: 8),
          deliveries.when(
            loading: () => const Padding(
              padding: EdgeInsets.all(36),
              child: AppLoadingIndicator(),
            ),
            error: (_, _) => AppErrorView(
              message: 'Impossible de charger vos livraisons.',
              onRetry: () => ref.invalidate(deliveriesProvider),
            ),
            data: (items) => items.isEmpty
                ? DeliveryEmptyState(
                    onCreate: () => context.push(AppRoutes.clientNewDelivery),
                  )
                : Column(
                    children: items.take(3).map((delivery) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: DeliveryCard(
                          delivery: delivery,
                          onTap: () => context.push(
                            AppRoutes.clientDeliveryDetail(delivery.id),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
          ),
        ],
      ),
    );
  }
}
