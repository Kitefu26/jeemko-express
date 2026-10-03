import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "@/proxy";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth/session-cookies";

describe("admin route protection", () => {
  it("redirects an unauthenticated request to /login", () => {
    const response = proxy(new NextRequest("http://localhost/admin"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost/login?next=%2Fadmin",
    );
  });

  it("lets a cookie-backed session reach /admin", () => {
    const request = new NextRequest("http://localhost/admin", {
      headers: {
        cookie: `${ACCESS_COOKIE}=access; ${REFRESH_COOKIE}=refresh`,
      },
    });
    expect(proxy(request).status).toBe(200);
  });
});
