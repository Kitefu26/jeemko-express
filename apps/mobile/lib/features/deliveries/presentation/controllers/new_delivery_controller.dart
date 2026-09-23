import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../locations/domain/locality.dart';
import '../../../pricing/data/pricing_api.dart';
import '../../../pricing/domain/pricing_quote.dart';

enum QuoteStatus { idle, loading, success, error }

final class NewDeliveryState {
  const NewDeliveryState({
    this.pickup,
    this.delivery,
    this.quote,
    this.quoteStatus = QuoteStatus.idle,
    this.quoteError,
  });

  final Locality? pickup;
  final Locality? delivery;
  final PricingQuote? quote;
  final QuoteStatus quoteStatus;
  final String? quoteError;

  bool get hasValidQuote => quoteStatus == QuoteStatus.success && quote != null;

  NewDeliveryState copyWith({
    Locality? pickup,
    Locality? delivery,
    PricingQuote? quote,
    QuoteStatus? quoteStatus,
    String? quoteError,
    bool clearPickup = false,
    bool clearDelivery = false,
    bool clearQuote = false,
    bool clearError = false,
  }) => NewDeliveryState(
    pickup: clearPickup ? null : pickup ?? this.pickup,
    delivery: clearDelivery ? null : delivery ?? this.delivery,
    quote: clearQuote ? null : quote ?? this.quote,
    quoteStatus: quoteStatus ?? this.quoteStatus,
    quoteError: clearError ? null : quoteError ?? this.quoteError,
  );
}

final newDeliveryControllerProvider =
    NotifierProvider<NewDeliveryController, NewDeliveryState>(
      NewDeliveryController.new,
    );

final class NewDeliveryController extends Notifier<NewDeliveryState> {
  var _requestId = 0;

  @override
  NewDeliveryState build() => const NewDeliveryState();

  Future<void> selectPickup(Locality? locality) async {
    state = state.copyWith(
      pickup: locality,
      clearPickup: locality == null,
      clearQuote: true,
      quoteStatus: QuoteStatus.idle,
      clearError: true,
    );
    await _loadQuote();
  }

  Future<void> selectDelivery(Locality? locality) async {
    state = state.copyWith(
      delivery: locality,
      clearDelivery: locality == null,
      clearQuote: true,
      quoteStatus: QuoteStatus.idle,
      clearError: true,
    );
    await _loadQuote();
  }

  void reset() {
    _requestId++;
    state = const NewDeliveryState();
  }

  Future<void> _loadQuote() async {
    final requestId = ++_requestId;
    final pickup = state.pickup;
    final delivery = state.delivery;
    if (pickup == null || delivery == null) return;
    state = state.copyWith(
      clearQuote: true,
      quoteStatus: QuoteStatus.loading,
      clearError: true,
    );
    try {
      final quote = await ref
          .read(pricingApiProvider)
          .getQuote(
            pickupLocalityId: pickup.id,
            deliveryLocalityId: delivery.id,
          );
      if (requestId != _requestId ||
          state.pickup?.id != pickup.id ||
          state.delivery?.id != delivery.id) {
        return;
      }
      state = state.copyWith(quote: quote, quoteStatus: QuoteStatus.success);
    } catch (_) {
      if (requestId != _requestId) return;
      state = state.copyWith(
        clearQuote: true,
        quoteStatus: QuoteStatus.error,
        quoteError: 'Aucun tarif disponible pour ce trajet.',
      );
    }
  }
}
