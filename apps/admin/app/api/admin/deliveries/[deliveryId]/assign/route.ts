import { NextRequest, NextResponse } from "next/server";

import { adminAuthService } from "@/lib/auth/admin-auth-service";
import { publicAdminDataError } from "@/lib/auth/route-errors";
import {
  clearSessionCookies,
  readSessionCookies,
  writeSessionCookies,
} from "@/lib/auth/session-cookies";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ deliveryId: string }> },
) {
  const { accessToken, refreshToken } = readSessionCookies(request);
  if (!accessToken || !refreshToken) {
    const response = NextResponse.json({ message: "Session absente." }, { status: 401 });
    clearSessionCookies(response);
    return response;
  }

  try {
    const body = (await request.json()) as { driverId?: unknown };
    if (typeof body.driverId !== "string" || !body.driverId.trim()) {
      return NextResponse.json({ message: "Livreur requis." }, { status: 400 });
    }
    const { deliveryId } = await context.params;
    const result = await adminAuthService.assignDriver(
      accessToken,
      refreshToken,
      deliveryId,
      body.driverId,
    );
    const response = NextResponse.json({ delivery: result.delivery });
    if (result.rotatedTokens) writeSessionCookies(response, result.rotatedTokens);
    return response;
  } catch (error) {
    const safe = publicAdminDataError(error, "Impossible d’affecter le livreur.");
    const response = NextResponse.json({ message: safe.message }, { status: safe.status });
    if (safe.status === 401 || safe.status === 403) clearSessionCookies(response);
    return response;
  }
}
