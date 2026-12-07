'use client';

import { HTMLAttributes, forwardRef } from 'react';

export type BadgeVariant =
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'muted'
  | 'primary';

const variantStyles: Record<BadgeVariant, string> = {
  success: 'bg-[var(--color-success-bg)] text-[var(--color-success)]',
  warning: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
  error: 'bg-[var(--color-error-bg)] text-[var(--color-error)]',
  info: 'bg-[var(--color-info-bg)] text-[var(--color-info)]',
  muted: 'bg-[var(--color-border)] text-[var(--color-muted)]',
  primary: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  dot?: boolean;
}

const sizeStyles = {
  sm: 'px-2 py-0.5 text-xs min-h-[20px]',
  md: 'px-2.5 py-1 text-xs min-h-[24px]',
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = 'muted', size = 'md', dot = false, className = '', children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={`
          inline-flex items-center justify-center font-extrabold
          rounded-full whitespace-nowrap
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${dot ? 'pl-1.5' : ''}
          ${className}
        `}
        {...props}
      >
        {dot && (
          <span
            className={`w-1.5 h-1.5 rounded-full mr-1.5 ${variantStyles[variant].replace('bg-', 'bg-').replace('text-', 'bg-')}`}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  },
);

Badge.displayName = 'Badge';

// Status-specific badges matching existing design
export const StatusBadge = ({ status }: { status: string }) => {
  const variantMap: Record<string, BadgeVariant> = {
    // Delivery statuses
    PENDING: 'warning',
    CONFIRMED: 'warning',
    ASSIGNED: 'warning',
    ACCEPTED: 'info',
    PICKED_UP: 'info',
    IN_TRANSIT: 'info',
    DELIVERED: 'success',
    CANCELLED: 'error',
    FAILED: 'error',
    // Driver availability
    AVAILABLE: 'success',
    BUSY: 'warning',
    OFFLINE: 'muted',
    // Generic
    ACTIVE: 'success',
    SUSPENDED: 'warning',
    DISABLED: 'muted',
  };

  const variant = variantMap[status] || 'muted';
  const label = status.replace(/_/g, ' ').toLowerCase();

  return <Badge variant={variant} dot>{label}</Badge>;
};