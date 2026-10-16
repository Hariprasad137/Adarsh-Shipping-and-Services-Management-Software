"use client";

import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import { cn } from "@/lib/utils";

export interface PermissionMatrixColumn {
  key: string;
  label: string;
}
export interface PermissionMatrixRow {
  key: string;
  label: string;
}

/**
 * Generic role/capability × time-window (or any two axes) permission grid —
 * the pattern Zoho People repeats across every settings page (Leave
 * Request's cancel/extend matrix, Check In/Check Out's web/mobile grid,
 * Reports' view/edit grid). Caller owns the boolean state; this component
 * is pure rendering + one onChange callback per cell.
 */
export function PermissionMatrix({
  rows,
  columns,
  value,
  onChange,
  className,
}: {
  rows: PermissionMatrixRow[];
  columns: PermissionMatrixColumn[];
  value: Record<string, Record<string, boolean>>;
  onChange: (rowKey: string, columnKey: string, checked: boolean) => void;
  className?: string;
}) {
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800", className)}>
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 dark:bg-slate-800/50">
            <th className="px-4 py-2 text-left font-medium text-slate-500 dark:text-slate-400">Permissions</th>
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-2 text-left font-medium text-slate-500 dark:text-slate-400">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-slate-200 dark:border-slate-800">
              <td className="px-4 py-3 text-slate-900 dark:text-slate-100">{row.label}</td>
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3">
                  <NeonCheckbox
                    checked={value[row.key]?.[col.key] ?? false}
                    onChange={(e) => onChange(row.key, col.key, e.target.checked)}
                    aria-label={`${row.label} — ${col.label}`}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
