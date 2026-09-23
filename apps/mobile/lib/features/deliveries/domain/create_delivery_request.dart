final class CreateDeliveryRequest {
  const CreateDeliveryRequest({
    required this.pickupLocalityId,
    required this.pickupAddress,
    required this.pickupLatitude,
    required this.pickupLongitude,
    required this.deliveryLocalityId,
    required this.deliveryAddress,
    required this.deliveryLatitude,
    required this.deliveryLongitude,
    required this.recipientName,
    required this.recipientPhone,
    this.packageType,
    this.packageDescription,
    this.packageWeight,
    this.customerNotes,
  });

  final String pickupLocalityId;
  final String pickupAddress;
  final double pickupLatitude;
  final double pickupLongitude;
  final String deliveryLocalityId;
  final String deliveryAddress;
  final double deliveryLatitude;
  final double deliveryLongitude;
  final String recipientName;
  final String recipientPhone;
  final String? packageType;
  final String? packageDescription;
  final double? packageWeight;
  final String? customerNotes;

  Map<String, Object?> toJson() => {
    'pickupLocalityId': pickupLocalityId,
    'pickupAddress': pickupAddress,
    'pickupLatitude': pickupLatitude,
    'pickupLongitude': pickupLongitude,
    'deliveryLocalityId': deliveryLocalityId,
    'deliveryAddress': deliveryAddress,
    'deliveryLatitude': deliveryLatitude,
    'deliveryLongitude': deliveryLongitude,
    'recipientName': recipientName,
    'recipientPhone': recipientPhone,
    if (packageType != null) 'packageType': packageType,
    if (packageDescription != null) 'packageDescription': packageDescription,
    if (packageWeight != null) 'packageWeight': packageWeight,
    if (customerNotes != null) 'customerNotes': customerNotes,
  };
}
