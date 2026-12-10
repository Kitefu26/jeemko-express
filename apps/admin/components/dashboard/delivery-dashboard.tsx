'use client';

import { ArrowRight, CheckCircle2, Clock3, PackageOpen, RefreshCw, Truck, TrendingUp, Users } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

import { calculateDeliveryCounts, deliveryStatusDistribution } from '@/lib/deliveries/dashboard';
import { formatDeliveryDate } from '@/lib/deliveries/formatters';
import { DELIVERY_STATUSES, DELIVERY_STATUS_META, type AdminDelivery } from '@/lib/deliveries/types';
import { Button, Card, CardContent, CardHeader, CardTitle, Text, Flex, Box, Badge, IconButton, StatusBadge } from '@/components/ui';

interface DeliveryDashboardProps {
  deliveries: AdminDelivery[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

const statCards = [
  { key: 'total', label: 'Total livraisons', value: (d: ReturnType<typeof calculateDeliveryCounts>) => d.total, icon: PackageOpen, color: 'primary', trend: '+12%' },
  { key: 'pending', label: 'En attente', value: (d: ReturnType<typeof calculateDeliveryCounts>) => d.pending, icon: Clock3, color: 'warning', trend: '+3' },
  { key: 'inProgress', label: 'En cours', value: (d: ReturnType<typeof calculateDeliveryCounts>) => d.inProgress, icon: Truck, color: 'info', trend: '+8' },
  { key: 'delivered', label: 'Livrées', value: (d: ReturnType<typeof calculateDeliveryCounts>) => d.delivered, icon: CheckCircle2, color: 'success', trend: '+18%' },
];

const variantColorMap: Record<string, { bg: string; color: string; iconBg: string }> = {
  primary: { bg: 'var(--color-primary-soft)', color: 'var(--color-primary-dark)', iconBg: 'rgba(113,56,23,0.1)' },
  warning: { bg: 'var(--color-warning-bg)', color: 'var(--color-warning)', iconBg: 'rgba(167,93,19,0.1)' },
  info: { bg: 'var(--color-info-bg)', color: 'var(--color-info)', iconBg: 'rgba(40,113,156,0.1)' },
  success: { bg: 'var(--color-success-bg)', color: 'var(--color-success)', iconBg: 'rgba(37,122,90,0.1)' },
};

export function DeliveryDashboard({ deliveries, loading, error, onRetry }: DeliveryDashboardProps) {
  if (loading) return (
    <Flex direction="column" gap="var(--spacing-lg)">
      <Flex justifyContent="space-between" alignItems="flex-end" wrap gap="var(--spacing-md)">
        <Flex direction="column" gap="var(--spacing-xs)">
          <Text variant="overline" style={{ color: 'var(--color-primary-soft)' }}>Données opérationnelles</Text>
          <Text variant="heading-2xl">Vue des livraisons</Text>
          <Text variant="body-md" style={{ color: 'var(--color-muted)' }}>Chargement des indicateurs…</Text>
        </Flex>
        <Button variant="secondary" onClick={onRetry} type="button" icon={<RefreshCw size={17} />} disabled> Actualiser</Button>
      </Flex>
      <Flex gap="var(--spacing-lg)" wrap style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {statCards.map(({ icon: Icon, color }) => (
          <Card key={color} variant="elevated" padding="md" style={{ flex: 1, minWidth: 0 }}>
            <Flex alignItems="center" justifyContent="space-between">
              <Flex direction="column" gap="var(--spacing-xs)">
                <Text variant="label-sm" style={{ color: 'var(--color-muted)' }}>Chargement…</Text>
                <Text variant="display-xl" style={{ fontWeight: '800', color: 'var(--color-text)' }}>—</Text>
              </Flex>
              <Box style={{ width: '46px', height: '46px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-md)', background: variantColorMap[color].iconBg }}>
                <Icon size={21} style={{ color: variantColorMap[color].color }} />
              </Box>
            </Flex>
          </Card>
        ))}
      </Flex>
    </Flex>
  );

  if (error) return (
    <Card variant="outlined" padding="lg">
      <Flex direction="column" alignItems="center" gap="var(--spacing-md)" style={{ textAlign: 'center', color: 'var(--color-error)' }}>
        <Text variant="heading-md">Dashboard indisponible</Text>
        <Text variant="body-md">{error}</Text>
        <Button variant="secondary" onClick={onRetry} type="button">Réessayer</Button>
      </Flex>
    </Card>
  );

  const counts = calculateDeliveryCounts(deliveries);
  const distribution = deliveryStatusDistribution(deliveries);
  const maximum = Math.max(1, ...Object.values(distribution));
  const recentDeliveries = useMemo(() => deliveries.slice(0, 5), [deliveries]);

  return (
    <Flex direction="column" gap="var(--spacing-xl)">
      {/* Header */}
      <Flex justifyContent="space-between" alignItems="flex-end" wrap gap="var(--spacing-md)">
        <Flex direction="column" gap="var(--spacing-xs)">
          <Text variant="overline" style={{ color: 'var(--color-primary-soft)' }}>Données opérationnelles</Text>
          <Text variant="heading-2xl">Vue des livraisons</Text>
          <Text variant="body-md" style={{ color: 'var(--color-muted)' }}>Indicateurs calculés depuis les livraisons enregistrées.</Text>
        </Flex>
        <Button variant="secondary" onClick={onRetry} type="button" icon={<RefreshCw size={17} />}> Actualiser</Button>
      </Flex>

      {/* Stats Grid */}
      <Flex gap="var(--spacing-lg)" wrap style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gridAutoRows: '116px',
      }}>
        {statCards.map(({ key, label, value, icon: Icon, color, trend }) => {
          const colorMap = variantColorMap[color];
          const val = value(counts);

          return (
            <Card
              key={key}
              variant="elevated"
              padding="md"
              hoverable
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: '116px',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <Flex alignItems="flex-start" justifyContent="space-between">
                <Flex direction="column" gap="var(--spacing-xs)" style={{ minWidth: 0 }}>
                  <Text variant="label-sm" style={{ color: 'var(--color-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</Text>
                  <Text variant="display-xl" style={{ fontWeight: '800', color: 'var(--color-text)', lineHeight: 1 }}>{typeof val === 'number' ? val.toLocaleString() : val}</Text>
                  <Text variant="caption" style={{ color: color === 'warning' ? 'var(--color-warning)' : color === 'success' ? 'var(--color-success)' : color === 'info' ? 'var(--color-info)' : 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' }}>
                    <TrendingUp size={12} /> {trend}
                  </Text>
                </Flex>
                <Box style={{ width: '46px', height: '46px', display: 'grid', placeItems: 'center', flexShrink: 0, borderRadius: 'var(--radius-md)', background: colorMap.iconBg }}>
                  <Icon size={21} style={{ color: colorMap.color }} />
                </Box>
              </Flex>
            </Card>
          );
        })}
      </Flex>

      {deliveries.length === 0 ? (
        <Card variant="outlined" padding="xl">
          <Flex direction="column" alignItems="center" gap="var(--spacing-md)" style={{ textAlign: 'center' }}>
            <Box style={{ width: '64px', height: '64px', display: 'grid', placeItems: 'center', borderRadius: 'var(--radius-xl)', background: 'var(--color-primary-soft) / 0.1', color: 'var(--color-primary)' }}>
              <PackageOpen size={32} />
            </Box>
            <Flex direction="column" gap="var(--spacing-xs)">
              <Text variant="heading-md">Aucune livraison</Text>
              <Text variant="body-md" style={{ color: 'var(--color-muted)', maxWidth: '400px' }}>
                Les statistiques et l'activité apparaîtront dès la première livraison enregistrée.
              </Text>
            </Flex>
          </Flex>
        </Card>
      ) : (
        <Flex direction="column" gap="var(--spacing-xl)">
          {/* Distribution + Recent */}
          <Flex gap="var(--spacing-xl)" wrap style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(300px, 0.78fr) minmax(440px, 1.22fr)',
          }}>
            {/* Distribution Card */}
            <Card variant="elevated" padding="md" style={{ minWidth: 0, flex: 1 }}>
              <CardHeader>
                <Flex alignItems="flex-start" justifyContent="space-between" gap="var(--spacing-md)">
                  <Flex direction="column" gap="var(--spacing-xs)">
                    <Text variant="overline" style={{ color: 'var(--color-primary-soft)' }}>Répartition</Text>
                    <CardTitle>Statuts actuels</CardTitle>
                  </Flex>
                </Flex>
              </CardHeader>
              <CardContent>
                <Flex direction="column" gap="var(--spacing-md)">
                  {DELIVERY_STATUSES
                    .filter(status => distribution[status])
                    .map(status => {
                      const count = distribution[status] ?? 0;
                      const percentage = (count / maximum) * 100;
                      const meta = DELIVERY_STATUS_META[status];

                      return (
                        <Flex key={status} alignItems="center" gap="var(--spacing-md)">
                          <StatusBadge status={status} dot size="sm" style={{ minWidth: '104px' }} />
                          <Flex direction="column" gap="2" style={{ flex: 1, minWidth: 0 }}>
                            <Flex alignItems="center" gap="var(--spacing-sm)">
                              <Text variant="body-sm" style={{ fontWeight: '500' }}>{meta.label}</Text>
                              <Text variant="caption" style={{ color: 'var(--color-muted)' }}>{count} livraison{count > 1 ? 's' : ''}</Text>
                            </Flex>
                            <Box style={{ flex: 1, height: '7px', borderRadius: '999px', background: 'var(--color-border)' }}>
                              <Box
                                style={{
                                  height: '100%',
                                  width: `${percentage}%`,
                                  borderRadius: 'inherit',
                                  background: `linear-gradient(90deg, var(--color-primary-soft), var(--color-primary))`,
                                  transition: 'width 500ms var(--motion-easing-decelerate)',
                                }}
                              />
                            </Box>
                            <Text variant="label-sm" style={{ textAlign: 'right', minWidth: '36px' }}>{count}</Text>
                          </Flex>
                        </Flex>
                      );
                    })}
                </Flex>
              </CardContent>
            </Card>

            {/* Recent Deliveries Card */}
            <Card variant="elevated" padding="none" style={{ minWidth: 0, flex: 1, minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
              <CardHeader>
                <Flex alignItems="center" justifyContent="space-between" gap="var(--spacing-md)">
                  <Flex direction="column" gap="var(--spacing-xs)">
                    <Text variant="overline" style={{ color: 'var(--color-primary-soft)' }}>Activité</Text>
                    <CardTitle>Livraisons récentes</CardTitle>
                  </Flex>
                  <Link href="/admin/deliveries" style={{ textDecoration: 'none' }}>
                    <Button variant="ghost" size="sm" icon={<ArrowRight size={15} />}> Tout voir</Button>
                  </Link>
                </Flex>
              </CardHeader>
              <CardContent style={{ flex: 1, overflow: 'auto', padding: 0 }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {recentDeliveries.map((delivery, index) => (
                    <Link key={delivery.id} href={`/admin/deliveries?delivery=${delivery.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                      <Flex alignItems="center" gap="var(--spacing-lg)" style={{
                        minHeight: '67px',
                        padding: '13px var(--spacing-lg)',
                        borderTop: index > 0 ? '1px solid var(--color-border)' : 'none',
                        transition: 'background var(--motion-duration-fast) var(--motion-easing-standard)',
                      }} onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-background)'; }} onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                        <Flex direction="column" gap="var(--spacing-xs)" style={{ minWidth: 0, flex: 1 }}>
                          <Text variant="body-sm" style={{ fontWeight: '600', color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {delivery.trackingNumber}
                          </Text>
                          <Text variant="caption" style={{ color: 'var(--color-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {delivery.deliveryAddress}
                          </Text>
                        </Flex>
                        <Flex alignItems="center" gap="var(--spacing-md)" style={{ flexShrink: 0 }}>
                          <StatusBadge status={delivery.status} dot size="sm" />
                          <time style={{ color: 'var(--color-muted)', fontSize: 'var(--typography-font-size-xs)' }}>
                            {formatDeliveryDate(delivery.createdAt)}
                          </time>
                        </Flex>
                      </Flex>
                    </Link>
                  ))}
                  {recentDeliveries.length === 0 && (
                    <Flex direction="column" alignItems="center" justifyContent="center" style={{ padding: 'var(--spacing-xl)', color: 'var(--color-muted)' }}>
                      <Text variant="body-md">Aucune livraison récente</Text>
                    </Flex>
                  )}
                </div>
              </CardContent>
            </Card>
          </Flex>
        </Flex>
      )}
    </Flex>
  );
}