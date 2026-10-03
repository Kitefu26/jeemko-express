"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { adminApiClient, AdminApiError } from "@/lib/api/admin-api-client";
import type { AdminUser, LoginCredentials } from "@/lib/auth/types";

type SessionStatus = "loading" | "authenticated" | "unauthenticated";

interface AdminSessionValue {
  status: SessionStatus;
  user: AdminUser | null;
  login(credentials: LoginCredentials): Promise<string | null>;
  logout(): Promise<void>;
}

const AdminSessionContext = createContext<AdminSessionValue | null>(null);

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [initialPathname] = useState(pathname);
  const [status, setStatus] = useState<SessionStatus>("loading");
  const [user, setUser] = useState<AdminUser | null>(null);

  useEffect(() => {
    let active = true;
    adminApiClient
      .restoreSession()
      .then((restoredUser) => {
        if (!active) return;
        setUser(restoredUser);
        setStatus("authenticated");
        if (initialPathname === "/login") router.replace("/admin");
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setStatus("unauthenticated");
        if (initialPathname.startsWith("/admin")) router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [initialPathname, router]);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      setStatus("loading");
      try {
        const authenticatedUser = await adminApiClient.login(credentials);
        setUser(authenticatedUser);
        setStatus("authenticated");
        router.replace("/admin");
        return null;
      } catch (error) {
        setUser(null);
        setStatus("unauthenticated");
        return error instanceof AdminApiError
          ? error.message
          : "Une erreur inattendue est survenue.";
      }
    },
    [router],
  );

  const logout = useCallback(async () => {
    await adminApiClient.logout();
    setUser(null);
    setStatus("unauthenticated");
    router.replace("/login");
    router.refresh();
  }, [router]);

  const value = useMemo(
    () => ({ status, user, login, logout }),
    [status, user, login, logout],
  );
  return (
    <AdminSessionContext.Provider value={value}>
      {children}
    </AdminSessionContext.Provider>
  );
}

export function useAdminSession(): AdminSessionValue {
  const value = useContext(AdminSessionContext);
  if (!value) throw new Error("AdminSessionProvider is missing");
  return value;
}
