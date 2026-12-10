'use client';

import { ReactNode, useState, useMemo, CSSProperties } from 'react';

export type ColumnAlign = 'left' | 'center' | 'right';

export interface Column<T> {
  key: string;
  header: string;
  accessor: (row: T) => ReactNode;
  align?: ColumnAlign;
  width?: string | number;
  minWidth?: string | number;
  maxWidth?: string | number;
  sortable?: boolean;
  className?: string;
  headerClassName?: string;
  cellClassName?: string;
}

export interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyAccessor: (row: T) => string;
  selectable?: boolean;
  selectedKeys?: Set<string>;
  onSelectionChange?: (selectedKeys: Set<string>) => void;
  rowClassName?: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
  emptyAction?: ReactNode;
  striped?: boolean;
  hoverable?: boolean;
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Table<T>({
  columns,
  data,
  keyAccessor,
  selectable = false,
  selectedKeys = new Set(),
  onSelectionChange,
  rowClassName,
  loading = false,
  emptyMessage = 'Aucune donnée',
  emptyAction,
  striped = true,
  hoverable = true,
  compact = false,
  className = '',
  style = {},
}: TableProps<T>) {
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  // Compute isAllSelected outside of useMemo to avoid re-render loops:
  // selectedKeys is already a Set, keyAccessor is stable, data.length is stable
  const allRowsSelected = selectable && data.length > 0 && data.every(row => selectedKeys.has(keyAccessor(row)));
  const isAllSelected = selectable ? allRowsSelected : undefined;

  // useMemo removed for isAllSelected — it's now computed directly above,
  // avoiding the re-render loop caused by state updates during rendering.

  const handleRowSelect = (rowKey: string) => {
    const newSelected = new Set(selectedKeys);
    if (newSelected.has(rowKey)) {
      newSelected.delete(rowKey);
    } else {
      newSelected.add(rowKey);
    }
    onSelectionChange?.(newSelected);
  };

  const handleSelectAll = () => {
    if (!selectable) return;
    if (allRowsSelected) {
      // Deselect all
      onSelectionChange?.(new Set());
    } else {
      // Select all
      onSelectionChange?.(new Set(data.map(row => keyAccessor(row))));
    }
  };

  const handleSort = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) {
      setSortConfig({ key, direction: 'asc' });
    } else if (sortConfig.direction === 'asc') {
      setSortConfig({ key, direction: 'desc' });
    } else {
      setSortConfig({ key, direction: 'asc' });
    }
  };

  const sortedData = useMemo(() => {
    if (!sortConfig) return data;
    return [...data].sort((a, b) => {
      const aVal = columns.find(c => c.key === sortConfig.key)?.accessor(a);
      const bVal = columns.find(c => c.key === sortConfig.key)?.accessor(b);
      const aStr = typeof aVal === 'object' ? JSON.stringify(aVal) : String(aVal ?? '');
      const bStr = typeof bVal === 'object' ? JSON.stringify(bVal) : String(bVal ?? '');
      return sortConfig.direction === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
    });
  }, [data, sortConfig, columns]);

  const alignStyles: Record<string, CSSProperties> = {
    left: { textAlign: 'left' },
    center: { textAlign: 'center' },
    right: { textAlign: 'right' },
  };

  if (loading) {
    return (
      <div className={className} style={style} role="table" aria-busy="true">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
            <thead>
              <tr style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
                {selectable && <th style={{ width: '48px', padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)' }} />}
                {columns.map(col => (
                  <th
                    key={col.key}
                    style={{
                      padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)',
                      ...alignStyles[col.align || 'left'],
                      fontSize: 'var(--typography-font-size-xs)',
                      fontWeight: 'var(--typography-font-weight-semibold)',
                      textTransform: 'uppercase',
                      letterSpacing: 'var(--typography-letter-spacing-wide)',
                      color: 'var(--color-muted)',
                      background: 'var(--color-surface)',
                      borderBottom: '1px solid var(--color-border)',
                      whiteSpace: 'nowrap',
                      ...(col.width ? { width: typeof col.width === 'number' ? `${col.width}px` : col.width } : {}),
                      ...(col.minWidth ? { minWidth: typeof col.minWidth === 'number' ? `${col.minWidth}px` : col.minWidth } : {}),
                    }}
                    className={col.headerClassName}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => {
                  const skeletonKey = `skeleton-row-${i}`;
                  return (
                    <tr key={skeletonKey} style={{ borderBottom: '1px solid var(--color-border)', animation: 'shimmer 1500ms infinite', animationDelay: `${i * 100}ms` }}>
                      {selectable && <td style={{ padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)' }} />}
                      {columns.map((column) => (
                        <td key={column.key} style={{ padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)', height: 'var(--component-table-row-height)' }}>
                          <div style={{ height: '12px', width: '80%', borderRadius: 'var(--radius-sm)', background: 'var(--color-border) / var(--opacity-skeleton)', animation: 'shimmer 1500ms infinite' }} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className={className} style={style} role="table" aria-label={emptyMessage}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '230px', padding: 'var(--spacing-xl)', textAlign: 'center', color: 'var(--color-muted)', border: '1px dashed var(--color-border)', borderRadius: 'var(--radius-md)', background: 'rgba(255,255,255,.62)' }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: 'var(--spacing-md)', opacity: 0.5 }} aria-hidden="true">
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <strong style={{ fontSize: 'var(--typography-font-size-lg)', color: 'var(--color-text)', display: 'block', marginBottom: 'var(--spacing-xs)' }}>{emptyMessage}</strong>
          {emptyAction && <div style={{ marginTop: 'var(--spacing-md)' }}>{emptyAction}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className={className} style={style} role="table">
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
          <thead>
            <tr style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
              {selectable && (
                <th
                  style={{
                    width: '48px',
                    padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)',
                    borderBottom: '1px solid var(--color-border)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    aria-label="Sélectionner tout"
                    style={{
                      width: '18px',
                      height: '18px',
                      accentColor: 'var(--color-primary)',
                      cursor: 'pointer',
                    }}
                  />
                </th>
              )}
              {columns.map(col => (
                <th
                  key={col.key}
                  style={{
                    padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)',
                    ...alignStyles[col.align || 'left'],
                    fontSize: 'var(--typography-font-size-xs)',
                    fontWeight: 'var(--typography-font-weight-semibold)',
                    textTransform: 'uppercase',
                    letterSpacing: 'var(--typography-letter-spacing-wide)',
                    color: 'var(--color-muted)',
                    background: 'var(--color-surface)',
                    borderBottom: '1px solid var(--color-border)',
                    whiteSpace: 'nowrap',
                    cursor: col.sortable ? 'pointer' : 'default',
                    userSelect: 'none',
                    ...(col.width ? { width: typeof col.width === 'number' ? `${col.width}px` : col.width } : {}),
                    ...(col.minWidth ? { minWidth: typeof col.minWidth === 'number' ? `${col.minWidth}px` : col.minWidth } : {}),
                  }}
                  className={col.headerClassName}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' }}>
                    {col.header}
                    {col.sortable && sortConfig?.key === col.key && (
                      <span style={{ fontSize: '10px' }}>{sortConfig.direction === 'asc' ? '▲' : '▼'}</span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedData.map((row, rowIndex) => {
              const rowKey = keyAccessor(row);
              const isSelected = selectedKeys.has(rowKey);

              return (
                <tr
                  key={rowKey}
                  style={{
                    borderBottom: rowIndex < sortedData.length - 1 ? '1px solid var(--color-border)' : 'none',
                    background: isSelected
                      ? 'var(--component-table-selected-background)'
                      : striped && rowIndex % 2 === 1
                        ? 'var(--color-background)'
                        : 'transparent',
                    transition: 'background var(--motion-duration-fast) var(--motion-easing-standard)',
                  }}
                  className={rowClassName ? rowClassName(row) : undefined}
                >
                  {selectable && (
                    <td style={{ padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)', width: '48px' }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => { e.stopPropagation(); handleRowSelect(rowKey); }}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Sélectionner ${rowKey}`}
                        style={{
                          width: '18px',
                          height: '18px',
                          accentColor: 'var(--color-primary)',
                          cursor: 'pointer',
                        }}
                      />
                    </td>
                  )}
                  {columns.map(col => (
                    <td
                      key={col.key}
                      style={{
                        padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)',
                        ...alignStyles[col.align || 'left'],
                        verticalAlign: 'middle',
                        ...(col.width ? { width: typeof col.width === 'number' ? `${col.width}px` : col.width } : {}),
                        ...(col.minWidth ? { minWidth: typeof col.minWidth === 'number' ? `${col.minWidth}px` : col.minWidth } : {}),
                      }}
                      className={col.cellClassName}
                    >
                      {col.accessor(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const TableSkeleton = ({ columns = 5, rows = 5, compact = false }: { columns?: number; rows?: number; compact?: boolean }) => {
  return (
    <div role="table" aria-busy="true">
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
          <thead>
            <tr style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
              {Array.from({ length: columns + 1 }).map((_, i) => (
                <th key={i} style={{ padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)', borderBottom: '1px solid var(--color-border)' }}>
                  <div style={{ height: '12px', width: '80%', borderRadius: 'var(--radius-sm)', background: 'var(--color-border) / var(--opacity-skeleton)', animation: 'shimmer 1500ms infinite', animationDelay: `${i * 100}ms` }} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--color-border)' }}>
                {Array.from({ length: columns + 1 }).map((_, j) => (
                  <td key={j} style={{ padding: 'var(--component-table-cell-padding-y) var(--component-table-cell-padding-x)', height: compact ? 'var(--component-table-compact-row-height)' : 'var(--component-table-row-height)' }}>
                    <div style={{ height: '12px', width: '80%', borderRadius: 'var(--radius-sm)', background: 'var(--color-border) / var(--opacity-skeleton)', animation: 'shimmer 1500ms infinite', animationDelay: `${(i * columns + j) * 50}ms` }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
