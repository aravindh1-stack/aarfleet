import React from 'react';
import { cn } from './cn';
import { Skeleton } from './Skeleton';

export interface TableColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
  headerClassName?: string;
  /** Marks the primary title shown at the top of the mobile card. */
  mobilePrimary?: boolean;
  /** Hides this column inside mobile stacked cards. */
  mobileHidden?: boolean;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  emptyState?: React.ReactNode;
  isLoading?: boolean;
  loadingRows?: number;
  onRowClick?: (row: T) => void;
  className?: string;
  caption?: string;
}

const alignClass = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
} as const;

export function Table<T>({
  columns,
  data,
  keyExtractor,
  emptyState,
  isLoading = false,
  loadingRows = 4,
  onRowClick,
  className,
  caption,
}: TableProps<T>) {
  const primaryCol = columns.find((c) => c.mobilePrimary) ?? columns[0];
  const detailCols = columns.filter((c) => c.id !== primaryCol?.id && !c.mobileHidden);

  if (isLoading) {
    return (
      <div className={cn('space-y-3', className)} aria-busy="true" aria-label="Loading table">
        <div className="hidden md:block rounded-ds border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden shadow-soft">
          <div className="grid gap-4 p-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
            {columns.map((col) => (
              <Skeleton key={col.id} className="h-4 w-20" />
            ))}
          </div>
          {Array.from({ length: loadingRows }).map((_, idx) => (
            <div
              key={idx}
              className="grid gap-4 p-4 border-b last:border-b-0 border-neutral-200 dark:border-neutral-800"
              style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
            >
              {columns.map((col) => (
                <Skeleton key={col.id} className="h-4 w-full max-w-[140px]" />
              ))}
            </div>
          ))}
        </div>

        <div className="md:hidden space-y-3">
          {Array.from({ length: Math.min(loadingRows, 3) }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-ds border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 shadow-soft"
            >
              <Skeleton className="h-5 w-40" />
              <div className="grid grid-cols-2 gap-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div
        className={cn(
          'rounded-ds border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-soft',
          className
        )}
      >
        {emptyState ?? (
          <div className="p-8 text-center text-sm text-neutral-500 dark:text-neutral-400 font-sans">
            No records found.
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn('w-full', className)}>
      {/* Desktop table view */}
      <div className="hidden md:block overflow-x-auto rounded-ds border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-soft">
        <table className="w-full border-collapse font-sans text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50">
              {columns.map((col) => (
                <th
                  key={col.id}
                  scope="col"
                  className={cn(
                    'px-4 py-3 text-xs font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-400 whitespace-nowrap',
                    alignClass[col.align ?? 'left'],
                    col.headerClassName
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {data.map((row) => (
              <tr
                key={keyExtractor(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                className={cn(
                  'transition-colors duration-150',
                  onRowClick
                    ? 'cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/60 focus-visible:outline-none focus-visible:bg-primary-50/50 dark:focus-visible:bg-primary-950/30'
                    : 'hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40'
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.id}
                    className={cn(
                      'px-4 py-3 text-neutral-800 dark:text-neutral-200 align-middle',
                      alignClass[col.align ?? 'left'],
                      col.className
                    )}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card view */}
      <div className="md:hidden space-y-3" role="list" aria-label={caption ?? 'Records'}>
        {data.map((row) => (
          <div
            key={keyExtractor(row)}
            role="listitem"
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            tabIndex={onRowClick ? 0 : undefined}
            onKeyDown={
              onRowClick
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onRowClick(row);
                    }
                  }
                : undefined
            }
            className={cn(
              'rounded-ds border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft space-y-3 font-sans',
              onRowClick &&
                'cursor-pointer active:bg-neutral-50 dark:active:bg-neutral-800/70 transition-colors'
            )}
          >
            {primaryCol && (
              <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-50 border-b border-neutral-100 dark:border-neutral-800 pb-2">
                {primaryCol.cell(row)}
              </div>
            )}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {detailCols.map((col) => (
                <div key={col.id} className="min-w-0">
                  <dt className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    {col.header}
                  </dt>
                  <dd className="mt-0.5 text-neutral-900 dark:text-neutral-100 break-words">
                    {col.cell(row)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}
