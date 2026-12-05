import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { MonolithIcon } from "@/components/ui/monolith-icon";

// Info popover ("!" trigger) — see docs/STITCH_UI_DESIGN_SYSTEM.md §3
// "no stacked duplicate headings": overflow copy for a card/metric goes here
// instead of a second heading. Group-hover/focus reveal, shared popover shell
// (bg-white rounded-xl border border-slate-200/90 shadow-xl) per §2/§3 rule 10.
function WorkspaceCardInfo({
  ariaLabel = "Show details",
  children,
  className,
}: {
  ariaLabel?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative group/info inline-flex", className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        className="w-5 h-5 rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-400 dark:text-slate-500 flex items-center justify-center hover:border-primary/30 hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary"
      >
        <span aria-hidden="true">!</span>
      </button>
      <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xl z-50 p-3 text-xs text-slate-600 dark:text-slate-300 opacity-0 invisible group-hover/info:opacity-100 group-hover/info:visible group-focus-within/info:opacity-100 group-focus-within/info:visible transition-opacity">
        <div>{children}</div>
      </div>
    </div>
  );
}

export function WorkspacePage({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("p-6 lg:p-8 space-y-6 bg-[#fafbff] dark:bg-slate-950", className)}
      data-workspace-surface="single"
      {...props}
    />
  );
}

interface WorkspacePageHeaderProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  graphic?: React.ReactNode;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}

export function WorkspacePageHeader({
  actions,
  className,
  description,
  eyebrow,
  graphic,
  icon,
  title,
  ...props
}: WorkspacePageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col md:flex-row md:items-center justify-between gap-4",
        className,
      )}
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

interface WorkspaceSectionHeadingProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  index: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  level?: 2 | 3 | 4 | 5 | 6;
}

export function WorkspaceSectionHeading({
  actions,
  badge,
  className,
  description,
  index,
  level = 2,
  title,
  ...props
}: WorkspaceSectionHeadingProps) {
  const Heading: React.ElementType = `h${level}`;

  // When a section has no title it carries no heading weight — skip it entirely
  // so pages don't render an empty duplicate of the header sitting above it.
  if (title === undefined || title === null || title === false || title === "") {
    return null;
  }

  return (
    <header
      className={cn(
        "flex flex-col md:flex-row md:items-center justify-between gap-3",
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Heading className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-slate-100 min-w-0">
          {index !== undefined && index !== null && index !== false && index !== "" ? (
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-primary/5 text-primary text-xs font-bold shrink-0"
            >
              {index}
            </span>
          ) : null}
          <span className="truncate">{title}</span>
          {badge ? <span className="shrink-0">{badge}</span> : null}
        </Heading>
      </div>
      {description || actions ? (
        <div className="flex items-center gap-3 shrink-0">
          {description ? <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p> : null}
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
    </header>
  );
}

export function WorkspacePanel({
  className,
  interactive = false,
  ...props
}: React.HTMLAttributes<HTMLElement> & { interactive?: boolean }) {
  return (
    <section
      className={cn(
        "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs",
        interactive && "transition-colors hover:border-primary/30 cursor-pointer",
        className,
      )}
      data-interactive={interactive ? "true" : undefined}
      {...props}
    />
  );
}

interface WorkspaceMetricProps extends React.HTMLAttributes<HTMLElement> {
  actionIcon?: React.ReactNode;
  actionLabel?: string;
  href?: string;
  icon?: React.ReactNode;
  label: React.ReactNode;
  value: React.ReactNode;
  detail?: React.ReactNode;
}

export function WorkspaceMetric({
  actionIcon,
  actionLabel,
  className,
  detail,
  href,
  icon,
  label,
  value,
  ...props
}: WorkspaceMetricProps) {
  const metricInfo =
    detail && !href ? (
      <WorkspaceCardInfo ariaLabel="Show metric details">
        <p className="text-xs text-slate-600 dark:text-slate-300">{detail}</p>
      </WorkspaceCardInfo>
    ) : null;

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 min-w-0">
          {icon ? (
            <span className="text-slate-400 dark:text-slate-500 shrink-0 [&_svg]:size-4">{icon}</span>
          ) : null}
          <span className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase truncate">
            {label}
          </span>
        </span>
        {actionIcon || metricInfo ? (
          <div className="flex items-center gap-1.5 shrink-0">
            {metricInfo}
            {actionIcon ? (
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-500 [&_svg]:size-4">
                {actionIcon}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="mt-2">
        <strong className="block text-2xl font-extrabold font-mono text-slate-900 dark:text-slate-100 not-italic">
          {value}
        </strong>
        {detail && href ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
        ) : null}
      </div>
    </>
  );

  const metricClassName = cn(
    "block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs",
    href && "transition-colors hover:border-primary/30",
    className,
  );

  if (href) {
    return (
      <a
        className={metricClassName}
        data-interactive="true"
        href={href}
        aria-label={actionLabel}
        {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </a>
    );
  }

  return (
    <article className={metricClassName} data-interactive="false" {...props}>
      {content}
    </article>
  );
}

interface WorkspaceFieldProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  children: React.ReactNode;
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  required?: boolean;
}

export function WorkspaceField({
  children,
  className,
  hint,
  htmlFor,
  label,
  required,
  ...props
}: WorkspaceFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)} {...props}>
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
        {label}
        {required ? <span aria-hidden="true" className="text-rose-500"> *</span> : null}
      </label>
      {children}
      {hint ? <p className="text-[11px] text-slate-400 dark:text-slate-500">{hint}</p> : null}
    </div>
  );
}

const FIELD_CONTROL_CLASSES =
  "w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-primary focus:border-primary/30 disabled:opacity-60 disabled:cursor-not-allowed";

export const WorkspaceInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(FIELD_CONTROL_CLASSES, className)}
    {...props}
  />
));

