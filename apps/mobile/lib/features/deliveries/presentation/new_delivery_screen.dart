import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_colors.dart';
import '../../../core/constants/app_routes.dart';
import '../../../core/formatters/value_formatters.dart';
import '../../../core/widgets/app_feedback.dart';
import '../../../core/widgets/app_layout.dart';
import '../../../core/widgets/app_text_field.dart';
import '../../locations/data/locations_api.dart';
import '../../locations/domain/locality.dart';
import '../data/deliveries_api.dart';
import '../domain/create_delivery_request.dart';
import 'controllers/new_delivery_controller.dart';
import 'delivery_success_screen.dart';

class NewDeliveryScreen extends ConsumerStatefulWidget {
  const NewDeliveryScreen({super.key});

  @override
  ConsumerState<NewDeliveryScreen> createState() => _NewDeliveryScreenState();
}

class _NewDeliveryScreenState extends ConsumerState<NewDeliveryScreen> {
  final _formKey = GlobalKey<FormState>();
  final _pickupAddress = TextEditingController();
  final _pickupLatitude = TextEditingController();
  final _pickupLongitude = TextEditingController();
  final _deliveryAddress = TextEditingController();
  final _deliveryLatitude = TextEditingController();
  final _deliveryLongitude = TextEditingController();
  final _recipientName = TextEditingController();
  final _recipientPhone = TextEditingController();
  final _packageType = TextEditingController();
  final _packageDescription = TextEditingController();
  final _packageWeight = TextEditingController();
  final _notes = TextEditingController();
  var _step = 0;
  var _submitting = false;
  String? _submitError;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        ref.read(newDeliveryControllerProvider.notifier).reset();
      }
    });
  }

  @override
  void dispose() {
    for (final controller in [
      _pickupAddress,
      _pickupLatitude,
      _pickupLongitude,
      _deliveryAddress,
      _deliveryLatitude,
      _deliveryLongitude,
      _recipientName,
      _recipientPhone,
      _packageType,
      _packageDescription,
      _packageWeight,
      _notes,
    ]) {
      controller.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final localities = ref.watch(localitiesProvider);
    final draft = ref.watch(newDeliveryControllerProvider);
    return localities.when(
      loading: () => const AppLoadingIndicator(),
      error: (_, _) => AppErrorView(
        message: 'Impossible de charger les localités.',
        onRetry: () => ref.invalidate(localitiesProvider),
      ),
      data: (items) => Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
          children: [
            _StepIndicator(step: _step),
            const SizedBox(height: 20),
            if (_step == 0) _buildForm(items, draft) else _buildSummary(draft),
          ],
        ),
      ),
    );
  }

  Widget _buildForm(List<Locality> localities, NewDeliveryState draft) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Trajet', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 12),
        _LocalitySelect(
          key: ValueKey('pickup-${draft.pickup?.id}'),
          label: 'Localité de départ',
          localities: localities,
          value: draft.pickup,
          onChanged: ref
              .read(newDeliveryControllerProvider.notifier)
              .selectPickup,
        ),
        const SizedBox(height: 12),
        AppTextField(
          label: 'Adresse exacte de départ',
          controller: _pickupAddress,
          validator: _required,
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: AppTextField(
                label: 'Latitude départ',
                controller: _pickupLatitude,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                  signed: true,
                ),
                validator: (value) => _coordinate(value, -90, 90),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: AppTextField(
                label: 'Longitude départ',
                controller: _pickupLongitude,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                  signed: true,
                ),
                validator: (value) => _coordinate(value, -180, 180),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        _LocalitySelect(
          key: ValueKey('delivery-${draft.delivery?.id}'),
          label: 'Localité de destination',
          localities: localities,
          value: draft.delivery,
          onChanged: ref
              .read(newDeliveryControllerProvider.notifier)
              .selectDelivery,
        ),
        const SizedBox(height: 12),
        AppTextField(
          label: 'Adresse exacte de destination',
          controller: _deliveryAddress,
          validator: _required,
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: AppTextField(
                label: 'Latitude arrivée',
                controller: _deliveryLatitude,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                  signed: true,
                ),
                validator: (value) => _coordinate(value, -90, 90),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: AppTextField(
                label: 'Longitude arrivée',
                controller: _deliveryLongitude,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                  signed: true,
                ),
                validator: (value) => _coordinate(value, -180, 180),
              ),
            ),
          ],
        ),
        const SizedBox(height: 24),
        Text('Destinataire', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 12),
        AppTextField(
          label: 'Nom complet',
          controller: _recipientName,
          validator: _required,
        ),
        const SizedBox(height: 12),
        AppTextField(
          label: 'Téléphone',
          controller: _recipientPhone,
          keyboardType: TextInputType.phone,
          validator: _required,
        ),
        const SizedBox(height: 24),
        Text('Colis', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 12),
        AppTextField(label: 'Type (optionnel)', controller: _packageType),
        const SizedBox(height: 12),
        AppTextField(
          label: 'Description (optionnelle)',
          controller: _packageDescription,
          maxLines: 3,
        ),
        const SizedBox(height: 12),
        AppTextField(
          label: 'Poids en kg (optionnel)',
          controller: _packageWeight,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          validator: _optionalPositive,
        ),
        const SizedBox(height: 12),
        AppTextField(
          label: 'Notes (optionnelles)',
          controller: _notes,
          maxLines: 3,
        ),
        const SizedBox(height: 18),
        _QuotePanel(state: draft),
        const SizedBox(height: 18),
        FilledButton(
          onPressed: draft.hasValidQuote ? _showSummary : null,
          child: const Text('Voir le récapitulatif'),
        ),
      ],
    );
  }

  Widget _buildSummary(NewDeliveryState draft) {
    final quote = draft.quote!;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'Vérifier et confirmer',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: 14),
        AppCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _SummaryLine('Départ', draft.pickup!.name),
              _SummaryLine('Adresse départ', _pickupAddress.text.trim()),
              _SummaryLine('Destination', draft.delivery!.name),
              _SummaryLine('Adresse destination', _deliveryAddress.text.trim()),
              _SummaryLine('Destinataire', _recipientName.text.trim()),
              _SummaryLine('Téléphone', _recipientPhone.text.trim()),
              if (_packageType.text.trim().isNotEmpty)
                _SummaryLine('Colis', _packageType.text.trim()),
              if (_packageDescription.text.trim().isNotEmpty)
                _SummaryLine('Description', _packageDescription.text.trim()),
              if (_notes.text.trim().isNotEmpty)
                _SummaryLine('Notes', _notes.text.trim()),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: AppColors.primary,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Tarif serveur',
                style: TextStyle(color: Colors.white70),
              ),
              const SizedBox(height: 6),
              Text(
                ValueFormatters.xof(quote.price),
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 28,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Le backend recalculera le prix lors de la création.',
                style: TextStyle(color: Colors.white70),
              ),
            ],
          ),
        ),
        if (_submitError != null) ...[
          const SizedBox(height: 12),
          Text(
            _submitError!,
            style: const TextStyle(color: AppColors.error),
            textAlign: TextAlign.center,
          ),
        ],
        const SizedBox(height: 18),
        FilledButton(
          onPressed: _submitting ? null : _create,
          child: _submitting
              ? const SizedBox.square(
                  dimension: 22,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('Confirmer la livraison'),
        ),
        const SizedBox(height: 10),
        OutlinedButton(
          onPressed: _submitting ? null : () => setState(() => _step = 0),
          child: const Text('Modifier les informations'),
        ),
      ],
    );
  }

  void _showSummary() {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final draft = ref.read(newDeliveryControllerProvider);
    if (draft.pickup == null ||
        draft.delivery == null ||
        !draft.hasValidQuote) {
      return;
    }
    setState(() {
      _step = 1;
      _submitError = null;
    });
  }

  Future<void> _create() async {
    if (_submitting) return;
    final draft = ref.read(newDeliveryControllerProvider);
    if (!draft.hasValidQuote ||
        draft.pickup == null ||
        draft.delivery == null) {
      setState(() => _step = 0);
      return;
    }
    setState(() {
      _submitting = true;
      _submitError = null;
    });
    try {
      final delivery = await ref
          .read(deliveriesApiProvider)
          .create(
            CreateDeliveryRequest(
              pickupLocalityId: draft.pickup!.id,
              pickupAddress: _pickupAddress.text.trim(),
              pickupLatitude: double.parse(_pickupLatitude.text.trim()),
              pickupLongitude: double.parse(_pickupLongitude.text.trim()),
              deliveryLocalityId: draft.delivery!.id,
              deliveryAddress: _deliveryAddress.text.trim(),
              deliveryLatitude: double.parse(_deliveryLatitude.text.trim()),
              deliveryLongitude: double.parse(_deliveryLongitude.text.trim()),
              recipientName: _recipientName.text.trim(),
              recipientPhone: _recipientPhone.text.trim(),
              packageType: _optional(_packageType.text),
              packageDescription: _optional(_packageDescription.text),
              packageWeight: _optionalDouble(_packageWeight.text),
              customerNotes: _optional(_notes.text),
            ),
          );
      ref.invalidate(deliveriesProvider);
      ref.invalidate(deliveryDetailProvider(delivery.id));
      if (!mounted) return;
      context.go(
        AppRoutes.clientDeliverySuccess,
        extra: DeliverySuccessData(
          delivery: delivery,
          pickupLocality: draft.pickup!.name,
          deliveryLocality: draft.delivery!.name,
        ),
      );
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _submitting = false;
        _submitError = 'Impossible de créer la livraison. Réessayez.';
      });
    }
  }
}

