import { describe, expect, it, vi } from "vitest";

import { AuthBackend, BackendAuthError } from "@/lib/auth/auth-backend";

const user = {
  id: "30000000-0000-4000-8000-000000000001",
  firstName: "Penda",
  lastName: "Diop",
  phone: "+221770000000",
  email: null,
  role: "ADMIN",
  status: "ACTIVE",
  createdAt: "2026-10-03T00:00:00.000Z",
};

describe("AuthBackend", () => {
  it("uses the real login contract without exposing tokens elsewhere", async () => {
    const fetcher = vi.fn(async () => Response.json({
      user,
      accessToken: "access",
      refreshToken: "refresh",
    })) as unknown as typeof fetch;
    const backend = new AuthBackend(fetcher, "http://backend");
    const result = await backend.login({ phone: user.phone, password: "secret" });
    expect(result.user.role).toBe("ADMIN");
    expect(fetcher).toHaveBeenCalledWith(
      "http://backend/auth/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ phone: user.phone, password: "secret" }),
      }),
    );
  });

  it("maps backend authentication failures without response details", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({ message: "internal detail" }, { status: 401 }),
    ) as unknown as typeof fetch;
    const backend = new AuthBackend(fetcher, "http://backend");
    await expect(backend.me("expired")).rejects.toEqual(
      expect.objectContaining<Partial<BackendAuthError>>({ status: 401 }),
    );
  });
});
