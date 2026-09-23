import 'package:flutter/material.dart';

import '../../../../app/theme/app_colors.dart';
import '../../../../core/formatters/value_formatters.dart';
import '../../../../core/widgets/app_feedback.dart';
import '../../../../core/widgets/app_layout.dart';
import '../../../deliveries/presentation/widgets/delivery_widgets.dart';
import '../../domain/driver_delivery.dart';

class DriverDeliveryCard extends StatelessWidget {
  const DriverDeliveryCard({
    super.key,
    required this.delivery,
    required this.onTap,
  });

  final DriverDelivery delivery;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => AppCard(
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
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
                const SizedBox(width: 8),
                StatusBadge(
                  label: delivery.status.label,
                  color: delivery.status.color,
                ),
              ],
            ),
            const SizedBox(height: 14),
            _RouteLine(
              icon: Icons.trip_origin_rounded,
              locality: delivery.pickupLocality?.name,
              address: delivery.pickupAddress,
            ),
            const SizedBox(height: 10),
            _RouteLine(
              icon: Icons.location_on_rounded,
              locality: delivery.deliveryLocality?.name,
              address: delivery.deliveryAddress,
            ),
            const SizedBox(height: 12),
            Text(
              ValueFormatters.frenchDate(delivery.createdAt),
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
        ),
      ),
    ),
  );
}

class DriverDeliveryEmpty extends StatelessWidget {
  const DriverDeliveryEmpty({super.key, required this.message});

  final String message;

  @override
  Widget build(BuildContext context) => ListView(
    physics: const AlwaysScrollableScrollPhysics(),
    padding: const EdgeInsets.all(24),
    children: [
      const SizedBox(height: 80),
      const Icon(
        Icons.delivery_dining_outlined,
        size: 52,
        color: AppColors.muted,
      ),
      const SizedBox(height: 14),
      Text(
        message,
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.titleMedium,
      ),
    ],
  );
}

class _RouteLine extends StatelessWidget {
  const _RouteLine({
    required this.icon,
    required this.locality,
    required this.address,
  });

  final IconData icon;
  final String? locality;
  final String address;

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Icon(icon, size: 19, color: AppColors.primary),
      const SizedBox(width: 10),
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (locality != null)
              Text(
                locality!,
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            Text(
              address,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
        ),
      ),
    ],
  );
}
