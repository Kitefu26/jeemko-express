import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_colors.dart';
import '../../../core/constants/app_routes.dart';
import '../../../core/errors/api_exception.dart';
import '../../../core/formatters/value_formatters.dart';
import '../../../core/widgets/app_feedback.dart';
import '../../../core/widgets/app_layout.dart';
import '../../locations/data/locations_api.dart';
import '../../locations/domain/locality.dart';
import '../data/deliveries_api.dart';
import '../domain/delivery.dart';
import '../domain/delivery_progress.dart';
import 'widgets/delivery_widgets.dart';

class DeliveryDetailScreen extends ConsumerWidget {
  const DeliveryDetailScreen({super.key, required this.deliveryId});

  final String deliveryId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final delivery = ref.watch(deliveryDetailProvider(deliveryId));
    final localities = ref
        .watch(localitiesProvider)
        .maybeWhen(data: (items) => items, orElse: () => const <Locality>[]);
    return delivery.when(
      loading: () => const AppLoadingIndicator(),
      error: (error, _) => AppErrorView(
        message: _detailErrorMessage(error),
        onRetry: () => ref.invalidate(deliveryDetailProvider(deliveryId)),
      ),
      data: (item) => RefreshIndicator(
        onRefresh: () async {
          final refreshed = ref.refresh(
            deliveryDetailProvider(deliveryId).future,
          );
          await refreshed;
          ref.invalidate(deliveriesProvider);
        },
        child: _DeliveryDetailContent(
          delivery: item,
          pickupLocality: _localityName(localities, item.pickupLocalityId),
          deliveryLocality: _localityName(localities, item.deliveryLocalityId),
        ),
      ),
    );
  }
}

class _DeliveryDetailContent extends StatelessWidget {
  const _DeliveryDetailContent({
    required this.delivery,
    required this.pickupLocality,
    required this.deliveryLocality,
  });

  final Delivery delivery;
  final String? pickupLocality;
  final String? deliveryLocality;

  @override
  Widget build(BuildContext context) => ListView(
    physics: const AlwaysScrollableScrollPhysics(),
    padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
    children: [
      _TrackingHeader(delivery: delivery),
      const SizedBox(height: 14),
      _ProgressCard(status: delivery.status),
      if (canTrackDelivery(delivery.status)) ...[
        const SizedBox(height: 14),
        FilledButton.icon(
          key: const ValueKey('client-track-delivery'),
          onPressed: () =>
              context.push(AppRoutes.clientDeliveryTracking(delivery.id)),
          icon: const Icon(Icons.location_on_rounded),
          label: const Text('Suivre la livraison'),
        ),
      ],
      const SizedBox(height: 14),
      _SectionCard(
        title: 'Trajet',
        children: [
          if (pickupLocality != null)
            _DetailRow(label: 'Localité départ', value: pickupLocality!),
          _DetailRow(label: 'Adresse départ', value: delivery.pickupAddress),
          if (deliveryLocality != null)
            _DetailRow(label: 'Localité arrivée', value: deliveryLocality!),
          _DetailRow(label: 'Adresse arrivée', value: delivery.deliveryAddress),
        ],
      ),
      const SizedBox(height: 14),
      _SectionCard(
        title: 'Destinataire',
        children: [
          _DetailRow(label: 'Nom', value: delivery.recipientName),
          _DetailRow(label: 'Téléphone', value: delivery.recipientPhone),
        ],
      ),
      if (_hasPackageInformation(delivery)) ...[
        const SizedBox(height: 14),
        _SectionCard(
          title: 'Colis',
          children: [
            if (delivery.packageType != null)
              _DetailRow(label: 'Type', value: delivery.packageType!),
            if (delivery.packageDescription != null)
              _DetailRow(
                label: 'Description',
                value: delivery.packageDescription!,
              ),
            if (delivery.packageWeight != null)
              _DetailRow(label: 'Poids', value: '${delivery.packageWeight} kg'),
          ],
        ),
      ],
      if (delivery.driverId != null) ...[
        const SizedBox(height: 14),
        const AppCard(
          child: Row(
            children: [
              Icon(Icons.delivery_dining_rounded, color: AppColors.primary),
              SizedBox(width: 12),
              Expanded(child: Text('Un livreur a été assigné.')),
            ],
          ),
        ),
      ],
      const SizedBox(height: 14),
      _PriceCard(price: delivery.price),
      const SizedBox(height: 14),
      _InformationCard(delivery: delivery),
    ],
  );
}

class _TrackingHeader extends StatelessWidget {
  const _TrackingHeader({required this.delivery});

  final Delivery delivery;

  @override
  Widget build(BuildContext context) => AppCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Numéro de suivi', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 6),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: SelectableText(
                  delivery.trackingNumber,
                  maxLines: 1,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
              ),
            ),
            IconButton(
              tooltip: 'Copier le numéro de suivi',
              onPressed: () async {
                await Clipboard.setData(
                  ClipboardData(text: delivery.trackingNumber),
                );
                if (!context.mounted) return;
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Numéro de suivi copié')),
                );
              },
              icon: const Icon(Icons.copy_rounded),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Align(
          alignment: Alignment.centerLeft,
          child: StatusBadge(
            label: delivery.status.label,
            color: delivery.status.color,
          ),
        ),
      ],
    ),
  );
}

