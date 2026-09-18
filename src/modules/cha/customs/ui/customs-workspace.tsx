"use client";

import { AlertTriangle, Check, ChevronDown, ChevronLeft, ChevronRight, Download, FileDown, FileUp, MoreHorizontal, Plus, Search, ShieldAlert, SlidersHorizontal, X } from "lucide-react";
import { useState, type ChangeEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NativeSelect } from "@/components/ui/native-select";
import type { ChaCustomsFeatureFlags } from "../feature-flags";
import type { ChaCustomsRouteMetadata } from "../routes";

export type CustomsColumnFilter = {
  key: string;
  label: string;
  value?: string;
};

export type CustomsSortState = {
  key: string;
  direction: "asc" | "desc";
} | null;

export type CustomsMasterColumn<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  sticky?: "start" | "end";
  width?: string;
};

export type CustomsPaginationState = {
  page: number;
  pageSize: number;
  totalCount: number;
};

export type CustomsSaveState = "idle" | "dirty" | "saving" | "saved" | "error";

export type CustomsTabStatus = "not_started" | "in_progress" | "complete" | "blocked";

export type CustomsMasterSearchPatch = {
  search?: string | null;
  page?: number;
  pageSize?: number;
  sortKey?: string | null;
  sortDirection?: "asc" | "desc" | null;
  filters?: Record<string, string | null | undefined>;
};

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";

