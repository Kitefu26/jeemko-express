import { API_BASE_URL } from "@/lib/config";
import {
  parseAdminDeliveries,
  type AdminDelivery,
  type DeliveryStatus,
} from "@/lib/deliveries/types";
import {
  parseAvailableDrivers,
  type AvailableDriver,
} from "@/lib/drivers/types";
import {
  parseSession,
  parseTokens,
  parseUser,
  type AdminUser,
  type AuthSession,
  type AuthTokens,
  type LoginCredentials,
} from "@/lib/auth/types";

export class BackendAuthError extends Error {
  constructor(
    public readonly status: number,
    message = "Authentication request failed",
  ) {
    super(message);
    this.name = "BackendAuthError";
  }
}

export interface AuthBackendPort {
  login(credentials: LoginCredentials): Promise<AuthSession>;
  me(accessToken: string): Promise<AdminUser>;
  refresh(refreshToken: string): Promise<AuthTokens>;
  logout(accessToken: string, refreshToken: string): Promise<void>;
  getAdminDeliveries(
    accessToken: string,
    status?: DeliveryStatus,
  ): Promise<AdminDelivery[]>;
  getAvailableDrivers(accessToken: string): Promise<AvailableDriver[]>;
  assignDriver(
    accessToken: string,
    deliveryId: string,
    driverId: string,
  ): Promise<AdminDelivery>;
}

export class AuthBackend implements AuthBackendPort {
  constructor(
    private readonly fetcher: typeof fetch = fetch,
    private readonly baseUrl = API_BASE_URL,
  ) {}

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const value = await this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    return parseSession(value);
  }

  async me(accessToken: string): Promise<AdminUser> {
    const value = await this.request("/auth/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return parseUser(value);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const value = await this.request("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
    return parseTokens(value);
  }

  async logout(accessToken: string, refreshToken: string): Promise<void> {
    await this.request("/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ refreshToken }),
    });
  }

  async getAdminDeliveries(
    accessToken: string,
    status?: DeliveryStatus,
  ): Promise<AdminDelivery[]> {
    const search = status ? `?status=${encodeURIComponent(status)}` : "";
    const value = await this.request(`/admin/deliveries${search}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return parseAdminDeliveries(value);
  }

  async getAvailableDrivers(accessToken: string): Promise<AvailableDriver[]> {
    const value = await this.request("/admin/drivers/available", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return parseAvailableDrivers(value);
  }

  async assignDriver(
    accessToken: string,
    deliveryId: string,
    driverId: string,
  ): Promise<AdminDelivery> {
    const value = await this.request(
      `/admin/deliveries/${encodeURIComponent(deliveryId)}/assign`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ driverId }),
      },
    );
    return parseAdminDeliveries([value])[0];
  }

  private async request(path: string, init: RequestInit = {}): Promise<unknown> {
    let response: Response;
    try {
      response = await this.fetcher(`${this.baseUrl}${path}`, {
        ...init,
        cache: "no-store",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...init.headers,
        },
      });
    } catch {
      throw new BackendAuthError(0, "Backend unavailable");
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        payload &&
        typeof payload === "object" &&
        typeof (payload as { message?: unknown }).message === "string"
          ? (payload as { message: string }).message
          : "Backend request failed";
      throw new BackendAuthError(response.status, message);
    }
    return payload;
  }
}
