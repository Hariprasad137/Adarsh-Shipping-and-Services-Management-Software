import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  FilePenLine,
  FileText,
  type LucideIcon,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type OperationsTone = "danger" | "warning" | "success" | "accent" | "neutral";
export type OperationsIconName =
  | "activity"
  | "approval"
  | "calendar"
  | "check"
  | "clock"
  | "document"
  | "draft"
  | "shield";

const iconMap: Record<OperationsIconName, LucideIcon> = {
  activity: Activity,
  approval: ClipboardCheck,
  calendar: CalendarClock,
  check: CheckCircle2,
  clock: Clock3,
  document: FileText,
  draft: FilePenLine,
  shield: ShieldCheck,
};

const TONE_BADGE: Record<OperationsTone, string> = {
  danger: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  warning: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  success: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  accent: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  neutral: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
};

const TONE_MARKER: Record<OperationsTone, string> = {
  danger: "bg-rose-500",
  warning: "bg-amber-500",
  success: "bg-emerald-500",
  accent: "bg-(--frappe-primary)",
  neutral: "bg-slate-400",
};

function OperationsIcon({
  className,
  name,
}: {
  className?: string;
  name: OperationsIconName;
}) {
  const Icon = iconMap[name];
  return <Icon aria-hidden="true" className={className} />;
}

export function OperationsOverview({
  children,
}: {
  children: React.ReactNode;
}) {
  return <section className="space-y-3">{children}</section>;
}

export function OperationsOverviewHeader({
  refreshHref,
  updatedLabel = "Checked just now",
}: {
  refreshHref?: string;
  updatedLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Operations Overview</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Priority work, approaching deadlines and recent system activity
        </p>
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>{updatedLabel}</span>
        {refreshHref ? (
          <Link
            aria-label="Refresh operations overview"
            className="inline-flex p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            href={refreshHref}
          >
            <RefreshCw size={14} aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function OperationsOverviewGrid({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{children}</div>;
}

export function OperationsPanel({
  actions,
  children,
  className,
  count,
  description,
  label,
  title,
}: {
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  count?: React.ReactNode;
  description?: React.ReactNode;
  label?: React.ReactNode;
  title: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          {label ? (
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{label}</p>
          ) : null}
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{title}</h3>
          {description ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p> : null}
        </div>
        {typeof count !== "undefined" ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {count}
          </span>
        ) : null}
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </header>
      {children}
    </div>
  );
}

export function OperationsEmptyState({
  icon = "check",
  label,
  text,
  title,
}: {
  icon?: OperationsIconName;
  label?: React.ReactNode;
  text: React.ReactNode;
  title: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-8">
      <span className="flex size-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
        <OperationsIcon name={icon} className="size-5" />
      </span>
      <div>
        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{text}</p>
        {label ? <small className="text-[11px] text-slate-400">{label}</small> : null}
      </div>
    </div>
  );
}

export function JobReferenceChip({
  children,
  href,
}: {
  children: React.ReactNode;
  href?: string;
}) {
  const className =
    "inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300";
  if (href) {
    return (
      <Link className={className} href={href}>
        {children}
      </Link>
    );
  }

  return <span className={className}>{children}</span>;
}

export function PendingActionRow({
  actionLabel = "Open",
  href,
  jobNumber,
  meta,
  status,
  title,
  tone = "neutral",
}: {
  actionLabel?: React.ReactNode;
  href: string;
  jobNumber: React.ReactNode;
  meta?: React.ReactNode;
  status?: React.ReactNode;
  title: React.ReactNode;
  tone?: OperationsTone;
}) {
  return (
    <Link
      className="flex items-center gap-3 py-3 first:pt-0 border-b last:border-b-0 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors -mx-2 px-2 rounded-lg"
      href={href}
    >
      <span className={cn("size-1.5 rounded-full shrink-0", TONE_MARKER[tone])} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-medium text-slate-800 dark:text-slate-100">{title}</h4>
        <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
          <JobReferenceChip>{jobNumber}</JobReferenceChip>
          {meta ? <span>{meta}</span> : null}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {status ? (
          <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold", TONE_BADGE[tone])}>
            {status}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1 text-xs font-medium text-(--frappe-primary)">
          {actionLabel}
          <ArrowRight size={12} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export function ExpiryRow({
  href,
  jobNumber,
  label,
  message,
  remaining,
  tone = "warning",
}: {
  href: string;
  jobNumber: React.ReactNode;
  label: React.ReactNode;
  message?: React.ReactNode;
  remaining: React.ReactNode;
  tone?: OperationsTone;
}) {
  return (
    <Link
      className="flex items-start gap-3 py-3 first:pt-0 border-b last:border-b-0 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors -mx-2 px-2 rounded-lg"
      href={href}
    >
      <span className={cn("flex size-8 items-center justify-center rounded-lg shrink-0", TONE_BADGE[tone])}>
        <OperationsIcon name="clock" className="size-4" />
      </span>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-medium text-slate-800 dark:text-slate-100">{label}</h4>
        <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
          <JobReferenceChip>{jobNumber}</JobReferenceChip>
          <span>{remaining}</span>
        </div>
        {message ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{message}</p> : null}
      </div>
      <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0", TONE_BADGE[tone])}>
        {tone === "danger" ? "Expired" : "Attention"}
      </span>
    </Link>
  );
}

export function ActivityTimeline({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="divide-y divide-slate-100 dark:divide-slate-800">{children}</div>;
}

export function ActivityTimelineItem({
  actor,
  description,
  exactTime,
  href,
  icon = "activity",
  jobHref,
  jobNumber,
  relativeTime,
  title,
  tone = "neutral",
}: {
  actor?: React.ReactNode;
  description?: React.ReactNode;
  exactTime?: string;
  href?: string;
  icon?: OperationsIconName;
  jobHref?: string;
  jobNumber?: React.ReactNode;
  relativeTime: React.ReactNode;
  title: React.ReactNode;
  tone?: OperationsTone;
}) {
  const content = (
    <>
      <span className={cn("flex size-8 items-center justify-center rounded-full shrink-0", TONE_BADGE[tone])}>
        <OperationsIcon name={icon} className="size-4" />
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-medium text-slate-800 dark:text-slate-100">{title}</h4>
          <time dateTime={exactTime} title={exactTime} className="text-[11px] text-slate-400 shrink-0">
            {relativeTime}
          </time>
        </div>
        {description ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p> : null}
        <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
          {jobNumber ? (
            <JobReferenceChip href={href ? undefined : jobHref}>
              {jobNumber}
            </JobReferenceChip>
          ) : null}
          {actor ? <span>{actor}</span> : null}
        </div>
      </div>
      {href ? <ChevronRight size={16} aria-hidden="true" className="text-slate-300 dark:text-slate-600 shrink-0" /> : null}
    </>
  );

  if (href) {
    return (
      <Link className="flex items-start gap-3 py-3 first:pt-0 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors -mx-2 px-2 rounded-lg" href={href}>
        {content}
      </Link>
    );
  }

  return <article className="flex items-start gap-3 py-3 first:pt-0">{content}</article>;
}
