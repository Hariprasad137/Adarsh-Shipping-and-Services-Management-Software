"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button, type ButtonProps } from "@/components/ui/button";

export const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

export const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

export const textareaClass =
  "min-h-24 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

type Tone = "info" | "success" | "warning" | "danger";

const ALERT_TONE_CLASS: Record<Tone, string> = {
  info: "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  success: "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400",
  warning: "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400",
  danger: "border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400",
};

export function LabAlert({ children, variant = "info" }: { children: React.ReactNode; variant?: Tone }) {
  return (
    <div className={cn("rounded-xl border p-3 text-xs font-medium", ALERT_TONE_CLASS[variant])}>
      {children}
    </div>
  );
}

export function LabPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("p-5", cardClass, className)}>{children}</div>;
}

export function LabPanelHeader({
  actions,
  description,
  title,
}: {
  actions?: React.ReactNode;
  description?: React.ReactNode;
  title: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{title}</h3>
        {description ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function LabAction({ children, ...props }: ButtonProps) {
  return (
    <Button size="sm" {...props}>
      <span className="whitespace-nowrap">{children}</span>
    </Button>
  );
}

export function LabField({
  children,
  className,
  label,
  required,
}: {
  children: React.ReactNode;
  className?: string;
  label: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className={cn("space-y-1.5", className)}>
      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
        {label}
        {required ? " *" : ""}
      </span>
      {children}
    </label>
  );
}

export const LabInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(inputClass, className)} {...props} />,
);
LabInput.displayName = "LabInput";

export const LabSelect = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ children, className, ...props }, ref) => (
    <select ref={ref} className={cn(selectClass, className)} {...props}>
      {children}
    </select>
  ),
);
LabSelect.displayName = "LabSelect";

export const LabTextarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => <textarea ref={ref} className={cn(textareaClass, className)} {...props} />,
);
LabTextarea.displayName = "LabTextarea";

export function LabCheckbox({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label?: React.ReactNode;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <span className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
      />
      {label ? <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{label}</span> : null}
    </span>
  );
}

export function LabTable({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn("overflow-x-auto", cardClass)}>
      <table className="w-full text-left text-xs">{children}</table>
    </div>
  );
}

export function LabTableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 [&>th]:px-3 [&>th]:py-2.5 [&>th]:text-[10px] [&>th]:font-bold [&>th]:uppercase [&>th]:tracking-wide [&>th]:text-slate-400 dark:[&>th]:text-slate-500">
        {children}
      </tr>
    </thead>
  );
}

export function LabTableBody({ children }: { children: React.ReactNode }) {
  return (
    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-middle [&_td]:text-slate-700 dark:[&_td]:text-slate-200">
      {children}
    </tbody>
  );
}

export function LabEmptyTableRow({ children, colSpan }: { children: React.ReactNode; colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
        {children}
      </td>
    </tr>
  );
}

export function LabMetric({ detail, label, value }: { detail?: React.ReactNode; label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className={cn("p-4", cardClass)}>
      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">{label}</span>
      <p className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">{value}</p>
      {detail ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p> : null}
    </div>
  );
}
