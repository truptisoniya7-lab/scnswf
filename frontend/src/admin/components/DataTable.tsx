import React from 'react';
import { ChevronLeft, ChevronRight, Inbox, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

export interface Column<T> {
  header: string | React.ReactNode;
  accessorKey?: keyof T;
  cell?: (row: T) => React.ReactNode;
  className?: string;
  sortKey?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  total?: number;
  page?: number;
  pageSize?: number;
  onPageChange?: (newPage: number) => void;
  onPageSizeChange?: (newPageSize: number) => void;
  pageSizeOptions?: number[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  onSort?: (key: string) => void;
}

export function DataTable<T extends { id?: string | number }>({
  columns,
  data,
  isLoading = false,
  total,
  page = 1,
  pageSize = 25,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  onRowClick,
  emptyMessage = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction,
  sortBy,
  sortDir,
  onSort,
}: DataTableProps<T>) {
  const totalPages = total ? Math.max(1, Math.ceil(total / pageSize)) : 1;

  return (
    <div className="flex flex-col rounded-xl border border-zinc-800/90 bg-[#131720] overflow-hidden shadow-sm">
      {/* Table Container with Horizontal Scroll for Mobile */}
      <div className="overflow-x-auto min-w-full">
        <table className="w-full text-left text-sm text-zinc-200">
          {/* Sticky Header */}
          <thead className="sticky top-0 z-10 border-b border-zinc-800 bg-[#181D27] text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
            <tr>
              {columns.map((col, idx) => {
                const isSortable = Boolean(col.sortKey && onSort);
                const isSorted = isSortable && sortBy === col.sortKey;

                return (
                  <th
                    key={idx}
                    className={`px-4 py-3 whitespace-nowrap ${col.className || ''}`}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        onClick={() => onSort && col.sortKey && onSort(col.sortKey)}
                        className={`inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-zinc-100 transition-colors cursor-pointer ${
                          isSorted ? 'text-emerald-400' : 'text-zinc-400'
                        }`}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : (
                            <ArrowDown className="h-3 w-3" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/70">
            {isLoading ? (
              // Loading Skeleton Rows
              Array.from({ length: 5 }).map((_, rIdx) => (
                <tr key={rIdx} className="h-14 animate-pulse">
                  {columns.map((_, cIdx) => (
                    <td key={cIdx} className="px-4 py-3">
                      <div className="space-y-1.5">
                        <div className="h-3.5 bg-zinc-800 rounded w-3/4" />
                        {cIdx === 1 && <div className="h-2.5 bg-zinc-800/60 rounded w-1/2" />}
                      </div>
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              // Empty State
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-14 text-center text-zinc-400"
                >
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-400">
                    <Inbox className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-zinc-100">{emptyMessage}</p>
                  <p className="mt-1 text-xs text-zinc-500 max-w-sm mx-auto">{emptyDescription}</p>
                  {emptyAction && <div className="mt-4">{emptyAction}</div>}
                </td>
              </tr>
            ) : (
              // Data Rows
              data.map((row, rIdx) => (
                <tr
                  key={row.id || rIdx}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`h-13 transition-colors hover:bg-zinc-800/40 ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  {columns.map((col, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-4 py-3 whitespace-nowrap text-xs sm:text-sm text-zinc-100 ${
                        col.className || ''
                      }`}
                    >
                      {col.cell
                        ? col.cell(row)
                        : col.accessorKey
                        ? (row[col.accessorKey] as unknown as React.ReactNode)
                        : null}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {total !== undefined && onPageChange && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-zinc-800 bg-[#181D27] px-4 py-3 text-xs text-zinc-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-4">
            <div>
              {total > 0 ? (
                <>
                  Showing{' '}
                  <span className="font-semibold text-zinc-100">
                    {(page - 1) * pageSize + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-semibold text-zinc-100">
                    {Math.min(page * pageSize, total)}
                  </span>{' '}
                  of <span className="font-semibold text-zinc-100">{total}</span> entries
                </>
              ) : (
                '0 entries'
              )}
            </div>

            {onPageSizeChange && (
              <div className="flex items-center gap-1.5 border-l border-zinc-800 pl-4">
                <span className="text-zinc-500">Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => onPageSizeChange(Number(e.target.value))}
                  aria-label="Rows per page"
                  className="rounded-md border border-zinc-700 bg-[#131720] px-2 py-1 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none cursor-pointer"
                >
                  {pageSizeOptions.map((opt) => (
                    <option key={opt} value={opt} className="bg-[#131720]">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1 || isLoading}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800/60 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>

            <span className="px-2 text-zinc-400">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages || isLoading}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800/60 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
