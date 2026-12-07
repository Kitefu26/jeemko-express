'use client';

import { InputHTMLAttributes, forwardRef, useId } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      icon,
      iconPosition = 'left',
      fullWidth = false,
      className = '',
      id: providedId,
      disabled,
      required,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const hasError = !!error;

    const describedBy = [hasError && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`${fullWidth ? 'w-full' : ''} ${className}`}>
        {label && (
          <label
            htmlFor={id}
            className="block text-sm font-semibold text-[var(--color-text)] mb-2"
          >
            {label}
            {required && (
              <span className="text-[var(--color-error)] ml-1" aria-hidden="true">*</span>
            )}
          </label>
        )}
        <div className="relative">
          {icon && iconPosition === 'left' && (
            <div
              className="absolute inset-y-0 left-0 flex items-center pl-4 text-[var(--color-muted)] pointer-events-none"
              aria-hidden="true"
            >
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={id}
            className={`
              w-full min-h-[54px]
              px-4
              text-[var(--color-text)]
              bg-[var(--color-surface)]
              border border-[var(--color-border)]
              rounded-[var(--radius-sm)]
              transition-colors duration-180
              placeholder:text-[var(--color-muted)]
              focus:outline-none
              focus:border-[var(--color-primary-soft)]
              focus:ring-4 focus:ring-[var(--color-primary-soft)]/10
              disabled:bg-[var(--color-background)] disabled:cursor-not-allowed
              ${iconPosition === 'left' && icon ? 'pl-12' : ''}
              ${iconPosition === 'right' && icon ? 'pr-12' : ''}
              ${hasError ? 'border-[var(--color-error)] focus:border-[var(--color-error)] focus:ring-[var(--color-error)]/10' : ''}
            `}
            disabled={disabled}
            aria-invalid={hasError}
            aria-describedby={describedBy}
            {...props}
          />
          {icon && iconPosition === 'right' && (
            <div
              className="absolute inset-y-0 right-0 flex items-center pr-4 text-[var(--color-muted)] pointer-events-none"
              aria-hidden="true"
            >
              {icon}
            </div>
          )}
        </div>
        {hasError && (
          <p
            id={errorId}
            className="mt-2 text-sm text-[var(--color-error)]"
            role="alert"
          >
            {error}
          </p>
        )}
        {hint && !hasError && (
          <p id={hintId} className="mt-2 text-sm text-[var(--color-muted)]">
            {hint}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';