class _ProgressCard extends StatelessWidget {
  const _ProgressCard({required this.status});

  final DeliveryStatus status;

  @override
  Widget build(BuildContext context) {
    final steps = deliveryProgress(status);
    return _SectionCard(
      title: 'Progression de la livraison',
      children: [
        for (var index = 0; index < steps.length; index++)
          _ProgressStep(step: steps[index], isLast: index == steps.length - 1),
      ],
    );
  }
}

class _ProgressStep extends StatelessWidget {
  const _ProgressStep({required this.step, required this.isLast});

  final DeliveryProgressStep step;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    final isTerminal =
        step.status == DeliveryStatus.cancelled ||
        step.status == DeliveryStatus.failed;
    final color = switch (step.state) {
      DeliveryStepState.completed => AppColors.success,
      DeliveryStepState.current =>
        isTerminal ? AppColors.error : step.status.color,
      DeliveryStepState.optional => AppColors.muted,
      DeliveryStepState.upcoming => AppColors.border,
    };
    final icon = switch (step.state) {
      DeliveryStepState.completed => Icons.check_rounded,
      DeliveryStepState.current =>
        isTerminal ? Icons.close_rounded : Icons.circle,
      DeliveryStepState.optional => Icons.remove_rounded,
      DeliveryStepState.upcoming => Icons.circle_outlined,
    };
    return Row(
      key: ValueKey('progress-${step.status.name}-${step.state.name}'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 30,
          child: Column(
            children: [
              Icon(icon, size: 21, color: color),
              if (!isLast)
                Container(width: 2, height: 30, color: AppColors.border),
            ],
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.only(top: 1, bottom: 18),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    step.status == DeliveryStatus.failed
                        ? 'Échec de livraison'
                        : step.status.label,
                    style: TextStyle(
                      color: step.state == DeliveryStepState.upcoming
                          ? AppColors.muted
                          : null,
                      fontWeight: step.state == DeliveryStepState.current
                          ? FontWeight.w800
                          : FontWeight.w600,
                    ),
                  ),
                ),
                if (step.state == DeliveryStepState.current)
                  const Text(
                    'Actuelle',
                    style: TextStyle(
                      color: AppColors.primary,
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  )
                else if (step.state == DeliveryStepState.optional)
                  const Text(
                    'Optionnelle',
                    style: TextStyle(color: AppColors.muted, fontSize: 12),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _PriceCard extends StatelessWidget {
  const _PriceCard({required this.price});

  final double price;

  @override
  Widget build(BuildContext context) => AppCard(
    child: Row(
      children: [
        const Expanded(child: Text('Tarif appliqué')),
        Text(
          ValueFormatters.xof(price),
          style: Theme.of(context).textTheme.titleLarge
              ?.copyWith(color: AppColors.primary, fontWeight: FontWeight.w800),
        ),
      ],
    ),
  );
}

class _InformationCard extends StatelessWidget {
  const _InformationCard({required this.delivery});

  final Delivery delivery;

  @override
  Widget build(BuildContext context) => _SectionCard(
    title: 'Informations',
    children: [
      _DetailRow(
        label: 'Créée le',
        value: ValueFormatters.frenchDate(delivery.createdAt),
      ),
      _DetailRow(
        label: 'Mise à jour',
        value: ValueFormatters.frenchDate(delivery.updatedAt),
      ),
      if (delivery.assignedAt != null)
        _DetailRow(
          label: 'Assignée le',
          value: ValueFormatters.frenchDate(delivery.assignedAt!),
        ),
      if (delivery.pickedUpAt != null)
        _DetailRow(
          label: 'Récupérée le',
          value: ValueFormatters.frenchDate(delivery.pickedUpAt!),
        ),
      if (delivery.deliveredAt != null)
        _DetailRow(
          label: 'Livrée le',
          value: ValueFormatters.frenchDate(delivery.deliveredAt!),
        ),
      if (delivery.cancelledAt != null)
        _DetailRow(
          label: 'Annulée le',
          value: ValueFormatters.frenchDate(delivery.cancelledAt!),
        ),
      if (delivery.customerNotes != null)
        _DetailRow(label: 'Notes', value: delivery.customerNotes!),
    ],
  );
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({required this.title, required this.children});

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => AppCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(title, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        ...children,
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
    padding: const EdgeInsets.symmetric(vertical: 7),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 118,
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

bool _hasPackageInformation(Delivery delivery) =>
    delivery.packageType != null ||
    delivery.packageDescription != null ||
    delivery.packageWeight != null;

String? _localityName(List<Locality> localities, String id) {
  for (final locality in localities) {
    if (locality.id == id) return locality.name;
  }
  return null;
}

String _detailErrorMessage(Object error) {
  final unwrappedError = _unwrapProviderError(error);
  final apiError = switch (unwrappedError) {
    ApiException exception => exception,
    DioException(error: final ApiException exception) => exception,
    _ => null,
  };
  return switch (apiError?.statusCode) {
    404 => 'Livraison introuvable.',
    403 => 'Vous ne pouvez pas consulter cette livraison.',
    _ => 'Impossible de charger cette livraison.',
  };
}

Object _unwrapProviderError(Object error) {
  var current = error;
  while (current is ProviderException) {
    current = current.exception;
  }
  return current;
}
