'use client';

import { InputHTMLAttributes, TextareaHTMLAttributes, forwardRef, useId, useState, useRef, useEffect, CSSProperties } from 'react';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: CSSProperties;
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
      size = 'md',
      className = '',
      style = {},
      id: providedId,
      disabled,
      required,
      type = 'text',
      onChange,
      onBlur,
      onFocus,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const hasError = !!error;

    const [isFocused, setIsFocused] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Enter') {
          // Allow form submission
        }
      };
      const input = inputRef.current;
      input?.addEventListener('keydown', handleKeyDown);
      return () => input?.removeEventListener('keydown', handleKeyDown);
    }, []);

    const describedBy = [hasError && errorId, hint && !hasError && hintId].filter(Boolean).join(' ') || undefined;

    const baseStyles: CSSProperties = {
      width: '100%',
      minHeight: 'var(--component-input-height)',
      padding: `0 var(--component-input-icon-gap)`,
      fontFamily: 'var(--typography-font-family-ui)',
      fontSize: 'var(--typography-font-size-base)',
      lineHeight: 'var(--typography-line-height-normal)',
      color: 'var(--color-text)',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--component-input-radius)',
      outline: 'none',
      transition: 'border-color var(--motion-duration-fast) var(--motion-easing-standard), box-shadow var(--motion-duration-fast) var(--motion-easing-standard), background-color var(--motion-duration-fast) var(--motion-easing-standard)',
      ...(iconPosition === 'left' && icon ? { paddingLeft: 'calc(var(--component-input-icon-gap) + var(--component-input-icon-size) + var(--spacing-sm))' } : {}),
      ...(iconPosition === 'right' && icon ? { paddingRight: 'calc(var(--component-input-icon-gap) + var(--component-input-icon-size) + var(--spacing-sm))' } : {}),
    };

    const focusStyles: CSSProperties = {
      borderColor: 'var(--color-primary-soft)',
      boxShadow: '0 0 0 var(--component-input-focus-ring-width) var(--color-primary-soft) / var(--opacity-focus-ring)',
    };

    const errorStyles: CSSProperties = {
      borderColor: 'var(--color-error)',
      boxShadow: '0 0 0 var(--component-input-focus-ring-width) var(--color-error) / var(--opacity-focus-ring)',
    };

    const hoverStyles: CSSProperties = {
      borderColor: 'var(--color-primary-soft)',
      backgroundColor: 'var(--color-background)',
    };

    const disabledStyles: CSSProperties = {
      opacity: 'var(--opacity-disabled)',
      cursor: 'wait',
      backgroundColor: 'var(--color-background)',
    };

    const combinedStyle: CSSProperties = {
      ...baseStyles,
      ...(isFocused ? (hasError ? errorStyles : focusStyles) : {}),
      ...(!isFocused && isHovered && !disabled && !hasError ? hoverStyles : {}),
      ...(hasError && !isFocused ? errorStyles : {}),
      ...(disabled ? disabledStyles : {}),
    };

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(true);
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false);
      onBlur?.(e);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e);
    };

    const { style: _inputStyle, ...inputProps } = props as InputHTMLAttributes<HTMLInputElement>;

    return (
      <div style={{ width: fullWidth ? '100%' : undefined, display: 'flex', flexDirection: 'column', gap: 'var(--component-input-label-gap)', ...style }} className={className}>
        {label && (
          <label
            htmlFor={id}
            style={{
              fontSize: 'var(--typography-font-size-sm)',
              fontWeight: 'var(--typography-font-weight-semibold)',
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-xs)',
            }}
          >
            {label}
            {required && <span style={{ color: 'var(--color-error)' }} aria-hidden="true">*</span>}
          </label>
        )}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          {icon && iconPosition === 'left' && (
            <div
              style={{
                position: 'absolute',
                left: 'var(--component-input-icon-gap)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 'var(--component-input-icon-size)',
                height: 'var(--component-input-icon-size)',
                color: isFocused ? 'var(--color-primary)' : hasError ? 'var(--color-error)' : 'var(--color-muted)',
                pointerEvents: 'none',
                transition: 'color var(--motion-duration-fast) var(--motion-easing-standard)',
              }}
              aria-hidden="true"
            >
              {icon}
            </div>
          )}
          <input
            ref={(el) => { inputRef.current = el; if (ref) { if (typeof ref === 'function') ref(el); else ref.current = el; }}}
            id={id}
            type={type}
            disabled={disabled}
            required={required}
            aria-invalid={hasError}
            aria-describedby={describedBy}
            aria-required={required}
            style={combinedStyle}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onChange={handleChange}
            onMouseEnter={() => !disabled && setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            {...inputProps}
          />
          {icon && iconPosition === 'right' && (
            <div
              style={{
                position: 'absolute',
                right: 'var(--component-input-icon-gap)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 'var(--component-input-icon-size)',
                height: 'var(--component-input-icon-size)',
                color: isFocused ? 'var(--color-primary)' : hasError ? 'var(--color-error)' : 'var(--color-muted)',
                pointerEvents: 'none',
                transition: 'color var(--motion-duration-fast) var(--motion-easing-standard)',
              }}
              aria-hidden="true"
            >
              {icon}
            </div>
          )}
        </div>
        {hasError && (
          <p
            id={errorId}
            role="alert"
            style={{
              marginTop: 'var(--component-input-error-gap)',
              fontSize: 'var(--typography-font-size-sm)',
              fontWeight: 'var(--typography-font-weight-medium)',
              color: 'var(--color-error)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-xs)',
            }}
          >
            {error}
          </p>
        )}
        {hint && !hasError && (
          <p
            id={hintId}
            style={{
              marginTop: 'var(--component-input-error-gap)',
              fontSize: 'var(--typography-font-size-sm)',
              fontWeight: 'var(--typography-font-weight-regular)',
              color: 'var(--color-muted)',
            }}
          >
            {hint}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'rows' | 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  rows?: number;
  style?: CSSProperties;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  (
    {
      label,
      error,
      hint,
      icon,
      iconPosition = 'left',
      fullWidth = false,
      className = '',
      style = {},
      id: providedId,
      disabled,
      required,
      rows = 4,
      onChange,
      onBlur,
      onFocus,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const hasError = !!error;

    const [isFocused, setIsFocused] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    const describedBy = [hasError && errorId, hint && !hasError && hintId].filter(Boolean).join(' ') || undefined;

    const handleFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
      setIsFocused(true);
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
      setIsFocused(false);
      onBlur?.(e);
    };

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange?.(e);
    };

    const { style: _textareaStyle, ...textareaProps } = props as TextareaHTMLAttributes<HTMLTextAreaElement>;

    const baseStyles: CSSProperties = {
      width: '100%',
      minHeight: `${rows * 24}px`,
      padding: 'var(--spacing-md) var(--component-input-icon-gap)',
      fontFamily: 'var(--typography-font-family-ui)',
      fontSize: 'var(--typography-font-size-base)',
      lineHeight: 'var(--typography-line-height-normal)',
      color: 'var(--color-text)',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--component-input-radius)',
      outline: 'none',
      resize: 'vertical',
      transition: 'border-color var(--motion-duration-fast) var(--motion-easing-standard), box-shadow var(--motion-duration-fast) var(--motion-easing-standard), background-color var(--motion-duration-fast) var(--motion-easing-standard)',
    };

    const focusStyles: CSSProperties = {
      borderColor: 'var(--color-primary-soft)',
      boxShadow: '0 0 0 var(--component-input-focus-ring-width) var(--color-primary-soft) / var(--opacity-focus-ring)',
    };

    const errorStyles: CSSProperties = {
      borderColor: 'var(--color-error)',
      boxShadow: '0 0 0 var(--component-input-focus-ring-width) var(--color-error) / var(--opacity-focus-ring)',
    };

    const hoverStyles: CSSProperties = {
      borderColor: 'var(--color-primary-soft)',
      backgroundColor: 'var(--color-background)',
    };

    const disabledStyles: CSSProperties = {
      opacity: 'var(--opacity-disabled)',
      cursor: 'wait',
      backgroundColor: 'var(--color-background)',
    };

    const combinedStyle: CSSProperties = {
      ...baseStyles,
      ...(isFocused ? (hasError ? errorStyles : focusStyles) : {}),
      ...(!isFocused && isHovered && !disabled && !hasError ? hoverStyles : {}),
      ...(hasError && !isFocused ? errorStyles : {}),
      ...(disabled ? disabledStyles : {}),
    };

    return (
      <div style={{ width: fullWidth ? '100%' : undefined, display: 'flex', flexDirection: 'column', gap: 'var(--component-input-label-gap)', ...style }} className={className}>
        {label && (
          <label
            htmlFor={id}
            style={{
              fontSize: 'var(--typography-font-size-sm)',
              fontWeight: 'var(--typography-font-weight-semibold)',
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-xs)',
            }}
          >
            {label}
            {required && <span style={{ color: 'var(--color-error)' }} aria-hidden="true">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          disabled={disabled}
          required={required}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          aria-required={required}
          rows={rows}
          style={combinedStyle}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={handleChange}
          onMouseEnter={() => !disabled && setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          {...textareaProps}
        />
        {hasError && (
          <p
            id={errorId}
            role="alert"
            style={{
              marginTop: 'var(--component-input-error-gap)',
              fontSize: 'var(--typography-font-size-sm)',
              fontWeight: 'var(--typography-font-weight-medium)',
              color: 'var(--color-error)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-xs)',
            }}
          >
            {error}
          </p>
        )}
        {hint && !hasError && (
          <p
            id={hintId}
            style={{
              marginTop: 'var(--component-input-error-gap)',
              fontSize: 'var(--typography-font-size-sm)',
              fontWeight: 'var(--typography-font-weight-regular)',
              color: 'var(--color-muted)',
            }}
          >
            {hint}
          </p>
        )}
      </div>
    );
  },
);

TextArea.displayName = 'TextArea';