import { parseUser, type AdminUser, type LoginCredentials } from "@/lib/auth/types";
import {
  parseAdminDeliveries,
  type AdminDelivery,
  type DeliveryStatus,
} from "@/lib/deliveries/types";
import {
  parseAvailableDrivers,
  type AvailableDriver,
} from "@/lib/drivers/types";

export class AdminApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export class AdminApiClient {
  private sessionFlight: Promise<AdminUser> | null = null;

  login(credentials: LoginCredentials): Promise<AdminUser> {
    return this.request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }).then((body) => parseUser((body as { user?: unknown } | null)?.user));
  }

  restoreSession(): Promise<AdminUser> {
    if (!this.sessionFlight) {
      this.sessionFlight = this.request("/api/auth/session")
        .then((body) => parseUser((body as { user?: unknown } | null)?.user))
        .finally(() => {
          this.sessionFlight = null;
        });
    }
    return this.sessionFlight;
  }

  async logout(): Promise<void> {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {
      // The HttpOnly cookies expire server-side; navigation still clears UI state.
    }
  }

  async getAdminDeliveries(status?: DeliveryStatus): Promise<AdminDelivery[]> {
    const search = status ? `?status=${encodeURIComponent(status)}` : "";
    const body = await this.request(`/api/admin/deliveries${search}`);
    return parseAdminDeliveries(
      (body as { deliveries?: unknown } | null)?.deliveries,
    );
  }

  async getAvailableDrivers(): Promise<AvailableDriver[]> {
    const body = await this.request("/api/admin/drivers/available");
    return parseAvailableDrivers(
      (body as { drivers?: unknown } | null)?.drivers,
    );
  }

  async assignDriver(
    deliveryId: string,
    driverId: string,
  ): Promise<AdminDelivery> {
    const body = await this.request(
      `/api/admin/deliveries/${encodeURIComponent(deliveryId)}/assign`,
      { method: "PATCH", body: JSON.stringify({ driverId }) },
    );
    return parseAdminDeliveries([
      (body as { delivery?: unknown } | null)?.delivery,
    ])[0];
  }

  private async request(path: string, init?: RequestInit): Promise<unknown> {
    let response: Response;
    try {
      response = await fetch(path, {
        ...init,
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", ...init?.headers },
      });
    } catch {
      throw new AdminApiError(0, "Impossible de contacter le serveur.");
    }

    const body = (await response.json().catch(() => null)) as {
      user?: unknown;
      message?: unknown;
    } | null;
    if (!response.ok) {
      throw new AdminApiError(
        response.status,
        typeof body?.message === "string"
          ? body.message
          : "Une erreur inattendue est survenue.",
      );
    }
    return body;
  }
}

export const adminApiClient = new AdminApiClient();
