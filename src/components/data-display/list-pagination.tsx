"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export function paginate<T>(items: T[], page: number, rowsPerPage: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / rowsPerPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const paginated = items.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );
  return { totalPages, currentPage, paginated };
}

/**
 * Rows-per-page + numbered pager, matching the pattern used on the
 * notifications and tasks streams. Renders nothing when everything fits
 * on one page.
 */
export function ListPagination({
  page,
  totalPages,
  totalItems,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  itemLabel,
  rowsPerPageOptions = [10, 25, 50],
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  rowsPerPage: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
  itemLabel: string;
  rowsPerPageOptions?: number[];
}) {
  if (totalItems === 0) return null;

  const start = (page - 1) * rowsPerPage + 1;
  const end = Math.min(page * rowsPerPage, totalItems);

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)
    .filter(
      (pageNumber) =>
        pageNumber === 1
        || pageNumber === totalPages
        || Math.abs(pageNumber - page) <= 1,
    )
    .reduce<number[]>((acc, pageNumber) => {
      if (acc.length > 0 && pageNumber - acc[acc.length - 1] > 1) acc.push(-1);
      acc.push(pageNumber);
      return acc;
    }, []);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 font-medium">
        <span>
          Showing{" "}
          <strong className="text-slate-900 dark:text-slate-100 font-semibold">
            {start}–{end}
          </strong>{" "}
          of{" "}
          <strong className="text-slate-900 dark:text-slate-100 font-semibold">
            {totalItems}
          </strong>{" "}
          {itemLabel}
        </span>
        <span className="text-slate-300 dark:text-slate-700">|</span>
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            value={rowsPerPage}
            onChange={(event) => onRowsPerPageChange(Number(event.target.value))}
            className="text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-slate-700 dark:text-slate-300 font-medium"
          >
            {rowsPerPageOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button
          type="button"
          disabled={page === 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 disabled:text-slate-300 dark:disabled:text-slate-600 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Previous
        </button>
        {pageNumbers.map((pageNumber, index) =>
          pageNumber === -1 ? (
            <span key={`gap-${index}`} className="px-1 text-slate-400 dark:text-slate-600 text-xs">
              …
            </span>
          ) : (
            <button
              key={pageNumber}
              type="button"
              onClick={() => onPageChange(pageNumber)}
              className={`w-8 h-8 rounded-lg text-xs font-medium flex items-center justify-center transition-colors ${
                pageNumber === page
                  ? "bg-(--frappe-primary) text-white font-semibold"
                  : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
              }`}
            >
              {pageNumber}
            </button>
          ),
        )}
        <button
          type="button"
          disabled={page === totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 disabled:text-slate-300 dark:disabled:text-slate-600 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1"
        >
          Next
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
