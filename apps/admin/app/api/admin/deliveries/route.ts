import { NextRequest, NextResponse } from "next/server";

import { adminAuthService } from "@/lib/auth/admin-auth-service";
import { publicAuthError } from "@/lib/auth/route-errors";
import {
  clearSessionCookies,
  readSessionCookies,
  writeSessionCookies,
} from "@/lib/auth/session-cookies";
import { parseDeliveryStatus } from "@/lib/deliveries/types";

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

  let status;
  const rawStatus = request.nextUrl.searchParams.get("status");
  try {
    status = rawStatus === null ? undefined : parseDeliveryStatus(rawStatus);
  } catch {
    return NextResponse.json(
      { message: "Filtre de statut invalide." },
      { status: 400 },
    );
  }

  try {
    const result = await adminAuthService.getDeliveries(
      accessToken,
      refreshToken,
      status,
    );
    const response = NextResponse.json({ deliveries: result.deliveries });
    if (result.rotatedTokens) {
      writeSessionCookies(response, result.rotatedTokens);
    }
    return response;
  } catch (error) {
    const safe = publicAuthError(error, "session");
    const response = NextResponse.json(
      {
        message:
          safe.status === 500
            ? "Impossible de charger les livraisons."
            : safe.message,
      },
      { status: safe.status },
    );
    if (safe.status === 401 || safe.status === 403) {
      clearSessionCookies(response);
    }
    return response;
  }
}
