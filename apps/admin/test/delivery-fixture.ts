import type { AdminDelivery, DeliveryStatus } from "@/lib/deliveries/types";

export function deliveryFixture(
  overrides: Partial<AdminDelivery> = {},
): AdminDelivery {
  return {
    id: "40000000-0000-4000-8000-000000000001",
    trackingNumber: "JMK-20261003-ABC123",
    customerId: "30000000-0000-4000-8000-000000000001",
    driverId: null,
    pickupLocalityId: "10000000-0000-4000-8000-000000000001",
    pickupAddress: "Liberté 6, Dakar",
    pickupLatitude: "14.716000",
    pickupLongitude: "-17.467000",
    deliveryLocalityId: "10000000-0000-4000-8000-000000000002",
    deliveryAddress: "Almadies, Dakar",
    deliveryLatitude: "14.740000",
    deliveryLongitude: "-17.510000",
    recipientName: "Awa Ndiaye",
    recipientPhone: "+221771112233",
    packageType: "Document",
    packageDescription: "Dossier confidentiel",
    packageWeight: "1.50",
    distanceKm: null,
    estimatedDurationMinutes: null,
    price: "2000.00",
    status: "PENDING",
    customerNotes: "Appeler à l’arrivée",
    createdAt: "2026-10-03T10:00:00.000Z",
    updatedAt: "2026-10-03T10:00:00.000Z",
    assignedAt: null,
    pickedUpAt: null,
    deliveredAt: null,
    cancelledAt: null,
    ...overrides,
  };
}

export function deliveryWithStatus(status: DeliveryStatus, index = 1) {
  return deliveryFixture({
    id: `40000000-0000-4000-8000-${index.toString().padStart(12, "0")}`,
    trackingNumber: `JMK-${status}-${index}`,
    status,
  });
}
