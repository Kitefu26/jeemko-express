'use client';

import { CSSProperties, ReactNode, forwardRef, ElementType, HTMLAttributes, Children, ReactNode as ReactNodeType } from 'react';

export interface BoxProps extends Omit<HTMLAttributes<HTMLDivElement>, 'style'> {
  children?: ReactNode;
  display?: CSSProperties['display'];
  direction?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  flexWrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
  wrap?: 'nowrap' | 'wrap' | 'wrap-reverse' | boolean;
  alignItems?: 'stretch' | 'center' | 'flex-start' | 'flex-end' | 'baseline';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  alignContent?: 'stretch' | 'center' | 'flex-start' | 'flex-end' | 'space-between' | 'space-around';
  gap?: string | number;
  rowGap?: string | number;
  columnGap?: string | number;
  flex?: CSSProperties['flex'];
  flexGrow?: CSSProperties['flexGrow'];
  flexShrink?: CSSProperties['flexShrink'];
  flexBasis?: CSSProperties['flexBasis'];
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  minWidth?: CSSProperties['minWidth'];
  maxWidth?: CSSProperties['maxWidth'];
  minHeight?: CSSProperties['minHeight'];
  maxHeight?: CSSProperties['maxHeight'];
  padding?: string | number;
  paddingX?: string | number;
  paddingY?: string | number;
  paddingTop?: string | number;
  paddingRight?: string | number;
  paddingBottom?: string | number;
  paddingLeft?: string | number;
  margin?: string | number;
  marginX?: string | number;
  marginY?: string | number;
  marginTop?: string | number;
  marginRight?: string | number;
  marginBottom?: string | number;
  marginLeft?: string | number;
  borderRadius?: string | number;
  border?: CSSProperties['border'];
  borderColor?: CSSProperties['borderColor'];
  borderWidth?: CSSProperties['borderWidth'];
  borderStyle?: CSSProperties['borderStyle'];
  background?: CSSProperties['background'];
  backgroundImage?: CSSProperties['backgroundImage'];
  backgroundColor?: CSSProperties['backgroundColor'];
  boxShadow?: CSSProperties['boxShadow'];
  opacity?: CSSProperties['opacity'];
  overflow?: CSSProperties['overflow'];
  position?: CSSProperties['position'];
  top?: CSSProperties['top'];
  right?: CSSProperties['right'];
  bottom?: CSSProperties['bottom'];
  left?: CSSProperties['left'];
  zIndex?: CSSProperties['zIndex'];
  cursor?: CSSProperties['cursor'];
  transition?: CSSProperties['transition'];
  transform?: CSSProperties['transform'];
  gridTemplateColumns?: CSSProperties['gridTemplateColumns'];
  gridTemplateRows?: CSSProperties['gridTemplateRows'];
  gridColumn?: CSSProperties['gridColumn'];
  gridRow?: CSSProperties['gridRow'];
  as?: ElementType;
  'data-testid'?: string;
  style?: CSSProperties;
}

const parseValue = (value: string | number | undefined): string | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return `${value}px`;
  return value;
};

