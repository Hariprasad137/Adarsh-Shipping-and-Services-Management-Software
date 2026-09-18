"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { Check, FileClock, History, Pencil, Plus, Search, Upload, X } from "lucide-react";
import {
  CustomsBadge,
  CustomsBulkImportPreview,
  CustomsMasterEditDialog,
  CustomsMasterHeader,
  CustomsMasterTable,
  CustomsMasterToolbar,
  CustomsPagination,
  CustomsRowActionMenu,
  updateCustomsMasterSearchParams,
  type CustomsMasterColumn,
} from "@/modules/cha/customs/ui/customs-workspace";
import type {
  CustomsMasterPageConfig,
  CustomsMasterPageField,
} from "@/modules/cha/customs/masters/page-config";
import type { CustomsMasterKey } from "@/modules/cha/customs/masters/definitions";
import {
  applyCustomsMasterImportFromFormAction,
  previewCustomsMasterImportFromFormAction,
  saveCustomsMasterRecordAction,
  toggleCustomsMasterRecordAction,
  type MasterActionResult,
} from "../actions";
import { Button } from "@/components/ui/button";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

const textareaClass =
  "min-h-24 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">{children}</span>;
}

export type CustomsMasterGridRow = Record<string, unknown> & {
  id: string;
  status?: string;
  datasetVersion?: string;
};

export type CustomsMasterRegisterProps = {
  canImport: boolean;
  canManage: boolean;
  config: CustomsMasterPageConfig;
  downloadHref: string;
  rows: CustomsMasterGridRow[];
  sourceVersion: string | null;
  lastImportedAt: string | null;
  total: number;
  page: number;
  pageSize: number;
  search: string;
  sortKey: string | null;
  sortDirection: "asc" | "desc";
  filters: Record<string, string>;
  status?: string;
};

type ImportPreviewPayload = {
  insert: number;
  update: number;
  unchanged: number;
  reject: number;
  rejectionReportCsv: string;
};

