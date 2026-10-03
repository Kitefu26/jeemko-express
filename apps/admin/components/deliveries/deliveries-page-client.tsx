"use client";

import { useState } from "react";

import { DeliveriesView } from "@/components/deliveries/deliveries-view";
import type { DeliveryStatus } from "@/lib/deliveries/types";
import { useAdminDeliveries } from "@/lib/deliveries/use-admin-deliveries";

export function DeliveriesPageClient({ initialDeliveryId }: { initialDeliveryId?: string }) {
  const [status, setStatus] = useState<DeliveryStatus>();
  const state = useAdminDeliveries(status);
  return <DeliveriesView {...state} initialDeliveryId={initialDeliveryId} selectedStatus={status} onDeliveriesChanged={state.reload} onRetry={state.reload} onStatusChange={setStatus} />;
}
