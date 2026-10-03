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