export function CustomsMasterRegister({
  canImport,
  canManage,
  config,
  downloadHref,
  filters,
  lastImportedAt,
  page,
  pageSize,
  rows,
  search,
  sortDirection,
  sortKey,
  sourceVersion,
  status,
  total,
}: CustomsMasterRegisterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [editingRow, setEditingRow] = useState<CustomsMasterGridRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [result, setResult] = useState<MasterActionResult | null>(null);
  const [preview, setPreview] = useState<ImportPreviewPayload | null>(null);
  const [isPending, startTransition] = useTransition();
  const importFormRef = useRef<HTMLFormElement | null>(null);
  const tableFields = config.fields.filter((field) => field.table !== false);

  const columns: CustomsMasterColumn<CustomsMasterGridRow>[] = [
      {
        key: "actions",
        header: "Actions",
        sticky: "start",
        width: "5rem",
        cell: (row) => (
          <CustomsRowActionMenu
            canEdit={canManage}
            canToggle={canManage}
            onEdit={() => {
              setResult(null);
              setEditingRow(row);
            }}
            onDeactivate={() => {
              const nextStatus = row.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
              const reason = window.prompt(
                nextStatus === "ACTIVE"
                  ? "Reason for activating this customs master row"
                  : "Reason for deactivating this customs master row",
              );
              if (!reason) return;
              startTransition(async () => {
                setResult(await toggleCustomsMasterRecordAction(config.key, row.id, nextStatus, reason));
                router.refresh();
              });
            }}
          />
        ),
      },
      ...tableFields.map((field) => ({
        key: field.key,
        header: (
          <button
            type="button"
            className="hover:text-(--frappe-primary)"
            onClick={() => updateSearch({ sortKey: field.key, sortDirection: sortKey === field.key && sortDirection === "asc" ? "desc" : "asc", page: 1 })}
          >
            {field.label}
          </button>
        ),
        cell: (row: CustomsMasterGridRow) => renderValue(row[field.key], field, row),
        sortable: true,
        filterable: true,
        sticky: field.sticky,
        width: field.width,
      })),
      {
        key: "audit",
        header: "Audit",
        sticky: "end",
        width: "7rem",
        cell: (row) => (
          <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <History size={14} />
            {String(row.updatedAt ?? row.createdAt ?? "Pending")}
          </span>
        ),
      },
  ];

  function updateSearch(patch: Parameters<typeof updateCustomsMasterSearchParams>[1]) {
    const next = updateCustomsMasterSearchParams(searchParams, patch);
    router.replace(`${pathname}?${next.toString()}`);
  }

  async function submitRow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const saved = await saveCustomsMasterRecordAction(config.key, editingRow?.id ?? null, formData);
      setResult(saved);
      if (saved.ok) {
        setEditingRow(null);
        setCreating(false);
        router.refresh();
      }
    });
  }

  async function submitImport(form: HTMLFormElement, mode: "preview" | "apply") {
    const formData = new FormData(form);
    startTransition(async () => {
      const response =
        mode === "preview"
          ? await previewCustomsMasterImportFromFormAction(config.key, formData)
          : await applyCustomsMasterImportFromFormAction(config.key, formData);
      setResult(response);
      if (response.ok && response.payload && typeof response.payload === "object") {
        const payload = response.payload as ImportPreviewPayload;
        setPreview(payload);
        if (mode === "apply") router.refresh();
      }
    });
  }

  return (
    <div className="w-full max-w-none space-y-4">
      <CustomsMasterHeader
        title={config.title}
        sourceVersion={sourceVersion}
        lastImportedAt={lastImportedAt}
        actions={
          <div className="flex items-center gap-2">
            <CustomsBadge tone="neutral">{config.modelName}</CustomsBadge>
            <Button
              type="button"
              size="sm"
              disabled={!canManage}
              onClick={() => {
                setResult(null);
                setCreating(true);
              }}
            >
              <Plus size={14} />
              <span className="whitespace-nowrap">New row</span>
            </Button>
          </div>
        }
      />

      <div className="flex items-start gap-3 rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) p-3">
        <FileClock size={16} className="mt-0.5 shrink-0 text-(--frappe-primary-strong)" />
        <span className="text-xs font-medium text-(--frappe-primary-strong)">{config.lookupNote}</span>
      </div>

      {result ? (
        <div
          className={`flex items-center gap-3 rounded-xl border p-3 text-xs font-medium ${
            result.ok
              ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400"
              : "border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400"
          }`}
        >
          {result.ok ? <Check size={16} className="shrink-0" /> : <X size={16} className="shrink-0" />}
          <span>{result.message}</span>
        </div>
      ) : null}

      <CustomsMasterToolbar
        search={search}
        activeFilterCount={Object.values(filters).filter(Boolean).length + (status ? 1 : 0)}
        onSearchChange={(value) => updateSearch({ search: value, page: 1 })}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1.5">
            <FieldLabel>Status</FieldLabel>
            <select
              id="customs-filter-status"
              value={status ?? ""}
              onChange={(event) => {
                const next = new URLSearchParams(searchParams.toString());
                if (event.target.value) next.set("status", event.target.value);
                else next.delete("status");
                next.set("page", "1");
                router.replace(`${pathname}?${next.toString()}`);
              }}
              className={selectClass}
            >
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUPERSEDED">Superseded</option>
            </select>
          </label>
          {tableFields.slice(0, 8).map((field) => (
            <label key={field.key} className="space-y-1.5">
              <FieldLabel>{field.label}</FieldLabel>
              <input
                type="text"
                id={`customs-filter-${field.key}`}
                defaultValue={filters[field.key] ?? ""}
                onBlur={(event) => updateSearch({ filters: { [field.key]: event.target.value }, page: 1 })}
                placeholder={`Filter ${field.label}`}
                className={inputClass}
              />
            </label>
          ))}
        </div>
      </CustomsMasterToolbar>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={downloadHref}
          prefetch={false}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-(--frappe-primary)"
        >
          <FileClock size={14} />
          Download filtered data
        </Link>
        <Button type="button" variant="outline" size="sm" disabled={!canImport} onClick={() => setImportOpen(true)}>
          <Upload size={14} />
          <span className="whitespace-nowrap">Bulk upload</span>
        </Button>
      </div>

      <CustomsMasterTable
        rows={rows}
        columns={columns}
        sort={sortKey ? { key: sortKey, direction: sortDirection } : null}
        getRowLabel={(row) => `${config.title} ${String(row[tableFields[0]?.key] ?? row.id)}`}
        pagination={
          <CustomsPagination
            page={page}
            pageSize={pageSize}
            totalCount={total}
            onPageChange={(nextPage) => updateSearch({ page: nextPage })}
            onPageSizeChange={(nextPageSize) => updateSearch({ page: 1, pageSize: nextPageSize })}
          />
        }
      />

      <CustomsMasterEditDialog
        open={creating || editingRow !== null}
        onClose={() => {
          setCreating(false);
          setEditingRow(null);
        }}
        title={editingRow ? `Edit ${config.title}` : `Create ${config.title}`}
      >
        <MasterRowForm
          busy={isPending}
          canManage={canManage}
          config={config}
          row={editingRow}
          onSubmit={submitRow}
        />
      </CustomsMasterEditDialog>

      <CustomsMasterEditDialog open={importOpen} onClose={() => setImportOpen(false)} title={`Bulk import ${config.title}`}>
        <form
          ref={importFormRef}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submitImport(event.currentTarget, "preview");
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <FieldLabel>Dataset version *</FieldLabel>
              <input type="text" id="customs-import-version" name="datasetVersion" required placeholder="DGFT-2026-07" className={inputClass} />
            </label>
            <label className="space-y-1.5">
              <FieldLabel>Source name *</FieldLabel>
              <input type="text" id="customs-import-source" name="sourceName" required placeholder="Controlled XLSX upload" className={inputClass} />
            </label>
            <label className="space-y-1.5">
              <FieldLabel>Source reference</FieldLabel>
              <input type="text" id="customs-import-reference" name="sourceReference" className={inputClass} />
            </label>
            <label className="space-y-1.5">
              <FieldLabel>Source publication date</FieldLabel>
              <input type="date" id="customs-import-published" name="sourcePublicationDate" className={inputClass} />
            </label>
            <label className="space-y-1.5">
              <FieldLabel>Source effective date</FieldLabel>
              <input type="date" id="customs-import-effective" name="sourceEffectiveDate" className={inputClass} />
            </label>
            <label className="space-y-1.5">
              <FieldLabel>XLSX or CSV file *</FieldLabel>
              <input
                type="file"
                id="customs-import-file"
                name="file"
                accept=".xlsx,.csv"
                required
                className="block w-full text-xs text-slate-500 dark:text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-(--frappe-primary-soft) file:px-3 file:py-2 file:text-xs file:font-bold file:text-(--frappe-primary-strong)"
              />
            </label>
          </div>
          {preview ? (
            <>
              <CustomsBulkImportPreview
                inserted={preview.insert}
                updated={preview.update}
                unchanged={preview.unchanged}
                rejected={preview.reject}
              />
              <textarea readOnly value={preview.rejectionReportCsv} aria-label="Rejection report CSV" className={`${textareaClass} font-mono`} />
            </>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="submit" variant="outline" disabled={!canImport || isPending}>
              <Search size={14} />
              <span className="whitespace-nowrap">Dry run</span>
            </Button>
            <Button
              type="button"
              disabled={!canImport || isPending}
              onClick={() => {
                if (importFormRef.current) submitImport(importFormRef.current, "apply");
              }}
            >
              <Check size={14} />
              <span className="whitespace-nowrap">Apply import</span>
            </Button>
          </div>
        </form>
      </CustomsMasterEditDialog>
    </div>
  );
}

function MasterRowForm({
  busy,
  canManage,
  config,
  onSubmit,
  row,
}: {
  busy: boolean;
  canManage: boolean;
  config: CustomsMasterPageConfig;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  row: CustomsMasterGridRow | null;
}) {
  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {config.fields.map((field) => (
          <FieldControl key={field.key} field={field} row={row} />
        ))}
        <label className="space-y-1.5 sm:col-span-2 lg:col-span-3">
          <FieldLabel>Audit reason{isSensitive(config.key) ? " *" : ""}</FieldLabel>
          <textarea
            id="customs-master-reason"
            name="reason"
            required={isSensitive(config.key)}
            minLength={isSensitive(config.key) ? 5 : undefined}
            placeholder="Reason for this master-data change"
            className={textareaClass}
          />
        </label>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={!canManage || busy}>
          <Pencil size={14} />
          <span className="whitespace-nowrap">Save row</span>
        </Button>
      </div>
    </form>
  );
}

