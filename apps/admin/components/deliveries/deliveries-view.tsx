"use client";

import { Eye, RefreshCw, Search, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";

import { DeliveryDetail } from "@/components/deliveries/delivery-detail";
import { DriverAssignmentDialog } from "@/components/deliveries/driver-assignment-dialog";
import { StatusBadge } from "@/components/deliveries/status-badge";
import { searchDeliveries } from "@/lib/deliveries/dashboard";
import { formatDeliveryDate, formatXof, shortId } from "@/lib/deliveries/formatters";
import {
  DELIVERY_STATUSES,
  DELIVERY_STATUS_META,
  isDeliveryAssignable,
  type AdminDelivery,
  type DeliveryStatus,
} from "@/lib/deliveries/types";

interface DeliveriesViewProps {
  deliveries: AdminDelivery[];
  selectedStatus?: DeliveryStatus;
  loading: boolean;
  error: string | null;
  initialDeliveryId?: string;
  onStatusChange(status?: DeliveryStatus): void;
  onRetry(): void;
  onDeliveriesChanged?(): void;
}

export function DeliveriesView({ deliveries, selectedStatus, loading, error, initialDeliveryId, onStatusChange, onRetry, onDeliveriesChanged }: DeliveriesViewProps) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(initialDeliveryId ?? null);
  const [assignmentId, setAssignmentId] = useState<string | null>(null);
  const filtered = useMemo(() => searchDeliveries(deliveries, query), [deliveries, query]);
  const selected = useMemo(
    () => deliveries.find((delivery) => delivery.id === selectedId) ?? null,
    [deliveries, selectedId],
  );
  const assignment = useMemo(
    () => deliveries.find((delivery) => delivery.id === assignmentId) ?? null,
    [assignmentId, deliveries],
  );

  return (
    <>
      <section className="delivery-toolbar" aria-label="Filtres livraisons">
        <div className="filter-row">
          <button className={!selectedStatus ? "active" : undefined} onClick={() => onStatusChange(undefined)} type="button">Toutes</button>
          {DELIVERY_STATUSES.map((status) => (
            <button className={selectedStatus === status ? "active" : undefined} key={status} onClick={() => onStatusChange(status)} type="button">
              {DELIVERY_STATUS_META[status].label}
            </button>
          ))}
        </div>
        <div className="toolbar-actions">
          <label className="delivery-search">
            <Search size={17} /><span className="sr-only">Rechercher</span>
            <input onChange={(event) => setQuery(event.target.value)} placeholder="Tracking, destinataire, adresse…" type="search" value={query} />
          </label>
          <button className="refresh-button" disabled={loading} onClick={onRetry} type="button"><RefreshCw size={17} /> Actualiser</button>
        </div>
      </section>
      {loading && <section className="data-state" aria-live="polite"><span className="loader" /> Chargement des livraisons…</section>}
      {!loading && error && (
        <section className="data-state data-state--error" role="alert"><strong>Chargement impossible</strong><p>{error}</p><button onClick={onRetry} type="button">Réessayer</button></section>
      )}
      {!loading && !error && filtered.length === 0 && (
        <section className="data-state"><strong>Aucune livraison trouvée.</strong><p>{query ? "Modifiez votre recherche locale." : "Ce filtre ne contient aucune livraison."}</p></section>
      )}
      {!loading && !error && filtered.length > 0 && (
        <section className="delivery-table-card">
          <div className="table-summary"><strong>{filtered.length} livraison{filtered.length > 1 ? "s" : ""}</strong><span>Tri serveur : plus récentes d’abord</span></div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Tracking</th><th>Client</th><th>Départ</th><th>Destination</th><th>Prix</th><th>Statut</th><th>Livreur</th><th>Date</th><th><span className="sr-only">Action</span></th></tr></thead>
              <tbody>{filtered.map((delivery) => (
                <tr key={delivery.id}>
                  <td><strong>{delivery.trackingNumber}</strong></td>
                  <td title={delivery.customerId}>{shortId(delivery.customerId)}</td>
                  <td>{delivery.pickupAddress}</td><td>{delivery.deliveryAddress}</td>
                  <td className="price-cell">{formatXof(delivery.price)}</td>
                  <td><StatusBadge status={delivery.status} /></td>
                  <td title={delivery.driverId ?? undefined}>{delivery.driverId ? shortId(delivery.driverId) : "Non assigné"}</td>
                  <td>{formatDeliveryDate(delivery.createdAt)}</td>
                  <td><div className="row-actions"><button aria-label={`Voir ${delivery.trackingNumber}`} className="icon-button" onClick={() => setSelectedId(delivery.id)} type="button"><Eye size={18} /></button>{isDeliveryAssignable(delivery.status) && <button aria-label={`Affecter ${delivery.trackingNumber}`} className="assign-row-button" onClick={() => setAssignmentId(delivery.id)} type="button"><UserPlus size={16} /> Affecter</button>}</div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}
      {selected && <DeliveryDetail delivery={selected} onClose={() => setSelectedId(null)} />}
      {assignment && (
        <DriverAssignmentDialog
          delivery={assignment}
          onClose={() => setAssignmentId(null)}
          onConflict={() => onDeliveriesChanged?.()}
          onSuccess={() => {
            setAssignmentId(null);
            onDeliveriesChanged?.();
          }}
        />
      )}
    </>
  );
}
