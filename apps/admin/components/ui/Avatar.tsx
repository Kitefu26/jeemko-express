'use client';

import { ImgHTMLAttributes, forwardRef } from 'react';

interface AvatarProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  alt?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'square';
}

const sizeStyles = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-20 h-20 text-2xl',
};

const shapeStyles = {
  circle: 'rounded-full',
  square: 'rounded-[var(--radius-sm)]',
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
      className = '',
      ...props
    },
    ref,
  ) => {
    const initials = fallback ? getInitials(fallback) : '?';
    const bgColor = fallback ? stringToColor(fallback) : 'var(--color-primary)';
    const hasImage = !!src;

    return (
      <span
        className={`
          inline-flex items-center justify-center font-bold text-white
          bg-[${bgColor}]
          ${sizeStyles[size]}
          ${shapeStyles[shape]}
          overflow-hidden
          ${className}
        `}
        style={{ backgroundColor: hasImage ? 'transparent' : bgColor }}
        aria-label={fallback || 'Avatar'}
      >
        {hasImage ? (
          <img
            ref={ref}
            src={src}
            alt={alt || fallback || 'Avatar'}
            className="w-full h-full object-cover"
            {...props}
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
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
}: {
  avatars: Array<{ src?: string; fallback?: string; alt?: string }>;
  max?: number;
  overlap?: boolean;
  className?: string;
}) => {
  const visible = avatars.slice(0, max);
  const remaining = avatars.length - max;

  return (
    <div className={`flex ${className}`} role="group" aria-label={`${avatars.length} avatars`}>
      {visible.map((avatar, index) => (
        <Avatar
          key={index}
          src={avatar.src}
          fallback={avatar.fallback}
          alt={avatar.alt}
          size="md"
          className={overlap && index > 0 ? '-ml-2 border-2 border-[var(--color-surface)]' : ''}
        />
      ))}
      {remaining > 0 && (
        <Avatar
          fallback={`+${remaining}`}
          size="md"
          className={overlap ? '-ml-2 border-2 border-[var(--color-surface)] bg-[var(--color-muted)]' : ''}
        />
      )}
    </div>
  );
};