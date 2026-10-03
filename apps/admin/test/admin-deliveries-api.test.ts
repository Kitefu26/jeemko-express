import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminApiClient } from "@/lib/api/admin-api-client";
import { AuthBackend } from "@/lib/auth/auth-backend";
import { deliveryFixture } from "@/test/delivery-fixture";

describe("admin deliveries clients", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("calls the BFF without a status filter", async () => {
    const fetcher = vi.fn(async () => Response.json({ deliveries: [deliveryFixture()] }));
    vi.stubGlobal("fetch", fetcher);
    const client = new AdminApiClient();
    await expect(client.getAdminDeliveries()).resolves.toHaveLength(1);
    expect(fetcher).toHaveBeenCalledWith("/api/admin/deliveries", expect.objectContaining({ credentials: "same-origin" }));
  });

  it("forwards a validated status filter to the BFF", async () => {
    const fetcher = vi.fn(async () => Response.json({ deliveries: [] }));
    vi.stubGlobal("fetch", fetcher);
    await new AdminApiClient().getAdminDeliveries("ASSIGNED");
    expect(fetcher).toHaveBeenCalledWith("/api/admin/deliveries?status=ASSIGNED", expect.anything());
  });

  it("calls the real backend contract with Bearer and filter", async () => {
    const fetcher = vi.fn(async () => Response.json([deliveryFixture()])) as unknown as typeof fetch;
    const backend = new AuthBackend(fetcher, "http://backend");
    await backend.getAdminDeliveries("access", "DELIVERED");
    expect(fetcher).toHaveBeenCalledWith("http://backend/admin/deliveries?status=DELIVERED", expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer access" }) }));
  });
});
