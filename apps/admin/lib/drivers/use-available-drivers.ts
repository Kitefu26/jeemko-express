"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { adminApiClient, AdminApiError } from "@/lib/api/admin-api-client";
import type { AvailableDriver } from "@/lib/drivers/types";

export function useAvailableDrivers() {
  const router = useRouter();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<{
    requestKey: number | null;
    drivers: AvailableDriver[];
    error: string | null;
  }>({ requestKey: null, drivers: [], error: null });

  useEffect(() => {
    let active = true;
    adminApiClient
      .getAvailableDrivers()
      .then((drivers) => {
        if (active) setResult({ requestKey: reloadKey, drivers, error: null });
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        if (requestError instanceof AdminApiError && requestError.status === 401) {
          router.replace("/login");
          return;
        }
        setResult({
          requestKey: reloadKey,
          drivers: [],
          error:
            requestError instanceof AdminApiError
              ? requestError.message
              : "Impossible de charger les livreurs.",
        });
      });
    return () => {
      active = false;
    };
  }, [reloadKey, router]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  return {
    drivers: result.drivers,
    loading: result.requestKey !== reloadKey,
    error: result.requestKey === reloadKey ? result.error : null,
    reload,
  };
}