WorkspaceInput.displayName = "WorkspaceInput";

export const WorkspaceTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(FIELD_CONTROL_CLASSES, "min-h-24 resize-y", className)}
    {...props}
  />
));

WorkspaceTextarea.displayName = "WorkspaceTextarea";

export const WorkspaceSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ children, className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(FIELD_CONTROL_CLASSES, "pr-8", className)}
    {...props}
  >
    {children}
  </select>
));

WorkspaceSelect.displayName = "WorkspaceSelect";

interface WorkspaceCheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: React.ReactNode;
}

export const WorkspaceCheckbox = React.forwardRef<
  HTMLInputElement,
  WorkspaceCheckboxProps
>(({ className, label, ...props }, ref) => (
  <label className={cn("inline-flex items-center gap-2.5 cursor-pointer", className)}>
    <input ref={ref} type="checkbox" className="w-4 h-4 accent-primary" {...props} />
    {label ? <em className="not-italic text-sm font-medium text-slate-800 dark:text-slate-200">{label}</em> : null}
  </label>
));

WorkspaceCheckbox.displayName = "WorkspaceCheckbox";

export function WorkspaceProgress({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const normalizedValue = Math.max(0, Math.min(100, value));

  return (
    <div
      className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={normalizedValue}
    >
      <span
        className="block h-full rounded-full bg-primary transition-all"
        style={{ width: `${normalizedValue}%` }}
      />
    </div>
  );
}

interface WorkspacePanelHeaderProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}

export function WorkspacePanelHeader({
  actions,
  className,
  description,
  eyebrow,
  title,
  ...props
}: WorkspacePanelHeaderProps) {
  const panelInfo = description ? (
    <WorkspaceCardInfo ariaLabel="Show card details">
      <p>{description}</p>
    </WorkspaceCardInfo>
  ) : null;

  const hasIdentity =
    Boolean(eyebrow) ||
    !(title === undefined || title === null || title === false || title === "");

  return (
    <header
      className={cn(
        "flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800",
        className,
      )}
      {...props}
    >
      {hasIdentity ? (
        <div className="min-w-0">
          {eyebrow ? (
            <span className="block text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
              {eyebrow}
            </span>
          ) : null}
          {title ? (
            <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mt-0.5">
              {title}
            </h2>
          ) : null}
        </div>
      ) : (
        <div aria-hidden="true" />
      )}
      {panelInfo || actions ? (
        <div className="flex items-center gap-2 shrink-0">
          {panelInfo}
          {actions}
        </div>
      ) : null}
    </header>
  );
}

