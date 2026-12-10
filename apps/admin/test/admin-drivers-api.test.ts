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
    for (const availability of ["BUSY", "OFFLINE"]) {
      expect(() => parseAvailableDrivers([{ ...driverFixture(), availability }])).toThrow();
    }
  });

  it("normalizes optional avatars and accepts HTTP image URLs", () => {
    const driver = driverFixture();
    const url = "https://example.invalid/driver.png";
    const values = [undefined, null, ` ${url} `, 42, "file:///driver.png"];

    expect(parseAvailableDrivers(values.map((avatarUrl) => ({ ...driver, avatarUrl })))
      .map(({ avatarUrl }) => avatarUrl)).toEqual([null, null, url, null, null]);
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

  it.each([
    [0, 503],
    [400, 400],
    [401, 401],
    [403, 403],
    [404, 404],
    [409, 409],
    [500, 500],
  ])("maps backend status %i without exposing technical details", (backendStatus, publicStatus) => {
    const mapped = publicAdminDataError(
      new BackendAuthError(backendStatus, "private backend stack"),
      "Erreur publique.",
    );
    expect(mapped.status).toBe(publicStatus);
    expect(mapped.message).not.toContain("private backend stack");
  });

  it("maps a browser network failure to a short public error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("private network detail"); }));
    await expect(new AdminApiClient().getAvailableDrivers()).rejects.toMatchObject({
      status: 0,
      message: "Impossible de contacter le serveur.",
    });
  });
});
