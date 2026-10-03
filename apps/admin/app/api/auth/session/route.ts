import { NextRequest, NextResponse } from "next/server";

import { adminAuthService } from "@/lib/auth/admin-auth-service";
import { publicAuthError } from "@/lib/auth/route-errors";
import {
  clearSessionCookies,
  readSessionCookies,
  writeSessionCookies,
} from "@/lib/auth/session-cookies";

export async function GET(request: NextRequest) {
  const { accessToken, refreshToken } = readSessionCookies(request);
  if (!accessToken || !refreshToken) {
    const response = NextResponse.json(
      { message: "Session absente." },
      { status: 401 },
    );
    clearSessionCookies(response);
    return response;
  }

  try {
    const restored = await adminAuthService.restore(accessToken, refreshToken);
    const response = NextResponse.json({ user: restored.user });
    if (restored.rotatedTokens) {
      writeSessionCookies(response, restored.rotatedTokens);
    }
    return response;
  } catch (error) {
    const safe = publicAuthError(error, "session");
    const response = NextResponse.json({ message: safe.message }, { status: safe.status });
    clearSessionCookies(response);
    return response;
  }
}
