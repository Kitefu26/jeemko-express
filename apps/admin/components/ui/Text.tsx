'use client';

import { CSSProperties, ReactNode, forwardRef, HTMLAttributes, ElementType } from 'react';

export type TextVariant =
  | 'display-6xl'
  | 'display-5xl'
  | 'display-4xl'
  | 'display-3xl'
  | 'display-2xl'
  | 'display-xl'
  | 'display-lg'
  | 'heading-4xl'
  | 'heading-3xl'
  | 'heading-2xl'
  | 'heading-xl'
  | 'heading-lg'
  | 'heading-md'
  | 'heading-sm'
  | 'body-lg'
  | 'body-md'
  | 'body-sm'
  | 'body-xs'
  | 'label-lg'
  | 'label-md'
  | 'label-sm'
  | 'label-xs'
  | 'caption'
  | 'overline'
  | 'code-sm'
  | 'code-md';

export interface TextProps extends Omit<HTMLAttributes<HTMLElement>, 'style'> {
  variant?: TextVariant;
  weight?: CSSProperties['fontWeight'];
  color?: CSSProperties['color'];
  align?: CSSProperties['textAlign'];
  truncate?: boolean;
  lineClamp?: number;
  as?: ElementType;
  level?: number;
  size?: number | string;
  required?: boolean;
  style?: CSSProperties;
}

