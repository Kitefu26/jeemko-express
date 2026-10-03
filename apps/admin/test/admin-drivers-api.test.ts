import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminApiClient } from "@/lib/api/admin-api-client";
import { AuthBackend, BackendAuthError } from "@/lib/auth/auth-backend";
import { publicAdminDataError } from "@/lib/auth/route-errors";
import { parseAvailableDrivers } from "@/lib/drivers/types";
import { deliveryFixture } from "@/test/delivery-fixture";
import { driverFixture } from "@/test/driver-fixture";

describe("admin drivers clients", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("parses and gets available drivers through the BFF", async () => {
    const fetcher = vi.fn(async () => Response.json({ drivers: [driverFixture()] }));
    vi.stubGlobal("fetch", fetcher);
    await expect(new AdminApiClient().getAvailableDrivers()).resolves.toEqual([driverFixture()]);
    expect(fetcher).toHaveBeenCalledWith("/api/admin/drivers/available", expect.objectContaining({ credentials: "same-origin" }));
    expect(() => parseAvailableDrivers([{ ...driverFixture(), availability: "BUSY" }])).toThrow();
  });

  it("sends the exact assignment body through the BFF", async () => {
    const assigned = deliveryFixture({ status: "ASSIGNED", driverId: driverFixture().driverId });
    const fetcher = vi.fn(async () => Response.json({ delivery: assigned }));
    vi.stubGlobal("fetch", fetcher);
    await expect(new AdminApiClient().assignDriver(assigned.id, assigned.driverId!)).resolves.toEqual(assigned);
    expect(fetcher).toHaveBeenCalledWith(
      `/api/admin/deliveries/${assigned.id}/assign`,
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ driverId: assigned.driverId }) }),
    );
  });

  it("uses the backend available and assignment contracts with Bearer", async () => {
    const assigned = deliveryFixture({ status: "ASSIGNED", driverId: driverFixture().driverId });
    const fetcher = vi.fn(async (url: string | URL | Request) =>
      Response.json(String(url).endsWith("/available") ? [driverFixture()] : assigned),
    ) as unknown as typeof fetch;
    const backend = new AuthBackend(fetcher, "http://backend");
    await backend.getAvailableDrivers("access");
    await backend.assignDriver("access", assigned.id, assigned.driverId!);
    expect(fetcher).toHaveBeenNthCalledWith(1, "http://backend/admin/drivers/available", expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer access" }) }));
    expect(fetcher).toHaveBeenNthCalledWith(2, `http://backend/admin/deliveries/${assigned.id}/assign`, expect.objectContaining({ method: "PATCH", body: JSON.stringify({ driverId: assigned.driverId }) }));
  });

  it("maps assignment conflicts to a clear safe message", () => {
    expect(publicAdminDataError(new BackendAuthError(409), "fallback")).toEqual({
      status: 409,
      message: "Cette affectation n’est plus possible. Actualisez les données et réessayez.",
    });
  });
});
