"use client";

import { useMemo, useState } from "react";
import { CircleDollarSign, RefreshCcw, Send, TrendingUp, AlertTriangle } from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

type EmployeeOption = {
  id: string;
  name: string;
  email: string;
  employeeNumber: number | null;
  departmentName: string | null;
};

type IncentiveRow = {
  id: string;
  employee: EmployeeOption;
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

const INCENTIVE_TYPES = [
  "Deal Closure",
  "Collection",
  "Target Achievement",
  "Cross Sell",
  "Manual Adjustment",
];

function employeeLabel(employee: EmployeeOption) {
  const badge = employee.employeeNumber ? `EMP-${employee.employeeNumber}` : "Employee";
  return `${employee.name} · ${badge}`;
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

const STATUS_STYLE: Record<string, string> = {
  PAID: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  APPROVED: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  REVIEWED: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  REJECTED: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
};

function statusClass(status: string) {
  return STATUS_STYLE[status] ?? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400";
}

async function readApiResponse<T>(response: Response) {
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !payload?.ok || !payload.data) {
    throw new Error(payload?.error?.message || "The incentive request failed.");
  }
  return payload.data;
}

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 disabled:opacity-50";

function MetricTile({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail: string;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4">
      <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
        {icon}
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
          {label}
        </span>
      </div>
      <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </div>
  );
}

export function CrmIncentivesClient({
  employees,
  initialIncentives,
}: {
  employees: EmployeeOption[];
  initialIncentives: IncentiveRow[];
}) {
  const [rows, setRows] = useState(initialIncentives);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [form, setForm] = useState({
    employeeId: employees[0]?.id ?? "",
    incentiveType: INCENTIVE_TYPES[0],
    referenceLabel: "",
    customerName: "",
    amount: "",
    currency: "INR",
    eligibleDate: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const submittedCount = rows.filter((row) => row.status === "SUBMITTED").length;
  const approvedValue = rows
    .filter((row) => row.status === "APPROVED" || row.status === "PAID")
    .reduce((sum, row) => sum + row.amount, 0);
  const pendingValue = rows
    .filter((row) => ["SUBMITTED", "REVIEWED"].includes(row.status))
    .reduce((sum, row) => sum + row.amount, 0);

  const sortedRows = useMemo(() => {
    return [...rows].sort((left, right) =>
      right.eligibleDate.localeCompare(left.eligibleDate) ||
      right.createdAt.localeCompare(left.createdAt),
    );
  }, [rows]);

  const { totalPages, currentPage, paginated: paginatedRows } = paginate(
    sortedRows,
    page,
    rowsPerPage,
  );

  async function refresh() {
    setLoading(true);
    try {
      const response = await fetch("/api/crm/incentives", { cache: "no-store" });
      const data = await readApiResponse<IncentiveRow[]>(response);
      setRows(data);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to refresh incentives.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch("/api/crm/incentives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: form.employeeId,
          incentiveType: form.incentiveType,
          referenceLabel: form.referenceLabel,
          customerName: form.customerName,
          amount: Number(form.amount),
          currency: form.currency,
          eligibleDate: form.eligibleDate,
          notes: form.notes,
        }),
      });
      const created = await readApiResponse<IncentiveRow>(response);
      setRows((current) => [created, ...current]);
      setForm((current) => ({
        ...current,
        referenceLabel: "",
        customerName: "",
        amount: "",
        notes: "",
      }));
      toast.success("Incentive input sent to HRMS.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to submit incentive.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <MetricTile
          icon={<CircleDollarSign size={16} aria-hidden="true" />}
          label="Submitted entries"
          value={rows.length}
          detail={`${submittedCount} still waiting for HRMS action`}
        />
        <MetricTile
          icon={<TrendingUp size={16} aria-hidden="true" />}
          label="Pending value"
          value={formatMoney(pendingValue, "INR")}
          detail="Still in submitted or reviewed status"
        />
        <MetricTile
          icon={<Send size={16} aria-hidden="true" />}
          label="Approved value"
          value={formatMoney(approvedValue, "INR")}
          detail="Approved or already paid entries"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Add CRM incentive input</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Use CRM as the sales-side input desk. HRMS will take over the review, approval, and payout work from these entries.
          </p>
          <form className="grid gap-4" onSubmit={submit}>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Employee</span>
                <select
                  className={inputClass}
                  value={form.employeeId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      employeeId: event.target.value,
                    }))
                  }
                  disabled={submitting || employees.length === 0}
                >
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employeeLabel(employee)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Incentive type</span>
                <select
                  className={inputClass}
                  value={form.incentiveType}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      incentiveType: event.target.value,
                    }))
                  }
                  disabled={submitting}
                >
                  {INCENTIVE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
              <label className="block">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Reference</span>
                <input
                  className={inputClass}
                  value={form.referenceLabel}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      referenceLabel: event.target.value,
                    }))
                  }
                  placeholder="Deal name, collection milestone, or sales target reference"
                  disabled={submitting}
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Customer</span>
                <input
                  className={inputClass}
                  value={form.customerName}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      customerName: event.target.value,
                    }))
                  }
                  placeholder="Optional customer name"
                  disabled={submitting}
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="block">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Amount</span>
                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      amount: event.target.value,
                    }))
                  }
                  placeholder="0.00"
                  disabled={submitting}
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Currency</span>
                <input
                  className={inputClass}
                  value={form.currency}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      currency: event.target.value.toUpperCase(),
                    }))
                  }
                  disabled={submitting}
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Eligible date</span>
                <input
                  className={inputClass}
                  type="date"
                  value={form.eligibleDate}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      eligibleDate: event.target.value,
                    }))
                  }
                  disabled={submitting}
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Sales notes</span>
              <textarea
                className={`${inputClass} resize-y`}
                rows={4}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
                placeholder="Mention the logic or supporting context HRMS should review."
                disabled={submitting}
              />
            </label>

            {employees.length === 0 ? (
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                No active employees are available for incentive tagging yet.
              </div>
            ) : null}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={
                  submitting ||
                  employees.length === 0 ||
                  !form.employeeId ||
                  !form.referenceLabel.trim() ||
                  !form.amount ||
                  Number(form.amount) <= 0
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wide rounded-lg bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white shadow-sm disabled:opacity-50"
              >
                <Send size={14} aria-hidden="true" />
                {submitting ? "Submitting..." : "Send to HRMS"}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">CRM incentive register</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                These entries become the working queue for the HRMS incentive tab.
              </p>
            </div>
            <button
              onClick={() => void refresh()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-50 shrink-0"
            >
              <RefreshCcw size={12} aria-hidden="true" className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                  <th className="pb-2 pr-3">Employee</th>
                  <th className="pb-2 pr-3">Reference</th>
                  <th className="pb-2 pr-3">Type</th>
                  <th className="pb-2 pr-3">Amount</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/90 dark:divide-slate-800">
                {sortedRows.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                        No incentive inputs have been submitted from CRM yet.
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-3">
                        <div className="grid gap-0.5">
                          <strong className="text-slate-800 dark:text-slate-100 font-semibold">{row.employee.name}</strong>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {row.employee.departmentName || "No department"}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="grid gap-0.5">
                          <strong className="text-slate-800 dark:text-slate-100 font-semibold">{row.referenceLabel}</strong>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {row.customerName || "No customer linked"}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{row.incentiveType}</td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{formatMoney(row.amount, row.currency)}</td>
                      <td className="py-2.5">
                        <span className={`px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${statusClass(row.status)}`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div className="pt-3">
              <ListPagination
                page={currentPage}
                totalPages={totalPages}
                totalItems={sortedRows.length}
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
        </div>
      </div>
    </div>
  );
}
