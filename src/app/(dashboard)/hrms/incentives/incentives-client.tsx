"use client";

import { useMemo, useState } from "react";
import {
  BadgeIndianRupee,
  ClipboardCheck,
  RefreshCcw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Input } from "@/components/ui/input";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

type IncentiveRow = {
  id: string;
  employee: {
    id: string;
    name: string;
    email: string;
    employeeNumber: number | null;
    departmentName: string | null;
  };
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  processedBy: {
    id: string;
    name: string;
    email: string;
  } | null;
  incentiveType: string;
  referenceLabel: string;
  customerName: string | null;
  amount: number;
  currency: string;
  eligibleDate: string;
  status: string;
  notes: string | null;
  hrNotes: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: {
    message?: string;
  };
};

const STATUS_OPTIONS = ["REVIEWED", "APPROVED", "REJECTED", "PAID"] as const;

const STATUS_BADGE_CLASS: Record<string, string> = {
  PAID: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  APPROVED: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  REVIEWED: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  REJECTED: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  SUBMITTED: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
};

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_BADGE_CLASS[status] ?? STATUS_BADGE_CLASS.SUBMITTED}`}>
      {status}
    </span>
  );
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

async function readApiResponse<T>(response: Response) {
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !payload?.ok || !payload.data) {
    throw new Error(payload?.error?.message || "The incentive request failed.");
  }
  return payload.data;
}

export function HrmsIncentivesClient({
  initialIncentives,
}: {
  initialIncentives: IncentiveRow[];
}) {
  const [rows, setRows] = useState(initialIncentives);
  const [selectedId, setSelectedId] = useState(initialIncentives[0]?.id ?? null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [hrNotes, setHrNotes] = useState(initialIncentives[0]?.hrNotes ?? "");
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]>("REVIEWED");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const filteredRows = useMemo(() => {
    if (filter === "ALL") return rows;
    return rows.filter((row) => row.status === filter);
  }, [filter, rows]);

  const { totalPages, currentPage, paginated } = paginate(filteredRows, page, rowsPerPage);

  const selected =
    rows.find((row) => row.id === selectedId) ??
    filteredRows[0] ??
    rows[0] ??
    null;

  const submittedCount = rows.filter((row) => row.status === "SUBMITTED").length;
  const approvedCount = rows.filter((row) => row.status === "APPROVED").length;
  const paidValue = rows
    .filter((row) => row.status === "PAID")
    .reduce((sum, row) => sum + row.amount, 0);

  async function refresh() {
    setLoading(true);
    try {
      const response = await fetch("/api/hrms/incentives", { cache: "no-store" });
      const data = await readApiResponse<IncentiveRow[]>(response);
      setRows(data);
      const nextSelected = data.find((row) => row.id === selectedId) ?? data[0] ?? null;
      setSelectedId(nextSelected?.id ?? null);
      setStatus(
        nextSelected && STATUS_OPTIONS.includes(nextSelected.status as (typeof STATUS_OPTIONS)[number])
          ? (nextSelected.status as (typeof STATUS_OPTIONS)[number])
          : "REVIEWED",
      );
      setHrNotes(nextSelected?.hrNotes ?? "");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to refresh incentives.",
      );
    } finally {
      setLoading(false);
    }
  }

  function openRow(row: IncentiveRow) {
    setSelectedId(row.id);
    setStatus(
      STATUS_OPTIONS.includes(row.status as (typeof STATUS_OPTIONS)[number])
        ? (row.status as (typeof STATUS_OPTIONS)[number])
        : "REVIEWED",
    );
    setHrNotes(row.hrNotes ?? "");
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/hrms/incentives?id=${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          hrNotes,
        }),
      });
      const updated = await readApiResponse<IncentiveRow>(response);
      setRows((current) =>
        current.map((row) => (row.id === updated.id ? updated : row)),
      );
      setSelectedId(updated.id);
      toast.success("Incentive status updated.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update incentive.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={`${cardClass} p-4`}>
          <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
            <ClipboardCheck size={16} />
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Awaiting review</span>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{submittedCount}</p>
        </div>
        <div className={`${cardClass} p-4`}>
          <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
            <ShieldCheck size={16} />
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Ready for payroll</span>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{approvedCount}</p>
        </div>
        <div className={`${cardClass} p-4`}>
          <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
            <BadgeIndianRupee size={16} />
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Paid this cycle</span>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{formatMoney(paidValue, "INR")}</p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-slate-200/90 dark:border-slate-800 px-5 py-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Incentive approvals</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Review CRM-submitted incentive claims, confirm the payout decision, and keep payroll status current.</p>
            </div>
            <button
              className="shrink-0 inline-flex items-center gap-1.5 py-2 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60"
              onClick={() => void refresh()}
              disabled={loading}
            >
              <RefreshCcw size={14} aria-hidden="true" />
              <span className="whitespace-nowrap">Refresh</span>
            </button>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid gap-4 md:grid-cols-[minmax(0,0.55fr)_minmax(0,0.45fr)]">
              <div>
                <Input
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  list="hrms-incentive-statuses"
                  aria-label="Filter incentive status"
                />
                <datalist id="hrms-incentive-statuses">
                  <option value="ALL" />
                  <option value="SUBMITTED" />
                  <option value="REVIEWED" />
                  <option value="APPROVED" />
                  <option value="REJECTED" />
                  <option value="PAID" />
                </datalist>
              </div>
              <div className="rounded-lg bg-(--frappe-primary-soft) px-3 py-2 text-xs text-(--frappe-primary-strong)">
                Filter the queue by all entries, new submissions, reviewed items, approved payouts, rejected claims, or paid records.
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
              <table className="w-full text-sm" aria-label="HRMS incentives queue">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                    <th className="px-4 py-2.5">Employee</th>
                    <th className="px-4 py-2.5">Reference</th>
                    <th className="px-4 py-2.5">Amount</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                        No incentive entries match the current filter.
                      </td>
                    </tr>
                  ) : (
                    paginated.map((row) => (
                      <tr key={row.id}>
                        <td className="px-4 py-2.5">
                          <div className="space-y-0.5">
                            <p className="font-semibold text-slate-800 dark:text-slate-100">{row.employee.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {row.employee.departmentName || "No department"}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="space-y-0.5">
                            <p className="font-semibold text-slate-800 dark:text-slate-100">{row.referenceLabel}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {row.customerName || "No customer linked"}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                          {formatMoney(row.amount, row.currency)}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            className={
                              selected?.id === row.id
                                ? "py-1.5 px-3 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs rounded-lg transition-all"
                                : "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all"
                            }
                            onClick={() => openRow(row)}
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <ListPagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={filteredRows.length}
              rowsPerPage={rowsPerPage}
              onPageChange={setPage}
              onRowsPerPageChange={(value) => {
                setRowsPerPage(value);
                setPage(1);
              }}
              itemLabel="incentive entries"
            />
          </div>
        </div>

        <div className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-slate-200/90 dark:border-slate-800 px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {selected ? selected.employee.name : "Select a claim"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {selected
                ? `${selected.referenceLabel} · submitted by ${selected.createdBy.name}`
                : "Choose a claim from the queue to review the context, record notes, and update the status."}
            </p>
          </div>
          <div className="p-5 space-y-4">
            {selected ? (
              <>
                <div className="rounded-lg bg-(--frappe-primary-soft) px-3 py-2 text-xs text-(--frappe-primary-strong)">
                  <strong>{selected.incentiveType}</strong> for{" "}
                  {selected.customerName || "the referenced sales outcome"} on{" "}
                  {new Date(selected.eligibleDate).toLocaleDateString("en-IN")}.
                </div>

                <div className="grid gap-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-800 dark:text-slate-100">Sales notes:</strong>{" "}
                    {selected.notes || "No sales-side note provided."}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-800 dark:text-slate-100">Amount:</strong>{" "}
                    {formatMoney(selected.amount, selected.currency)}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-800 dark:text-slate-100">Current status:</strong>{" "}
                    {selected.status}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="hrms-incentive-status" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      Next status
                    </label>
                    <select
                      id="hrms-incentive-status"
                      value={status}
                      onChange={(event) =>
                        setStatus(event.target.value as (typeof STATUS_OPTIONS)[number])
                      }
                      disabled={saving}
                      className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="hrms-incentive-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      Review notes
                    </label>
                    <textarea
                      id="hrms-incentive-notes"
                      rows={6}
                      value={hrNotes}
                      onChange={(event) => setHrNotes(event.target.value)}
                      placeholder="Add approval context, payroll remarks, or rejection reasons."
                      disabled={saving}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60"
                      onClick={() => void save()}
                      disabled={saving}
                    >
                      <ShieldCheck size={14} aria-hidden="true" />
                      {saving ? "Saving..." : "Save decision"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-lg bg-(--frappe-primary-soft) px-3 py-2 text-xs text-(--frappe-primary-strong)">
                Select a claim from the queue to begin review.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
