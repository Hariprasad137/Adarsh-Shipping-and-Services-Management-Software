import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Plain hairline-bordered KPI tile — matches this app's canonical Stitch
 * card pattern (bg-white rounded-2xl border shadow-xs) and the Stitch
 * mockup's own tile style, instead of the legacy data-hue colored-top-bar
 * `PeopleSummary` component.
 */
export function AttendanceKpiTile({
  icon,
  label,
  value,
  detail,
  live,
  className,
}: {
  icon: ReactNode;
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
  live?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-xs flex flex-col justify-between gap-2",
        live
          ? "border-emerald-300 dark:border-emerald-700 ring-1 ring-emerald-100 dark:ring-emerald-900/40"
          : "border-slate-200/90 dark:border-slate-800",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {live ? (
            <span className="relative flex size-1.5 shrink-0">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
            </span>
          ) : null}
          {label}
        </span>
        <span className={cn("shrink-0", live ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500")}>
          {icon}
        </span>
      </div>
      <div>
        <p className={cn("text-2xl font-bold tabular-nums", live ? "text-emerald-700 dark:text-emerald-400" : "text-slate-900 dark:text-slate-100")}>
          {value}
        </p>
        {detail ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{detail}</p> : null}
      </div>
    </div>
  );
}
