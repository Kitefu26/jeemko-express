import { NextRequest, NextResponse } from "next/server";

import { adminAuthService } from "@/lib/auth/admin-auth-service";
import { publicAdminDataError } from "@/lib/auth/route-errors";
import {
  clearSessionCookies,
  readSessionCookies,
  writeSessionCookies,
} from "@/lib/auth/session-cookies";

export async function GET(request: NextRequest) {
  const { accessToken, refreshToken } = readSessionCookies(request);
  if (!accessToken || !refreshToken) {
    const response = NextResponse.json({ message: "Session absente." }, { status: 401 });
    clearSessionCookies(response);
    return response;
  }

  try {
    const result = await adminAuthService.getAvailableDrivers(
      accessToken,
      refreshToken,
    );
    const response = NextResponse.json({ drivers: result.drivers });
    if (result.rotatedTokens) writeSessionCookies(response, result.rotatedTokens);
    return response;
  } catch (error) {
    const safe = publicAdminDataError(error, "Impossible de charger les livreurs.");
    const response = NextResponse.json({ message: safe.message }, { status: safe.status });
    if (safe.status === 401 || safe.status === 403) clearSessionCookies(response);
    return response;
  }
}