const BADGE_TONE_CLASS: Record<BadgeTone, string> = {
  success:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
  danger:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800",
  warning:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
  accent:
    "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
  neutral:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

export function CustomsBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold whitespace-nowrap ${BADGE_TONE_CLASS[tone]}`}>
      {children}
    </span>
  );
}

export function updateCustomsMasterSearchParams(
  current: URLSearchParams | string,
  patch: CustomsMasterSearchPatch,
) {
  const params = new URLSearchParams(typeof current === "string" ? current : current.toString());

  if ("search" in patch) setOrDelete(params, "q", patch.search);
  if (typeof patch.page === "number") params.set("page", String(Math.max(1, patch.page)));
  if (typeof patch.pageSize === "number") params.set("pageSize", String(Math.max(1, patch.pageSize)));
  if ("sortKey" in patch) setOrDelete(params, "sort", patch.sortKey);
  if ("sortDirection" in patch) setOrDelete(params, "dir", patch.sortDirection);

  if (patch.filters) {
    for (const [key, value] of Object.entries(patch.filters)) {
      setOrDelete(params, `filter.${key}`, value);
    }
  }

  return params;
}

export function canShowCustomsRoute(
  route: ChaCustomsRouteMetadata,
  flags: ChaCustomsFeatureFlags,
  caps: Record<string, boolean>,
) {
  return Boolean(caps[route.requiredPermission]) && flags[route.requiredFlag] === true;
}

function setOrDelete(params: URLSearchParams, key: string, value: string | null | undefined) {
  if (value === null || value === undefined || value === "") {
    params.delete(key);
  } else {
    params.set(key, value);
  }
}

export function CustomsMasterHeader({
  actions,
  lastImportedAt,
  sourceVersion,
  title,
}: {
  actions?: ReactNode;
  lastImportedAt?: ReactNode;
  sourceVersion?: ReactNode;
  title: ReactNode;
}) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 p-5 ${cardClass}`}>
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Customs master data
        </span>
        <h1 className="mt-0.5 text-lg font-bold text-slate-800 dark:text-slate-100">{title}</h1>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span>Source version: <strong className="text-slate-700 dark:text-slate-200">{sourceVersion ?? "Not imported"}</strong></span>
          <span>Last imported: <strong className="text-slate-700 dark:text-slate-200">{lastImportedAt ?? "Pending"}</strong></span>
        </div>
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function CustomsMasterToolbar({
  activeFilterCount = 0,
  children,
  onSearchChange,
  search,
}: {
  activeFilterCount?: number;
  children?: ReactNode;
  onSearchChange?: (value: string) => void;
  search?: string;
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  return (
    <div className={`p-4 ${cardClass}`}>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex-1 min-w-50">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <span className="sr-only">Search customs master data</span>
          <input
            type="text"
            value={search ?? ""}
            onChange={(event: ChangeEvent<HTMLInputElement>) => onSearchChange?.(event.target.value)}
            placeholder="Search"
            className={`${inputClass} pl-9`}
          />
        </label>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setFiltersOpen((prev) => !prev)}>
            <SlidersHorizontal size={14} />
            <span className="whitespace-nowrap">Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            <ChevronDown size={14} className={cn("transition-transform", filtersOpen && "rotate-180")} />
          </Button>
          <Button type="button" variant="outline" size="sm">
            <FileDown size={14} />
            <span className="whitespace-nowrap">Download</span>
          </Button>
          <Button type="button" size="sm">
            <FileUp size={14} />
            <span className="whitespace-nowrap">Upload</span>
          </Button>
        </div>
      </div>
      {filtersOpen ? (
        <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Column filters</p>
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function CustomsMasterTable<T extends { id: string }>({
  columns,
  emptyMessage = "No customs master rows match the current view.",
  getRowLabel,
  pagination,
  rows,
  sort,
}: {
  columns: CustomsMasterColumn<T>[];
  emptyMessage?: ReactNode;
  getRowLabel?: (row: T) => string;
  pagination?: ReactNode;
  rows: T[];
  sort?: CustomsSortState;
}) {
  return (
    <div className={`overflow-hidden ${cardClass}`} role="region" aria-label="Customs master table" tabIndex={0}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    "px-4 py-2.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500",
                    column.sticky === "start" && "sticky left-0 bg-slate-50 dark:bg-slate-800/60",
                    column.sticky === "end" && "sticky right-0 bg-slate-50 dark:bg-slate-800/60",
                  )}
                  style={column.width ? { width: column.width } : undefined}
                  aria-sort={sort?.key === column.key ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                >
                  <span className="flex items-center gap-1.5">
                    {column.header}
                    {column.filterable ? <SlidersHorizontal size={12} className="text-slate-300 dark:text-slate-600" /> : null}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} aria-label={getRowLabel?.(row)}>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        "px-4 py-2.5 align-middle text-slate-700 dark:text-slate-200",
                        column.sticky === "start" && "sticky left-0 bg-white dark:bg-slate-900",
                        column.sticky === "end" && "sticky right-0 bg-white dark:bg-slate-900",
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pagination}
    </div>
  );
}

export function CustomsPagination({
  onPageChange,
  onPageSizeChange,
  page,
  pageSize,
  totalCount,
}: CustomsPaginationState & {
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(totalCount, page * pageSize);

  return (
    <footer
      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-4 py-3 text-xs text-slate-500 dark:text-slate-400"
      aria-label="Customs master pagination"
    >
      <span>{from}-{to} of {totalCount}</span>
      <label className="flex items-center gap-2">
        Rows per page
        <NativeSelect
          value={pageSize}
          onChange={(event) => onPageSizeChange?.(Number(event.target.value))}
          className="h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 text-xs font-bold text-slate-700 dark:text-slate-200"
        >
          {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
        </NativeSelect>
      </label>
      <div className="flex items-center gap-1.5">
        <Button type="button" variant="outline" mode="icon" size="sm" onClick={() => onPageChange?.(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft size={16} />
        </Button>
        <Button type="button" variant="outline" mode="icon" size="sm" onClick={() => onPageChange?.(page + 1)} disabled={page >= totalPages} aria-label="Next page">
          <ChevronRight size={16} />
        </Button>
      </div>
    </footer>
  );
}

export function CustomsRowActionMenu({
  canEdit = true,
  canToggle = true,
  onDeactivate,
  onEdit,
}: {
  canEdit?: boolean;
  canToggle?: boolean;
  onDeactivate?: () => void;
  onEdit?: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" mode="icon" size="sm" aria-label="Open row actions">
          <MoreHorizontal size={16} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Row actions</DropdownMenuLabel>
        <DropdownMenuItem disabled={!canEdit} onSelect={onEdit}>Edit row</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!canToggle} onSelect={onDeactivate}>Deactivate</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function CustomsBulkImportPreview({
  inserted,
  rejected,
  unchanged,
  updated,
}: {
  inserted: number;
  rejected: number;
  unchanged: number;
  updated: number;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Bulk import dry-run summary">
      {[
        { label: "Insert", value: inserted },
        { label: "Update", value: updated },
        { label: "Unchanged", value: unchanged },
        { label: "Reject", value: rejected },
      ].map((item) => (
        <div key={item.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3 text-center">
          <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{item.value}</p>
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">{item.label}</p>
        </div>
      ))}
    </div>
  );
}

export function CustomsMasterEditDialog({
  children,
  onClose,
  open,
  title = "Edit customs master row",
}: {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title?: ReactNode;
}) {
  return (
    <WorkspaceDialogLayer open={open} onClose={onClose} labelledBy="customs-master-edit-title" size="wide">
      <div className="flex max-h-[85vh] flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Master administration</span>
            <h2 id="customs-master-edit-title" className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600" aria-label="Close dialog">
            <X size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </WorkspaceDialogLayer>
  );
}

export function CustomsFilingTabs({
  tabs,
}: {
  tabs: { id: string; label: ReactNode; status: CustomsTabStatus; selected?: boolean; onSelect?: () => void }[];
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Customs filing subtabs">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.selected ? "true" : "false"}
          onClick={tab.onSelect}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors",
            tab.selected
              ? "border-(--frappe-primary) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:border-(--frappe-primary)",
          )}
        >
          <span>{tab.label}</span>
          <CustomsTabBadge status={tab.status} />
        </button>
      ))}
    </div>
  );
}

export function CustomsTabBadge({ status }: { status: CustomsTabStatus }) {
  const tone: BadgeTone = status === "complete" ? "success" : status === "blocked" ? "danger" : status === "in_progress" ? "warning" : "neutral";
  return <CustomsBadge tone={tone}>{status.replace("_", " ")}</CustomsBadge>;
}

export function CustomsFilingSection({
  actions,
  children,
  description,
  readonly,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  readonly?: boolean;
  title: ReactNode;
}) {
  return (
    <div className={cn("p-5", cardClass, readonly && "opacity-90")}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Filing workspace</span>
          <h2 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">{title}</h2>
          {description ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p> : null}
        </div>
        {readonly ? <CustomsBadge tone="warning">Read only after signing</CustomsBadge> : actions}
      </div>
      {children}
    </div>
  );
}

export function CustomsFormGrid({
  children,
  columns = 3,
}: {
  children: ReactNode;
  columns?: 2 | 3 | 4;
}) {
  const columnClass = columns === 2 ? "sm:grid-cols-2" : columns === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";
  return <div className={`grid grid-cols-1 gap-3 ${columnClass}`}>{children}</div>;
}

export function CustomsLineItemTable({
  actions,
  children,
  footer,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  title: ReactNode;
}) {
  return (
    <div className={`overflow-hidden ${cardClass}`}>
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <strong className="text-sm font-bold text-slate-800 dark:text-slate-100">{title}</strong>
        <div>{actions ?? <Button type="button" size="sm"><Plus size={14} /><span className="whitespace-nowrap">New row</span></Button>}</div>
      </div>
      {children}
      {footer ? <div className="border-t border-slate-200 dark:border-slate-800 px-4 py-3">{footer}</div> : null}
    </div>
  );
}

export function CustomsSaveIndicator({ state }: { state: CustomsSaveState }) {
  const labels: Record<CustomsSaveState, string> = {
    idle: "No changes",
    dirty: "Unsaved changes",
    saving: "Saving",
    saved: "Saved",
    error: "Save error",
  };
  const tone: BadgeTone = state === "saved" ? "success" : state === "error" ? "danger" : state === "dirty" || state === "saving" ? "warning" : "neutral";
  return <CustomsBadge tone={tone}>{labels[state]}</CustomsBadge>;
}

export function CustomsValidationSummary({
  errors,
}: {
  errors: { fieldId: string; label: ReactNode; message: ReactNode }[];
}) {
  if (errors.length === 0) return null;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-4">
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
      <div>
        <strong className="text-sm font-bold text-rose-700 dark:text-rose-400">Validation needs attention</strong>
        <ul className="mt-2 space-y-1.5">
          {errors.map((error) => (
            <li key={error.fieldId} className="flex flex-wrap items-center gap-2 text-xs">
              <a href={`#${error.fieldId}`} className="font-bold text-rose-700 dark:text-rose-400 hover:underline">{error.label}</a>
              <span className="text-rose-600 dark:text-rose-400">{error.message}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function CustomsDirtyStateWarning({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3">
      <ShieldAlert size={16} className="shrink-0 text-amber-600 dark:text-amber-400" />
      <span className="text-xs font-medium text-amber-700 dark:text-amber-400">This filing draft has unsaved changes.</span>
    </div>
  );
}

export function CustomsConcurrencyConflictDialog({
  onClose,
  onReload,
  open,
}: {
  onClose: () => void;
  onReload?: () => void;
  open: boolean;
}) {
  return (
    <WorkspaceDialogLayer open={open} onClose={onClose} labelledBy="customs-conflict-title" size="compact">
      <div className="p-5">
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Draft conflict</span>
        <h2 id="customs-conflict-title" className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">Another user updated this draft</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Reload the latest draft before making further changes.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}><X size={14} /><span className="whitespace-nowrap">Close</span></Button>
          <Button type="button" onClick={onReload}><Check size={14} /><span className="whitespace-nowrap">Reload draft</span></Button>
        </div>
      </div>
    </WorkspaceDialogLayer>
  );
}

export function CustomsPermissionDeniedState() {
  return (
    <div className={`flex flex-col items-center gap-3 p-10 text-center ${cardClass}`}>
      <ShieldAlert size={28} className="text-slate-300 dark:text-slate-600" />
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Customs permissions</span>
        <h2 className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">Customs workspace access required</h2>
        <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">This customs route is hidden unless both the feature flag and the matching permission are enabled.</p>
      </div>
    </div>
  );
}

export function CustomsDownloadAction() {
  return (
    <Button type="button" variant="outline" size="sm">
      <Download size={14} />
      <span className="whitespace-nowrap">Download filtered data</span>
    </Button>
  );
}
