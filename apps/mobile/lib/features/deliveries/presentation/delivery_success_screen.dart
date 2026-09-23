import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_colors.dart';
import '../../../core/constants/app_routes.dart';
import '../../../core/formatters/value_formatters.dart';
import '../../../core/widgets/app_feedback.dart';
import '../../../core/widgets/app_layout.dart';
import '../domain/delivery.dart';
import 'widgets/delivery_widgets.dart';

final class DeliverySuccessData {
  const DeliverySuccessData({
    required this.delivery,
    required this.pickupLocality,
    required this.deliveryLocality,
  });

  final Delivery delivery;
  final String pickupLocality;
  final String deliveryLocality;
}

class DeliverySuccessScreen extends StatelessWidget {
  const DeliverySuccessScreen({super.key, required this.data});

  final DeliverySuccessData data;

  @override
  Widget build(BuildContext context) {
    final delivery = data.delivery;
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Icon(
          Icons.check_circle_rounded,
          color: AppColors.success,
          size: 76,
        ),
        const SizedBox(height: 14),
        Text(
          'Livraison créée !',
          style: Theme.of(context).textTheme.headlineMedium,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: 8),
        const Text(
          'Votre demande a bien été enregistrée.',
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: 24),
        AppCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Numéro de suivi'),
              const SizedBox(height: 6),
              SelectableText(
                delivery.trackingNumber,
                style: Theme.of(context).textTheme.titleLarge,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 14),
              Center(
                child: StatusBadge(
                  label: delivery.status.label,
                  color: delivery.status.color,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        AppCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Départ : ${data.pickupLocality}'),
              const SizedBox(height: 8),
              Text('Destination : ${data.deliveryLocality}'),
              const Divider(height: 28),
              Text(
                ValueFormatters.xof(delivery.price),
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  color: AppColors.primary,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        FilledButton(
          onPressed: () =>
              context.push(AppRoutes.clientDeliveryDetail(delivery.id)),
          child: const Text('Voir la livraison'),
        ),
        const SizedBox(height: 10),
        OutlinedButton(
          onPressed: () => context.go(AppRoutes.clientHome),
          child: const Text('Retour à l’accueil'),
        ),
      ],
    );
  }
}
