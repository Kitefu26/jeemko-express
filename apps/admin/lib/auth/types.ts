export type UserRole = "CLIENT" | "DRIVER" | "ADMIN";
export type UserStatus = "ACTIVE" | "SUSPENDED" | "DISABLED";

export interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthSession extends AuthTokens {
  user: AdminUser;
}

export interface LoginCredentials {
  phone: string;
  password: string;
}

export function parseUser(value: unknown): AdminUser {
  if (!value || typeof value !== "object") {
    throw new TypeError("Invalid user response");
  }
  const candidate = value as Record<string, unknown>;
  const role = candidate.role;
  const status = candidate.status;
  if (
    typeof candidate.id !== "string" ||
    typeof candidate.firstName !== "string" ||
    typeof candidate.lastName !== "string" ||
    typeof candidate.phone !== "string" ||
    (candidate.email !== null && typeof candidate.email !== "string") ||
    !["CLIENT", "DRIVER", "ADMIN"].includes(role as string) ||
    !["ACTIVE", "SUSPENDED", "DISABLED"].includes(status as string) ||
    typeof candidate.createdAt !== "string"
  ) {
    throw new TypeError("Invalid user response");
  }
  return candidate as unknown as AdminUser;
}

export function parseTokens(value: unknown): AuthTokens {
  if (!value || typeof value !== "object") {
    throw new TypeError("Invalid token response");
  }
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.accessToken !== "string" ||
    typeof candidate.refreshToken !== "string"
  ) {
    throw new TypeError("Invalid token response");
  }
  return {
    accessToken: candidate.accessToken,
    refreshToken: candidate.refreshToken,
  };
}

export function parseSession(value: unknown): AuthSession {
  return { ...parseTokens(value), user: parseUser((value as AuthSession).user) };
}
