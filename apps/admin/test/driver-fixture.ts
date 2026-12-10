import type { AvailableDriver } from "@/lib/drivers/types";

export function driverFixture(
  overrides: Partial<AvailableDriver> = {},
): AvailableDriver {
  return {
    driverId: "50000000-0000-4000-8000-000000000001",
    userId: "30000000-0000-4000-8000-000000000003",
    firstName: "Moussa",
    lastName: "Fall",
    phone: "+221771234567",
    vehicleType: "MOTO",
    vehicleRegistration: "DK-1234-AA",
    avatarUrl: null,
    availability: "AVAILABLE",
    ...overrides,
  };
}
