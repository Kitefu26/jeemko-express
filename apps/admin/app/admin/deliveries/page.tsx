import { DeliveriesPageClient } from "@/components/deliveries/deliveries-page-client";

export default async function DeliveriesPage({ searchParams }: { searchParams: Promise<{ delivery?: string }> }) {
  const { delivery } = await searchParams;
  return <DeliveriesPageClient initialDeliveryId={delivery} />;
}
