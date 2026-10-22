import * as React from "react";
import { cn } from "@/lib/utils";
import { OperationalTableInfoDisclosure } from "@/components/data-display/operational-data-table";

const TONE_CLASS: Record<string, string> = {
  accent: "bg-(--frappe-primary)",
  info: "bg-sky-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
  neutral: "bg-slate-400 dark:bg-slate-600",
};

export function DashboardInsightGrid({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3", className)}
      {...props}
    />
  );
}

export function DashboardInsightCard({
  chart,
  className,
  detail,
  eyebrow,
  footer,
  title,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  chart?: React.ReactNode;
  detail?: React.ReactNode;
  eyebrow?: React.ReactNode;
  footer?: React.ReactNode;
  title: React.ReactNode;
}) {
  return (
    <div
      role="article"
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs",
        className,
      )}
      aria-label={typeof eyebrow === "string" ? eyebrow : undefined}
      {...props}
    >
      <header className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        {detail ? (
          <OperationalTableInfoDisclosure
            ariaLabel={`About ${typeof title === "string" ? title : "this panel"}`}
            buttonClassName="bg-transparent"
          >
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 m-0">{detail}</p>
          </OperationalTableInfoDisclosure>
        ) : null}
      </header>
      {chart ? <div>{chart}</div> : null}
      {footer ? (
        <div className="border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

export function DashboardMiniBarChart({
  items,
}: {
  items: Array<{
    label: string;
    value: number;
    tone?: "accent" | "info" | "success" | "warning" | "danger" | "neutral";
  }>;
}) {
  const maxValue = Math.max(1, ...items.map((item) => item.value));

  return (
    <div className="space-y-2.5" role="img" aria-label="Bar chart summary">
      {items.map((item) => (
        <div key={item.label} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">{item.label}</span>
            <strong className="font-bold text-slate-800 dark:text-slate-100">{item.value}</strong>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
            <span
              className={cn("block h-full rounded-full", TONE_CLASS[item.tone ?? "neutral"])}
              style={{ width: `${(item.value / maxValue) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardTrend({
  items,
}: {
  items: Array<{
    label: string;
    value: number;
  }>;
}) {
  const maxValue = Math.max(1, ...items.map((item) => item.value));

  return (
    <div role="img" aria-label="Trend chart">
      <div className="flex h-20 items-end gap-1.5" aria-hidden="true">
        {items.map((item) => (
          <span
            key={item.label}
            className="block flex-1 rounded-t bg-(--frappe-primary)"
            style={{ height: `${Math.max(12, (item.value / maxValue) * 100)}%` }}
          />
        ))}
      </div>
      <div className="mt-2 grid grid-flow-col auto-cols-fr gap-1.5 text-center">
        {items.map((item) => (
          <div key={item.label}>
            <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">{item.value}</strong>
            <span className="block text-[10px] text-slate-400 dark:text-slate-500">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSegmentList({
  items,
}: {
  items: Array<{
    label: string;
    value: number;
    tone?: "accent" | "info" | "success" | "warning" | "danger" | "neutral";
  }>;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="space-y-3">
      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
        {items.map((item) => (
          <span
            key={item.label}
            className={TONE_CLASS[item.tone ?? "neutral"]}
            style={{ width: `${total === 0 ? 0 : (item.value / total) * 100}%` }}
          />
        ))}
      </div>
      <div className="space-y-1.5">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-2 text-xs">
            <span className={cn("size-2 shrink-0 rounded-full", TONE_CLASS[item.tone ?? "neutral"])} />
            <b className="flex-1 font-medium text-slate-600 dark:text-slate-300">{item.label}</b>
            <strong className="font-bold text-slate-800 dark:text-slate-100">{item.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
