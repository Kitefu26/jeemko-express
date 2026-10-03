import { ArrowRight, CheckCircle2, Clock3, PackageOpen, RefreshCw, Truck } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/deliveries/status-badge";
import { calculateDeliveryCounts, deliveryStatusDistribution } from "@/lib/deliveries/dashboard";
import { formatDeliveryDate } from "@/lib/deliveries/formatters";
import { DELIVERY_STATUSES, DELIVERY_STATUS_META, type AdminDelivery } from "@/lib/deliveries/types";

interface DeliveryDashboardProps {
  deliveries: AdminDelivery[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

export function DeliveryDashboard({ deliveries, loading, error, onRetry }: DeliveryDashboardProps) {
  if (loading) return <section className="data-state"><span className="loader" /> Chargement du dashboard…</section>;
  if (error) return <section className="data-state data-state--error" role="alert"><strong>Dashboard indisponible</strong><p>{error}</p><button onClick={onRetry} type="button">Réessayer</button></section>;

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
        <button className="refresh-button" onClick={onRetry} type="button"><RefreshCw size={17} /> Actualiser</button>
      </div>
      <section className="stats-grid" aria-label="Statistiques livraisons">
        {cards.map(({ label, value, icon: Icon }) => <article key={label}><span><Icon size={21} /></span><div><small>{label}</small><strong>{value}</strong></div></article>)}
      </section>
      {deliveries.length === 0 ? (
        <section className="data-state"><strong>Aucune livraison trouvée.</strong><p>Les statistiques apparaîtront dès la première livraison.</p></section>
      ) : (
        <div className="dashboard-grid">
          <section className="distribution-card">
            <div className="section-heading"><div><span className="eyebrow">Répartition</span><h3>Statuts actuels</h3></div></div>
            <div className="distribution-list">
              {DELIVERY_STATUSES.filter((status) => distribution[status]).map((status) => (
                <div key={status}><span>{DELIVERY_STATUS_META[status].label}</span><div><i style={{ width: `${((distribution[status] ?? 0) / maximum) * 100}%` }} /></div><strong>{distribution[status]}</strong></div>
              ))}
            </div>
          </section>
          <section className="recent-card">
            <div className="section-heading"><div><span className="eyebrow">Activité</span><h3>Livraisons récentes</h3></div><Link href="/admin/deliveries">Tout voir <ArrowRight size={15} /></Link></div>
            <div className="recent-list">
              {deliveries.slice(0, 5).map((delivery) => (
                <Link href={`/admin/deliveries?delivery=${delivery.id}`} key={delivery.id}>
                  <div><strong>{delivery.trackingNumber}</strong><span>{delivery.deliveryAddress}</span></div>
                  <StatusBadge status={delivery.status} /><time>{formatDeliveryDate(delivery.createdAt)}</time>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
