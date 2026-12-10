export interface AvailableDriver {
  driverId: string;
  userId: string;
  firstName: string;
  lastName: string;
  phone: string;
  vehicleType: string | null;
  vehicleRegistration: string | null;
  /** Avatar URL du livreur. Peut être null si non fourni ou invalide. */
  avatarUrl: string | null;
  availability: "AVAILABLE";
}

function parseAvatarUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  try {
    const { protocol } = new URL(url);
    return protocol === "https:" || protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

function nullableString(value: unknown, field: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    throw new TypeError(`Invalid available driver ${field}`);
  }
  if (value.trim() === "") return null;
  return value;
}

export function parseAvailableDriver(value: unknown): AvailableDriver {
  if (!value || typeof value !== "object") {
    throw new TypeError("Invalid available driver response");
  }
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.driverId !== "string" ||
    typeof candidate.userId !== "string" ||
    typeof candidate.firstName !== "string" ||
    typeof candidate.lastName !== "string" ||
    typeof candidate.phone !== "string" ||
    candidate.availability !== "AVAILABLE"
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
    avatarUrl: parseAvatarUrl(candidate.avatarUrl),
    availability: candidate.availability,
  };
}

export function parseAvailableDrivers(value: unknown): AvailableDriver[] {
  if (!Array.isArray(value)) {
    throw new TypeError("Invalid available drivers response");
  }
  return value.map(parseAvailableDriver);
}
