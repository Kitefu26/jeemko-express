import type { NextRequest, NextResponse } from "next/server";

import type { AuthTokens } from "@/lib/auth/types";

export const ACCESS_COOKIE = "jeemko_admin_access";
export const REFRESH_COOKIE = "jeemko_admin_refresh";

const common = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function readSessionCookies(request: NextRequest): Partial<AuthTokens> {
  return {
    accessToken: request.cookies.get(ACCESS_COOKIE)?.value,
    refreshToken: request.cookies.get(REFRESH_COOKIE)?.value,
  };
}

export function writeSessionCookies(
  response: NextResponse,
  tokens: AuthTokens,
): void {
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    ...common,
    maxAge: 15 * 60,
  });
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...common,
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_COOKIE, "", { ...common, maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { ...common, maxAge: 0 });
}
