"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "@/modules/notifications/client";
import { cn } from "@/lib/utils";
import { ItemsListPage } from "@/modules/items/components";
import { ListPagination } from "@/components/data-display/list-pagination";
import {
  MASTER_DEFINITIONS,
  MASTER_KEYS,
  type MasterColumn,
  type MasterDefinition,
  type MasterKey,
} from "@/modules/crm/masters/definitions";
import {
  applyMasterImportAction,
  createMasterRecordAction,
  deleteMasterRecordAction,
  listMasterRecordsAction,
  previewMasterImportAction,
  updateMasterRecordAction,
} from "@/modules/crm/masters/actions";
import type { ImportPreview, ImportRowResult, MasterStatusFilter } from "@/modules/crm/masters/service";

type ActiveTabKey = "item-master" | MasterKey;
type MasterRecord = Record<string, unknown> & { id: string };

const panelClass =
  "rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900";
const fieldControlClass =
  "w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-(--frappe-primary)";
const buttonBase =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 [&>svg]:size-3.5";

function Button({
  className,
  variant = "secondary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }) {
  return (
    <button
      className={cn(
        buttonBase,
        variant === "primary"
          ? "bg-(--frappe-primary) text-white hover:bg-(--frappe-primary-hover)"
          : variant === "ghost"
            ? "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 px-2 py-1.5"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700",
        className,
      )}
      {...props}
    />
  );
}

function Dialog({
  open,
  onClose,
  title,
  description,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/90 pb-3 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
            {description ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-4 pt-4">{children}</div>
        {footer ? (
          <div className="flex justify-end gap-3 border-t border-slate-200/90 pt-4 mt-4 dark:border-slate-800">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function toNormalizedKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

async function parseSpreadsheet(file: File) {
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) throw new Error("The uploaded workbook does not contain any sheets.");

  const sheet = workbook.Sheets[firstSheetName];
  const grid = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
  });
  if (grid.length === 0) throw new Error("The uploaded workbook is empty.");

  const sourceHeaders = (grid[0] ?? []).map((cell) => String(cell ?? "").trim()).filter(Boolean);
  if (sourceHeaders.length === 0) throw new Error("The first row must contain column headings.");

  const rows = grid
    .slice(1)
    .filter((row) => row.some((cell) => String(cell ?? "").trim().length > 0))
    .map((row) => {
      const mapped: Record<string, string> = {};
      sourceHeaders.forEach((header, index) => {
        mapped[header] = String(row[index] ?? "").trim();
      });
      return mapped;
    });

  return { fileName: file.name, rows, sourceHeaders };
}

function downloadTemplate(definition: MasterDefinition) {
  const worksheet = XLSX.utils.aoa_to_sheet([definition.columns.map((c) => c.heading)]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, definition.label.slice(0, 31));
  XLSX.writeFile(workbook, `${definition.key}-template.xlsx`);
}

function exportRecords(definition: MasterDefinition, records: MasterRecord[]) {
  const sheetData = [
    definition.columns.map((c) => c.heading),
    ...records.map((record) =>
      definition.columns.map((c) => {
        const value = record[c.field];
        if (c.kind === "flag") return value ? "Yes" : "No";
        if (value instanceof Date) return value.toISOString().slice(0, 10);
        return value ?? "";
      }),
    ),
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, definition.label.slice(0, 31));
  XLSX.writeFile(workbook, `${definition.key}-export.xlsx`);
}

function RecordFormField({
  column,
  value,
  onChange,
}: {
  column: MasterColumn;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const label = (
    <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
      {column.heading}
      {column.required ? " *" : ""}
    </span>
  );

  if (column.kind === "flag") {
    return (
      <label className="block space-y-1">
        {label}
        <select
          className={fieldControlClass}
          value={value ? "Yes" : "No"}
          onChange={(e) => onChange(e.target.value === "Yes")}
        >
          <option value="No">No</option>
          <option value="Yes">Yes</option>
        </select>
      </label>
    );
  }

  if (column.kind === "status") {
    return (
      <label className="block space-y-1">
        {label}
        <select className={fieldControlClass} value={String(value ?? "Active")} onChange={(e) => onChange(e.target.value)}>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </label>
    );
  }

  if (column.kind === "date") {
    const dateValue = value ? new Date(value as string).toISOString().slice(0, 10) : "";
    return (
      <label className="block space-y-1">
        {label}
        <input type="date" className={fieldControlClass} value={dateValue} onChange={(e) => onChange(e.target.value)} />
      </label>
    );
  }

  if (column.kind === "textarea") {
    return (
      <label className="block space-y-1 sm:col-span-2">
        {label}
        <textarea
          rows={2}
          className={fieldControlClass}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    );
  }

  return (
    <label className="block space-y-1">
      {label}
      <input
        type={column.kind === "number" ? "number" : "text"}
        className={fieldControlClass}
        value={String(value ?? "")}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function CrmMastersWorkspace({
  activeMasterKey,
  masterCounts,
  initialRecords,
  initialTotal,
  itemMasterCount,
}: {
  activeMasterKey: MasterKey;
  masterCounts: Record<MasterKey, number>;
  initialRecords: MasterRecord[];
  initialTotal: number;
  itemMasterCount: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const uploadInputRef = React.useRef<HTMLInputElement | null>(null);

  const requestedTab = searchParams.get("tab");
  const activeTab: ActiveTabKey = requestedTab === "item-master" ? "item-master" : activeMasterKey;
  const definition = activeTab === "item-master" ? null : MASTER_DEFINITIONS[activeTab];

  const [records, setRecords] = React.useState<MasterRecord[]>(initialRecords);
  const [total, setTotal] = React.useState(initialTotal);
  const [page, setPage] = React.useState(1);
  const [rowsPerPage, setRowsPerPage] = React.useState(25);
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<MasterStatusFilter>("all");
  const [loading, setLoading] = React.useState(false);

  const [editingRecord, setEditingRecord] = React.useState<MasterRecord | null>(null);
  const [formValues, setFormValues] = React.useState<Record<string, unknown>>({});
  const [formOpen, setFormOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [pendingUploadFileName, setPendingUploadFileName] = React.useState<string | null>(null);
  const [pendingUploadRows, setPendingUploadRows] = React.useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = React.useState<Record<string, string>>({});
  const [sourceHeaders, setSourceHeaders] = React.useState<string[]>([]);
  const [importPreview, setImportPreview] = React.useState<ImportPreview | null>(null);
  const [importBusy, setImportBusy] = React.useState(false);

  const refresh = React.useCallback(
    async (overrides: { page?: number; rowsPerPage?: number; search?: string; status?: MasterStatusFilter } = {}) => {
      if (!definition) return;
      setLoading(true);
      try {
        const result = await listMasterRecordsAction(definition.key, {
          page: overrides.page ?? page,
          rowsPerPage: overrides.rowsPerPage ?? rowsPerPage,
          search: overrides.search ?? search,
          status: overrides.status ?? status,
        });
        setRecords(result.records as MasterRecord[]);
        setTotal(result.total);
      } catch {
        toast.error("Could not load records.");
      } finally {
        setLoading(false);
      }
    },
    [definition, page, rowsPerPage, search, status],
  );

  const handleTabChange = (tabId: ActiveTabKey) => {
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("tab", tabId);
    router.push(`${pathname}?${nextParams.toString()}`);
  };

  React.useEffect(() => {
    setRecords(initialRecords);
    setTotal(initialTotal);
    setPage(1);
    setSearch("");
    setStatus("all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage));

  function openAddDialog() {
    if (!definition) return;
    setEditingRecord(null);
    setFormValues(Object.fromEntries(definition.columns.map((c) => [c.field, c.kind === "flag" ? false : c.kind === "status" ? "Active" : ""])));
    setFormOpen(true);
  }

  function openEditDialog(record: MasterRecord) {
    setEditingRecord(record);
    setFormValues({ ...record });
    setFormOpen(true);
  }

  async function saveRecord() {
    if (!definition) return;
    setSaving(true);
    try {
      if (editingRecord) {
        await updateMasterRecordAction(definition.key, editingRecord.id, formValues);
        toast.success(`${definition.label} record updated.`);
      } else {
        await createMasterRecordAction(definition.key, formValues);
        toast.success(`${definition.label} record added.`);
      }
      setFormOpen(false);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the record.");
    } finally {
      setSaving(false);
    }
  }

  async function removeRecord(record: MasterRecord) {
    if (!definition) return;
    const title = String(record[definition.columns[1]?.field ?? definition.businessKeyField] ?? record.id);
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await deleteMasterRecordAction(definition.key, record.id);
      toast.success("Record deleted.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the record.");
    }
  }

  async function handleUploadFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !definition) return;

    try {
      const parsed = await parseSpreadsheet(file);
      if (parsed.rows.length === 0) {
        toast.error("The uploaded workbook does not contain any data rows.");
        return;
      }
      const sourceLookup = new Map(parsed.sourceHeaders.map((h) => [toNormalizedKey(h), h]));
      const initialMapping = Object.fromEntries(
        definition.columns.map((c) => [c.field, sourceLookup.get(toNormalizedKey(c.heading)) ?? ""]),
      );
      setPendingUploadFileName(parsed.fileName);
      setPendingUploadRows(parsed.rows);
      setSourceHeaders(parsed.sourceHeaders);
      setMapping(initialMapping);
      setImportPreview(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The workbook could not be read.");
    }
  }

  async function runPreview() {
    if (!definition) return;
    const mappedRows = pendingUploadRows.map((row) =>
      Object.fromEntries(definition.columns.map((c) => [c.field, mapping[c.field] ? row[mapping[c.field]] ?? "" : ""])),
    );
    setImportBusy(true);
    try {
      const preview = await previewMasterImportAction(definition.key, mappedRows);
      setImportPreview(preview);
    } catch {
      toast.error("Could not validate the uploaded rows.");
    } finally {
      setImportBusy(false);
    }
  }

  async function applyImport() {
    if (!definition || !importPreview) return;
    setImportBusy(true);
    try {
      const accepted = importPreview.rows.filter((r): r is ImportRowResult => r.status !== "reject");
      const result = await applyMasterImportAction(definition.key, accepted);
      toast.success(`Imported ${result.applied} record(s).`);
      closeImportDialog();
      await refresh();
    } catch {
      toast.error("Import failed.");
    } finally {
      setImportBusy(false);
    }
  }

  function closeImportDialog() {
    setPendingUploadFileName(null);
    setPendingUploadRows([]);
    setImportPreview(null);
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[14rem_1fr]">
      <nav aria-label="CRM masters" className={cn(panelClass, "p-2 h-fit lg:sticky lg:top-4")}>
        {(["item-master", ...MASTER_KEYS] as ActiveTabKey[]).map((key) => {
          const isActive = key === activeTab;
          const label = key === "item-master" ? "Item Master" : MASTER_DEFINITIONS[key].label;
          const count = key === "item-master" ? itemMasterCount : masterCounts[key] ?? 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleTabChange(key)}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors",
                isActive
                  ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800",
              )}
            >
              <span>{label}</span>
              <span className="text-slate-400 dark:text-slate-500">{count}</span>
            </button>
          );
        })}
      </nav>

      {activeTab === "item-master" ? (
        <div className="min-w-0 space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Shared commercial item catalogue used by quotes, invoices, and service workflows.
          </p>
          <ItemsListPage basePath="/crm/items" />
        </div>
      ) : definition ? (
        <div className={cn(panelClass, "p-5 min-w-0")}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">{definition.label}</h1>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{definition.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input ref={uploadInputRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleUploadFileChange} />
              <Button type="button" onClick={() => uploadInputRef.current?.click()}>
                <FileSpreadsheet aria-hidden="true" />
                Bulk Upload
              </Button>
              <Button type="button" onClick={() => downloadTemplate(definition)}>
                Template
              </Button>
              <Button type="button" onClick={() => exportRecords(definition, records)}>
                Export
              </Button>
              <Button type="button" variant="primary" onClick={openAddDialog}>
                <Plus aria-hidden="true" />
                Add Record
              </Button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <label className="flex min-w-56 flex-1 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 dark:border-slate-800 dark:bg-slate-900">
              <Search className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <input
                type="search"
                className="w-full border-0 bg-transparent py-1.5 text-xs text-slate-800 focus:outline-none dark:text-slate-100"
                placeholder={`Search ${definition.label.toLowerCase()}`}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                  void refresh({ search: e.target.value, page: 1 });
                }}
              />
            </label>
            <select
              className={cn(fieldControlClass, "w-auto")}
              value={status}
              onChange={(e) => {
                const value = e.target.value as MasterStatusFilter;
                setStatus(value);
                setPage(1);
                void refresh({ status: value, page: 1 });
              }}
            >
              <option value="all">All status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-max border-separate border-spacing-0 text-xs">
              <thead>
                <tr>
                  {definition.columns
                    .filter((c) => c.kind !== "textarea")
                    .map((c) => (
                      <th
                        key={c.field}
                        className="border-b border-slate-200/90 px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400"
                      >
                        {c.heading}
                      </th>
                    ))}
                  <th className="border-b border-slate-200/90 px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={definition.columns.length + 1}
                      className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      Loading…
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td
                      colSpan={definition.columns.length + 1}
                      className="px-3 py-10 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      No records yet. Add one or bulk upload a spreadsheet.
                    </td>
                  </tr>
                ) : (
                  records.map((record) => (
                    <tr key={record.id}>
                      {definition.columns
                        .filter((c) => c.kind !== "textarea")
                        .map((c) => (
                          <td
                            key={c.field}
                            className="border-b border-slate-200/80 px-3 py-2 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                          >
                            {c.kind === "flag"
                              ? record[c.field]
                                ? "Yes"
                                : "No"
                              : c.kind === "date" && record[c.field]
                                ? new Date(record[c.field] as string).toLocaleDateString("en-IN")
                                : String(record[c.field] ?? "—")}
                          </td>
                        ))}
                      <td className="border-b border-slate-200/80 px-3 py-2 dark:border-slate-800">
                        <div className="flex items-center gap-1">
                          <Button type="button" variant="ghost" onClick={() => openEditDialog(record)} aria-label="Edit record">
                            <Pencil aria-hidden="true" />
                          </Button>
                          <Button type="button" variant="ghost" onClick={() => removeRecord(record)} aria-label="Delete record">
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-3">
            <ListPagination
              page={page}
              totalPages={totalPages}
              totalItems={total}
              rowsPerPage={rowsPerPage}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                void refresh({ page: nextPage });
              }}
              onRowsPerPageChange={(value) => {
                setRowsPerPage(value);
                setPage(1);
                void refresh({ rowsPerPage: value, page: 1 });
              }}
              itemLabel={definition.label.toLowerCase()}
            />
          </div>
        </div>
      ) : null}

      {/* Add / edit dialog */}
      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingRecord ? `Edit ${definition?.label}` : `Add ${definition?.label}`}
        footer={
          <>
            <Button type="button" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" variant="primary" onClick={saveRecord} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        {definition ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {definition.columns.map((column) => (
              <RecordFormField
                key={column.field}
                column={column}
                value={formValues[column.field]}
                onChange={(value) => setFormValues((current) => ({ ...current, [column.field]: value }))}
              />
            ))}
          </div>
        ) : null}
      </Dialog>

      {/* Bulk import: mapping, then preview */}
      <Dialog
        open={Boolean(pendingUploadFileName && definition)}
        onClose={closeImportDialog}
        title={`Import ${definition?.label}`}
        description={`${pendingUploadFileName ?? ""} · ${pendingUploadRows.length} row(s) detected`}
        footer={
          importPreview ? (
            <>
              <Button type="button" onClick={closeImportDialog} disabled={importBusy}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={applyImport}
                disabled={importBusy || importPreview.insertCount + importPreview.updateCount === 0}
              >
                {importBusy ? "Importing…" : `Import ${importPreview.insertCount + importPreview.updateCount} row(s)`}
              </Button>
            </>
          ) : (
            <>
              <Button type="button" onClick={closeImportDialog} disabled={importBusy}>
                Cancel
              </Button>
              <Button type="button" variant="primary" onClick={runPreview} disabled={importBusy}>
                {importBusy ? "Checking…" : "Preview"}
              </Button>
            </>
          )
        }
      >
        {!importPreview && definition ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {definition.columns.map((column) => (
              <label key={column.field} className="block space-y-1">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {column.heading}
                  {column.required ? " *" : ""}
                </span>
                <select
                  className={fieldControlClass}
                  value={mapping[column.field] ?? ""}
                  onChange={(e) =>
                    setMapping((current) => ({ ...current, [column.field]: e.target.value }))
                  }
                >
                  <option value="">Ignore this field</option>
                  {sourceHeaders.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        ) : importPreview ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-center dark:border-emerald-900 dark:bg-emerald-950/40">
                <strong className="block text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {importPreview.insertCount}
                </strong>
                <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">New</span>
              </div>
              <div className="rounded-lg border border-sky-300 bg-sky-50 p-3 text-center dark:border-sky-900 dark:bg-sky-950/40">
                <strong className="block text-lg font-bold text-sky-700 dark:text-sky-400">{importPreview.updateCount}</strong>
                <span className="text-[10px] font-bold uppercase tracking-wide text-sky-700 dark:text-sky-400">Update</span>
              </div>
              <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-center dark:border-rose-900 dark:bg-rose-950/40">
                <strong className="block text-lg font-bold text-rose-700 dark:text-rose-400">{importPreview.rejectCount}</strong>
                <span className="text-[10px] font-bold uppercase tracking-wide text-rose-700 dark:text-rose-400">Rejected</span>
              </div>
            </div>
            {importPreview.rejectCount > 0 ? (
              <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <th className="border-b border-slate-200/90 px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:border-slate-800">
                        Row
                      </th>
                      <th className="border-b border-slate-200/90 px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:border-slate-800">
                        Reason
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {importPreview.rows
                      .filter((r) => r.status === "reject")
                      .map((r) => (
                        <tr key={r.rowNumber}>
                          <td className="border-b border-slate-200/80 px-3 py-2 dark:border-slate-800">{r.rowNumber}</td>
                          <td className="border-b border-slate-200/80 px-3 py-2 dark:border-slate-800">{r.reason}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
