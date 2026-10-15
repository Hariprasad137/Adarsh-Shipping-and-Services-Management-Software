"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { cn } from "@/lib/utils";
import { quoteViews } from "@/modules/crm/components/quotes/lib/quote-list-data";
import type { QuoteListStatus, QuoteRecord } from "@/modules/crm/components/quotes/lib/types";
import { QuoteMoreActionsMenu } from "@/modules/crm/components/quotes/QuoteMoreActionsMenu";
import { deleteInvoiceActionBulk } from "@/modules/crm/actions";

const statusTone: Record<Exclude<QuoteListStatus, "all">, string> = {
  draft: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
  "pending-manager-approval": "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  "pending-customer-approval": "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  "customer-approved": "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  "booking-created": "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  "pending-approval": "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  approved: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  sent: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  "customer-viewed": "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  accepted: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  invoiced: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  declined: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  rework: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
};

function formatStatus(status: Exclude<QuoteListStatus, "all">) {
  return status
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB").format(new Date(value));
}

function formatAmount(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);
}

function matchesSearch(record: QuoteRecord, query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  return [
    record.quoteNumber,
    record.customerName,
    record.location,
    record.referenceNumber ?? "",
    formatStatus(record.status),
  ].some((value) => value.toLowerCase().includes(normalized));
}

export function QuotesIndexPage({
  initialQuotes,
}: {
  initialQuotes: QuoteRecord[];
}) {
  const router = useRouter();
  const [activeView, setActiveView] = useState<QuoteListStatus>("all");
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const filterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!filterRef.current?.contains(event.target as Node)) {
        setFilterOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const filteredRecords = useMemo(() => {
    return initialQuotes.filter((record) => {
      const matchesView =
        activeView === "all" ? true : record.status === activeView;
      return matchesView && matchesSearch(record, search);
    });
  }, [activeView, search, initialQuotes]);

  const activeViewLabel =
    quoteViews.find((view) => view.id === activeView)?.label ?? "All";

  function toggleSelectAll() {
    setSelectedIds((current) => {
      if (current.size === filteredRecords.length && filteredRecords.length > 0) {
        return new Set();
      }
      return new Set(filteredRecords.map((record) => record.id));
    });
  }

  function toggleSelectOne(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exportRecordsToCsv(records: QuoteRecord[]) {
    const header = ["Date", "Location", "Quote Number", "Reference Number", "Customer Name", "Status", "Amount"];
    const rows = records.map((record) => [
      formatDate(record.date),
      record.location,
      record.quoteNumber,
      record.referenceNumber ?? "",
      record.customerName,
      formatStatus(record.status),
      String(record.amount),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `quotes-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleBulkDeleteDrafts() {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} selected quote(s)? Only draft quotes can be deleted.`)) return;
    setIsBulkDeleting(true);
    try {
      const res = await deleteInvoiceActionBulk(Array.from(selectedIds));
      if (res.ok) {
        toast.success("Selected quotes deleted.");
        setSelectedIds(new Set());
        router.refresh();
      } else {
        toast.error(res.error);
      }
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || "An error occurred.");
    } finally {
      setIsBulkDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div ref={filterRef} className="relative">
          <button
            type="button"
            onClick={() => setFilterOpen((current) => !current)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            <SlidersHorizontal className="size-4 text-slate-400" />
            <span>{activeViewLabel} Quotes</span>
            <ChevronDown
              className={cn(
                "size-4 text-slate-400 transition-transform",
                filterOpen ? "rotate-180" : "",
              )}
            />
          </button>
          {filterOpen ? (
            <div className="absolute left-0 top-12 z-20 w-70 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg p-3">
              <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Quote Views
              </div>
              <div className="max-h-90 space-y-1 overflow-y-auto">
                {quoteViews.map((view) => {
                  const count =
                    view.id === "all"
                      ? initialQuotes.length
                      : initialQuotes.filter(
                          (record) => record.status === view.id,
                        ).length;

                  return (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => {
                        setActiveView(view.id);
                        setFilterOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                        activeView === view.id
                          ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                          : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800",
                      )}
                    >
                      <span>{view.label}</span>
                      <span className="text-xs text-slate-400">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search quotes"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
            />
          </div>
          <Link
            href="/crm/quotes/new"
            className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white font-semibold text-sm rounded-xl shadow-sm transition-colors shrink-0"
          >
            <Plus size={14} />
            <span>New</span>
          </Link>
          <QuoteMoreActionsMenu
            items={[
              {
                key: "export",
                label: "Export list",
                icon: Download,
                onClick: () => exportRecordsToCsv(filteredRecords),
              },
              {
                key: "bulk-delete",
                label: isBulkDeleting ? "Deleting..." : `Delete selected (${selectedIds.size})`,
                icon: Trash2,
                danger: true,
                disabled: selectedIds.size === 0 || isBulkDeleting,
                onClick: handleBulkDeleteDrafts,
              },
            ]}
          />
        </div>
      </div>

      {selectedIds.size > 0 ? (
        <div className="flex items-center justify-between rounded-xl bg-(--frappe-primary-soft) px-4 py-2.5">
          <span className="text-sm font-medium text-(--frappe-primary-strong)">
            {selectedIds.size} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportRecordsToCsv(filteredRecords.filter((record) => selectedIds.has(record.id)))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <Download className="size-3.5" />
              Export selected
            </button>
            <button
              type="button"
              onClick={handleBulkDeleteDrafts}
              disabled={isBulkDeleting}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-(--frappe-danger-border) bg-(--frappe-danger-soft) hover:bg-rose-100 dark:hover:bg-rose-950/60 px-3 text-xs font-semibold text-(--mnx-danger) disabled:opacity-50"
            >
              <Trash2 className="size-3.5" />
              {isBulkDeleting ? "Deleting..." : "Delete selected"}
            </button>
          </div>
        </div>
      ) : null}

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
            <SlidersHorizontal className="size-4" />
            <span>{filteredRecords.length} quotes</span>
          </div>
          <div className="text-xs text-slate-400">Sorted by created time</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-215 text-sm">
            <thead className="bg-slate-50/70 dark:bg-slate-800/40 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all quotes"
                    checked={
                      filteredRecords.length > 0 &&
                      selectedIds.size === filteredRecords.length
                    }
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Quote Number</th>
                <th className="px-4 py-3">Reference Number</th>
                <th className="px-4 py-3">Customer Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">
                  <SlidersHorizontal className="ml-auto size-4" />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRecords.map((record) => (
                <tr
                  key={record.id}
                  className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  onClick={() => router.push(`/crm/quotes/${record.id}`)}
                >
                  <td className="px-4 py-3" onClick={(event) => event.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${record.quoteNumber}`}
                      checked={selectedIds.has(record.id)}
                      onChange={() => toggleSelectOne(record.id)}
                    />
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                    {formatDate(record.date)}
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                    {record.location}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/crm/quotes/${record.id}`}
                      className="font-semibold text-(--frappe-primary) hover:underline"
                    >
                      {record.quoteNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                    {record.referenceNumber ?? "-"}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                    {record.customerName}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                        statusTone[record.status],
                      )}
                    >
                      {formatStatus(record.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-800 dark:text-slate-100">
                    {formatAmount(record.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/crm/quotes/${record.id}`}
                      className="inline-flex rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={`Open ${record.quoteNumber}`}
                    >
                      <ChevronRight className="ml-auto size-4" />
                    </Link>
                  </td>
                </tr>
              ))}
              {filteredRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No quotes found for this view.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
