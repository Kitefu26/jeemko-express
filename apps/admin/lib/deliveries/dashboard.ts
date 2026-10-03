import type { AdminDelivery, DeliveryStatus } from "@/lib/deliveries/types";

export const IN_PROGRESS_STATUSES: readonly DeliveryStatus[] = [
  "ASSIGNED",
  "ACCEPTED",
  "PICKED_UP",
  "IN_TRANSIT",
];

export interface DeliveryDashboardCounts {
  total: number;
  pending: number;
  inProgress: number;
  delivered: number;
}

export function isDeliveryInProgress(status: DeliveryStatus): boolean {
  return IN_PROGRESS_STATUSES.includes(status);
}

export function calculateDeliveryCounts(
  deliveries: AdminDelivery[],
): DeliveryDashboardCounts {
  return deliveries.reduce<DeliveryDashboardCounts>(
    (counts, delivery) => ({
      total: counts.total + 1,
      pending: counts.pending + Number(delivery.status === "PENDING"),
      inProgress: counts.inProgress + Number(isDeliveryInProgress(delivery.status)),
      delivered: counts.delivered + Number(delivery.status === "DELIVERED"),
    }),
    { total: 0, pending: 0, inProgress: 0, delivered: 0 },
  );
}

export function deliveryStatusDistribution(
  deliveries: AdminDelivery[],
): Partial<Record<DeliveryStatus, number>> {
  return deliveries.reduce<Partial<Record<DeliveryStatus, number>>>((result, item) => {
    result[item.status] = (result[item.status] ?? 0) + 1;
    return result;
  }, {});
}

export function searchDeliveries(
  deliveries: AdminDelivery[],
  query: string,
): AdminDelivery[] {
  const normalized = query.trim().toLocaleLowerCase("fr");
  if (!normalized) return deliveries;
  return deliveries.filter((delivery) =>
    [
      delivery.trackingNumber,
      delivery.customerId,
      delivery.recipientName,
      delivery.recipientPhone,
      delivery.pickupAddress,
      delivery.deliveryAddress,
      delivery.pickupLocalityId,
      delivery.deliveryLocalityId,
    ].some((value) => value.toLocaleLowerCase("fr").includes(normalized)),
  );
}
