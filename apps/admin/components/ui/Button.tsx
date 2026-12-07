'use client';

import { ButtonHTMLAttributes, forwardRef } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

const baseStyles = `
  inline-flex items-center justify-center font-semibold transition-all duration-180
  focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-3
  disabled:opacity-55 disabled:cursor-wait
`;

const variantStyles: Record<ButtonVariant, string> = {
  primary: `
    bg-[var(--color-primary)] text-white
    hover:bg-[var(--color-primary-dark)]
    shadow-[0_9px_20px_rgba(113,56,23,0.2)]
    border-0
  `,
  secondary: `
    bg-white text-[var(--color-primary)] border border-[var(--color-border)]
    hover:bg-[var(--color-background)] hover:border-[var(--color-primary-soft)]
  `,
  ghost: `
    bg-transparent text-[var(--color-primary)]
    hover:bg-[var(--color-background)]
    border-0
  `,
  danger: `
    bg-[var(--color-error)] text-white
    hover:bg-[var(--color-error)]/90
    border-0
  `,
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-4 text-sm gap-2',
  md: 'min-h-[48px] px-5 text-base gap-2.5',
  lg: 'min-h-[54px] px-6 text-base gap-3',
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
      className = '',
      children,
      disabled,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        className={`
          ${baseStyles}
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${fullWidth ? 'w-full' : ''}
          ${className}
        `}
        disabled={isDisabled}
        aria-busy={loading}
        {...props}
      >
        {loading ? (
          <svg
            className="animate-spin h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : icon && iconPosition === 'left' ? (
          <span className="flex items-center" aria-hidden="true">{icon}</span>
        ) : null}
        {children}
        {icon && iconPosition === 'right' && !loading && (
          <span className="flex items-center" aria-hidden="true">{icon}</span>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';