const workspaceActionVariants = cva(
  "inline-flex items-center justify-center gap-1.5 font-semibold rounded-xl transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100",
  {
    variants: {
      variant: {
        primary:
          "bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25",
        accent: "bg-primary hover:bg-primary/90 text-primary-foreground",
        secondary:
          "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200",
        outline:
          "bg-transparent border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200",
        // Matches the canonical destructive Button (@/components/ui/button) —
        // a soft danger fill, not a solid rose pill — so "Delete" looks the
        // same everywhere regardless of which action primitive a page uses.
        destructive:
          "border border-(--frappe-danger-border) bg-(--frappe-danger-soft) text-(--mnx-danger) hover:bg-rose-100 dark:hover:bg-rose-950/60 shadow-none",
      },
      size: {
        default: "py-3 px-4 text-sm",
        compact: "py-1.5 px-3 text-xs",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface WorkspaceActionProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof workspaceActionVariants> {}

export const WorkspaceAction = React.forwardRef<
  HTMLButtonElement,
  WorkspaceActionProps
>(({ className, size, type = "button", variant, ...props }, ref) => (
  <button
    ref={ref}
    type={type}
    className={cn(workspaceActionVariants({ size, variant }), className)}
    {...props}
  />
));

WorkspaceAction.displayName = "WorkspaceAction";

const workspaceBadgeVariants = cva(
  "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border",
  {
    variants: {
      variant: {
        accent: "bg-primary/5 text-primary border-primary/30",
        neutral: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent",
        success: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
        warning: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
        danger: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface WorkspaceBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof workspaceBadgeVariants> {}

export function WorkspaceBadge({
  className,
  variant,
  ...props
}: WorkspaceBadgeProps) {
  return (
    <span
      className={cn(workspaceBadgeVariants({ variant }), className)}
      {...props}
    />
  );
}

const workspaceAlertVariants = cva(
  "flex items-start gap-2.5 px-4 py-3 rounded-xl border text-xs",
  {
    variants: {
      variant: {
        danger: "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300",
        info: "bg-primary/5 border-primary/30 text-primary",
        success: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300",
        warning: "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300",
      },
    },
    defaultVariants: {
      variant: "info",
    },
  },
);

export interface WorkspaceAlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof workspaceAlertVariants> {}

export function WorkspaceAlert({
  className,
  variant,
  ...props
}: WorkspaceAlertProps) {
  return (
    <div
      role="alert"
      className={cn(workspaceAlertVariants({ variant }), className)}
      {...props}
    />
  );
}

export function WorkspaceTable({
  className,
  scrollLabel,
  ...props
}: React.TableHTMLAttributes<HTMLTableElement> & {
  scrollLabel?: string;
}) {
  return (
    <div
      className="overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs"
      role={scrollLabel ? "region" : undefined}
      aria-label={scrollLabel}
      tabIndex={scrollLabel ? 0 : undefined}
    >
      <table
        className={cn(
          "w-full text-sm text-slate-700 dark:text-slate-300",
          "[&_thead]:bg-slate-50 dark:[&_thead]:bg-slate-800/60",
          "[&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:text-[11px] [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-wider [&_th]:text-slate-500 dark:[&_th]:text-slate-400",
          "[&_tbody_tr]:border-t [&_tbody_tr]:border-slate-100 dark:[&_tbody_tr]:border-slate-800 [&_tbody_tr]:hover:bg-slate-50 dark:[&_tbody_tr]:hover:bg-slate-800/60 [&_tbody_tr]:transition-colors",
          "[&_td]:px-4 [&_td]:py-3 [&_td]:align-middle",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function WorkspaceEmptyTableRow({
  children,
  colSpan,
}: {
  children: React.ReactNode;
  colSpan: number;
}) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-slate-400 dark:text-slate-500">
          {children}
        </div>
      </td>
    </tr>
  );
}

const workspaceStateVariants = cva(
  "flex flex-col items-center justify-center text-center py-16 px-6 rounded-2xl border bg-white dark:bg-slate-900",
  {
    variants: {
      variant: {
        danger: "border-rose-200 dark:border-rose-900",
        empty: "border-slate-200/90 dark:border-slate-800",
        loading: "border-slate-200/90 dark:border-slate-800",
        permission: "border-amber-200 dark:border-amber-900",
      },
    },
    defaultVariants: {
      variant: "empty",
    },
  },
);

const WORKSPACE_STATE_ICON_TONE: Record<
  NonNullable<VariantProps<typeof workspaceStateVariants>["variant"]>,
  string
> = {
  danger: "bg-rose-50 dark:bg-rose-500/10 text-rose-500 dark:text-rose-400",
  empty: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
  loading: "bg-primary/5 text-primary",
  permission: "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

interface WorkspaceStateProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title">,
    VariantProps<typeof workspaceStateVariants> {
  action?: React.ReactNode;
  description: React.ReactNode;
  eyebrow: string;
  icon: React.ReactNode;
  title: React.ReactNode;
}

export function WorkspaceState({
  action,
  className,
  description,
  eyebrow,
  icon,
  title,
  variant,
  ...props
}: WorkspaceStateProps) {
  if (variant === "loading") {
    return (
      <section
        className={cn(workspaceStateVariants({ variant }), className)}
        {...props}
      >
        <span
          className={cn(
            "w-14 h-14 rounded-full flex items-center justify-center mb-4 [&_svg]:size-6 [&_svg]:animate-spin",
            WORKSPACE_STATE_ICON_TONE.loading,
          )}
        >
          {icon}
        </span>
        <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300">Loading</h2>
      </section>
    );
  }

  return (
    <section
      className={cn(workspaceStateVariants({ variant }), className)}
      {...props}
    >
      <span
        className={cn(
          "w-14 h-14 rounded-full flex items-center justify-center mb-4 [&_svg]:size-6",
          WORKSPACE_STATE_ICON_TONE[variant ?? "empty"],
        )}
      >
        {icon}
      </span>
      <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
        {eyebrow}
      </p>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1.5">{title}</h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </section>
  );
}

export function WorkspacePageHeaderIcon(
  props: React.ComponentProps<typeof MonolithIcon>,
) {
  return <MonolithIcon size="lg" surface="soft" {...props} />;
}

export function WorkspaceMetricIcon(
  props: React.ComponentProps<typeof MonolithIcon>,
) {
  return <MonolithIcon size="sm" surface="soft" {...props} />;
}

export function WorkspaceStateIcon(
  props: React.ComponentProps<typeof MonolithIcon>,
) {
  return <MonolithIcon size="lg" surface="solid" {...props} />;
}
