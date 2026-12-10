'use client';

import { ReactNode, forwardRef, HTMLAttributes, CSSProperties } from 'react';

export type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'muted' | 'primary' | 'secondary' | 'violet' | 'blue' | 'danger';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'style'> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  dismissible?: boolean;
  onDismiss?: () => void;
  children: ReactNode;
  wrap?: CSSProperties['flexWrap'];
  style?: CSSProperties;
}

const variantStyles: Record<BadgeVariant, { bg: string; color: string; dotColor: string }> = {
  success: { bg: 'var(--color-success-bg)', color: 'var(--color-success)', dotColor: 'var(--color-success)' },
  warning: { bg: 'var(--color-warning-bg)', color: 'var(--color-warning)', dotColor: 'var(--color-warning)' },
  error: { bg: 'var(--color-error-bg)', color: 'var(--color-error)', dotColor: 'var(--color-error)' },
  info: { bg: 'var(--color-info-bg)', color: 'var(--color-info)', dotColor: 'var(--color-info)' },
  muted: { bg: 'var(--color-border)', color: 'var(--color-muted)', dotColor: 'var(--color-muted)' },
  primary: { bg: 'var(--color-primary-soft)', color: 'var(--color-primary-dark)', dotColor: 'var(--color-primary)' },
  secondary: { bg: 'var(--color-secondary-light)', color: 'var(--color-primary-dark)', dotColor: 'var(--color-secondary)' },
  violet: { bg: '#F0EBFB', color: '#67509A', dotColor: '#67509A' },
  blue: { bg: '#E9F2FC', color: '#315F94', dotColor: '#315F94' },
  danger: { bg: '#FCE8E7', color: '#B53D3D', dotColor: '#B53D3D' },
};

const sizeStyles: Record<BadgeSize, CSSProperties> = {
  sm: { minHeight: '20px', padding: '2px 8px', fontSize: 'var(--typography-font-size-xs)', gap: '4px' },
  md: { minHeight: 'var(--component-badge-min-height)', padding: 'var(--component-badge-padding-y) var(--component-badge-padding-x)', fontSize: 'var(--component-badge-font-size)', gap: 'var(--component-badge-dot-gap)' },
  lg: { minHeight: '32px', padding: '6px 12px', fontSize: 'var(--typography-font-size-sm)', gap: '6px' },
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      variant = 'muted',
      size = 'md',
      dot = false,
      dismissible = false,
      onDismiss,
      children,
      className = '',
      style = {},
      ...props
    },
    ref,
  ) => {
    const { bg, color, dotColor } = variantStyles[variant];

    return (
      <span
        ref={ref}
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 'var(--component-badge-radius)',
          backgroundColor: bg,
          color,
          fontWeight: 'var(--component-badge-font-weight)',
          fontFamily: 'var(--typography-font-family-ui)',
          lineHeight: '1',
          whiteSpace: 'nowrap',
          gap: 'var(--component-badge-dot-gap)',
          ...sizeStyles[size],
          ...style,
        } as CSSProperties}
        {...props}
      >
        {dot && (
          <span
            style={{
              width: 'var(--component-badge-dot-size)',
              height: 'var(--component-badge-dot-size)',
              borderRadius: '50%',
              backgroundColor: dotColor,
              flexShrink: 0,
            }}
            aria-hidden="true"
          />
        )}
        <span style={{ lineHeight: '1' }}>{children}</span>
        {dismissible && (
          <button
            type="button"
            onClick={onDismiss}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '18px',
              height: '18px',
              border: 'none',
              background: 'transparent',
              color: 'inherit',
              opacity: 0.7,
              cursor: 'pointer',
              padding: 0,
              borderRadius: '50%',
              lineHeight: 1,
              marginLeft: '4px',
            }}
            aria-label="Fermer"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </span>
    );
  },
);

Badge.displayName = 'Badge';

export interface StatusBadgeProps {
  status: 'PENDING' | 'CONFIRMED' | 'ASSIGNED' | 'ACCEPTED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED' | 'FAILED';
  dot?: boolean;
  size?: BadgeSize;
  className?: string;
  style?: React.CSSProperties;
}

export const StatusBadge = ({ status, dot = true, size = 'md', className = '', style = {} }: StatusBadgeProps) => {
  const statusConfig: Record<string, { variant: BadgeVariant; label: string }> = {
    PENDING: { variant: 'warning', label: 'En attente' },
    CONFIRMED: { variant: 'info', label: 'Confirmée' },
    ASSIGNED: { variant: 'info', label: 'Assignée' },
    ACCEPTED: { variant: 'info', label: 'Acceptée' },
    PICKED_UP: { variant: 'primary', label: 'Récupérée' },
    IN_TRANSIT: { variant: 'info', label: 'En cours' },
    DELIVERED: { variant: 'success', label: 'Livrée' },
    CANCELLED: { variant: 'error', label: 'Annulée' },
    FAILED: { variant: 'error', label: 'Échec' },
  };

  const config = statusConfig[status] || { variant: 'muted', label: status };

  return (
    <Badge variant={config.variant} dot={dot} size={size} className={className} style={style}>
      {config.label}
    </Badge>
  );
};