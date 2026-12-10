'use client';

import { ReactNode, forwardRef, HTMLAttributes, useState, useRef, useEffect, CSSProperties } from 'react';

export type CardVariant = 'elevated' | 'outlined' | 'filled';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg' | 'xl';

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'style'> {
  variant?: CardVariant;
  padding?: CardPadding;
  hoverable?: boolean;
  selectable?: boolean;
  selected?: boolean;
  loading?: boolean;
  onClick?: () => void;
  style?: CSSProperties;
}

const variantStyles: Record<CardVariant, CSSProperties> = {
  elevated: {
    background: 'var(--color-surface)',
    border: '1px solid transparent',
    boxShadow: 'var(--shadow-md)',
  },
  outlined: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    boxShadow: 'none',
  },
  filled: {
    background: 'var(--color-background)',
    border: '1px solid transparent',
    boxShadow: 'none',
  },
};

const paddingStyles: Record<CardPadding, CSSProperties> = {
  none: { padding: 0 },
  sm: { padding: 'var(--component-card-padding-sm)' },
  md: { padding: 'var(--component-card-padding-md)' },
  lg: { padding: 'var(--component-card-padding-lg)' },
  xl: { padding: 'var(--component-card-padding-xl)' },
};

const radiusStyle: CSSProperties = { borderRadius: 'var(--component-card-radius)' };

export const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      children,
      variant = 'elevated',
      padding = 'md',
      hoverable = false,
      selectable = false,
      selected = false,
      loading = false,
      onClick,
      className = '',
      style = {},
      ...restProps
    }: CardProps,
    ref,
  ) => {
    const [isHovered, setIsHovered] = useState(false);
    const [isFocusVisible, setIsFocusVisible] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      };
      const card = cardRef.current;
      card?.addEventListener('keydown', handleKeyDown);
      return () => card?.removeEventListener('keydown', handleKeyDown);
    }, [onClick]);

    const baseStyle: CSSProperties = {
      display: 'flex',
      flexDirection: 'column',
      ...variantStyles[variant],
      ...radiusStyle,
      ...paddingStyles[padding],
      transition: 'box-shadow var(--motion-duration-fast) var(--motion-easing-standard), transform var(--motion-duration-instant) var(--motion-easing-sharp), border-color var(--motion-duration-fast) var(--motion-easing-standard)',
      cursor: onClick ? 'pointer' : 'default',
      ...(loading ? { pointerEvents: 'none', opacity: 0.6 } : {}),
      ...(onClick ? { userSelect: 'none' } : {}),
    };

    const propStyle = (restProps as HTMLAttributes<HTMLDivElement>).style;
    const { style: _unused, ...innerProps } = restProps as HTMLAttributes<HTMLDivElement>;
    delete (innerProps as Record<string, unknown>).style;

    return (
      <div
        ref={(el) => { cardRef.current = el; if (ref) { if (typeof ref === 'function') ref(el); else ref.current = el; }}}
        className={className}
        style={{ ...baseStyle, ...style, ...propStyle } as React.CSSProperties}
        tabIndex={onClick ? 0 : undefined}
        onClick={loading ? undefined : onClick}
        onMouseEnter={() => !loading && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocusVisible(true)}
        onBlur={() => setIsFocusVisible(false)}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && onClick) { e.preventDefault(); onClick(); }}}
        {...innerProps}
      >
        {loading ? (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-surface) / 0.8', borderRadius: 'inherit', zIndex: 10 }}>
            <svg className="animate-spin" width={32} height={32} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="var(--color-primary)" strokeWidth="3" />
              <path className="opacity-75" fill="var(--color-primary)" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        ) : null}
        <div
          style={{
            ...(!loading ? {
              ...(isHovered && hoverable && onClick ? { transform: 'translateY(-2px)', boxShadow: 'var(--shadow-lg)' } : {}),
              ...(isFocusVisible ? { outline: 'none', boxShadow: '0 0 0 var(--component-input-focus-ring-width) var(--color-primary-soft) / var(--opacity-focus-ring), var(--shadow-lg)' } : {}),
              ...(selected ? { border: '1px solid var(--color-primary)', boxShadow: '0 0 0 2px var(--color-primary-soft) / 0.2, var(--shadow-lg)' } : {}),
            } : {}),
          }}
        >
          {children}
        </div>
      </div>
    );
  },
);

Card.displayName = 'Card';

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ children, className = '', style = {}, ..._props }, ref) => (
    <div
      ref={ref}
      className={className}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 'var(--spacing-lg)',
        marginBottom: 'var(--spacing-md)',
        ...style,
      }}
    >
      {children}
    </div>
  ),
);

CardHeader.displayName = 'CardHeader';

export const CardTitle = ({ children, className = '', style = {}, ..._props }: HTMLAttributes<HTMLHeadingElement>) => (
  <h3
    className={className}
    style={{
      margin: 0,
      fontSize: 'var(--typography-font-size-lg)',
      fontWeight: 'var(--typography-font-weight-semibold)',
      color: 'var(--color-text)',
      lineHeight: 'var(--typography-line-height-snug)',
      ...style,
    }}
  >
    {children}
  </h3>
);

export const CardDescription = ({ children, className = '', style = {}, ..._props }: HTMLAttributes<HTMLParagraphElement>) => (
  <p
    className={className}
    style={{
      margin: 'var(--spacing-xs) 0 0',
      fontSize: 'var(--typography-font-size-sm)',
      color: 'var(--color-muted)',
      lineHeight: 'var(--typography-line-height-normal)',
      ...style,
    }}
  >
    {children}
  </p>
);

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ children, className = '', style = {}, ..._props }, ref) => (
    <div
      ref={ref}
      className={className}
      style={{
        flex: 1,
        ...style,
      }}
    >
      {children}
    </div>
  ),
);

CardContent.displayName = 'CardContent';

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ children, className = '', style = {}, ..._props }, ref) => (
    <div
      ref={ref}
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 'var(--spacing-md)',
        marginTop: 'var(--spacing-lg)',
        paddingTop: 'var(--spacing-lg)',
        borderTop: '1px solid var(--color-border)',
        ...style,
      }}
    >
      {children}
    </div>
  ),
);

CardFooter.displayName = 'CardFooter';

export const CardSkeleton = ({ variant = 'elevated', padding = 'md', lines = 3, className = '', style = {} }: { variant?: CardVariant; padding?: CardPadding; lines?: number; className?: string; style?: CSSProperties }) => (
  <Card variant={variant} padding={padding} className={className} style={style}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
      <div style={{ height: '24px', width: '60%', borderRadius: 'var(--radius-sm)', background: 'var(--color-border) / var(--opacity-skeleton)', animation: 'shimmer 1500ms infinite' }} />
      <div style={{ height: '16px', width: '80%', borderRadius: 'var(--radius-sm)', background: 'var(--color-border) / var(--opacity-skeleton)', animation: 'shimmer 1500ms infinite' }} />
      {Array.from({ length: lines - 2 }, (_, i) => {
          const width = 70 + (i * 7) % 20;
          return (
            <div
              key={`skeleton-line-${i}`}
              style={{
                height: '12px',
                width: `${width}%`,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-border) / var(--opacity-skeleton)',
                animation: 'shimmer 1500ms infinite',
                animationDelay: `${i * 100}ms`,
              }}
            />
          );
        })}
    </div>
  </Card>
);