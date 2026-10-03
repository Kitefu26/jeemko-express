import { describe, expect, it, vi } from "vitest";

import {
  AdminAccessError,
  AdminAuthService,
} from "@/lib/auth/admin-auth-service";
import {
  BackendAuthError,
  type AuthBackendPort,
} from "@/lib/auth/auth-backend";
import type { AdminUser, AuthSession } from "@/lib/auth/types";
import { deliveryFixture } from "@/test/delivery-fixture";

const admin: AdminUser = {
  id: "30000000-0000-4000-8000-000000000001",
  firstName: "Penda",
  lastName: "Diop",
  phone: "+221770000000",
  email: null,
  role: "ADMIN",
  status: "ACTIVE",
  createdAt: "2026-10-03T00:00:00.000Z",
};

function session(user = admin): AuthSession {
  return { user, accessToken: "access", refreshToken: "refresh" };
}

function backend(overrides: Partial<AuthBackendPort> = {}): AuthBackendPort {
  return {
    login: vi.fn(async () => session()),
    me: vi.fn(async () => admin),
    refresh: vi.fn(async () => ({
      accessToken: "new-access",
      refreshToken: "new-refresh",
    })),
    logout: vi.fn(async () => undefined),
    getAdminDeliveries: vi.fn(async () => []),
    getAvailableDrivers: vi.fn(async () => []),
    assignDriver: vi.fn(async () => deliveryFixture({ status: "ASSIGNED" })),
    ...overrides,
  };
}

describe("AdminAuthService", () => {
  it("opens a session only for an active ADMIN", async () => {
    const service = new AdminAuthService(backend());
    await expect(
      service.login({ phone: admin.phone, password: "secret" }),
    ).resolves.toEqual(session());
  });

  it("keeps invalid credentials generic", async () => {
    const service = new AdminAuthService(
      backend({ login: vi.fn(async () => { throw new BackendAuthError(401); }) }),
    );
    await expect(
      service.login({ phone: admin.phone, password: "wrong" }),
    ).rejects.toMatchObject({ status: 401 });
  });

  it.each(["CLIENT", "DRIVER"] as const)(
    "refuses a %s session and revokes it",
    async (role) => {
      const api = backend({
        login: vi.fn(async () => session({ ...admin, role })),
      });
      const service = new AdminAuthService(api);
      await expect(
        service.login({ phone: admin.phone, password: "secret" }),
      ).rejects.toBeInstanceOf(AdminAccessError);
      expect(api.logout).toHaveBeenCalledWith("access", "refresh");
    },
  );

  it.each(["SUSPENDED", "DISABLED"] as const)(
    "refuses and revokes a %s ADMIN session",
    async (status) => {
      const api = backend({
        login: vi.fn(async () => session({ ...admin, status })),
      });
      const service = new AdminAuthService(api);
      await expect(
        service.login({ phone: admin.phone, password: "secret" }),
      ).rejects.toBeInstanceOf(AdminAccessError);
      expect(api.logout).toHaveBeenCalledWith("access", "refresh");
    },
  );

  it("restores an ADMIN profile from /auth/me", async () => {
    const api = backend();
    const service = new AdminAuthService(api);
    await expect(service.restore("access", "refresh")).resolves.toEqual({ user: admin });
    expect(api.me).toHaveBeenCalledWith("access");
  });

  it("rotates tokens once for concurrent expired sessions", async () => {
    const api = backend({
      me: vi.fn(async (token) => {
        if (token === "access") throw new BackendAuthError(401);
        return admin;
      }),
      refresh: vi.fn(async () => {
        await Promise.resolve();
        return { accessToken: "new-access", refreshToken: "new-refresh" };
      }),
    });
    const service = new AdminAuthService(api);
    const [first, second] = await Promise.all([
      service.restore("access", "refresh"),
      service.restore("access", "refresh"),
    ]);
    expect(first.rotatedTokens?.accessToken).toBe("new-access");
    expect(second.user.role).toBe("ADMIN");
    expect(api.refresh).toHaveBeenCalledTimes(1);
  });

  it("rejects the session when refresh fails", async () => {
    const service = new AdminAuthService(
      backend({
        me: vi.fn(async () => { throw new BackendAuthError(401); }),
        refresh: vi.fn(async () => { throw new BackendAuthError(401); }),
      }),
    );
    await expect(service.restore("access", "refresh")).rejects.toMatchObject({
      status: 401,
    });
  });

  it("reuses refresh rotation for an expired admin deliveries request", async () => {
    const getAdminDeliveries = vi.fn(async (token: string) => {
      if (token === "access") throw new BackendAuthError(401);
      return [];
    });
    const service = new AdminAuthService(backend({ getAdminDeliveries }));
    await expect(
      service.getDeliveries("access", "refresh", "PENDING"),
    ).resolves.toMatchObject({
      deliveries: [],
      rotatedTokens: { accessToken: "new-access" },
    });
    expect(getAdminDeliveries).toHaveBeenNthCalledWith(1, "access", "PENDING");
    expect(getAdminDeliveries).toHaveBeenNthCalledWith(2, "new-access", "PENDING");
  });

  it("retries a protected request only once after refresh", async () => {
    const getAdminDeliveries = vi.fn(async () => {
      throw new BackendAuthError(401);
    });
    const service = new AdminAuthService(backend({ getAdminDeliveries }));
    await expect(
      service.getDeliveries("access", "refresh"),
    ).rejects.toMatchObject({ status: 401 });
    expect(getAdminDeliveries).toHaveBeenCalledTimes(2);
  });

  it("delegates logout with both tokens", async () => {
    const api = backend();
    const service = new AdminAuthService(api);
    await service.logout("access", "refresh");
    expect(api.logout).toHaveBeenCalledWith("access", "refresh");
  });
});
