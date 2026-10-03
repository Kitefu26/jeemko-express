"use client";

import { AvailableDriversView } from "@/components/drivers/available-drivers-view";
import { useAvailableDrivers } from "@/lib/drivers/use-available-drivers";

export default function DriversPage() {
  const state = useAvailableDrivers();
  return <AvailableDriversView {...state} onRetry={state.reload} />;
}
