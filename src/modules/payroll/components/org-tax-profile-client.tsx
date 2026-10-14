"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { PeopleControlInput } from "@/modules/people/components";
import { savePayrollOrgTaxProfileAction } from "@/modules/payroll/org-tax-profile-actions";

export function OrgTaxProfileClient({
  initial,
}: {
  initial: {
    pan: string;
    tan: string;
    tdsCircleAoCode: string;
    taxPaymentFrequency: string;
    deductorType: "EMPLOYEE" | "NON_EMPLOYEE";
    deductorName: string;
    deductorFatherName: string;
  };
}) {
  const [form, setForm] = React.useState(initial);
  const [isSaving, setIsSaving] = React.useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await savePayrollOrgTaxProfileAction(form);
      if (!response.ok) toast.error(response.error);
      else toast.success("Tax details saved");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">PAN*</span>
          <PeopleControlInput
            value={form.pan}
            onChange={(e) => setForm((f) => ({ ...f, pan: e.target.value.toUpperCase() }))}
            placeholder="AAAAA0000A"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">TAN</span>
          <PeopleControlInput value={form.tan} onChange={(e) => setForm((f) => ({ ...f, tan: e.target.value.toUpperCase() }))} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">TDS circle / AO code</span>
          <PeopleControlInput value={form.tdsCircleAoCode} onChange={(e) => setForm((f) => ({ ...f, tdsCircleAoCode: e.target.value }))} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">Tax payment frequency</span>
          <PeopleControlInput value={form.taxPaymentFrequency} onChange={(e) => setForm((f) => ({ ...f, taxPaymentFrequency: e.target.value }))} placeholder="e.g. Monthly" />
        </label>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-900 dark:text-slate-100">Deductor&apos;s Type</legend>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            {/* eslint-disable-next-line no-restricted-syntax -- native radio group, not a text field */}
            <input
              type="radio"
              checked={form.deductorType === "EMPLOYEE"}
              onChange={() => setForm((f) => ({ ...f, deductorType: "EMPLOYEE" }))}
            />
            Employee
          </label>
          <label className="flex items-center gap-2">
            {/* eslint-disable-next-line no-restricted-syntax -- native radio group, not a text field */}
            <input
              type="radio"
              checked={form.deductorType === "NON_EMPLOYEE"}
              onChange={() => setForm((f) => ({ ...f, deductorType: "NON_EMPLOYEE" }))}
            />
            Non-Employee
          </label>
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">Deductor&apos;s Name</span>
          <PeopleControlInput value={form.deductorName} onChange={(e) => setForm((f) => ({ ...f, deductorName: e.target.value }))} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">Deductor&apos;s Father&apos;s Name</span>
          <PeopleControlInput value={form.deductorFatherName} onChange={(e) => setForm((f) => ({ ...f, deductorFatherName: e.target.value }))} />
        </label>
      </div>

      <button
        type="button"
        onClick={() => void handleSave()}
        disabled={isSaving}
        className="py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
      >
        {isSaving ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
