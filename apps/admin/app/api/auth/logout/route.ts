import { NextRequest, NextResponse } from "next/server";

import { adminAuthService } from "@/lib/auth/admin-auth-service";
import {
  clearSessionCookies,
  readSessionCookies,
} from "@/lib/auth/session-cookies";

export async function POST(request: NextRequest) {
  const { accessToken, refreshToken } = readSessionCookies(request);
  try {
    if (accessToken && refreshToken) {
      await adminAuthService.logout(accessToken, refreshToken);
    }
  } catch {
    // Local logout must always remain possible.
  }
  const response = NextResponse.json({ success: true });
  clearSessionCookies(response);
  return response;
}
