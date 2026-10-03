import { NextRequest, NextResponse } from "next/server";

import { adminAuthService } from "@/lib/auth/admin-auth-service";
import { publicAuthError } from "@/lib/auth/route-errors";
import {
  clearSessionCookies,
  writeSessionCookies,
} from "@/lib/auth/session-cookies";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if (typeof body.phone !== "string" || typeof body.password !== "string") {
      return NextResponse.json(
        { message: "Téléphone et mot de passe requis." },
        { status: 400 },
      );
    }
    const session = await adminAuthService.login({
      phone: body.phone.trim(),
      password: body.password,
    });
    const response = NextResponse.json({ user: session.user });
    writeSessionCookies(response, session);
    return response;
  } catch (error) {
    const safe = publicAuthError(error, "login");
    const response = NextResponse.json({ message: safe.message }, { status: safe.status });
    clearSessionCookies(response);
    return response;
  }
}