export const Box = forwardRef<HTMLDivElement, BoxProps>(
  (
    {
      children,
      display,
      direction,
      flexDirection,
      alignItems,
      justifyContent,
      gap,
      flex,
      width,
      height,
      minWidth,
      maxWidth,
      minHeight,
      maxHeight,
      padding,
      paddingX,
      paddingY,
      paddingTop,
      paddingRight,
      paddingBottom,
      paddingLeft,
      margin,
      marginX,
      marginY,
      marginTop,
      marginRight,
      marginBottom,
      marginLeft,
      borderRadius,
      border,
      borderColor,
      borderWidth,
      borderStyle,
      background,
      backgroundImage,
      backgroundColor,
      boxShadow,
      opacity,
      overflow,
      position,
      top,
      right,
      bottom,
      left,
      zIndex,
      cursor,
      transition,
      transform,
      className = '',
      style = {},
      as: Component = 'div',
      'data-testid': testId,
      ...props
    },
    ref,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ) => {
    const computedStyle: CSSProperties = {
      ...style,
      display,
      flexDirection: flexDirection ?? direction,
      alignItems,
      justifyContent,
      gap: parseValue(gap),
      flex,
      width: parseValue(width),
      height: parseValue(height),
      minWidth: parseValue(minWidth),
      maxWidth: parseValue(maxWidth),
      minHeight: parseValue(minHeight),
      maxHeight: parseValue(maxHeight),
      padding: parseValue(padding),
      paddingLeft: parseValue(paddingLeft ?? paddingX),
      paddingRight: parseValue(paddingRight ?? paddingX),
      paddingTop: parseValue(paddingTop ?? paddingY),
      paddingBottom: parseValue(paddingBottom ?? paddingY),
      margin: parseValue(margin),
      marginLeft: parseValue(marginLeft ?? marginX),
      marginRight: parseValue(marginRight ?? marginX),
      marginTop: parseValue(marginTop ?? marginY),
      marginBottom: parseValue(marginBottom ?? marginY),
      borderRadius: parseValue(borderRadius),
      border,
      borderColor,
      borderWidth: parseValue(borderWidth),
      borderStyle,
      background,
      backgroundImage,
      backgroundColor,
      boxShadow,
      opacity,
      overflow,
      position,
      top: parseValue(top),
      right: parseValue(right),
      bottom: parseValue(bottom),
      left: parseValue(left),
      zIndex,
      cursor,
      transition,
      transform,
    };

    // Remove undefined values
    Object.keys(computedStyle).forEach(
      (key) => computedStyle[key as keyof CSSProperties] === undefined && delete computedStyle[key as keyof CSSProperties],
    );

    return (
      <Component
        ref={ref}
        className={className}
        style={computedStyle}
        data-testid={testId}
      >
        {children}
      </Component>
    );
  },
);

Box.displayName = 'Box';

export const Flex = forwardRef<HTMLDivElement, BoxProps>(
  ({ children, gap = 'var(--spacing-md)', alignItems = 'center', justifyContent = 'flex-start', flexDirection = 'row', className = '', style = {}, flexWrap }, ref) => (
    <Box
      ref={ref}
      display="flex"
      flexDirection={flexDirection}
      alignItems={alignItems}
      justifyContent={justifyContent}
      gap={gap}
      flexWrap={flexWrap}
      className={className}
      style={style as CSSProperties}
    >
      {children}
    </Box>
  ),
);

Flex.displayName = 'Flex';

export const Grid = forwardRef<HTMLDivElement, BoxProps & { columns?: string | number; rows?: string | number; columnGap?: string | number; rowGap?: string | number }>(
  ({ children, columns, rows, columnGap, rowGap, className = '', style = {} }, ref) => (
    <Box
      ref={ref}
      display="grid"
      gridTemplateColumns={columns ? `repeat(${columns}, 1fr)` : undefined}
      gridTemplateRows={rows ? `repeat(${rows}, 1fr)` : undefined}
      gap={columnGap && rowGap ? undefined : columnGap ?? rowGap}
      columnGap={columnGap}
      rowGap={rowGap}
      className={className}
      style={style as CSSProperties}
    >
      {children}
    </Box>
  ),
);

Grid.displayName = 'Grid';

export const Stack = forwardRef<HTMLDivElement, BoxProps & { direction?: 'row' | 'column'; divider?: ReactNodeType }>(
  ({ children, direction = 'column', divider, gap = 'var(--spacing-md)', className = '', style = {} }, ref) => {
    const childrenArray = Children.toArray(children);
    const childrenWithDividers = childrenArray.flatMap((child, index) => [
      child,
      index < childrenArray.length - 1 && divider ? (
        <Box key={`divider-${index}`} style={{ width: direction === 'row' ? '1px' : '100%', height: direction === 'row' ? '100%' : '1px', background: 'var(--color-border)', flexShrink: 0 }} />
      ) : null,
    ]).filter(Boolean);

    return (
      <Box
        ref={ref}
        display="flex"
        flexDirection={direction}
        gap={gap}
        className={className}
        style={style as CSSProperties}
      >
        {childrenWithDividers}
      </Box>
    );
  },
);

Stack.displayName = 'Stack';