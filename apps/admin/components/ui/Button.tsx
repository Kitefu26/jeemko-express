'use client';

import { ButtonHTMLAttributes, forwardRef, ReactNode, useState, useRef, useEffect, CSSProperties, Children, cloneElement } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  children: ReactNode;
  wrap?: CSSProperties['flexWrap'];
  style?: CSSProperties;
}

const variantStyles: Record<ButtonVariant, CSSProperties> = {
  primary: {
    background: 'var(--color-primary)',
    color: 'white',
    border: '0',
    boxShadow: 'var(--shadow-sm)',
    transition: 'background var(--motion-duration-fast) var(--motion-easing-standard), box-shadow var(--motion-duration-fast) var(--motion-easing-standard), transform var(--motion-duration-instant) var(--motion-easing-sharp)',
  },
  secondary: {
    background: 'var(--color-surface)',
    color: 'var(--color-primary)',
    border: '1px solid var(--color-border)',
    boxShadow: 'none',
    transition: 'background var(--motion-duration-fast) var(--motion-easing-standard), border-color var(--motion-duration-fast) var(--motion-easing-standard), color var(--motion-duration-fast) var(--motion-easing-standard)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--color-primary)',
    border: '0',
    transition: 'background var(--motion-duration-fast) var(--motion-easing-standard), color var(--motion-duration-fast) var(--motion-easing-standard)',
  },
  danger: {
    background: 'var(--color-error)',
    color: 'white',
    border: '0',
    boxShadow: 'var(--shadow-sm)',
    transition: 'background var(--motion-duration-fast) var(--motion-easing-standard), box-shadow var(--motion-duration-fast) var(--motion-easing-standard), transform var(--motion-duration-instant) var(--motion-easing-sharp)',
  },
  outline: {
    background: 'transparent',
    color: 'var(--color-primary)',
    border: '1px solid var(--color-primary)',
    transition: 'background var(--motion-duration-fast) var(--motion-easing-standard), color var(--motion-duration-fast) var(--motion-easing-standard), border-color var(--motion-duration-fast) var(--motion-easing-standard)',
  },
};

const hoverStyles: Record<ButtonVariant, CSSProperties> = {
  primary: { background: 'var(--color-primary-dark)', boxShadow: 'var(--shadow-md)' },
  secondary: { background: 'var(--color-background)', borderColor: 'var(--color-primary-soft)', color: 'var(--color-primary-dark)' },
  ghost: { background: 'var(--color-primary-soft)', opacity: '0.08', color: 'var(--color-primary-dark)' },
  danger: { background: 'var(--color-error)', opacity: '0.9', boxShadow: 'var(--shadow-md)' },
  outline: { background: 'var(--color-primary)', opacity: '0.08', color: 'var(--color-primary-dark)', borderColor: 'var(--color-primary-dark)' },
};

const activeStyles: Record<ButtonVariant, CSSProperties> = {
  primary: { transform: 'scale(0.98)' },
  secondary: { background: 'var(--color-primary-soft)', opacity: '0.12' },
  ghost: { background: 'var(--color-primary-soft)', opacity: '0.12' },
  danger: { transform: 'scale(0.98)', opacity: '0.85' },
  outline: { background: 'var(--color-primary)', opacity: '0.12' },
};

