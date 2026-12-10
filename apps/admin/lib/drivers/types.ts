export type DriverAvailability = 'AVAILABLE' | 'BUSY' | 'OFFLINE';

export interface AvailableDriver {
  driverId: string;
  userId: string;
  firstName: string;
  lastName: string;
  phone: string;
  vehicleType: string | null;
  vehicleRegistration: string | null;
  avatarUrl?: string | null;
  availability: DriverAvailability;
}

function nullableString(value: unknown, field: string): string | null {
  if (value !== null && value !== undefined && typeof value !== "string") {
    throw new TypeError(`Invalid available driver ${field}`);
  }
  return (value as string) ?? null;
}

export function parseAvailableDriver(value: unknown): AvailableDriver {
  if (!value || typeof value !== "object") {
    throw new TypeError("Invalid available driver response");
  }
  const candidate = value as Record<string, unknown>;
  const validAvailabilities: DriverAvailability[] = ['AVAILABLE', 'BUSY', 'OFFLINE'];
  if (
    typeof candidate.driverId !== "string" ||
    typeof candidate.userId !== "string" ||
    typeof candidate.firstName !== "string" ||
    typeof candidate.lastName !== "string" ||
    typeof candidate.phone !== "string" ||
    !validAvailabilities.includes(candidate.availability as DriverAvailability)
  ) {
    throw new TypeError("Invalid available driver response");
  }
  return {
    driverId: candidate.driverId,
    userId: candidate.userId,
    firstName: candidate.firstName,
    lastName: candidate.lastName,
    phone: candidate.phone,
    vehicleType: nullableString(candidate.vehicleType, "vehicleType"),
    vehicleRegistration: nullableString(
      candidate.vehicleRegistration,
      "vehicleRegistration",
    ),
    avatarUrl: nullableString(candidate.avatarUrl, "avatarUrl"),
    availability: candidate.availability as DriverAvailability,
  };
}

export function parseAvailableDrivers(value: unknown): AvailableDriver[] {
  if (!Array.isArray(value)) {
    throw new TypeError("Invalid available drivers response");
  }
  return value.map(parseAvailableDriver);
}
