import { parseUser, type AdminUser, type LoginCredentials } from "@/lib/auth/types";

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
    return this.requestUser("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  }

  restoreSession(): Promise<AdminUser> {
    if (!this.sessionFlight) {
      this.sessionFlight = this.requestUser("/api/auth/session").finally(() => {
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

  private async requestUser(path: string, init?: RequestInit): Promise<AdminUser> {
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
    return parseUser(body?.user);
  }
}

export const adminApiClient = new AdminApiClient();
