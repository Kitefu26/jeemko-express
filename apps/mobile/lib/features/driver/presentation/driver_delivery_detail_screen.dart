import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_routes.dart';
import '../../../core/errors/api_exception.dart';
import '../../../core/formatters/value_formatters.dart';
import '../../../core/widgets/app_feedback.dart';
import '../../../core/widgets/app_layout.dart';
import '../../deliveries/domain/delivery.dart';
import '../../deliveries/presentation/widgets/delivery_widgets.dart';
import '../data/driver_api.dart';
import '../domain/driver_delivery.dart';

class DriverDeliveryDetailScreen extends ConsumerStatefulWidget {
  const DriverDeliveryDetailScreen({
    super.key,
    required this.deliveryId,
    this.embedded = false,
  });

  final String deliveryId;
  final bool embedded;

  @override
  ConsumerState<DriverDeliveryDetailScreen> createState() =>
      _DriverDeliveryDetailScreenState();
}

class _DriverDeliveryDetailScreenState
    extends ConsumerState<DriverDeliveryDetailScreen> {
  bool _submitting = false;

  @override
  Widget build(BuildContext context) {
    final delivery = ref.watch(driverDeliveryDetailProvider(widget.deliveryId));
    return delivery.when(
      loading: () => const AppLoadingIndicator(),
      error: (_, _) => AppErrorView(
        message: 'Cette course est introuvable ou inaccessible.',
        onRetry: () =>
            ref.invalidate(driverDeliveryDetailProvider(widget.deliveryId)),
      ),
      data: (item) => RefreshIndicator(
        onRefresh: () => _refresh(item.id),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
          children: [
            _Header(delivery: item),
            const SizedBox(height: 14),
            _Section(
              title: 'Trajet',
              children: [
                if (item.pickupLocality != null)
                  _DetailRow(
                    label: 'Localité départ',
                    value: item.pickupLocality!.name,
                  ),
                _DetailRow(label: 'Adresse départ', value: item.pickupAddress),
                if (item.deliveryLocality != null)
                  _DetailRow(
                    label: 'Localité arrivée',
                    value: item.deliveryLocality!.name,
                  ),
                _DetailRow(
                  label: 'Adresse arrivée',
                  value: item.deliveryAddress,
                ),
              ],
            ),
            const SizedBox(height: 14),
            _Section(
              title: 'Destinataire',
              children: [
                _DetailRow(label: 'Nom', value: item.recipientName),
                _DetailRow(label: 'Téléphone', value: item.recipientPhone),
              ],
            ),
            if (_hasPackage(item)) ...[
              const SizedBox(height: 14),
              _Section(
                title: 'Colis',
                children: [
                  if (item.packageType != null)
                    _DetailRow(label: 'Type', value: item.packageType!),
                  if (item.packageDescription != null)
                    _DetailRow(
                      label: 'Description',
                      value: item.packageDescription!,
                    ),
                  if (item.packageWeight != null)
                    _DetailRow(
                      label: 'Poids',
                      value: '${item.packageWeight} kg',
                    ),
                ],
              ),
            ],
            const SizedBox(height: 14),
            _Section(
              title: 'Informations',
              children: [
                _DetailRow(
                  label: 'Créée le',
                  value: ValueFormatters.frenchDate(item.createdAt),
                ),
                if (item.assignedAt != null)
                  _DetailRow(
                    label: 'Assignée le',
                    value: ValueFormatters.frenchDate(item.assignedAt!),
                  ),
                if (item.pickedUpAt != null)
                  _DetailRow(
                    label: 'Récupérée le',
                    value: ValueFormatters.frenchDate(item.pickedUpAt!),
                  ),
                if (item.deliveredAt != null)
                  _DetailRow(
                    label: 'Livrée le',
                    value: ValueFormatters.frenchDate(item.deliveredAt!),
                  ),
                if (item.customerNotes != null)
                  _DetailRow(label: 'Notes', value: item.customerNotes!),
              ],
            ),
            if (driverActionsFor(item.status).isNotEmpty) ...[
              const SizedBox(height: 20),
              _Actions(
                status: item.status,
                submitting: _submitting,
                onAction: (action) => _perform(item, action),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Future<void> _refresh(String id) async {
    final refresh = ref.refresh(driverDeliveryDetailProvider(id).future);
    ref.invalidate(driverDeliveriesProvider);
    ref.invalidate(driverProfileProvider);
    await refresh;
  }

  Future<void> _perform(
    DriverDelivery delivery,
    DriverDeliveryAction action,
  ) async {
    if (_submitting) return;
    setState(() => _submitting = true);
    try {
      await ref.read(driverApiProvider).performAction(delivery.id, action);
      _invalidateDriverData(delivery.id);
      if (!mounted) return;
      final messenger = ScaffoldMessenger.of(context);
      if (action == DriverDeliveryAction.refuse) {
        messenger.showSnackBar(
          const SnackBar(content: Text('Course refusée.')),
        );
        context.go(AppRoutes.driverCourses);
      } else if (action == DriverDeliveryAction.accept) {
        messenger.showSnackBar(
          const SnackBar(content: Text('Course acceptée.')),
        );
        context.go(AppRoutes.driverActive);
      } else if (action == DriverDeliveryAction.deliver) {
        messenger.showSnackBar(
          const SnackBar(content: Text('Livraison terminée.')),
        );
        context.go(AppRoutes.driverActive);
      } else {
        await ref.read(driverDeliveryDetailProvider(delivery.id).future);
      }
    } on DioException catch (error) {
      _invalidateDriverData(delivery.id);
      if (!mounted) return;
      final conflict = error.error is ConflictException;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            conflict
                ? 'La course a changé. Les données ont été actualisées.'
                : 'Impossible d’effectuer cette action.',
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _invalidateDriverData(String id) {
    ref.invalidate(driverProfileProvider);
    ref.invalidate(driverDeliveriesProvider);
    ref.invalidate(driverDeliveryDetailProvider(id));
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.delivery});

  final DriverDelivery delivery;

  @override
  Widget build(BuildContext context) => AppCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Numéro de suivi', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 6),
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: SelectableText(
            delivery.trackingNumber,
            maxLines: 1,
            style: Theme.of(context).textTheme.titleLarge,
          ),
        ),
        const SizedBox(height: 12),
        StatusBadge(label: delivery.status.label, color: delivery.status.color),
      ],
    ),
  );
}

class _Actions extends StatelessWidget {
  const _Actions({
    required this.status,
    required this.submitting,
    required this.onAction,
  });

  final DeliveryStatus status;
  final bool submitting;
  final ValueChanged<DriverDeliveryAction> onAction;

  @override
  Widget build(BuildContext context) {
    final actions = driverActionsFor(status);
    final primary = actions.first;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FilledButton(
          key: ValueKey('driver-action-${primary.name}'),
          onPressed: submitting ? null : () => onAction(primary),
          child: submitting
              ? const SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Text(_actionLabel(primary)),
        ),
        if (actions.length > 1) ...[
          const SizedBox(height: 10),
          OutlinedButton(
            key: const ValueKey('driver-action-refuse'),
            onPressed: submitting
                ? null
                : () => onAction(DriverDeliveryAction.refuse),
            child: const Text('Refuser'),
          ),
        ],
      ],
    );
  }
}

String _actionLabel(DriverDeliveryAction action) => switch (action) {
  DriverDeliveryAction.accept => 'Accepter',
  DriverDeliveryAction.refuse => 'Refuser',
  DriverDeliveryAction.pickUp => 'J’ai récupéré le colis',
  DriverDeliveryAction.startTransit => 'Démarrer la livraison',
  DriverDeliveryAction.deliver => 'Marquer comme livrée',
};

class _Section extends StatelessWidget {
  const _Section({required this.title, required this.children});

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

bool _hasPackage(DriverDelivery delivery) =>
    delivery.packageType != null ||
    delivery.packageDescription != null ||
    delivery.packageWeight != null;
