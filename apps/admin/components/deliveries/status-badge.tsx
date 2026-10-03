import {
  DELIVERY_STATUS_META,
  type DeliveryStatus,
} from "@/lib/deliveries/types";

export function StatusBadge({ status }: { status: DeliveryStatus }) {
  const meta = DELIVERY_STATUS_META[status];
  return <span className={`status-badge status-badge--${meta.tone}`}>{meta.label}</span>;
}
