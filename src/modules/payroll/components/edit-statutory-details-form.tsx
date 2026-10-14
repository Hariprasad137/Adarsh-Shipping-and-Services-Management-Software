"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { PeopleControlInput } from "@/modules/people/components";
import { updatePayrollEmployeeStatutoryDetailsAction } from "@/modules/payroll/employee-personal-statutory-actions";

const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

export type StatutoryDetailsFormInitial = {
  employeeId: string;
  pfAccountNumber: string;
  uan: string;
  contributeToEps: boolean;
  esiInsuranceNumber: string;
  professionalTaxOptIn: boolean;
};

export function EditStatutoryDetailsForm({ initial }: { initial: StatutoryDetailsFormInitial }) {
  const router = useRouter();
  const [form, setForm] = React.useState({
    pfAccountNumber: initial.pfAccountNumber,
    uan: initial.uan,
    contributeToEps: initial.contributeToEps,
    esiInsuranceNumber: initial.esiInsuranceNumber,
    professionalTaxOptIn: initial.professionalTaxOptIn,
  });
  const [isSaving, setIsSaving] = React.useState(false);

  const backHref = `/payroll/employees/${initial.employeeId}`;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await updatePayrollEmployeeStatutoryDetailsAction({
        employeeId: initial.employeeId,
        ...form,
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Statutory details saved");
      router.push(backHref);
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Employees&apos; Provident Fund
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">PF Account Number</span>
            <PeopleControlInput
              value={form.pfAccountNumber}
              onChange={(e) => setForm((f) => ({ ...f, pfAccountNumber: e.target.value }))}
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">UAN</span>
            <PeopleControlInput
              value={form.uan}
              onChange={(e) => setForm((f) => ({ ...f, uan: e.target.value }))}
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <PeopleControlInput
            type="checkbox"
            checked={form.contributeToEps}
            onChange={(e) => setForm((f) => ({ ...f, contributeToEps: e.target.checked }))}
          />
          <span className="text-slate-900 dark:text-slate-100">Contribute to Employee Pension Scheme</span>
        </label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Employees&apos; State Insurance
        </legend>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">ESI Insurance Number</span>
          <PeopleControlInput
            value={form.esiInsuranceNumber}
            onChange={(e) => setForm((f) => ({ ...f, esiInsuranceNumber: e.target.value }))}
          />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Note: ESI deductions will be made only if the employee&apos;s monthly salary is less
            than or equal to ₹21,000.
          </span>
        </label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">Professional Tax</legend>
        <label className="flex items-center gap-2 text-sm">
          <PeopleControlInput
            type="checkbox"
            checked={form.professionalTaxOptIn}
            onChange={(e) => setForm((f) => ({ ...f, professionalTaxOptIn: e.target.checked }))}
          />
          <span className="text-slate-900 dark:text-slate-100">Deduct Professional Tax for this employee</span>
        </label>
      </fieldset>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={() => router.push(backHref)} className={btnSecondary}>
          Cancel
        </button>
        <button type="button" onClick={() => void handleSave()} disabled={isSaving} className={btnPrimary}>
          {isSaving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
