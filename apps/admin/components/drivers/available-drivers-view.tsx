"use client";

import { Bike, RefreshCw, UserRound, MapPin, ShieldCheck, Truck, ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";

import type { AvailableDriver } from "@/lib/drivers/types";
import { Button, Card, CardContent, CardHeader, CardTitle, Text, Flex, Box, Badge, Avatar } from "@/components/ui";

interface AvailableDriversViewProps {
  drivers: AvailableDriver[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

const vehicleIcons: Record<string, React.ReactNode> = {
  MOTO: <Bike size={18} />,
  SCOOTER: <Bike size={18} />,
  VELO: <Bike size={18} />,
  VOITURE: <Truck size={18} />,
};

export function AvailableDriversView({ drivers, loading, error, onRetry }: AvailableDriversViewProps) {
  const stats = useMemo(() => ({
    total: drivers.length,
    available: drivers.filter(d => d.availability === 'AVAILABLE').length,
    busy: drivers.filter(d => d.availability === 'BUSY').length,
    offline: drivers.filter(d => d.availability === 'OFFLINE').length,
  }), [drivers]);

  const [viewMode, setViewMode] = useState<'card' | 'list' | 'compact'>('card');

  return (
    <Flex direction="column" gap="var(--spacing-xl)">
      {/* Header with Stats */}
      <Flex justifyContent="space-between" alignItems="flex-end" wrap gap="var(--spacing-md)">
        <Flex direction="column" gap="var(--spacing-xs)">
          <Text variant="overline" style={{ color: 'var(--color-primary-soft)' }}>Équipe terrain</Text>
          <Text variant="heading-2xl">Livreurs</Text>
          <Text variant="body-md" style={{ color: 'var(--color-muted)' }}>
            {stats.total} livreur{stats.total > 1 ? 's' : ''} enregistré{stats.total > 1 ? 's' : ''} • {stats.available} disponible{stats.available > 1 ? 's' : ''}
          </Text>
        </Flex>
        <Button variant="secondary" onClick={onRetry} disabled={loading} icon={<RefreshCw size={17} />}> Actualiser</Button>
      </Flex>

      {/* Stats Cards */}
      <Flex gap="var(--spacing-lg)" wrap style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
        <Card variant="elevated" padding="md" style={{ flex: 1, minWidth: 0 }}>
          <Flex alignItems="flex-start" justifyContent="space-between">
            <Flex direction="column" gap="var(--spacing-xs)">
              <Text variant="label-sm" style={{ color: 'var(--color-muted)' }}>Total livreurs</Text>
              <Text variant="display-xl" style={{ fontWeight: '800', color: 'var(--color-text)' }}>{stats.total}</Text>
            </Flex>
            <Box style={{ width: '46px', height: '46px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-md)', background: 'var(--color-primary-soft) / 0.1' }}>
              <UserRound size={21} style={{ color: 'var(--color-primary-dark)' }} />
            </Box>
          </Flex>
        </Card>

        <Card variant="elevated" padding="md" style={{ flex: 1, minWidth: 0 }}>
          <Flex alignItems="flex-start" justifyContent="space-between">
            <Flex direction="column" gap="var(--spacing-xs)">
              <Text variant="label-sm" style={{ color: 'var(--color-muted)' }}>Disponibles</Text>
              <Text variant="display-xl" style={{ fontWeight: '800', color: 'var(--color-success)' }}>{stats.available}</Text>
              <Text variant="caption" style={{ color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' }}>
                <ShieldCheck size={12} /> Opérationnels
              </Text>
            </Flex>
            <Box style={{ width: '46px', height: '46px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-md)', background: 'var(--color-success-bg)' }}>
              <ShieldCheck size={21} style={{ color: 'var(--color-success)' }} />
            </Box>
          </Flex>
        </Card>

        <Card variant="elevated" padding="md" style={{ flex: 1, minWidth: 0 }}>
          <Flex alignItems="flex-start" justifyContent="space-between">
            <Flex direction="column" gap="var(--spacing-xs)">
              <Text variant="label-sm" style={{ color: 'var(--color-muted)' }}>En mission</Text>
              <Text variant="display-xl" style={{ fontWeight: '800', color: 'var(--color-warning)' }}>{stats.busy}</Text>
            </Flex>
            <Box style={{ width: '46px', height: '46px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-md)', background: 'var(--color-warning-bg)' }}>
              <Bike size={21} style={{ color: 'var(--color-warning)' }} />
            </Box>
          </Flex>
        </Card>

        <Card variant="elevated" padding="md" style={{ flex: 1, minWidth: 0 }}>
          <Flex alignItems="flex-start" justifyContent="space-between">
            <Flex direction="column" gap="var(--spacing-xs)">
              <Text variant="label-sm" style={{ color: 'var(--color-muted)' }}>Hors ligne</Text>
              <Text variant="display-xl" style={{ fontWeight: '800', color: 'var(--color-muted)' }}>{stats.offline}</Text>
            </Flex>
            <Box style={{ width: '46px', height: '46px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-md)', background: 'var(--color-border) / 0.3' }}>
              <UserRound size={21} style={{ color: 'var(--color-muted)' }} />
            </Box>
          </Flex>
        </Card>
      </Flex>

      {loading && (
        <Flex direction="column" gap="var(--spacing-lg)">
          <Flex alignItems="center" justifyContent="center" gap="var(--spacing-md)" style={{ minHeight: '120px' }}>
            <svg className="animate-spin" width={24} height={24} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="var(--color-primary)" strokeWidth="3" />
              <path className="opacity-75" fill="var(--color-primary)" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <Text variant="body-md" style={{ color: 'var(--color-muted)' }}>Chargement des livreurs…</Text>
          </Flex>
        </Flex>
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

      {!loading && !error && drivers.length === 0 && (
        <Card padding="xl">
          <Flex direction="column" alignItems="center" gap="var(--spacing-md)" style={{ textAlign: 'center' }}>
            <Box style={{ width: '64px', height: '64px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-xl)', background: 'var(--color-primary-soft) / 0.1', color: 'var(--color-primary)' }}>
              <UserRound size={32} />
            </Box>
            <Flex direction="column" gap="var(--spacing-xs)">
              <Text variant="heading-md">Aucun livreur</Text>
              <Text variant="body-md" style={{ color: 'var(--color-muted)' }}>
                Aucun livreur enregistré pour le moment.
              </Text>
            </Flex>
          </Flex>
        </Card>
      )}

      {!loading && !error && drivers.length > 0 && (
        <Flex direction="column" gap="var(--spacing-xl)">
          <Flex gap="var(--spacing-md)" wrap alignItems="center">
            <Text variant="label-md" style={{ color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>Affichage :</Text>
            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value as 'card' | 'list' | 'compact')}
              style={{
                padding: 'var(--spacing-sm) var(--spacing-md)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-surface)',
                color: 'var(--color-text)',
                fontSize: 'var(--typography-font-size-sm)',
                fontFamily: 'var(--typography-font-family-ui)',
                cursor: 'pointer',
              }}
            >
              <option value="card">Cartes</option>
              <option value="list">Liste</option>
              <option value="compact">Compact</option>
            </select>
          </Flex>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--spacing-lg)' }}>
            {drivers.map((driver) => {
              return (
                <Card key={driver.driverId} variant="elevated" padding="md" hoverable style={{ transition: 'box-shadow var(--motion-duration-fast) var(--motion-easing-standard), transform var(--motion-duration-instant) var(--motion-easing-sharp)' }}>
                  <Flex direction="column" gap="var(--spacing-md)">
                    {/* Header */}
                    <Flex alignItems="flex-start" justifyContent="space-between" gap="var(--spacing-md)">
                      <Flex alignItems="center" gap="var(--spacing-md)">
                        <Avatar
                          size="lg"
                          src={driver.avatarUrl}
                          fallback={`${driver.firstName[0]}${driver.lastName[0]}`}
                          status={driver.availability === 'AVAILABLE' ? 'online' : driver.availability === 'BUSY' ? 'busy' : 'offline'}
                        />
                        <Flex direction="column" gap="2" style={{ minWidth: 0, flex: 1 }}>
                          <Flex alignItems="center" gap="var(--spacing-sm)">
                            <Text variant="body-md" style={{ fontWeight: '600', color: 'var(--color-text)' }}>
                              {driver.firstName} {driver.lastName}
                            </Text>
                            <Badge
                              variant={driver.availability === 'AVAILABLE' ? 'success' : driver.availability === 'BUSY' ? 'warning' : 'muted'}
                              dot
                              size="sm"
                            >
                              {driver.availability === 'AVAILABLE' ? 'Disponible' : driver.availability === 'BUSY' ? 'En mission' : 'Hors ligne'}
                            </Badge>
                          </Flex>
                          <Text variant="caption" style={{ color: 'var(--color-muted)' }}>{driver.phone}</Text>
                        </Flex>
                        <Box style={{ width: '40px', height: '40px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-md)', background: 'var(--color-primary-soft) / 0.1', color: 'var(--color-primary-dark)' }}>
                          <UserRound size={20} />
                        </Box>
                      </Flex>

                      {/* Details Grid */}
                      <Flex gap="var(--spacing-lg)" wrap style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
                        <Flex direction="column" gap="var(--spacing-xs)">
                          <Flex alignItems="center" gap="var(--spacing-xs)">
                            <Box style={{ width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-sm)', background: 'var(--color-primary-soft) / 0.1', color: 'var(--color-primary-dark)' }}>
                              <Bike size={15} />
                            </Box>
                            <Text variant="label-xs" style={{ color: 'var(--color-muted)' }}>Véhicule</Text>
                          </Flex>
                          <Text variant="body-sm" style={{ fontWeight: '500', color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {driver.vehicleType ?? 'Non renseigné'}
                          </Text>
                        </Flex>

                        <Flex direction="column" gap="var(--spacing-xs)">
                          <Flex alignItems="center" gap="var(--spacing-xs)">
                            <Box style={{ width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-sm)', background: 'var(--color-secondary-light)', color: 'var(--color-primary-dark)' }}>
                              <MapPin size={15} />
                            </Box>
                            <Text variant="label-xs" style={{ color: 'var(--color-muted)' }}>Immatriculation</Text>
                          </Flex>
                          <Text variant="body-sm" style={{ fontWeight: '500', color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {driver.vehicleRegistration ?? 'Non renseignée'}
                          </Text>
                        </Flex>

                        <Flex direction="column" gap="var(--spacing-xs)">
                          <Flex alignItems="center" gap="var(--spacing-xs)">
                            <Box style={{ width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-sm)', background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
                              <ShieldCheck size={15} />
                            </Box>
                            <Text variant="label-xs" style={{ color: 'var(--color-muted)' }}>Driver ID</Text>
                          </Flex>
                          <Text variant="caption" style={{ fontWeight: '500', color: 'var(--color-text)', fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}>
                            {driver.driverId.slice(0, 8)}…
                          </Text>
                        </Flex>
                      </Flex>

                      {/* Actions */}
                      <Flex justifyContent="flex-end" gap="var(--spacing-sm)" style={{ paddingTop: 'var(--spacing-xs)', borderTop: '1px solid var(--color-border)' }}>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<MapPin size={15} />}
                          style={{ minWidth: 'auto', padding: 'var(--spacing-sm) var(--spacing-md)' }}
                        >
                          Localiser
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<ShieldCheck size={15} />}
                          style={{ minWidth: 'auto', padding: 'var(--spacing-sm) var(--spacing-md)' }}
                        >
                          Assigner
                        </Button>
                      </Flex>
                    </Flex>
                  </Flex>
                </Card>
              );
            })}
          </div>
        </Flex>
      )}
    </Flex>
  );
}