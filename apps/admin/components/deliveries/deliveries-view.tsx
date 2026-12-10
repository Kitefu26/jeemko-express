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
  isDeliveryAssignable,
  type AdminDelivery,
  type DeliveryStatus,
} from "@/lib/deliveries/types";
import { Button, Card, Input, Table, Text, Flex, Box, StatusBadge } from "@/components/ui";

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
  const selected = useMemo(() => deliveries.find((delivery) => delivery.id === selectedId) ?? null, [deliveries, selectedId]);
  const assignment = useMemo(() => deliveries.find((delivery) => delivery.id === assignmentId) ?? null, [assignmentId, deliveries]);

  const columns = useMemo<import("@/components/ui/Table").Column<AdminDelivery>[]>(() => [
    {
      key: 'tracking',
      header: 'Tracking',
      accessor: (d) => <strong>{d.trackingNumber}</strong>
    },
    {
      key: 'client',
      header: 'Client',
      accessor: (d) => shortId(d.customerId)
    },
    {
      key: 'pickup',
      header: 'Départ',
      accessor: (d) => d.pickupAddress
    },
    {
      key: 'delivery',
      header: 'Destination',
      accessor: (d) => d.deliveryAddress
    },
    {
      key: 'price',
      header: 'Prix',
      accessor: (d) => formatXof(d.price),
      align: 'right',
      cellClassName: 'font-semibold text-[var(--color-primary)]'
    },
    {
      key: 'status',
      header: 'Statut',
      accessor: (d) => <StatusBadge status={d.status} dot size="sm" />
    },
    {
      key: 'driver',
      header: 'Livreur',
      accessor: (d) => d.driverId ? shortId(d.driverId) : 'Non assigné'
    },
    {
      key: 'date',
      header: 'Date',
      accessor: (d) => formatDeliveryDate(d.createdAt)
    },
    {
      key: 'actions',
      header: 'Actions',
      accessor: (delivery) => (
        <Flex gap="var(--spacing-sm)">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Voir ${delivery.trackingNumber}`}
            onClick={() => setSelectedId(delivery.id)}
          >
            Voir
          </Button>
          {isDeliveryAssignable(delivery.status) && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={`Affecter ${delivery.trackingNumber}`}
              onClick={() => setAssignmentId(delivery.id)}
            >
              Affecter
            </Button>
          )}
        </Flex>
      ),
    },
  ], []);

  return (
    <>
      {/* Toolbar */}
      <Card variant="outlined" padding="md">
        <Flex direction="column" gap="var(--spacing-md)">
          {/* Status Filters */}
          <Flex gap="var(--spacing-sm)" wrap alignItems="center">
            <Text variant="label-sm" style={{ color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>Filtres :</Text>
            {/* Keyboard-accessible filter buttons */}
            <Button
              variant={!selectedStatus ? 'primary' : 'outline'}
              type="button"
              onClick={() => onStatusChange(undefined)}
              aria-pressed={!selectedStatus ? 'true' : 'false'}
              style={{ cursor: 'pointer' }}
            >
              Toutes
            </Button>
            {DELIVERY_STATUSES.map((status) => (
              <Button
                key={status}
                variant={selectedStatus === status ? 'primary' : 'outline'}
                type="button"
                onClick={() => onStatusChange(status)}
                aria-pressed={selectedStatus === status ? 'true' : 'false'}
                style={{ cursor: 'pointer' }}
              >
                {DELIVERY_STATUS_META[status].label}
              </Button>
            ))}
          </Flex>

          {/* Search + Actions */}
          <Flex gap="var(--spacing-md)" wrap alignItems="center">
            {/* Search with type="search" and accessible name */}
            <Input
              type="search"
              placeholder="Tracking, destinataire, adresse…"
              aria-label="Recherche de livraison"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              style={{ maxWidth: '440px', flex: 1 }}
              icon={<Search size={17} />}
              iconPosition="left"
            />
            <Button variant="secondary" onClick={onRetry} disabled={loading} icon={<RefreshCw size={17} />}> Actualiser</Button>
          </Flex>
        </Flex>
      </Card>

      {loading && (
        <Card padding="lg">
          <Flex alignItems="center" justifyContent="center" gap="var(--spacing-md)" style={{ minHeight: '120px' }}>
            <svg className="animate-spin" width={24} height={24} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="var(--color-primary)" strokeWidth="3" />
              <path className="opacity-75" fill="var(--color-primary)" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <Text variant="body-md" style={{ color: 'var(--color-muted)' }}>Chargement des livraisons…</Text>
          </Flex>
        </Card>
      )}

      {!loading && error && (
        <Card variant="outlined" padding="lg" style={{ borderColor: 'var(--color-error)' }}>
          <Flex direction="column" alignItems="center" gap="var(--spacing-md)" style={{ textAlign: 'center', color: 'var(--color-error)' }}>
            <Text variant="heading-md">Chargement impossible</Text>
            <Text variant="body-md">{error}</Text>
            <Button variant="secondary" onClick={onRetry} type="button">Réessayer</Button>
          </Flex>
        </Card>
      )}

      {!loading && !error && filtered.length === 0 && (
        <Card padding="xl">
          <Flex direction="column" alignItems="center" gap="var(--spacing-md)" style={{ textAlign: 'center' }}>
            <Box style={{ width: '64px', height: '64px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-xl)', background: 'var(--color-primary-soft) / 0.1', color: 'var(--color-primary)' }}>
              <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </Box>
            <Flex direction="column" gap="var(--spacing-xs)">
              <Text variant="heading-md">Aucune livraison trouvée.</Text>
              <Text variant="body-md" style={{ color: 'var(--color-muted)' }}>
                {query ? "Modifiez votre recherche." : "Ce filtre ne contient aucune livraison."}
              </Text>
            </Flex>
          </Flex>
        </Card>
      )}

      {!loading && !error && filtered.length > 0 && (
        <Card variant="elevated" padding="none">
          {/* Table Header */}
          <Flex alignItems="center" justifyContent="space-between" gap="var(--spacing-md)" style={{ padding: 'var(--spacing-lg)', borderBottom: '1px solid var(--color-border)' }}>
            <Text variant="label-md" style={{ color: 'var(--color-muted)' }}>
              {filtered.length} livraison{filtered.length > 1 ? 's' : ''}
            </Text>
          </Flex>

          <Table
            columns={columns}
            data={filtered}
            keyAccessor={(d) => d.id}
            rowClassName={(d) => {
              if (d.status === 'DELIVERED') return 'bg-[var(--color-success-bg)]/30';
              if (d.status === 'CANCELLED' || d.status === 'FAILED') return 'bg-[var(--color-error-bg)]/30';
              return '';
            }}
            striped
            hoverable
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
