'use client';

import { forwardRef, CSSProperties } from 'react';

type AvatarStatus = 'online' | 'busy' | 'offline';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'square';
  status?: AvatarStatus;
  className?: string;
  style?: CSSProperties;
}

const sizeMap = {
  sm: { width: '32px', height: '32px', fontSize: 'var(--typography-font-size-xs)' },
  md: { width: '40px', height: '40px', fontSize: 'var(--typography-font-size-sm)' },
  lg: { width: '48px', height: '48px', fontSize: 'var(--typography-font-size-base)' },
  xl: { width: '80px', height: '80px', fontSize: 'var(--typography-font-size-2xl)' },
};

const shapeStyles = {
  circle: 'var(--component-avatar-radius)',
  square: 'var(--radius-sm)',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function stringToColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = hash % 360;
  return `hsl(${hue}, 55%, 45%)`;
}

export const Avatar = forwardRef<HTMLImageElement, AvatarProps>(
  (
    {
      src,
      alt = '',
      fallback,
      size = 'md',
      shape = 'circle',
      status,
      className = '',
      style = {},
    },
    ref,
  ) => {
    const initials = fallback ? getInitials(fallback) : '?';
    const bgColor = fallback ? stringToColor(fallback) : 'var(--color-primary)';
    const hasImage = !!src;

    const statusColors = {
      online: 'var(--color-success)',
      busy: 'var(--color-warning)',
      offline: 'var(--color-muted)',
    };

    const statusRingColor = status ? statusColors[status] : 'transparent';
    const sizeStyle = sizeMap[size];
    const shapeStyle = shapeStyles[shape];

    const statusSizes = {
      sm: { width: '8px', height: '8px' },
      md: { width: '10px', height: '10px' },
      lg: { width: '12px', height: '12px' },
      xl: { width: '16px', height: '16px' },
    };
    const ringSize = statusSizes[size];

    return (
      <span
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 'var(--typography-font-weight-bold)',
          color: 'white',
          backgroundColor: hasImage ? 'transparent' : bgColor,
          position: 'relative',
          width: sizeStyle.width,
          height: sizeStyle.height,
          fontSize: sizeStyle.fontSize,
          borderRadius: shapeStyle,
          overflow: 'hidden',
          ...style,
        }}
        aria-label={fallback || 'Avatar'}
      >
        {hasImage ? (
          <img
            ref={ref}
            src={src}
            alt={alt || fallback || 'Avatar'}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
        {status && (
          <span
            style={{
              position: 'absolute',
              bottom: 0,
              right: 0,
              width: ringSize.width,
              height: ringSize.height,
              borderRadius: '50%',
              backgroundColor: statusRingColor,
              border: '2px solid var(--color-surface)',
              boxShadow: '0 0 0 2px var(--color-surface)',
            }}
            aria-hidden="true"
          />
        )}
      </span>
    );
  },
);

Avatar.displayName = 'Avatar';

export const AvatarGroup = ({
  avatars,
  max = 5,
  overlap = true,
  className = '',
  style = {},
}: {
  avatars: Array<{ src?: string; fallback?: string; alt?: string }>;
  max?: number;
  overlap?: boolean;
  className?: string;
  style?: CSSProperties;
}) => {
  const visible = avatars.slice(0, max);
  const remaining = avatars.length - max;

  return (
    <div style={{ display: 'flex', ...style }} className={className} role="group" aria-label={`${avatars.length} avatars`}>
      {visible.map((avatar, index) => (
        <Avatar
          key={index}
          src={avatar.src}
          fallback={avatar.fallback}
          alt={avatar.alt}
          size="md"
          className={overlap && index > 0 ? 'border-2 border-[var(--color-surface)] avatar-overlap' : ''}
        />
      ))}
      {remaining > 0 && (
        <Avatar
          fallback={`+${remaining}`}
          size="md"
          className={overlap ? 'border-2 border-[var(--color-surface)] avatar-muted avatar-overlap' : ''}
        />
      )}
    </div>
  );
};