const variantStyles: Record<TextVariant, CSSProperties> = {
  'display-6xl': { fontSize: 'var(--typography-font-size-6xl)', lineHeight: 'var(--typography-line-height-tight)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-extrabold)' },
  'display-5xl': { fontSize: 'var(--typography-font-size-5xl)', lineHeight: 'var(--typography-line-height-tight)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-extrabold)' },
  'display-4xl': { fontSize: 'var(--typography-font-size-4xl)', lineHeight: 'var(--typography-line-height-tight)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-bold)' },
  'display-3xl': { fontSize: 'var(--typography-font-size-3xl)', lineHeight: 'var(--typography-line-height-tight)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-bold)' },
  'display-2xl': { fontSize: 'var(--typography-font-size-2xl)', lineHeight: 'var(--typography-line-height-snug)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-bold)' },
  'display-xl': { fontSize: 'var(--typography-font-size-xl)', lineHeight: 'var(--typography-line-height-snug)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-bold)' },
  'display-lg': { fontSize: 'var(--typography-font-size-lg)', lineHeight: 'var(--typography-line-height-snug)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-semibold)' },

  'heading-4xl': { fontSize: 'var(--typography-font-size-4xl)', lineHeight: 'var(--typography-line-height-tight)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-bold)' },
  'heading-3xl': { fontSize: 'var(--typography-font-size-3xl)', lineHeight: 'var(--typography-line-height-tight)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-bold)' },
  'heading-2xl': { fontSize: 'var(--typography-font-size-2xl)', lineHeight: 'var(--typography-line-height-snug)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-bold)' },
  'heading-xl': { fontSize: 'var(--typography-font-size-xl)', lineHeight: 'var(--typography-line-height-snug)', letterSpacing: 'var(--typography-letter-spacing-tight)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-semibold)' },
  'heading-lg': { fontSize: 'var(--typography-font-size-lg)', lineHeight: 'var(--typography-line-height-snug)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-semibold)' },
  'heading-md': { fontSize: 'var(--typography-font-size-md)', lineHeight: 'var(--typography-line-height-snug)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-semibold)' },
  'heading-sm': { fontSize: 'var(--typography-font-size-sm)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'var(--typography-font-family-display)', fontWeight: 'var(--typography-font-weight-semibold)' },

  'body-lg': { fontSize: 'var(--typography-font-size-lg)', lineHeight: 'var(--typography-line-height-relaxed)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-regular)' },
  'body-md': { fontSize: 'var(--typography-font-size-base)', lineHeight: 'var(--typography-line-height-relaxed)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-regular)' },
  'body-sm': { fontSize: 'var(--typography-font-size-sm)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-regular)' },
  'body-xs': { fontSize: 'var(--typography-font-size-xs)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-regular)' },

  'label-lg': { fontSize: 'var(--typography-font-size-lg)', lineHeight: 'var(--typography-line-height-snug)', letterSpacing: 'var(--typography-letter-spacing-wide)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-semibold)', textTransform: 'uppercase' },
  'label-md': { fontSize: 'var(--typography-font-size-sm)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-wide)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-semibold)', textTransform: 'uppercase' },
  'label-sm': { fontSize: 'var(--typography-font-size-xs)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-wider)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-extrabold)', textTransform: 'uppercase' },
  'label-xs': { fontSize: 'var(--typography-font-size-xs)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-widest)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-extrabold)', textTransform: 'uppercase' },

  'caption': { fontSize: 'var(--typography-font-size-xs)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-medium)', color: 'var(--color-muted)' },
  'overline': { fontSize: 'var(--typography-font-size-xs)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-widest)', fontFamily: 'var(--typography-font-family-ui)', fontWeight: 'var(--typography-font-weight-extrabold)', textTransform: 'uppercase', color: 'var(--color-primary-soft)' },

  'code-sm': { fontSize: 'var(--typography-font-size-sm)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontWeight: 'var(--typography-font-weight-medium)', background: 'var(--color-border)', padding: '2px 6px', borderRadius: 'var(--radius-sm)' },
  'code-md': { fontSize: 'var(--typography-font-size-base)', lineHeight: 'var(--typography-line-height-normal)', letterSpacing: 'var(--typography-letter-spacing-normal)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontWeight: 'var(--typography-font-weight-medium)', background: 'var(--color-border)', padding: '4px 8px', borderRadius: 'var(--radius-sm)' },
};

export const Text = forwardRef<HTMLElement, TextProps>(
  (
    {
      children,
      variant = 'body-md',
      weight,
      color,
      align,
      truncate = false,
      lineClamp,
      as: Component = 'p',
      className = '',
      style = {},
      ..._props
    },
    ref,
  ) => {
    const variantStyle = variantStyles[variant] || {};

    const computedStyle: CSSProperties = {
      ...variantStyle,
      ...style,
      fontWeight: weight || undefined,
      color: color || undefined,
      textAlign: align || undefined,
      overflow: truncate ? 'hidden' : undefined,
      textOverflow: truncate ? 'ellipsis' : undefined,
      whiteSpace: truncate ? 'nowrap' : undefined,
      display: lineClamp ? '-webkit-box' : undefined,
      WebkitBoxOrient: lineClamp ? 'vertical' : undefined,
      WebkitLineClamp: lineClamp || undefined,
    };

    return (
      <Component
        ref={ref}
        className={className}
        style={computedStyle}
      >
        {children}
      </Component>
    );
  },
);

Text.displayName = 'Text';

export const Heading = forwardRef<HTMLElement, Omit<TextProps, 'variant' | 'as'>>(
  ({ children, level = 1, className = '', style = {}, ..._props }, ref) => {
    const variantMap: Record<number, TextVariant> = {
      1: 'heading-3xl',
      2: 'heading-2xl',
      3: 'heading-xl',
      4: 'heading-lg',
      5: 'heading-md',
      6: 'heading-sm',
    };
    return (
      <Text
        ref={ref}
        variant={variantMap[level] || 'heading-md'}
        as={`h${level}` as ElementType}
        className={className}
        style={style as CSSProperties}
      >
        {children}
      </Text>
    );
  },
);

Heading.displayName = 'Heading';

export const Display = forwardRef<HTMLElement, Omit<TextProps, 'variant'>>(
  ({ children, size = 1, className = '', style = {}, ..._props }, ref) => {
    const variantMap: Record<number, TextVariant> = {
      1: 'display-lg',
      2: 'display-xl',
      3: 'display-2xl',
      4: 'display-3xl',
      5: 'display-4xl',
      6: 'display-5xl',
    };
    const sizeNum = typeof size === 'number' ? size : Number(size);
    return (
      <Text
        ref={ref}
        variant={variantMap[sizeNum] || 'display-lg'}
        className={className}
        style={style as CSSProperties}
      >
        {children}
      </Text>
    );
  },
);

Display.displayName = 'Display';

export const Label = forwardRef<HTMLElement, Omit<TextProps, 'variant'>>(
  ({ children, size = 'md', className = '', style = {}, required, ..._props }, ref) => {
    const variantMap: Record<string, TextVariant> = {
      lg: 'label-lg',
      md: 'label-md',
      sm: 'label-sm',
      xs: 'label-xs',
    };
    return (
      <Text
        ref={ref}
        variant={variantMap[size as string] || 'label-md'}
        className={className}
        style={style as CSSProperties}
      >
        {children}
        {required && <span style={{ color: 'var(--color-error)', marginLeft: '4px' }} aria-hidden="true">*</span>}
      </Text>
    );
  },
);

Label.displayName = 'Label';

export const Caption = forwardRef<HTMLElement, Omit<TextProps, 'variant'>>(
  ({ children, className = '', style = {}, ..._props }, ref) => (
    <Text ref={ref} variant="caption" className={className} style={style as CSSProperties}>
      {children}
    </Text>
  ),
);

Caption.displayName = 'Caption';

export const Overline = forwardRef<HTMLElement, Omit<TextProps, 'variant'>>(
  ({ children, className = '', style = {}, ..._props }, ref) => (
    <Text ref={ref} variant="overline" className={className} style={style as CSSProperties}>
      {children}
    </Text>
  ),
);

Overline.displayName = 'Overline';