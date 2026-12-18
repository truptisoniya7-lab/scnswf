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
    <div className="flex flex-col rounded-xl border border-[#263D38] bg-[#122526] overflow-hidden shadow-sm">
      {/* Table Container with Horizontal Scroll for Mobile */}
      <div className="overflow-x-auto min-w-full">
        <table className="w-full text-left text-sm text-[#CFCAC0]">
          {/* Sticky Header */}
          <thead className="sticky top-0 z-10 border-b border-[#263D38] bg-[#0B1D1F] text-[11px] uppercase tracking-[0.08em] text-[#8EA39D] font-semibold">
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
                        className={`inline-flex items-center gap-1.5 uppercase tracking-[0.08em] hover:text-[#CFCAC0] transition-colors cursor-pointer ${
                          isSorted ? 'text-[#E9DDCA]' : 'text-[#8EA39D]'
                        }`}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-[#D8C3A5]" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-[#D8C3A5]" />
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

          <tbody className="divide-y divide-[#263D38]">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, rIdx) => (
                <tr key={rIdx} className="h-14 animate-pulse">
                  {columns.map((_, cIdx) => (
                    <td key={cIdx} className="px-4 py-3">
                      <div className="space-y-1.5">
                        <div className="h-3.5 bg-[#1B3633] rounded w-3/4" />
                        {cIdx === 1 && <div className="h-2.5 bg-[#172D2C] rounded w-1/2" />}
                      </div>
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-14 text-center text-[#8EA39D]"
                >
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#263D38] bg-[#0B1D1F] text-[#D8C3A5]">
                    <Inbox className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-[#CFCAC0]">{emptyMessage}</p>
                  <p className="mt-1 text-xs text-[#BDA98C] max-w-sm mx-auto">{emptyDescription}</p>
                  {emptyAction && <div className="mt-4">{emptyAction}</div>}
                </td>
              </tr>
            ) : (
              data.map((row, rIdx) => (
                <tr
                  key={row.id || rIdx}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`h-13 transition-colors hover:bg-[#1B3633] ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  {columns.map((col, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-4 py-3 whitespace-nowrap text-xs sm:text-sm text-[#CFCAC0] ${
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
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#263D38] bg-[#0B1D1F] px-4 py-3 text-xs text-[#8EA39D]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-4">
            <div>
              {total > 0 ? (
                <>
                  Showing{' '}
                  <span className="font-semibold text-[#CFCAC0] tabular-nums">
                    {(page - 1) * pageSize + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-semibold text-[#CFCAC0] tabular-nums">
                    {Math.min(page * pageSize, total)}
                  </span>{' '}
                  of <span className="font-semibold text-[#E9DDCA] tabular-nums">{total}</span> entries
                </>
              ) : (
                '0 entries'
              )}
            </div>

            {onPageSizeChange && (
              <div className="flex items-center gap-1.5 border-l border-[#263D38] pl-4">
                <span className="text-[#BDA98C]">Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => onPageSizeChange(Number(e.target.value))}
                  aria-label="Rows per page"
                  className="rounded-md border border-[#263D38] bg-[#122526] px-2 py-1 text-xs text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none cursor-pointer"
                >
                  {pageSizeOptions.map((opt) => (
                    <option key={opt} value={opt} className="bg-[#122526]">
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
              className="inline-flex items-center gap-1 rounded-md border border-[#263D38] bg-[#122526] px-2.5 py-1 text-xs font-medium text-[#8EA39D] hover:border-[#D8C3A5]/50 hover:text-[#CFCAC0] transition-colors disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>

            <span className="px-2 text-[#8EA39D] tabular-nums">
              Page <strong className="text-[#CFCAC0]">{page}</strong> of{' '}
              <strong className="text-[#CFCAC0]">{totalPages}</strong>
            </span>

            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages || isLoading}
              className="inline-flex items-center gap-1 rounded-md border border-[#263D38] bg-[#122526] px-2.5 py-1 text-xs font-medium text-[#8EA39D] hover:border-[#D8C3A5]/50 hover:text-[#CFCAC0] transition-colors disabled:opacity-40 cursor-pointer"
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
