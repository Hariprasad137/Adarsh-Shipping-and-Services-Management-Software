"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { PeopleControlInput } from "@/modules/people/components";
import { submitDeclarationAction } from "@/modules/payroll/investment-declaration-actions";

const btnSecondarySm =
  "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

type DeclarationLine = {
  id: string;
  category: string;
  description: string | null;
  declaredAmount: number;
  approvedAmount: number | null;
  status: string;
};

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function InvestmentDeclarationClient({
  employeeId,
  fiscalYear,
  declaration,
}: {
  employeeId: string;
  fiscalYear: string;
  declaration: { status: string; lines: DeclarationLine[] } | null;
}) {
  const router = useRouter();
  const [rows, setRows] = React.useState<{ category: string; declaredAmount: string }[]>([
    { category: "", declaredAmount: "" },
  ]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const response = await submitDeclarationAction({
        employeeId,
        fiscalYear,
        lines: rows
          .filter((r) => r.category.trim() && Number(r.declaredAmount) > 0)
          .map((r) => ({ category: r.category, declaredAmount: Number(r.declaredAmount) })),
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Declaration submitted");
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (declaration && declaration.lines.length > 0) {
    return (
      <div className="space-y-2">
        <div className="text-sm text-slate-500 dark:text-slate-400">
          Fiscal Year {fiscalYear} · {declaration.status === "SUBMITTED" ? "Submitted" : "Draft"}
        </div>
        <ul className="space-y-2">
          {declaration.lines.map((line) => (
            <li
              key={line.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm"
            >
              <span className="text-slate-900 dark:text-slate-100">{line.category}</span>
              <span className="text-slate-500 dark:text-slate-400">
                Declared {formatMoney(line.declaredAmount)}
                {line.approvedAmount != null ? ` · Approved ${formatMoney(line.approvedAmount)}` : ""}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{line.status}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        No investment declaration on file for {fiscalYear}. Submit on the employee&apos;s behalf below.
      </p>
      {rows.map((row, index) => (
        <div key={index} className="flex items-center gap-2">
          <PeopleControlInput
            value={row.category}
            onChange={(e) => {
              const next = [...rows];
              next[index]!.category = e.target.value;
              setRows(next);
            }}
            placeholder="Category (e.g. 80C - LIC Premium)"
            className="flex-1"
          />
          <PeopleControlInput
            type="number"
            value={row.declaredAmount}
            onChange={(e) => {
              const next = [...rows];
              next[index]!.declaredAmount = e.target.value;
              setRows(next);
            }}
            placeholder="Declared amount"
            className="w-40"
          />
          <button type="button" onClick={() => setRows(rows.filter((_, i) => i !== index))} disabled={rows.length === 1} className={btnSecondarySm}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" onClick={() => setRows([...rows, { category: "", declaredAmount: "" }])} className={btnSecondarySm}>
        Add line
      </button>
      <div>
        <button type="button" onClick={() => void handleSubmit()} disabled={isSubmitting} className={btnPrimary}>
          {isSubmitting ? "Submitting…" : "Submit Declaration"}
        </button>
      </div>
    </div>
  );
}
