// Local Stitch-Tailwind drop-in replacements for the legacy `@/components/layout/workspace`
// primitives, scoped to the freight-forwarding module (booking form, workspace registers,
// transaction detail). Prop signatures match the originals 1:1 so call sites across the
// module's ~2500 lines needed no changes beyond swapping the import. Same drop-in-shim
// precedent as `accounting/configuration/admin/page.tsx` and `cha/labs/.../lab-ui.tsx`.
"use client";

import * as React from "react";
import type {
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function FfPage({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-6", className)} data-workspace-surface="single" {...props} />;
}

export function FfPageHeader({
  actions,
  className,
  description,
  eyebrow,
  graphic,
  icon,
  title,
  ...props
}: Omit<HTMLAttributes<HTMLElement>, "title"> & {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  graphic?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header
      className={cn("flex flex-col md:flex-row md:items-center justify-between gap-4", className)}
      {...props}
    >
      <div className="flex items-start gap-4">
        {icon ? (
          <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0 [&_svg]:size-5.5">
            {icon}
          </div>
        ) : null}
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
            {eyebrow}
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            {title}
          </h1>
          {description ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
              {description}
            </p>
          ) : null}
        </div>
        {graphic ? (
          <div className="hidden lg:block" aria-hidden="true">
            {graphic}
          </div>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2 shrink-0">{actions}</div> : null}
    </header>
  );
}

export function FfSectionHeading({
  actions,
  badge,
  className,
  description,
  index,
  title,
  ...props
}: Omit<HTMLAttributes<HTMLElement>, "title"> & {
  index?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  if (title === undefined || title === null || title === false || title === "") return null;
  return (
    <header className={cn("flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between", className)} {...props}>
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
          {index !== undefined && index !== null && index !== false && index !== "" ? (
            <span aria-hidden="true" className="text-(--frappe-primary-strong)">
              {index}
            </span>
          ) : null}
          {title}
          {badge}
        </h2>
        {description ? <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2 shrink-0">{actions}</div> : null}
    </header>
  );
}

export function FfPanel({ className, ...props }: HTMLAttributes<HTMLElement> & { interactive?: boolean }) {
  return <Card className={className} {...props} />;
}

export function FfPanelHeader({
  actions,
  className,
  description,
  eyebrow,
  title,
  ...props
}: Omit<HTMLAttributes<HTMLElement>, "title"> & {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  const hasIdentity = Boolean(eyebrow) || !(title === undefined || title === null || title === false || title === "");
  return (
    <header className={cn("flex flex-col sm:flex-row sm:items-start justify-between gap-3 px-5 pt-5", className)} {...props}>
      {hasIdentity ? (
        <div>
          {eyebrow ? (
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {eyebrow}
            </p>
          ) : null}
          {title ? (
            <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
          ) : null}
          {description ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
          ) : null}
        </div>
      ) : (
        <div aria-hidden="true" />
      )}
      {actions ? <div className="shrink-0 flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function FfMetric({
  actionIcon,
  className,
  detail,
  href,
  icon,
  label,
  value,
  ...props
}: HTMLAttributes<HTMLElement> & {
  actionIcon?: ReactNode;
  href?: string;
  icon?: ReactNode;
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
}) {
  const content = (
    <>
      <span className="flex items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-2">
          {icon ? <span className="text-(--frappe-primary)">{icon}</span> : null}
          {label}
        </span>
        {actionIcon ? <span aria-hidden="true">{actionIcon}</span> : null}
      </span>
      <strong className="mt-1 block text-lg font-bold text-slate-900 dark:text-slate-100">{value}</strong>
      {detail ? <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{detail}</p> : null}
    </>
  );
  const cls = cn(
    "block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm",
    className,
  );
  if (href) {
    return (
      <a className={cls} href={href} {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {content}
      </a>
    );
  }
  return (
    <article className={cls} {...props}>
      {content}
    </article>
  );
}

export function FfField({
  children,
  className,
  hint,
  htmlFor,
  label,
  required,
  ...props
}: Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  children: ReactNode;
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  required?: boolean;
}) {
  return (
    <div className={cn("space-y-1.5", className)} {...props}>
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
        {required ? <span aria-hidden="true" className="text-rose-500"> *</span> : null}
      </label>
      {children}
      {hint ? <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
    </div>
  );
}

export const FfInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary) disabled:opacity-60",
        className,
      )}
      {...props}
    />
  ),
);
FfInput.displayName = "FfInput";

export const FfTextarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary) disabled:opacity-60 min-h-24",
        className,
      )}
      {...props}
    />
  ),
);
FfTextarea.displayName = "FfTextarea";

export const FfSelect = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ children, className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary) disabled:opacity-60",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
FfSelect.displayName = "FfSelect";

const actionVariantMap = {
  primary: "default",
  accent: "accent",
  secondary: "inverse",
  outline: "outline",
  destructive: "destructive",
} as const;

const actionSizeMap = {
  default: "md",
  compact: "sm",
} as const;

export interface FfActionProps
  extends Omit<ButtonProps, "variant" | "size"> {
  variant?: keyof typeof actionVariantMap;
  size?: keyof typeof actionSizeMap;
}

export const FfAction = React.forwardRef<HTMLButtonElement, FfActionProps>(
  ({ size, type = "button", variant, ...props }, ref) => (
    <Button
      ref={ref}
      type={type}
      variant={variant ? actionVariantMap[variant] : undefined}
      size={size ? actionSizeMap[size] : undefined}
      {...props}
    />
  ),
);
FfAction.displayName = "FfAction";

export function FfTable({ className, ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table className={cn("w-full text-sm", className)} {...props} />
    </div>
  );
}
