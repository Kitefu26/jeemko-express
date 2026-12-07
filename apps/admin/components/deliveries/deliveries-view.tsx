"use client";

import { RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { DeliveryDetail } from "@/components/deliveries/delivery-detail";
import { DriverAssignmentDialog } from "@/components/deliveries/driver-assignment-dialog";
import { searchDeliveries } from "@/lib/deliveries/dashboard";
import { formatDeliveryDate, formatXof, shortId } from "@/lib/deliveries/formatters";
import {
  DELIVERY_STATUSES,
  DELIVERY_STATUS_META,
  type AdminDelivery,
  type DeliveryStatus,
} from "@/lib/deliveries/types";
import { Badge, Button, Card, Input, Table, type Column } from "@/components/ui";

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

  const columns = useMemo<Column<AdminDelivery>[]>(() => [
    { key: 'tracking', header: 'Tracking', accessor: (d) => <strong>{d.trackingNumber}</strong> },
    { key: 'client', header: 'Client', accessor: (d) => shortId(d.customerId) },
    { key: 'pickup', header: 'Départ', accessor: (d) => d.pickupAddress },
    { key: 'delivery', header: 'Destination', accessor: (d) => d.deliveryAddress },
    { key: 'price', header: 'Prix', accessor: (d) => formatXof(d.price), align: 'right', className: 'font-semibold text-[var(--color-primary)]' },
    { key: 'status', header: 'Statut', accessor: (d) => <Badge variant={d.status as 'success' | 'warning' | 'error' | 'info' | 'muted' | 'primary'} dot /> },
    { key: 'driver', header: 'Livreur', accessor: (d) => d.driverId ? shortId(d.driverId) : 'Non assigné' },
    { key: 'date', header: 'Date', accessor: (d) => formatDeliveryDate(d.createdAt) },
  ], []);

  return (
    <>
      <Card variant="bordered" padding="md">
        <div className="filter-row" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          <Badge variant={!selectedStatus ? 'primary' : 'muted'} onClick={() => onStatusChange(undefined)} style={{ cursor: 'pointer' }}>Toutes</Badge>
          {DELIVERY_STATUSES.map((status) => (
            <Badge key={status} variant={selectedStatus === status ? 'primary' : 'muted'} onClick={() => onStatusChange(status)} style={{ cursor: 'pointer' }}>
              {DELIVERY_STATUS_META[status].label}
            </Badge>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <Input
            placeholder="Tracking, destinataire, adresse…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ maxWidth: '440px', flex: 1 }}
            prefixIcon={<Search size={17} />}
          />
          <Button variant="secondary" onClick={onRetry} disabled={loading} icon={<RefreshCw size={17} />}> Actualiser</Button>
        </div>
      </Card>

      {loading && <Card padding="lg"><div className="text-center text-[var(--color-muted)]"><span className="loader mr-2" /> Chargement des livraisons…</div></Card>}
      {!loading && error && <Card variant="bordered" padding="lg"><div className="text-center text-[var(--color-error)]"><strong>Chargement impossible</strong><p>{error}</p><Button variant="secondary" onClick={onRetry} type="button">Réessayer</Button></div></Card>}
      {!loading && !error && filtered.length === 0 && <Card padding="lg"><div className="text-center text-[var(--color-muted)]"><strong>Aucune livraison trouvée.</strong><p>{query ? "Modifiez votre recherche locale." : "Ce filtre ne contient aucune livraison."}</p></div></Card>}

      {!loading && !error && filtered.length > 0 && (
        <Card padding="none">
          <div className="px-4 py-3 border-b border-[var(--color-border)]">
            <strong>{filtered.length} livraison{filtered.length > 1 ? 's' : ''}</strong>
          </div>
          <Table
            columns={columns}
            data={filtered}
            keyAccessor={(d) => d.id}
            selectable
            onSelectionChange={() => {}}
            rowClassName={(d) => {
              if (d.status === 'DELIVERED') return 'bg-[var(--color-success-bg)]/30';
              if (d.status === 'CANCELLED' || d.status === 'FAILED') return 'bg-[var(--color-error-bg)]/30';
              return '';
            }}
          />
        </Card>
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
