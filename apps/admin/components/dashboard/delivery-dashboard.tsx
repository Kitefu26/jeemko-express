import { ArrowRight, CheckCircle2, Clock3, PackageOpen, RefreshCw, Truck } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/deliveries/status-badge";
import { calculateDeliveryCounts, deliveryStatusDistribution } from "@/lib/deliveries/dashboard";
import { formatDeliveryDate } from "@/lib/deliveries/formatters";
import { DELIVERY_STATUSES, DELIVERY_STATUS_META, type AdminDelivery } from "@/lib/deliveries/types";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";

interface DeliveryDashboardProps {
  deliveries: AdminDelivery[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

export function DeliveryDashboard({ deliveries, loading, error, onRetry }: DeliveryDashboardProps) {
  if (loading) return <Card><CardContent className="py-8 text-center"><span className="loader mr-2" /> Chargement du dashboard…</CardContent></Card>;
  if (error) return <Card variant="bordered"><CardContent className="py-8 text-center text-[var(--color-error)]"><strong>Dashboard indisponible</strong><p>{error}</p><Button variant="secondary" onClick={onRetry} type="button">Réessayer</Button></CardContent></Card>;

  const counts = calculateDeliveryCounts(deliveries);
  const distribution = deliveryStatusDistribution(deliveries);
  const maximum = Math.max(1, ...Object.values(distribution));
  const cards = [
    { label: "Total livraisons", value: counts.total, icon: PackageOpen },
    { label: "En attente", value: counts.pending, icon: Clock3 },
    { label: "En cours", value: counts.inProgress, icon: Truck },
    { label: "Livrées", value: counts.delivered, icon: CheckCircle2 },
  ];

  return (
    <>
      <div className="dashboard-heading">
        <div><span className="eyebrow">Données opérationnelles</span><h2>Vue des livraisons</h2><p>Indicateurs calculés depuis les livraisons enregistrées.</p></div>
        <Button variant="secondary" onClick={onRetry} type="button" icon={<RefreshCw size={17} />}> Actualiser</Button>
      </div>
      <section className="stats-grid" aria-label="Statistiques livraisons">
        {cards.map(({ label, value, icon: Icon }) => (
          <Card key={label} padding="md">
            <span className="text-[var(--color-primary)]">{<Icon size={21} />}</span>
            <div><small>{label}</small><strong>{value}</strong></div>
          </Card>
        ))}
      </section>
      {deliveries.length === 0 ? (
        <Card padding="lg"><CardContent className="text-center"><strong>Aucune livraison trouvée.</strong><p className="text-[var(--color-muted)]">Les statistiques apparaîtront dès la première livraison.</p></CardContent></Card>
      ) : (
        <div className="dashboard-grid">
          <Card>
            <CardHeader>
              <span className="eyebrow">Répartition</span>
              <CardTitle>Statuts actuels</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="distribution-list">
                {DELIVERY_STATUSES.filter((status) => distribution[status]).map((status) => (
                  <div key={status}><span>{DELIVERY_STATUS_META[status].label}</span><div><i style={{ width: `${((distribution[status] ?? 0) / maximum) * 100}%` }} /></div><strong>{distribution[status]}</strong></div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div><span className="eyebrow">Activité</span><CardTitle>Livraisons récentes</CardTitle></div>
                <Link href="/admin/deliveries" className="text-sm font-semibold text-[var(--color-primary)] flex items-center gap-1">Tout voir <ArrowRight size={15} /></Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="recent-list">
                {deliveries.slice(0, 5).map((delivery) => (
                  <Link href={`/admin/deliveries?delivery=${delivery.id}`} key={delivery.id} className="block">
                    <div><strong>{delivery.trackingNumber}</strong><span className="text-[var(--color-muted)]">{delivery.deliveryAddress}</span></div>
                    <div className="flex items-center gap-2"><StatusBadge status={delivery.status} /><time className="text-xs text-[var(--color-muted)]">{formatDeliveryDate(delivery.createdAt)}</time></div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
