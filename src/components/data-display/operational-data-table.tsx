import * as React from "react";
import { cn } from "@/lib/utils";

export function OperationalTableInfoDisclosure({
  ariaLabel = "Show table details",
  buttonClassName,
  children,
  icon,
}: {
  ariaLabel?: string;
  buttonClassName?: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="relative shrink-0 group">
      <button
        type="button"
        aria-label={ariaLabel}
        className={cn(
          "w-7 h-7 rounded-full border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong) flex items-center justify-center font-mono text-sm font-bold shadow-sm transition-transform hover:-translate-y-0.5",
          buttonClassName,
        )}
      >
        {icon ?? <span aria-hidden="true">!</span>}
      </button>
      <div className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg p-3.5 z-20 opacity-0 invisible translate-y-1 transition-all group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0">
        <div className="grid gap-1.5">{children}</div>
      </div>
    </div>
  );
}

export function OperationalDataTable({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function OperationalDataTableHeader({
  actions,
  children,
  className,
  description,
  eyebrow,
  hideIdentity = false,
  infoAriaLabel = "Show table details",
  title,
  ...props
}: Omit<React.HTMLAttributes<HTMLElement>, "title"> & {
  actions?: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  hideIdentity?: boolean;
  infoAriaLabel?: string;
  title?: React.ReactNode;
}) {
  const infoContent = description ?? children;

  return (
    <header
      className={cn(
        "flex flex-wrap items-start justify-between gap-3",
        className,
      )}
      {...props}
    >
      {!hideIdentity && (eyebrow || title) ? (
        <div className="min-w-0 grid gap-0.5">
          {eyebrow ? (
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {eyebrow}
            </span>
          ) : null}
          {title ? (
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 m-0">
              {title}
            </h3>
          ) : null}
        </div>
      ) : (
        <div aria-hidden="true" />
      )}
      {infoContent || actions ? (
        <div className="mnx-operational-table-actions flex min-w-0 flex-wrap items-center gap-2">
          {actions}
          {infoContent ? (
            <OperationalTableInfoDisclosure ariaLabel={infoAriaLabel}>
              {typeof infoContent === "string" ? <p className="text-xs text-slate-500 dark:text-slate-400 m-0">{infoContent}</p> : infoContent}
            </OperationalTableInfoDisclosure>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}

export function OperationalDataTableActions({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-wrap items-center gap-2", className)} {...props} />;
}

export function OperationalFilterGroup({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-wrap items-center gap-1.5", className)} {...props} />;
}

export function OperationalFilterOption({
  active,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "px-2.5 py-1 rounded-lg text-xs font-medium transition-colors",
        active
          ? "bg-(--frappe-primary) text-(--frappe-primary-foreground)"
          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700",
        className,
      )}
      aria-pressed={active}
      {...props}
    />
  );
}

export function OperationalFilterButton({
  activeCount,
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  activeCount?: number;
}) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors",
        className,
      )}
      {...props}
    >
      {children}
      {typeof activeCount === "number" ? (
        <i
          aria-label={`${activeCount} active filters`}
          className="not-italic inline-flex items-center justify-center min-w-4.5 h-4.5 px-1 rounded-full bg-(--frappe-primary) text-(--frappe-primary-foreground) text-[10px] font-bold"
        >
          {activeCount}
        </i>
      ) : null}
    </button>
  );
}

export function OperationalVisibleRecords({
  className,
  label = "Visible records",
  total,
  visible,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  label?: string;
  total: number;
  visible: number;
}) {
  return (
    <div
      className={cn("flex items-center gap-2", className)}
      aria-label={`${label}: ${visible} of ${total}`}
      {...props}
    >
      <strong className="text-sm font-bold text-slate-800 dark:text-slate-100">{visible}</strong>
      <span className="text-xs text-slate-500 dark:text-slate-400">
        {label}
        <small className="block text-[10px] text-slate-400">
          {visible} / {total}
        </small>
      </span>
    </div>
  );
}

export function OperationalDataTableWrap({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800",
        className,
      )}
      {...props}
    />
  );
}

export function OperationalTable({
  className,
  ...props
}: React.TableHTMLAttributes<HTMLTableElement>) {
  return <table className={cn("w-full text-sm min-w-175", className)} {...props} />;
}

export function OperationalTableHead({
  className,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "text-left text-[11px] uppercase tracking-wide font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40 px-4 py-3 whitespace-nowrap border-b border-slate-200/90 dark:border-slate-800",
        className,
      )}
      {...props}
    />
  );
}

export function OperationalTableCell({
  className,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        "px-4 py-3 align-top border-t border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300",
        className,
      )}
      {...props}
    />
  );
}

export function OperationalPrimaryCell({
  primary,
  secondary,
  className,
  children,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement> & {
  primary: React.ReactNode;
  secondary?: React.ReactNode;
}) {
  return (
    <td
      className={cn(
        "px-4 py-3 align-top border-t border-slate-100 dark:border-slate-800",
        className,
      )}
      {...props}
    >
      <b className="block font-semibold text-slate-800 dark:text-slate-100 not-italic">{primary}</b>
      {secondary ? <small className="block mt-0.5 text-xs text-slate-500 dark:text-slate-400">{secondary}</small> : null}
      {children}
    </td>
  );
}

export function OperationalMode({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
      <span className="text-(--frappe-primary) shrink-0" aria-hidden="true">
        {icon}
      </span>
      {children}
    </span>
  );
}

const OPERATIONAL_STATUS_TONE: Record<string, string> = {
  success: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  warning: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  danger: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  info: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  neutral: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
};

export function OperationalStatus({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "success" | "warning" | "danger" | "info" | "neutral";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide",
        OPERATIONAL_STATUS_TONE[tone] ?? OPERATIONAL_STATUS_TONE.neutral,
      )}
    >
      {children}
    </span>
  );
}

export function OperationalRowAction({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors",
        className,
      )}
      aria-label={props["aria-label"] ?? "Open row actions"}
      {...props}
    />
  );
}

export function OperationalDataTableFooter({
  children,
  className,
  summary,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  summary: React.ReactNode;
}) {
  return (
    <footer
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1",
        className,
      )}
      {...props}
    >
      <span>{summary}</span>
      {children}
    </footer>
  );
}

export function OperationalPagination({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex items-center gap-1", className)} {...props}>
      {children}
    </div>
  );
}

export function OperationalPageButton({
  active,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "min-w-7 h-7 px-2 rounded-lg text-xs font-semibold transition-colors",
        active
          ? "bg-(--frappe-primary) text-(--frappe-primary-foreground)"
          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700",
        className,
      )}
      aria-current={active ? "page" : undefined}
      {...props}
    />
  );
}

export function OperationalTableEmpty({
  colSpan,
  children,
  className,
}: {
  colSpan: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className={cn("px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400", className)}
      >
        {children}
      </td>
    </tr>
  );
}
