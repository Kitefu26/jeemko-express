final class QuoteLocation {
  const QuoteLocation({
    required this.localityId,
    required this.locality,
    required this.zoneId,
    required this.zone,
  });

  factory QuoteLocation.fromJson(Map<String, Object?> json) => QuoteLocation(
    localityId: _requiredString(json, 'localityId'),
    locality: _requiredString(json, 'locality'),
    zoneId: _requiredString(json, 'zoneId'),
    zone: _requiredString(json, 'zone'),
  );

  final String localityId;
  final String locality;
  final String zoneId;
  final String zone;
}

final class PricingQuote {
  const PricingQuote({
    required this.pickup,
    required this.delivery,
    required this.price,
    required this.currency,
  });

  factory PricingQuote.fromJson(Map<String, Object?> json) {
    final pickup = json['pickup'];
    final delivery = json['delivery'];
    final price = json['price'];
    if (pickup is! Map || delivery is! Map || price is! num) {
      throw const FormatException('Invalid pricing quote');
    }
    return PricingQuote(
      pickup: QuoteLocation.fromJson(Map<String, Object?>.from(pickup)),
      delivery: QuoteLocation.fromJson(Map<String, Object?>.from(delivery)),
      price: price,
      currency: _requiredString(json, 'currency'),
    );
  }

  final QuoteLocation pickup;
  final QuoteLocation delivery;
  final num price;
  final String currency;
}

String _requiredString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String || value.isEmpty) {
    throw FormatException('Missing or invalid $key');
  }
  return value;
}