function FieldControl({ field, row }: { field: CustomsMasterPageField; row: CustomsMasterGridRow | null }) {
  const id = `customs-master-${field.key}`;
  const value = row?.[field.key];
  const stringValue = value == null ? "" : String(value);

  if (field.type === "boolean") {
    return (
      <label htmlFor={id} className="space-y-1.5">
        <FieldLabel>{field.label}</FieldLabel>
        <span className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5">
          <input id={id} name={field.key} type="checkbox" defaultChecked={value === true || value === "true"} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
          <em className="text-xs not-italic font-medium text-slate-700 dark:text-slate-200">Enabled</em>
        </span>
      </label>
    );
  }

  if (field.type === "status") {
    return (
      <label htmlFor={id} className="space-y-1.5">
        <FieldLabel>{field.label}</FieldLabel>
        <select id={id} name={field.key} defaultValue={stringValue || "ACTIVE"} className={selectClass}>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUPERSEDED">Superseded</option>
        </select>
      </label>
    );
  }

  if (field.type === "date") {
    return (
      <label htmlFor={id} className="space-y-1.5">
        <FieldLabel>{field.label}{field.required ? " *" : ""}</FieldLabel>
        <input type="date" id={id} name={field.key} required={field.required} defaultValue={formatDateInputValue(value)} className={inputClass} />
      </label>
    );
  }

  return (
    <label htmlFor={id} className="space-y-1.5">
      <FieldLabel>{field.label}{field.required ? " *" : ""}</FieldLabel>
      <input
        type="text"
        id={id}
        name={field.key}
        inputMode={field.type === "decimal" ? "decimal" : undefined}
        pattern={field.type === "decimal" ? "^-?\\d+(\\.\\d+)?$" : undefined}
        required={field.required}
        defaultValue={stringValue}
        className={inputClass}
      />
    </label>
  );
}

