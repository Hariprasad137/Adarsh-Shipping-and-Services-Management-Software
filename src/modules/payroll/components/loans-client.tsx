"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/modal";
import { createPayrollLoanAction, recordLoanRepaymentAction } from "@/modules/payroll/loan-actions";

const selectClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm px-3 py-2 outline-none focus:ring-2 focus:ring-(--frappe-primary)";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";
const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnSecondarySm =
  "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "success";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
        variant === "success"
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
      )}
    >
      {children}
    </span>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "block w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary)",
        props.className,
      )}
    />
  );
}

export type PayrollLoanRow = {
  id: string;
  loanNumber: string;
  loanName: string;
  status: string;
  principalAmount: number;
  emiAmount: number;
  amountRepaid: number;
  remainingAmount: number;
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
};

type EmployeeOption = { id: string; name: string; employeeNumber: string };

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function LoansClient({
  loans,
  employees,
  fixedEmployeeId,
}: {
  loans: PayrollLoanRow[];
  employees: EmployeeOption[];
  fixedEmployeeId?: string;
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = React.useState(false);
  const [repayLoanId, setRepayLoanId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    employeeId: fixedEmployeeId ?? employees[0]?.id ?? "",
    loanName: "Personal Loan",
    principalAmount: "",
    emiAmount: "",
    disbursedAt: new Date().toISOString().slice(0, 10),
  });
  const [repayForm, setRepayForm] = React.useState({ amount: "", repaymentDate: new Date().toISOString().slice(0, 10) });
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleCreate = async () => {
    setIsSubmitting(true);
    try {
      const response = await createPayrollLoanAction({
        employeeId: form.employeeId,
        loanName: form.loanName,
        principalAmount: Number(form.principalAmount),
        emiAmount: Number(form.emiAmount),
        disbursedAt: form.disbursedAt,
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Loan added");
      setAddOpen(false);
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRepay = async () => {
    if (!repayLoanId) return;
    setIsSubmitting(true);
    try {
      const response = await recordLoanRepaymentAction({
        loanId: repayLoanId,
        amount: Number(repayForm.amount),
        repaymentDate: repayForm.repaymentDate,
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Repayment recorded");
      setRepayLoanId(null);
      setRepayForm({ amount: "", repaymentDate: new Date().toISOString().slice(0, 10) });
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => setAddOpen(true)} disabled={employees.length === 0} className={btnPrimary}>
          Add
        </button>
      </div>

      {loans.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {fixedEmployeeId ? "This employee hasn't taken any loans yet." : "No loans on record yet."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {!fixedEmployeeId ? <th className="px-3 py-2">Employee</th> : null}
                <th className="px-3 py-2">Loan Number</th>
                <th className="px-3 py-2">Loan Name</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Loan Amount</th>
                <th className="px-3 py-2">Amount Repaid</th>
                <th className="px-3 py-2">Remaining Amount</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.id} className="border-b border-slate-200 dark:border-slate-800 last:border-b-0">
                  {!fixedEmployeeId ? (
                    <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                      {loan.employeeName} ({loan.employeeNumber})
                    </td>
                  ) : null}
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{loan.loanNumber}</td>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{loan.loanName}</td>
                  <td className="px-3 py-2">
                    <Badge variant={loan.status === "OPEN" ? "success" : "neutral"}>
                      {loan.status === "OPEN" ? "Open" : "Closed"}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{formatMoney(loan.principalAmount)}</td>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{formatMoney(loan.amountRepaid)}</td>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{formatMoney(loan.remainingAmount)}</td>
                  <td className="px-3 py-2">
                    {loan.status === "OPEN" ? (
                      <button type="button" onClick={() => setRepayLoanId(loan.id)} className={btnSecondarySm}>
                        Record Repayment
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={addOpen} title="Add Loan" onClose={() => setAddOpen(false)}>
        <div className="space-y-4">
          {!fixedEmployeeId ? (
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">Employee</span>
              <select value={form.employeeId} onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))} className={selectClass}>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.name} · #{emp.employeeNumber}</option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Loan name</span>
            <Input value={form.loanName} onChange={(e) => setForm((f) => ({ ...f, loanName: e.target.value }))} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">Loan amount</span>
              <Input type="number" value={form.principalAmount} onChange={(e) => setForm((f) => ({ ...f, principalAmount: e.target.value }))} />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">EMI amount</span>
              <Input type="number" value={form.emiAmount} onChange={(e) => setForm((f) => ({ ...f, emiAmount: e.target.value }))} />
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Disbursed on</span>
            <Input type="date" value={form.disbursedAt} onChange={(e) => setForm((f) => ({ ...f, disbursedAt: e.target.value }))} />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className={btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={() => void handleCreate()} disabled={isSubmitting} className={btnPrimary}>
              {isSubmitting ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={repayLoanId != null} title="Record Repayment" onClose={() => setRepayLoanId(null)}>
        <div className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Amount</span>
            <Input type="number" value={repayForm.amount} onChange={(e) => setRepayForm((f) => ({ ...f, amount: e.target.value }))} />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Repayment date</span>
            <Input type="date" value={repayForm.repaymentDate} onChange={(e) => setRepayForm((f) => ({ ...f, repaymentDate: e.target.value }))} />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRepayLoanId(null)} className={btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleRepay()}
              disabled={isSubmitting || !(Number(repayForm.amount) > 0)}
              className={btnPrimary}
            >
              {isSubmitting ? "Saving…" : "Record"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
