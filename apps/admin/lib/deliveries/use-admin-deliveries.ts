"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { adminApiClient, AdminApiError } from "@/lib/api/admin-api-client";
import type { AdminDelivery, DeliveryStatus } from "@/lib/deliveries/types";

export function useAdminDeliveries(status?: DeliveryStatus) {
  const router = useRouter();
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${status ?? "ALL"}:${reloadKey}`;
  const [result, setResult] = useState<{
    requestKey: string | null;
    deliveries: AdminDelivery[];
    error: string | null;
  }>({ requestKey: null, deliveries: [], error: null });

  useEffect(() => {
    let active = true;
    adminApiClient
      .getAdminDeliveries(status)
      .then((items) => {
        if (active) setResult({ requestKey, deliveries: items, error: null });
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        if (requestError instanceof AdminApiError && requestError.status === 401) {
          router.replace("/login");
          return;
        }
        setResult({
          requestKey,
          deliveries: [],
          error:
            requestError instanceof AdminApiError
              ? requestError.message
              : "Impossible de charger les livraisons.",
        });
      });
    return () => {
      active = false;
    };
  }, [requestKey, router, status]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  return {
    deliveries: result.deliveries,
    loading: result.requestKey !== requestKey,
    error: result.requestKey === requestKey ? result.error : null,
    reload,
  };
}
