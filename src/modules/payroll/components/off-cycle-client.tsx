"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { PeopleControlInput } from "@/modules/people/components";
import { createOffCyclePayrollRunAction } from "@/modules/hrms/off-cycle-actions";

type EmployeeOption = { id: string; name: string; employeeNumber: string };

const selectClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm px-3 py-2 outline-none focus:ring-2 focus:ring-(--frappe-primary)";
const btnSecondarySm =
  "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";
const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const COMPONENT_LABELS = ["Bonus", "Arrear", "Salary Correction", "Special Payment", "Reimbursement"];

// Phase 20 UI cleanup: this used to render its own always-visible panel with
// a batch list stacked on the Pay Runs page — the source of the reported
// clutter. Now a create-only modal, triggered from the "+New" dropdown on
// the unified pay-runs card list; the batch list itself is now one of those
// cards, sourced from the same listOffCyclePayrollBatches query.
export function OffCycleCreateModal({
  open,
  onClose,
  employees,
}: {
  open: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
}) {
  const router = useRouter();
  const [payDate, setPayDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = React.useState("Bonus");
  const [rows, setRows] = React.useState<{ employeeId: string; componentLabel: string; amount: string }[]>([
    { employeeId: employees[0]?.id ?? "", componentLabel: "Bonus", amount: "" },
  ]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const total = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const handleCreate = async () => {
    setIsSubmitting(true);
    try {
      const response = await createOffCyclePayrollRunAction({
        payDate,
        reason,
        entries: rows
          .filter((r) => r.employeeId && Number(r.amount) > 0)
          .map((r) => ({ employeeId: r.employeeId, componentLabel: r.componentLabel, amount: Number(r.amount) })),
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Off-cycle payroll run created and posted");
      onClose();
      setRows([{ employeeId: employees[0]?.id ?? "", componentLabel: "Bonus", amount: "" }]);
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="New Off-Cycle Payment" onClose={onClose}>
      <div className="space-y-4">
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">Pay date</span>
          <PeopleControlInput type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">Reason</span>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className={selectClass}>
            {COMPONENT_LABELS.map((label) => (
              <option key={label} value={label}>{label}</option>
            ))}
          </select>
        </label>
        <div className="space-y-2">
          <span className="text-sm font-medium text-slate-900 dark:text-slate-100">Employees</span>
          {rows.map((row, index) => (
            <div key={index} className="flex items-center gap-2">
              <select
                value={row.employeeId}
                onChange={(e) => {
                  const next = [...rows];
                  next[index]!.employeeId = e.target.value;
                  setRows(next);
                }}
                className={`${selectClass} flex-1`}
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.name} · #{emp.employeeNumber}</option>
                ))}
              </select>
              <PeopleControlInput
                type="number"
                value={row.amount}
                onChange={(e) => {
                  const next = [...rows];
                  next[index]!.amount = e.target.value;
                  setRows(next);
                }}
                placeholder="Amount"
                className="w-32"
              />
              <button
                type="button"
                onClick={() => setRows(rows.filter((_, i) => i !== index))}
                disabled={rows.length === 1}
                className={btnSecondarySm}
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setRows([...rows, { employeeId: employees[0]?.id ?? "", componentLabel: reason, amount: "" }])}
            className={btnSecondarySm}
          >
            Add employee
          </button>
        </div>
        <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <span>Total</span>
          <span>{formatMoney(total)}</span>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnSecondary}>
            Cancel
          </button>
          <button type="button" onClick={() => void handleCreate()} disabled={isSubmitting || total <= 0} className={btnPrimary}>
            {isSubmitting ? "Processing…" : "Process & Post"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
