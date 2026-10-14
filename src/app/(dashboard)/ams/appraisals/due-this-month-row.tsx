"use client";

import { OperationalTableCell } from "@/components/data-display/operational-data-table";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

export type DueRow = {
  employeeId: string;
  employeeName: string;
  designation: string | null;
  department: string | null;
  dueDate: string | null;
  kind: "INTERMEDIATE" | "ANNUAL" | null;
  appraisalId: string | null;
};

export function DueThisMonthRow({ row }: { row: DueRow }) {
  const href = row.appraisalId
    ? `/ams/appraisals/${row.appraisalId}`
    : `/ams/appraisals/assign/${row.employeeId}`;
  const dueDateLabel = row.dueDate
    ? new Intl.DateTimeFormat("en-IN", { timeZone: "UTC" }).format(
        new Date(row.dueDate),
      )
    : "-";

  return (
    <tr>
      <OperationalTableCell className="px-0 py-0">
        <Link
          href={href}
          className="block px-5 py-3.5 font-medium text-slate-500 dark:text-slate-400"
        >
          <span>{row.employeeName}</span>
        </Link>
      </OperationalTableCell>
      <OperationalTableCell className="text-xs text-slate-500 dark:text-slate-400">
        {row.designation ?? "-"}
      </OperationalTableCell>
      <OperationalTableCell className="text-xs text-slate-500 dark:text-slate-400">
        {row.department ?? "-"}
      </OperationalTableCell>
      <OperationalTableCell>
        {row.kind ? (
          <span
            className={
              row.kind === "INTERMEDIATE"
                ? "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                : "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)"
            }
          >
            {row.kind}
          </span>
        ) : (
          <span className="text-xs text-slate-500 dark:text-slate-400">-</span>
        )}
      </OperationalTableCell>
      <OperationalTableCell className="text-xs text-slate-500 dark:text-slate-400">
        {dueDateLabel}
      </OperationalTableCell>
      <OperationalTableCell className="text-right">
        <Link
          href={href}
          aria-label={`${row.appraisalId ? "Open" : "Start appraisal for"} ${row.employeeName}`}
          className="inline-flex text-slate-400 transition-colors hover:text-(--frappe-primary-strong)"
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      </OperationalTableCell>
    </tr>
  );
}
