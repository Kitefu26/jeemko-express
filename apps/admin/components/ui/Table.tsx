'use client';

import {
  HTMLAttributes,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';

export type SortDirection = 'asc' | 'desc' | null;

export interface Column<T> {
  key: string;
  header: string;
  accessor: (row: T) => ReactNode;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string;
  className?: string;
}

export interface TableProps<T> extends HTMLAttributes<HTMLTableElement> {
  columns: Column<T>[];
  data: T[];
  keyAccessor: (row: T) => string;
  sortBy?: string;
  sortDirection?: SortDirection;
  onSort?: (key: string, direction: Exclude<SortDirection, null>) => void;
  selectable?: boolean;
  selectedKeys?: Set<string>;
  onSelectionChange?: (keys: Set<string>) => void;
  emptyMessage?: string;
  loading?: boolean;
  rowClassName?: (row: T) => string;
}

function SortableHeader({
  column,
  sorted,
  direction,
  onSort,
}: {
  column: Column<unknown>;
  sorted: boolean;
  direction: SortDirection;
  onSort: (key: string, direction: Exclude<SortDirection, null>) => void;
}) {
  const nextDirection = direction === 'asc' ? 'desc' : 'asc';
  const Icon = sorted
    ? direction === 'asc'
      ? ChevronUp
      : ChevronDown
    : ChevronsUpDown;

  return (
    <button
      type="button"
      onClick={() => onSort(column.key, nextDirection)}
      className={`
        flex items-center gap-1.5 px-3 py-2.5
        text-left text-xs font-semibold uppercase tracking-wider
        text-[var(--color-muted)] bg-[var(--color-background)]
        hover:text-[var(--color-text)]
        transition-colors
        ${column.align === 'center' && 'justify-center'}
        ${column.align === 'right' && 'justify-end'}
      `}
      role="columnheader"
aria-sort={sorted ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      {column.header}
      <Icon className={`w-3 h-3 ${sorted ? 'text-[var(--color-primary)]' : 'text-[var(--color-muted)] opacity-50'}`} />
    </button>
  );
}

export function Table<T>({
  columns,
  data,
  keyAccessor,
  sortBy,
  sortDirection,
  onSort,
  selectable = false,
  selectedKeys = new Set(),
  onSelectionChange,
  emptyMessage = 'Aucune donnée',
  loading = false,
  rowClassName,
  className = '',
  ...props
}: TableProps<T>) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const sortedData = useMemo(() => {
    if (!sortBy || !sortDirection || !onSort) return data;
    return [...data].sort((a, b) => {
      const aVal = columns.find((c) => c.key === sortBy)?.accessor(a);
      const bVal = columns.find((c) => c.key === sortBy)?.accessor(b);
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      const comparison = String(aVal).localeCompare(String(bVal));
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [data, sortBy, sortDirection, onSort, columns]);

  const handleSelectAll = () => {
    if (selectedKeys.size === data.length) {
      onSelectionChange?.(new Set());
    } else {
      onSelectionChange?.(new Set(data.map(keyAccessor)));
    }
  };

  const isAllSelected = selectedKeys.size === data.length && data.length > 0;
  const isIndeterminate = selectedKeys.size > 0 && selectedKeys.size < data.length;

  if (loading) {
    return (
      <div className="w-full overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="p-8 text-center">
          <svg className="animate-spin mx-auto h-6 w-6 text-[var(--color-primary)]" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="mt-3 text-sm text-[var(--color-muted)]">Chargement...</p>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="w-full overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="p-8 text-center">
          <p className="text-[var(--color-muted)]">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] ${className}`}>
      <table className="w-full border-collapse" {...props}>
        <thead>
          <tr className="border-b border-[var(--color-border)]">
            {selectable && (
              <th className="w-12 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isIndeterminate;
                  }}
                  onChange={handleSelectAll}
                  className="w-4 h-4 rounded border-[var(--color-border)] text-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
                  aria-label="Sélectionner tout"
                />
              </th>
            )}
            {columns.map((column) => (
              <th
                key={column.key}
                style={{ width: column.width }}
                className={column.className}
              >
                {column.sortable && onSort ? (
                  <SortableHeader
                    column={column}
                    sorted={sortBy === column.key}
                    direction={sortDirection ?? null}
                    onSort={onSort}
                  />
                ) : (
                  <div
                    className={`
                      px-3 py-2.5
                      text-left text-xs font-semibold uppercase tracking-wider
                      text-[var(--color-muted)] bg-[var(--color-background)]
                      ${column.align === 'center' && 'text-center'}
                      ${column.align === 'right' && 'text-right'}
                    `}
                  >
                    {column.header}
                  </div>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => {
            const rowKey = keyAccessor(row);
            const isSelected = selectedKeys.has(rowKey);
            const isHovered = hoveredKey === rowKey;

            return (
              <tr
                key={rowKey}
                className={`
                  transition-colors
                  ${isSelected ? 'bg-[var(--color-primary)]/5' : ''}
                  ${isHovered && !isSelected ? 'bg-[var(--color-background)]' : ''}
                  ${rowClassName ? rowClassName(row) : ''}
                `}
                onMouseEnter={() => setHoveredKey(rowKey)}
                onMouseLeave={() => setHoveredKey(null)}
              >
                {selectable && (
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        const newKeys = new Set(selectedKeys);
                        if (e.target.checked) newKeys.add(rowKey);
                        else newKeys.delete(rowKey);
                        onSelectionChange?.(newKeys);
                      }}
                      className="w-4 h-4 rounded border-[var(--color-border)] text-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
                      aria-label={`Sélectionner ${rowKey}`}
                    />
                  </td>
                )}
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`
                      px-3 py-3 text-sm text-[var(--color-text)]
                      border-t border-[var(--color-border)]/50
                      ${column.align === 'center' && 'text-center'}
                      ${column.align === 'right' && 'text-right'}
                      ${column.className || ''}
                    `}
                  >
                    {column.accessor(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

Table.displayName = 'Table';