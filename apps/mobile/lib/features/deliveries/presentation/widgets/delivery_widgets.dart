import 'package:flutter/material.dart';

import '../../../../app/theme/app_colors.dart';
import '../../../../core/formatters/value_formatters.dart';
import '../../../../core/widgets/app_feedback.dart';
import '../../../../core/widgets/app_layout.dart';
import '../../domain/delivery.dart';

extension DeliveryStatusUi on DeliveryStatus {
  String get label => switch (this) {
    DeliveryStatus.pending => 'En attente',
    DeliveryStatus.confirmed => 'Confirmée',
    DeliveryStatus.assigned => 'Livreur assigné',
    DeliveryStatus.accepted => 'Acceptée',
    DeliveryStatus.pickedUp => 'Colis récupéré',
    DeliveryStatus.inTransit => 'En cours',
    DeliveryStatus.delivered => 'Livrée',
    DeliveryStatus.cancelled => 'Annulée',
    DeliveryStatus.failed => 'Échec',
  };

  Color get color => switch (this) {
    DeliveryStatus.delivered => AppColors.success,
    DeliveryStatus.pending ||
    DeliveryStatus.confirmed ||
    DeliveryStatus.assigned => AppColors.warning,
    DeliveryStatus.cancelled || DeliveryStatus.failed => AppColors.error,
    _ => AppColors.info,
  };
}

class DeliveryCard extends StatelessWidget {
  const DeliveryCard({super.key, required this.delivery, this.onTap});

  final Delivery delivery;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Padding(
          padding: const EdgeInsets.all(2),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Text(
                      delivery.trackingNumber,
                      style: Theme.of(context).textTheme.titleMedium,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  const SizedBox(width: 8),
                  StatusBadge(
                    label: delivery.status.label,
                    color: delivery.status.color,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                delivery.deliveryAddress,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      ValueFormatters.frenchDate(delivery.createdAt),
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                  Text(
                    ValueFormatters.xof(delivery.price),
                    style: const TextStyle(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class DeliveryEmptyState extends StatelessWidget {
  const DeliveryEmptyState({super.key, required this.onCreate});

  final VoidCallback onCreate;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 40),
    child: Column(
      children: [
        const Icon(
          Icons.inventory_2_outlined,
          size: 48,
          color: AppColors.muted,
        ),
        const SizedBox(height: 12),
        Text(
          'Aucune livraison pour le moment.',
          style: Theme.of(context).textTheme.titleMedium,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: 14),
        FilledButton(
          onPressed: onCreate,
          child: const Text('Créer une livraison'),
        ),
      ],
    ),
  );
}