function renderValue(value: unknown, field: CustomsMasterPageField, row?: CustomsMasterGridRow) {
  if (field.key === "amendNotification" && value) {
    return (
      <span className="flex flex-wrap items-center gap-1.5 text-xs">
        {String(value)}
        {row?.amendYear ? <small className="text-slate-400 dark:text-slate-500">{String(row.amendYear)}</small> : null}
        {row?.amendSerialNo ? <small className="text-slate-400 dark:text-slate-500">Sl {String(row.amendSerialNo)}</small> : null}
      </span>
    );
  }
  if (field.type === "boolean") {
    return value === true || value === "true" ? <CustomsBadge tone="success">Yes</CustomsBadge> : <CustomsBadge tone="neutral">No</CustomsBadge>;
  }
  if (field.type === "status") {
    const text = String(value ?? "ACTIVE");
    return <CustomsBadge tone={text === "ACTIVE" ? "success" : text === "INACTIVE" ? "warning" : "neutral"}>{text}</CustomsBadge>;
  }
  if (field.type === "date") return formatDateDisplay(value);
  return String(value ?? "");
}

function formatDateDisplay(value: unknown) {
  if (!value) return "";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateInputValue(value: unknown) {
  if (!value) return "";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function isSensitive(masterType: CustomsMasterKey) {
  return !["RITC_TARIFF", "SCHEME_CODE"].includes(masterType);
}
