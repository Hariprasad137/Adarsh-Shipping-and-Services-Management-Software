"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { PeopleControlInput } from "@/modules/people/components";
import { createSalaryRevisionAction } from "@/modules/hrms/salary-revision-actions";
import type { SalaryComponents } from "@/modules/hrms/salary-revisions-shared";

const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60";

const EMPTY_COMPONENTS: SalaryComponents = {
  basic: 0,
  hra: 0,
  conveyance: 0,
  transport: 0,
  travelling: 0,
  fixedAllowance: 0,
  stipend: 0,
};

function formatINR(value: number) {
  if (!Number.isFinite(value)) return "-";
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

const COMPONENT_ROWS: Array<{ key: keyof SalaryComponents; label: string; editable: boolean }> = [
  { key: "basic", label: "Basic", editable: true },
  { key: "hra", label: "House Rent Allowance", editable: true },
  { key: "conveyance", label: "Conveyance Allowance", editable: true },
  { key: "transport", label: "Transport Allowance", editable: true },
  { key: "travelling", label: "Travelling Allowance", editable: true },
  { key: "stipend", label: "Stipend", editable: true },
  { key: "fixedAllowance", label: "Fixed Allowance", editable: false },
];

export function ProposeRevisionControl({
  employeeId,
  currentCtc,
  currentComponents = EMPTY_COMPONENTS,
  triggerLabel = "Revise",
  triggerClassName,
}: {
  employeeId: string;
  currentCtc: number;
  currentComponents?: SalaryComponents;
  triggerLabel?: string;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"PERCENT" | "AMOUNT">("PERCENT");
  const [percent, setPercent] = React.useState("10");
  const [amount, setAmount] = React.useState(String(currentCtc || ""));
  const [effectiveFrom, setEffectiveFrom] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [payoutMonth, setPayoutMonth] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const defaultComponents = React.useMemo(() => {
    const hasStored = currentComponents.basic || currentComponents.hra || currentComponents.conveyance ||
      currentComponents.transport || currentComponents.travelling || currentComponents.stipend;
    if (hasStored) return currentComponents;
    const monthlyCtc = Math.round((currentCtc || 0) / 12);
    return { ...EMPTY_COMPONENTS, basic: Math.round(monthlyCtc * 0.5) };
  }, [currentComponents, currentCtc]);

  const [editableComponents, setEditableComponents] = React.useState<Omit<SalaryComponents, "fixedAllowance">>({
    basic: defaultComponents.basic,
    hra: defaultComponents.hra,
    conveyance: defaultComponents.conveyance,
    transport: defaultComponents.transport,
    travelling: defaultComponents.travelling,
    stipend: defaultComponents.stipend,
  });

  React.useEffect(() => {
    if (!open) return;
    setEditableComponents({
      basic: defaultComponents.basic,
      hra: defaultComponents.hra,
      conveyance: defaultComponents.conveyance,
      transport: defaultComponents.transport,
      travelling: defaultComponents.travelling,
      stipend: defaultComponents.stipend,
    });
    setMode("PERCENT");
    setPercent("10");
    setAmount(String(currentCtc || ""));
  }, [open, defaultComponents, currentCtc]);

  const revisedCtc =
    mode === "PERCENT"
      ? Math.round((currentCtc || 0) * (1 + (Number(percent) || 0) / 100))
      : Number(amount) || 0;
  const effectivePercent =
    currentCtc > 0 ? ((revisedCtc - currentCtc) / currentCtc) * 100 : 0;

  const revisedMonthlyCtc = Math.round(revisedCtc / 12);
  const otherComponentsTotal =
    editableComponents.basic +
    editableComponents.hra +
    editableComponents.conveyance +
    editableComponents.transport +
    editableComponents.travelling +
    editableComponents.stipend;
  const revisedFixedAllowance = Math.max(0, revisedMonthlyCtc - otherComponentsTotal);
  const revisedComponents: SalaryComponents = { ...editableComponents, fixedAllowance: revisedFixedAllowance };

  function setComponent(key: keyof Omit<SalaryComponents, "fixedAllowance">, value: string) {
    setEditableComponents((current) => ({ ...current, [key]: Number(value) || 0 }));
  }

  const handleSubmit = async () => {
    if (!(revisedCtc > 0)) {
      toast.error("Revised CTC must be greater than zero");
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await createSalaryRevisionAction({
        employeeId,
        proposedCtcAnnual: revisedCtc,
        effectiveFrom,
        payoutMonth,
        reason,
        components: revisedComponents,
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Salary revision submitted for approval");
      setOpen(false);
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={triggerClassName ?? btnSecondary}>
        {triggerLabel}
      </button>
      <Modal open={open} title="Revise Salary" description="Set the revised CTC and review how it reshapes the salary structure." onClose={() => setOpen(false)} size="wide">
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">Current CTC (annual)</span>
              <PeopleControlInput value={formatINR(currentCtc)} disabled />
            </div>
            <div className="space-y-1 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">Revised CTC (annual)</span>
              <PeopleControlInput value={formatINR(revisedCtc)} disabled />
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">Revision type</span>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="radio"
                  checked={mode === "PERCENT"}
                  onChange={() => setMode("PERCENT")}
                />
                Revise by percentage
              </label>
              {mode === "PERCENT" ? (
                <PeopleControlInput
                  type="number"
                  value={percent}
                  onChange={(e) => setPercent(e.target.value)}
                  className="w-24"
                />
              ) : null}
              <span className="text-sm text-slate-400">or</span>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="radio"
                  checked={mode === "AMOUNT"}
                  onChange={() => setMode("AMOUNT")}
                />
                Enter new CTC amount
              </label>
            </div>
            {mode === "AMOUNT" ? (
              <PeopleControlInput
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Revised annual CTC"
              />
            ) : null}
            <p className={`text-xs font-medium ${effectivePercent >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              {effectivePercent >= 0 ? "+" : ""}
              {effectivePercent.toFixed(2)}% change from current CTC
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">Salary structure impact</span>
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Component (monthly)</th>
                    <th className="px-3 py-2 text-right font-semibold">Current</th>
                    <th className="px-3 py-2 text-right font-semibold">Revised</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {COMPONENT_ROWS.map(({ key, label, editable }) => (
                    <tr key={key}>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{label}</td>
                      <td className="px-3 py-2 text-right text-slate-500 dark:text-slate-400">
                        {formatINR(defaultComponents[key])}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {editable ? (
                          <PeopleControlInput
                            type="number"
                            value={String(editableComponents[key as keyof typeof editableComponents])}
                            onChange={(e) => setComponent(key as keyof typeof editableComponents, e.target.value)}
                            className="ml-auto w-28 text-right"
                          />
                        ) : (
                          <span className="font-medium text-slate-800 dark:text-slate-100">
                            {formatINR(revisedComponents[key])}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 dark:bg-slate-800/40 font-semibold">
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-200">Cost to Company (monthly)</td>
                    <td className="px-3 py-2 text-right text-slate-500 dark:text-slate-400">
                      {formatINR(Math.round(currentCtc / 12))}
                    </td>
                    <td className="px-3 py-2 text-right text-slate-800 dark:text-slate-100">
                      {formatINR(revisedMonthlyCtc)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fixed Allowance absorbs the remainder of the revised monthly CTC after the components above.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">Revised salary effective from</span>
              <PeopleControlInput type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">Payout month</span>
              <PeopleControlInput type="date" value={payoutMonth} onChange={(e) => setPayoutMonth(e.target.value)} />
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Reason</span>
            <PeopleControlInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Annual increment" />
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={() => void handleSubmit()} disabled={isSubmitting || !(revisedCtc > 0)} className={btnPrimary}>
              {isSubmitting ? "Submitting…" : "Submit for approval"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
