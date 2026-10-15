"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { PeopleControlInput } from "@/modules/people/components";
import {
  PeopleTable,
  PeopleTableBody,
  PeopleTableCell,
  PeopleTableHead,
  PeopleTableHeader,
  PeopleTableRow,
} from "@/modules/people/components";
import { saveLwfConfigAction, deleteLwfConfigAction } from "@/modules/payroll/statutory-lwf-actions";

const btnDestructiveSm =
  "py-1.5 px-3 border border-(--frappe-danger-border) bg-(--frappe-danger-soft) hover:bg-rose-100 dark:hover:bg-rose-950/60 text-(--mnx-danger) font-semibold text-xs rounded-lg transition-all disabled:opacity-60 active:scale-[0.99]";
const btnPrimary =
  "py-2 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60";

export type LwfConfigRow = {
  id: string;
  state: string;
  enabled: boolean;
  employeeAmount: number;
  employerAmount: number;
};

export function LwfConfigClient({ configs }: { configs: LwfConfigRow[] }) {
  const router = useRouter();
  const [form, setForm] = React.useState({ state: "", employeeAmount: "", employerAmount: "" });
  const [isSaving, setIsSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const handleAdd = async () => {
    setIsSaving(true);
    try {
      const response = await saveLwfConfigAction({
        state: form.state,
        enabled: true,
        employeeAmount: Number(form.employeeAmount) || 0,
        employerAmount: Number(form.employerAmount) || 0,
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("LWF configuration saved");
      setForm({ state: "", employeeAmount: "", employerAmount: "" });
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const response = await deleteLwfConfigAction(id);
      if (!response.ok) toast.error(response.error);
      else {
        toast.success("LWF configuration removed");
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        LWF is a flat contribution that varies by state and, in some states, is deducted only in specific
        months (e.g. half-yearly). This engine applies it every month it&apos;s configured — enter your state&apos;s
        correct pro-rated monthly equivalent if your state uses a non-monthly cycle. Matched against each
        employee&apos;s branch state.
      </p>

      {configs.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No LWF configuration yet.</p>
      ) : (
        <PeopleTable>
          <PeopleTableHeader>
            <PeopleTableRow>
              <PeopleTableHead>State</PeopleTableHead>
              <PeopleTableHead>Employee (₹/mo)</PeopleTableHead>
              <PeopleTableHead>Employer (₹/mo)</PeopleTableHead>
              <PeopleTableHead>Actions</PeopleTableHead>
            </PeopleTableRow>
          </PeopleTableHeader>
          <PeopleTableBody>
            {configs.map((config) => (
              <PeopleTableRow key={config.id}>
                <PeopleTableCell>{config.state}</PeopleTableCell>
                <PeopleTableCell>₹{config.employeeAmount.toLocaleString("en-IN")}</PeopleTableCell>
                <PeopleTableCell>₹{config.employerAmount.toLocaleString("en-IN")}</PeopleTableCell>
                <PeopleTableCell>
                  <button
                    type="button"
                    disabled={deletingId === config.id}
                    onClick={() => void handleDelete(config.id)}
                    className={btnDestructiveSm}
                  >
                    {deletingId === config.id ? "Removing…" : "Remove"}
                  </button>
                </PeopleTableCell>
              </PeopleTableRow>
            ))}
          </PeopleTableBody>
        </PeopleTable>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4">
        <p className="mb-3 text-sm font-medium text-slate-900 dark:text-slate-100">Add / update state</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block space-y-1 text-sm">
            <span className="text-slate-500 dark:text-slate-400">State</span>
            <PeopleControlInput value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="text-slate-500 dark:text-slate-400">Employee amount (₹)</span>
            <PeopleControlInput type="number" value={form.employeeAmount} onChange={(e) => setForm((f) => ({ ...f, employeeAmount: e.target.value }))} />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="text-slate-500 dark:text-slate-400">Employer amount (₹)</span>
            <PeopleControlInput type="number" value={form.employerAmount} onChange={(e) => setForm((f) => ({ ...f, employerAmount: e.target.value }))} />
          </label>
        </div>
        <button type="button" onClick={() => void handleAdd()} disabled={isSaving || !form.state.trim()} className={`${btnPrimary} mt-3`}>
          {isSaving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
