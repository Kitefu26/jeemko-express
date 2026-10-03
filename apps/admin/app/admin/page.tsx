"use client";

import { DeliveryDashboard } from "@/components/dashboard/delivery-dashboard";
import { useAdminDeliveries } from "@/lib/deliveries/use-admin-deliveries";

export default function AdminDashboardPage() {
  const state = useAdminDeliveries();
  return <DeliveryDashboard {...state} onRetry={state.reload} />;
}
