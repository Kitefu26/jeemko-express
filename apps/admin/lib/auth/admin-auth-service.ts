import {
  AuthBackend,
  BackendAuthError,
  type AuthBackendPort,
} from "@/lib/auth/auth-backend";
import type {
  AdminUser,
  AuthSession,
  AuthTokens,
  LoginCredentials,
} from "@/lib/auth/types";
import type {
  AdminDelivery,
  DeliveryStatus,
} from "@/lib/deliveries/types";
import type { AvailableDriver } from "@/lib/drivers/types";

export class AdminAccessError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AdminAccessError";
  }
}

export interface RestoredAdminSession {
  user: AdminUser;
  rotatedTokens?: AuthTokens;
}

export interface AdminDeliveriesResult {
  deliveries: AdminDelivery[];
  rotatedTokens?: AuthTokens;
}

export interface AvailableDriversResult {
  drivers: AvailableDriver[];
  rotatedTokens?: AuthTokens;
}

export interface AssignmentResult {
  delivery: AdminDelivery;
  rotatedTokens?: AuthTokens;
}

export class AdminAuthService {
  private readonly refreshFlights = new Map<string, Promise<AuthTokens>>();

  constructor(private readonly backend: AuthBackendPort = new AuthBackend()) {}

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const session = await this.backend.login(credentials);
    try {
      this.assertAdmin(session.user);
      return session;
    } catch (error) {
      await this.backend
        .logout(session.accessToken, session.refreshToken)
        .catch(() => undefined);
      throw error;
    }
  }

  async restore(
    accessToken: string,
    refreshToken: string,
  ): Promise<RestoredAdminSession> {
    try {
      const user = await this.backend.me(accessToken);
      this.assertAdmin(user);
      return { user };
    } catch (error) {
      if (!(error instanceof BackendAuthError) || error.status !== 401) {
        throw error;
      }
    }

    const rotatedTokens = await this.refreshSingleFlight(refreshToken);
    const user = await this.backend.me(rotatedTokens.accessToken);
    this.assertAdmin(user);
    return { user, rotatedTokens };
  }

  async getDeliveries(
    accessToken: string,
    refreshToken: string,
    status?: DeliveryStatus,
  ): Promise<AdminDeliveriesResult> {
    const result = await this.withRefresh(
      accessToken,
      refreshToken,
      (token) => this.backend.getAdminDeliveries(token, status),
    );
    return {
      deliveries: result.value,
      rotatedTokens: result.rotatedTokens,
    };
  }

  async getAvailableDrivers(
    accessToken: string,
    refreshToken: string,
  ): Promise<AvailableDriversResult> {
    const result = await this.withRefresh(
      accessToken,
      refreshToken,
      (token) => this.backend.getAvailableDrivers(token),
    );
    return { drivers: result.value, rotatedTokens: result.rotatedTokens };
  }

  async assignDriver(
    accessToken: string,
    refreshToken: string,
    deliveryId: string,
    driverId: string,
  ): Promise<AssignmentResult> {
    const result = await this.withRefresh(
      accessToken,
      refreshToken,
      (token) => this.backend.assignDriver(token, deliveryId, driverId),
    );
    return { delivery: result.value, rotatedTokens: result.rotatedTokens };
  }

  async logout(accessToken: string, refreshToken: string): Promise<void> {
    await this.backend.logout(accessToken, refreshToken);
  }

  private refreshSingleFlight(refreshToken: string): Promise<AuthTokens> {
    const current = this.refreshFlights.get(refreshToken);
    if (current) return current;

    const refresh = this.backend
      .refresh(refreshToken)
      .finally(() => this.refreshFlights.delete(refreshToken));
    this.refreshFlights.set(refreshToken, refresh);
    return refresh;
  }

  private async withRefresh<T>(
    accessToken: string,
    refreshToken: string,
    operation: (token: string) => Promise<T>,
  ): Promise<{ value: T; rotatedTokens?: AuthTokens }> {
    try {
      return { value: await operation(accessToken) };
    } catch (error) {
      if (!(error instanceof BackendAuthError) || error.status !== 401) {
        throw error;
      }
    }

    const rotatedTokens = await this.refreshSingleFlight(refreshToken);
    return {
      value: await operation(rotatedTokens.accessToken),
      rotatedTokens,
    };
  }

  private assertAdmin(user: AdminUser): void {
    if (user.role !== "ADMIN") {
      throw new AdminAccessError(
        403,
        "Ce compte n’est pas autorisé à accéder à l’administration.",
      );
    }
    if (user.status !== "ACTIVE") {
      throw new AdminAccessError(403, "Ce compte administrateur est inactif.");
    }
  }
}

export const adminAuthService = new AdminAuthService();
