import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/formatters/value_formatters.dart';
import '../../../core/widgets/app_feedback.dart';
import '../../../core/widgets/app_layout.dart';
import '../data/deliveries_api.dart';
import '../domain/delivery.dart';
import 'widgets/delivery_widgets.dart';

class DeliveryDetailScreen extends ConsumerWidget {
  const DeliveryDetailScreen({super.key, required this.deliveryId});

  final String deliveryId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final delivery = ref.watch(deliveryDetailProvider(deliveryId));
    return delivery.when(
      loading: () => const AppLoadingIndicator(),
      error: (_, _) => AppErrorView(
        message: 'Cette livraison est introuvable ou inaccessible.',
        onRetry: () => ref.invalidate(deliveryDetailProvider(deliveryId)),
      ),
      data: (item) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Wrap(
            spacing: 12,
            runSpacing: 10,
            alignment: WrapAlignment.spaceBetween,
            children: [
              SelectableText(
                item.trackingNumber,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              StatusBadge(label: item.status.label, color: item.status.color),
            ],
          ),
          const SizedBox(height: 18),
          _RouteCard(delivery: item),
          const SizedBox(height: 14),
          AppCard(
            child: Column(
              children: [
                _DetailRow(label: 'Destinataire', value: item.recipientName),
                _DetailRow(label: 'Téléphone', value: item.recipientPhone),
                if (item.packageType != null)
                  _DetailRow(label: 'Type de colis', value: item.packageType!),
                if (item.packageDescription != null)
                  _DetailRow(
                    label: 'Description',
                    value: item.packageDescription!,
                  ),
                if (item.packageWeight != null)
                  _DetailRow(label: 'Poids', value: '${item.packageWeight} kg'),
                if (item.customerNotes != null)
                  _DetailRow(label: 'Notes', value: item.customerNotes!),
              ],
            ),
          ),
          const SizedBox(height: 14),
          AppCard(
            child: Column(
              children: [
                _DetailRow(
                  label: 'Prix',
                  value: ValueFormatters.xof(item.price),
                ),
                _DetailRow(
                  label: 'Créée le',
                  value: ValueFormatters.frenchDate(item.createdAt),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _RouteCard extends StatelessWidget {
  const _RouteCard({required this.delivery});

  final Delivery delivery;

  @override
  Widget build(BuildContext context) => AppCard(
    child: Column(
      children: [
        _DetailRow(label: 'Départ', value: delivery.pickupAddress),
        _DetailRow(label: 'Destination', value: delivery.deliveryAddress),
      ],
    ),
  );
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 8),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 105,
          child: Text(label, style: Theme.of(context).textTheme.bodySmall),
        ),
        Expanded(
          child: Text(
            value,
            style: const TextStyle(fontWeight: FontWeight.w600),
          ),
        ),
      ],
    ),
  );
}
