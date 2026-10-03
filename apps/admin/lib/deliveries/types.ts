export const DELIVERY_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "ASSIGNED",
  "ACCEPTED",
  "PICKED_UP",
  "IN_TRANSIT",
  "DELIVERED",
  "CANCELLED",
  "FAILED",
] as const;

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export interface AdminDelivery {
  id: string;
  trackingNumber: string;
  customerId: string;
  driverId: string | null;
  pickupLocalityId: string;
  pickupAddress: string;
  pickupLatitude: string;
  pickupLongitude: string;
  deliveryLocalityId: string;
  deliveryAddress: string;
  deliveryLatitude: string;
  deliveryLongitude: string;
  recipientName: string;
  recipientPhone: string;
  packageType: string | null;
  packageDescription: string | null;
  packageWeight: string | null;
  distanceKm: string | null;
  estimatedDurationMinutes: number | null;
  price: string;
  status: DeliveryStatus;
  customerNotes: string | null;
  createdAt: string;
  updatedAt: string;
  assignedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
}

export const DELIVERY_STATUS_META: Record<
  DeliveryStatus,
  { label: string; tone: string }
> = {
  PENDING: { label: "En attente", tone: "warning" },
  CONFIRMED: { label: "Confirmée", tone: "info" },
  ASSIGNED: { label: "Affectée", tone: "violet" },
  ACCEPTED: { label: "Acceptée", tone: "blue" },
  PICKED_UP: { label: "Colis récupéré", tone: "blue" },
  IN_TRANSIT: { label: "En transit", tone: "blue" },
  DELIVERED: { label: "Livrée", tone: "success" },
  CANCELLED: { label: "Annulée", tone: "muted" },
  FAILED: { label: "Échouée", tone: "danger" },
};

export function isDeliveryStatus(value: unknown): value is DeliveryStatus {
  return DELIVERY_STATUSES.includes(value as DeliveryStatus);
}

export function isDeliveryAssignable(status: DeliveryStatus): boolean {
  return status === "PENDING" || status === "CONFIRMED";
}

export function parseDeliveryStatus(value: unknown): DeliveryStatus {
  if (!isDeliveryStatus(value)) throw new TypeError("Invalid delivery status");
  return value;
}

function requiredString(
  candidate: Record<string, unknown>,
  key: keyof AdminDelivery,
): string {
  const value = candidate[key];
  if (typeof value !== "string") throw new TypeError(`Invalid delivery ${key}`);
  return value;
}

function nullableString(
  candidate: Record<string, unknown>,
  key: keyof AdminDelivery,
): string | null {
  const value = candidate[key];
  if (value !== null && typeof value !== "string") {
    throw new TypeError(`Invalid delivery ${key}`);
  }
  return value;
}

export function parseAdminDelivery(value: unknown): AdminDelivery {
  if (!value || typeof value !== "object") {
    throw new TypeError("Invalid delivery response");
  }
  const candidate = value as Record<string, unknown>;
  const estimatedDurationMinutes = candidate.estimatedDurationMinutes;
  if (
    estimatedDurationMinutes !== null &&
    typeof estimatedDurationMinutes !== "number"
  ) {
    throw new TypeError("Invalid delivery estimatedDurationMinutes");
  }

  return {
    id: requiredString(candidate, "id"),
    trackingNumber: requiredString(candidate, "trackingNumber"),
    customerId: requiredString(candidate, "customerId"),
    driverId: nullableString(candidate, "driverId"),
    pickupLocalityId: requiredString(candidate, "pickupLocalityId"),
    pickupAddress: requiredString(candidate, "pickupAddress"),
    pickupLatitude: requiredString(candidate, "pickupLatitude"),
    pickupLongitude: requiredString(candidate, "pickupLongitude"),
    deliveryLocalityId: requiredString(candidate, "deliveryLocalityId"),
    deliveryAddress: requiredString(candidate, "deliveryAddress"),
    deliveryLatitude: requiredString(candidate, "deliveryLatitude"),
    deliveryLongitude: requiredString(candidate, "deliveryLongitude"),
    recipientName: requiredString(candidate, "recipientName"),
    recipientPhone: requiredString(candidate, "recipientPhone"),
    packageType: nullableString(candidate, "packageType"),
    packageDescription: nullableString(candidate, "packageDescription"),
    packageWeight: nullableString(candidate, "packageWeight"),
    distanceKm: nullableString(candidate, "distanceKm"),
    estimatedDurationMinutes,
    price: requiredString(candidate, "price"),
    status: parseDeliveryStatus(candidate.status),
    customerNotes: nullableString(candidate, "customerNotes"),
    createdAt: requiredString(candidate, "createdAt"),
    updatedAt: requiredString(candidate, "updatedAt"),
    assignedAt: nullableString(candidate, "assignedAt"),
    pickedUpAt: nullableString(candidate, "pickedUpAt"),
    deliveredAt: nullableString(candidate, "deliveredAt"),
    cancelledAt: nullableString(candidate, "cancelledAt"),
  };
}

export function parseAdminDeliveries(value: unknown): AdminDelivery[] {
  if (!Array.isArray(value)) throw new TypeError("Invalid deliveries response");
  return value.map(parseAdminDelivery);
}
