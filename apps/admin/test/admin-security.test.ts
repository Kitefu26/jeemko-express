import { NextResponse } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("admin session cookie security", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("keeps both tokens HttpOnly with Lax same-site policy", async () => {
    const { writeSessionCookies } = await import("@/lib/auth/session-cookies");
    const response = NextResponse.json({ user: { id: "public-profile" } });
    writeSessionCookies(response, {
      accessToken: "private-access",
      refreshToken: "private-refresh",
    });
    const cookies = response.headers.get("set-cookie") ?? "";
    const body = await response.text();
    expect(cookies.match(/HttpOnly/g)).toHaveLength(2);
    expect(cookies.match(/SameSite=lax/gi)).toHaveLength(2);
    expect(body).not.toContain("private-access");
    expect(body).not.toContain("private-refresh");
  });

  it("marks both cookies Secure in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { writeSessionCookies } = await import("@/lib/auth/session-cookies");
    const response = NextResponse.json({ ok: true });
    writeSessionCookies(response, {
      accessToken: "access",
      refreshToken: "refresh",
    });
    expect((response.headers.get("set-cookie") ?? "").match(/Secure/g)).toHaveLength(2);
  });
});