class _LocalitySelect extends StatelessWidget {
  const _LocalitySelect({
    super.key,
    required this.label,
    required this.localities,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final List<Locality> localities;
  final Locality? value;
  final ValueChanged<Locality?> onChanged;

  @override
  Widget build(BuildContext context) => DropdownButtonFormField<Locality>(
    initialValue: value,
    isExpanded: true,
    decoration: InputDecoration(labelText: label),
    validator: (value) => value == null ? 'Sélection obligatoire.' : null,
    items: localities
        .map(
          (locality) => DropdownMenuItem(
            value: locality,
            child: Text('${locality.name} · ${locality.zone.name}'),
          ),
        )
        .toList(),
    onChanged: onChanged,
  );
}

class _QuotePanel extends StatelessWidget {
  const _QuotePanel({required this.state});

  final NewDeliveryState state;

  @override
  Widget build(BuildContext context) => switch (state.quoteStatus) {
    QuoteStatus.idle => const Text(
      'Sélectionnez les deux localités pour obtenir le tarif.',
      textAlign: TextAlign.center,
    ),
    QuoteStatus.loading => const AppCard(
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          SizedBox.square(
            dimension: 20,
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
          SizedBox(width: 12),
          Text('Calcul du tarif serveur…'),
        ],
      ),
    ),
    QuoteStatus.error => Text(
      state.quoteError!,
      style: const TextStyle(color: AppColors.error),
      textAlign: TextAlign.center,
    ),
    QuoteStatus.success => AppCard(
      child: Column(
        children: [
          const Text('Tarif de livraison'),
          const SizedBox(height: 6),
          Text(
            ValueFormatters.xof(state.quote!.price),
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
              color: AppColors.primary,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            '${state.quote!.pickup.locality} → ${state.quote!.delivery.locality}',
          ),
        ],
      ),
    ),
  };
}

class _StepIndicator extends StatelessWidget {
  const _StepIndicator({required this.step});
  final int step;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      _circle('1', step >= 0),
      Expanded(child: Divider(color: step >= 1 ? AppColors.primary : null)),
      _circle('2', step >= 1),
    ],
  );

  Widget _circle(String label, bool active) => CircleAvatar(
    radius: 16,
    backgroundColor: active ? AppColors.primary : AppColors.border,
    child: Text(label, style: const TextStyle(color: Colors.white)),
  );
}

class _SummaryLine extends StatelessWidget {
  const _SummaryLine(this.label, this.value);
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 7),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 120,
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

String? _required(String? value) =>
    value == null || value.trim().isEmpty ? 'Ce champ est obligatoire.' : null;

String? _coordinate(String? value, double min, double max) {
  final number = double.tryParse(value?.trim() ?? '');
  if (number == null || number < min || number > max) {
    return 'Valeur entre $min et $max.';
  }
  return null;
}

String? _optionalPositive(String? value) {
  if (value == null || value.trim().isEmpty) return null;
  final number = double.tryParse(value.trim());
  return number == null || number <= 0 ? 'Le poids doit être positif.' : null;
}

String? _optional(String value) {
  final trimmed = value.trim();
  return trimmed.isEmpty ? null : trimmed;
}

double? _optionalDouble(String value) {
  final trimmed = value.trim();
  return trimmed.isEmpty ? null : double.parse(trimmed);
}