const sizeStyles: Record<ButtonSize, CSSProperties> = {
  sm: { minHeight: 'var(--component-button-height-sm)', padding: '0 var(--spacing-lg)', fontSize: 'var(--typography-font-size-sm)', gap: 'var(--spacing-xs)' },
  md: { minHeight: 'var(--component-button-height-md)', padding: '0 var(--spacing-xl)', fontSize: 'var(--typography-font-size-base)', gap: 'var(--spacing-sm)' },
  lg: { minHeight: 'var(--component-button-height-lg)', padding: '0 var(--spacing-xxl)', fontSize: 'var(--typography-font-size-base)', gap: 'var(--spacing-md)' },
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      icon,
      iconPosition = 'left',
      fullWidth = false,
      children,
      disabled,
      className = '',
      style = {},
      onClick,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;
    const [isHovered, setIsHovered] = useState(false);
    const [isActive, setIsActive] = useState(false);
    const [isFocusVisible, setIsFocusVisible] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
          setIsActive(true);
        }
      };
      const handleKeyUp = (e: KeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
          setIsActive(false);
        }
      };
      const button = buttonRef.current;
      button?.addEventListener('keydown', handleKeyDown);
      button?.addEventListener('keyup', handleKeyUp);
      return () => {
        button?.removeEventListener('keydown', handleKeyDown);
        button?.removeEventListener('keyup', handleKeyUp);
      };
    }, []);

    const baseStyles: CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'var(--typography-font-family-ui)',
      fontWeight: 'var(--typography-font-weight-bold)',
      borderRadius: 'var(--component-button-radius)',
      cursor: isDisabled ? 'wait' : 'pointer',
      transition: 'all var(--motion-duration-fast) var(--motion-easing-standard)',
      userSelect: 'none',
      whiteSpace: 'nowrap',
      textDecoration: 'none',
      ...(fullWidth ? { width: '100%' } : {}),
    };

    const focusVisibleStyle: CSSProperties = {
      outline: 'none',
      boxShadow: '0 0 0 var(--component-input-focus-ring-width) var(--color-primary-soft) / var(--opacity-focus-ring)',
    };

    const combinedStyle: CSSProperties = {
      ...baseStyles,
      ...variantStyles[variant],
      ...sizeStyles[size],
      ...(isHovered && !isDisabled ? hoverStyles[variant] : {}),
      ...(isActive && !isDisabled ? activeStyles[variant] : {}),
      ...(isFocusVisible ? focusVisibleStyle : {}),
      ...(isDisabled ? {
        opacity: 'var(--opacity-disabled)',
        cursor: 'wait',
        pointerEvents: 'none',
      } : {}),
    };

    const typedProps = props as Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'style'> & { style?: CSSProperties };
    const { style: _buttonStyle, ...buttonProps } = typedProps;

    return (
      <button
        ref={(el) => { buttonRef.current = el; if (ref) { if (typeof ref === 'function') ref(el); else ref.current = el; }}}
        className={className}
        style={combinedStyle}
        disabled={isDisabled}
        aria-busy={loading}
        aria-disabled={isDisabled}
        onMouseEnter={() => !isDisabled && setIsHovered(true)}
        onMouseLeave={() => { setIsHovered(false); setIsActive(false); }}
        onMouseDown={() => !isDisabled && setIsActive(true)}
        onMouseUp={() => setIsActive(false)}
        onFocus={() => setIsFocusVisible(true)}
        onBlur={() => { setIsFocusVisible(false); setIsActive(false); }}
        onClick={(e) => { if (!isDisabled) onClick?.(e); }}
        {...buttonProps}
      >
        {loading ? (
          <svg
            className="animate-spin"
            width={size === 'sm' ? 16 : size === 'md' ? 20 : 24}
            height={size === 'sm' ? 16 : size === 'md' ? 20 : 24}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : icon && iconPosition === 'left' && !loading ? (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">{icon}</span>
        ) : null}
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</span>
        {icon && iconPosition === 'right' && !loading && (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">{icon}</span>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';

export const IconButton = forwardRef<HTMLButtonElement, ButtonProps & { 'aria-label': string }>(
  ({ variant = 'ghost', size = 'md', loading = false, icon, children, disabled, className = '', style = {}, 'aria-label': ariaLabel, onClick, ..._props }, ref) => (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      loading={loading}
      disabled={disabled}
      className={className}
      style={{ padding: 0, ...style } as CSSProperties}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {loading ? (
        <svg className="animate-spin" width={size === 'sm' ? 16 : size === 'md' ? 20 : 24} height={size === 'sm' ? 16 : size === 'md' ? 20 : 24} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      ) : icon}
    </Button>
  ),
);

IconButton.displayName = 'IconButton';

export const ButtonGroup = ({ children, className = '', style = {}, vertical = false, gap = 'var(--spacing-xs)' }: { children: ReactNode; className?: string; style?: CSSProperties; vertical?: boolean; gap?: string }) => {
  const childrenArray = Children.toArray(children);
  return (
    <div
      style={{
        display: vertical ? 'flex' : 'inline-flex',
        flexDirection: vertical ? 'column' : 'row',
        gap,
        ...style,
      }}
      className={className}
      role="group"
    >
      {childrenArray.map((child, index) => cloneElement(child as React.ReactElement<Record<string, unknown>>, { key: index }))}
    </div>
  );
};