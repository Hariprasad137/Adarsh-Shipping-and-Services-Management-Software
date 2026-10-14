"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FileClock,
  FileText,
  Gauge,
  GraduationCap,
  Layers3,
  LoaderCircle,
  PackageSearch,
  Sparkles,
  Target,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type {
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";
import * as React from "react";
import { cn } from "@/lib/utils";
import {
  WorkspaceAction,
  type WorkspaceActionProps,
  WorkspaceBadge,
  WorkspaceEmptyTableRow,
  WorkspaceField,
  WorkspacePage,
  WorkspaceProgress,
  WorkspaceSelect,
  WorkspaceState,
  WorkspaceTextarea,
} from "@/components/layout/workspace";

type PerformanceRouteMeta = {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

const exactRouteMeta: Record<string, PerformanceRouteMeta> = {
  "/ams": {
    eyebrow: "Performance operations",
    title: "Appraisals",
    description: "Track cycles, reviews, and outcomes.",
    icon: Gauge,
  },
  "/ams/appraisals": {
    eyebrow: "Appraisal operations",
    title: "Appraisals",
    description: "Assign and track employee appraisals.",
    icon: ClipboardCheck,
  },
  "/ams/assets": {
    eyebrow: "Asset operations",
    title: "Asset register",
    description: "Track assets, assignments, and depreciation.",
    icon: PackageSearch,
  },
  "/ams/criteria": {
    eyebrow: "Appraisal configuration",
    title: "Evaluation criteria",
    description: "Manage forms, scoring, and reviewers.",
    icon: FileText,
  },
  "/ams/cycles": {
    eyebrow: "Appraisal configuration",
    title: "Appraisal cycles",
    description: "Manage appraisal periods.",
    icon: CalendarClock,
  },
  "/ams/extensions": {
    eyebrow: "Appraisal operations",
    title: "Deadline extensions",
    description: "Review appraisal deadline extensions.",
    icon: FileClock,
  },
  "/ams/history": {
    eyebrow: "Performance reporting",
    title: "Appraisal history",
    description: "Review completed cycles and results.",
    icon: Archive,
  },
  "/ams/kpi": {
    eyebrow: "KPI performance",
    title: "KPI dashboard",
    description: "System-generated KPI performance across every department.",
    icon: BarChart3,
  },
  "/ams/kpi/definitions": {
    eyebrow: "KPI performance",
    title: "KPI definitions",
    description: "Dynamic KPI catalogue — wire any activity to points and a criterion.",
    icon: FileText,
  },
  "/ams/kpi/catalogue": {
    eyebrow: "KPI performance",
    title: "KPI catalogue",
    description: "The KPIs in force, grouped by who they apply to.",
    icon: BarChart3,
  },
  "/ams/kpi/periods": {
    eyebrow: "KPI performance",
    title: "Monthly periods",
    description: "Run scoring, lock months, and reopen with a reason.",
    icon: CalendarClock,
  },
  "/ams/kpi/scores": {
    eyebrow: "KPI performance",
    title: "Employee scores",
    description: "Monthly KPI results and breakdowns.",
    icon: Gauge,
  },
  "/ams/kpi/manual": {
    eyebrow: "KPI performance",
    title: "Manual evaluation & overrides",
    description: "The controlled human-input path.",
    icon: ClipboardCheck,
  },
  "/ams/kpi/policy": {
    eyebrow: "AMS policy centre",
    title: "KPI & Performance policy",
    description: "The active policy every employee is measured against.",
    icon: FileText,
  },
  "/ams/kpi/demo": {
    eyebrow: "KPI performance",
    title: "Demonstration controls",
    description: "Seed and score an isolated demo department.",
    icon: BarChart3,
  },
  "/ams/kpi/appraisal": {
    eyebrow: "KPI performance",
    title: "Appraisal fusion (60 / 40)",
    description: "System KPI performance + human evaluation → one appraisal score.",
    icon: Gauge,
  },
  "/ams/kpi/integrity": {
    eyebrow: "KPI performance",
    title: "Audit & integrity",
    description: "Anti-manipulation flags and the append-only KPI audit trail.",
    icon: Archive,
  },
  "/ams/kpi/eom": {
    eyebrow: "KPI performance",
    title: "Employee of the Month",
    description: "Objective candidates, HR approval, and publication to Announcements.",
    icon: Award,
  },
  "/ams/my-performance": {
    eyebrow: "Personal performance",
    title: "My performance",
    description: "Your monthly KPI score and annual pool.",
    icon: Gauge,
  },
  "/ams/my-appraisal": {
    eyebrow: "Personal performance",
    title: "My appraisal",
    description: "Track your appraisal and self-assessment.",
    icon: UserCheck,
  },
  "/ams/my-reviews": {
    eyebrow: "Reviewer workspace",
    title: "My reviews",
    description: "Complete assigned employee reviews.",
    icon: Users,
  },
  "/ams/pms": {
    eyebrow: "Continuous performance",
    title: "Goals and feedback",
    description: "Track goals, skills, and feedback.",
    icon: Target,
  },
  "/ams/slabs": {
    eyebrow: "Compensation configuration",
    title: "Increment slabs",
    description: "Manage score and increment bands.",
    icon: Layers3,
  },
  "/ams/settings": {
    eyebrow: "Performance configuration",
    title: "AMS settings",
    description: "Manage appraisal settings and controls.",
    icon: Sparkles,
  },
  "/lms": {
    eyebrow: "Learning operations",
    title: "Learning",
    description: "Track courses, enrolment, and progress.",
    icon: GraduationCap,
  },
  "/lms/courses": {
    eyebrow: "Learning catalogue",
    title: "Courses",
    description: "Browse and enrol in courses.",
    icon: BookOpen,
  },
  "/lms/my-learning": {
    eyebrow: "Personal learning",
    title: "My learning",
    description: "Continue your enrolled courses.",
    icon: GraduationCap,
  },
  "/lms/assignments": {
    eyebrow: "Learning operations",
    title: "Assignments",
    description: "Review assigned learning work.",
    icon: ClipboardCheck,
  },
  "/lms/reports": {
    eyebrow: "Learning reporting",
    title: "Learning reports",
    description: "Review enrolment and completion trends.",
    icon: BarChart3,
  },
  "/lms/settings": {
    eyebrow: "Learning configuration",
    title: "LMS settings",
    description: "Manage course and assignment settings.",
    icon: Sparkles,
  },
};

function normalizePathname(pathname: string | null) {
  if (!pathname) return "/";
  const normalized = pathname.replace(/\/+$/, "");
  return normalized || "/";
}

export function getPerformanceRouteMeta(
  pathname: string | null,
): PerformanceRouteMeta {
  const path = normalizePathname(pathname);
  const exact = exactRouteMeta[path];
  if (exact) return exact;

  if (/^\/ams\/appraisals\/assign\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Appraisal setup",
      title: "Assign appraisal",
      description: "Confirm the schedule and reviewers.",
      icon: UserCheck,
    };
  }

  if (/^\/ams\/appraisals\/[^/]+\/management-review$/.test(path)) {
    return {
      eyebrow: "Management review",
      title: "Management calibration",
      description: "Calibrate scores and record the decision.",
      icon: Award,
    };
  }

  if (/^\/ams\/appraisals\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Appraisal record",
      title: "Appraisal detail",
      description: "Review progress, evidence, and scores.",
      icon: ClipboardCheck,
    };
  }

  if (/^\/ams\/my-appraisal\/[^/]+\/self-assessment$/.test(path)) {
    return {
      eyebrow: "Personal performance",
      title: "Self-assessment",
      description: "Record evidence and ratings.",
      icon: Sparkles,
    };
  }

  if (/^\/ams\/my-reviews\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Reviewer workspace",
      title: "Employee review",
      description: "Review evidence and submit feedback.",
      icon: Users,
    };
  }

  if (/^\/ams\/assets\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Asset record",
      title: "Asset detail",
      description: "Review assignment and service details.",
      icon: PackageSearch,
    };
  }

  return path.startsWith("/lms")
    ? exactRouteMeta["/lms"]
    : exactRouteMeta["/ams"];
}

export function PerformanceWorkspaceFrame({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const meta = getPerformanceRouteMeta(pathname);
  const Icon = meta.icon;

  return (
    <WorkspacePage
      className="max-w-400 mx-auto"
      data-performance-workspace="true"
    >
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
            {Icon ? <Icon size={22} aria-hidden="true" /> : null}
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
              {meta.eyebrow}
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
              {meta.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
              {meta.description}
            </p>
          </div>
        </div>
      </section>
      <div className="grid gap-6 min-w-0 *:min-w-0">{children}</div>
    </WorkspacePage>
  );
}

export function PerformanceSummaryGrid({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}
      {...props}
    />
  );
}

const performanceSummaryToneClass: Record<string, string> = {
  accent: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  info: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
};

export function PerformanceSummary({
  detail,
  icon,
  label,
  tone = "accent",
  value,
}: {
  detail?: ReactNode;
  icon?: ReactNode;
  label: ReactNode;
  tone?: keyof typeof performanceSummaryToneClass;
  value: ReactNode;
}) {
  return (
    <article className="flex min-h-36 flex-col justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        {icon ? (
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4",
              performanceSummaryToneClass[tone],
            )}
          >
            {icon}
          </span>
        ) : null}
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </p>
      </div>
      <strong className="text-3xl font-light tracking-tight text-slate-900 dark:text-slate-100">
        {value}
      </strong>
      {detail ? (
        <small className="text-xs text-slate-500 dark:text-slate-400">{detail}</small>
      ) : null}
    </article>
  );
}

export function PerformanceSection({
  className,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5",
        className,
      )}
      {...props}
    />
  );
}

export function PerformanceSectionHeader({
  actions,
  description,
  eyebrow,
  title,
}: {
  actions?: ReactNode;
  description?: ReactNode;
  eyebrow?: string;
  title: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {eyebrow ? (
          <p className="text-xs font-bold uppercase tracking-wide text-(--frappe-primary-strong)">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}

export function PerformanceCard({
  className,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <article
      className={cn(
        "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-slate-900 dark:text-slate-100 shadow-sm",
        className,
      )}
      {...props}
    />
  );
}

export function PerformanceGrid({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-3", className)} {...props} />
  );
}

export function PerformanceToolbar({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-wrap items-end justify-between gap-3", className)}
      {...props}
    />
  );
}

export function PerformanceTabs({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-2",
        className,
      )}
      role="tablist"
      {...props}
    />
  );
}

export function PerformanceActionLink({
  children,
  className,
  href,
}: {
  children: ReactNode;
  className?: string;
  href: string;
}) {
  return (
    <Link
      className={cn(
        "inline-flex items-center justify-center gap-1.5 py-3 px-4 bg-white border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all active:scale-[0.99]",
        className,
      )}
      href={href}
    >
      {children}
    </Link>
  );
}

export function PerformanceRecordLink({
  children,
  href,
}: {
  children: ReactNode;
  href: string;
}) {
  return (
    <Link className="text-inherit no-underline hover:text-(--frappe-primary-strong)" href={href}>
      {children}
    </Link>
  );
}

export function PerformanceTable({
  children,
  className,
  tableClassName,
  ...props
}: TableHTMLAttributes<HTMLTableElement> & {
  tableClassName?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800",
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className={cn("w-full text-sm", tableClassName)} {...props}>
          {children}
        </table>
      </div>
    </div>
  );
}

export const PerformanceTableHeader = (
  props: HTMLAttributes<HTMLTableSectionElement>,
) => <thead {...props} />;

export const PerformanceTableBody = (
  props: HTMLAttributes<HTMLTableSectionElement>,
) => <tbody {...props} />;

export function PerformanceTableRow({
  className,
  ...props
}: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn("transition-colors hover:bg-(--frappe-primary-soft)/40", className)}
      {...props}
    />
  );
}

export function PerformanceTableHead({
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "border-b border-slate-200 dark:border-slate-800 px-4 py-3 text-left align-middle text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400",
        className,
      )}
      {...props}
    />
  );
}

export function PerformanceTableCell({
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        "border-b border-slate-200 dark:border-slate-800 px-4 py-3 text-left align-middle text-sm text-slate-700 dark:text-slate-300",
        className,
      )}
      {...props}
    />
  );
}

export function PerformanceTableEmpty({
  colSpan,
  message,
}: {
  colSpan: number;
  message: ReactNode;
}) {
  return (
    <WorkspaceEmptyTableRow colSpan={colSpan}>{message}</WorkspaceEmptyTableRow>
  );
}

export const PerformanceControlButton = WorkspaceAction;
export const PerformanceControlInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  const isChoice = type === "checkbox" || type === "radio";
  const isRange = type === "range";
  const isVisuallyManaged = type === "file" || type === "hidden";

  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        isChoice
          ? "size-4 rounded border-slate-300 dark:border-slate-700 accent-(--frappe-primary)"
          : isRange
            ? "w-full accent-(--frappe-primary)"
            : isVisuallyManaged
              ? ""
              : "w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-(--frappe-primary) focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft)",
        className,
      )}
      {...props}
    />
  );
});

PerformanceControlInput.displayName = "PerformanceControlInput";
export const PerformanceControlSelect = WorkspaceSelect;
export const PerformanceControlTextarea = WorkspaceTextarea;
export const PerformanceField = WorkspaceField;
export const PerformanceProgress = WorkspaceProgress;
export const PerformanceStatus = WorkspaceBadge;

export function PerformanceLoadingState({
  description = "Loading the latest performance and learning data.",
}: {
  description?: string;
}) {
  return (
    <WorkspaceState
      variant="loading"
      eyebrow="Performance operations"
      title="Loading workspace"
      description={description}
      icon={<LoaderCircle className="animate-spin" aria-hidden="true" />}
    />
  );
}

export function PerformanceErrorState({
  description,
  onRetry,
}: {
  description: string;
  onRetry?: () => void;
}) {
  return (
    <WorkspaceState
      variant="danger"
      eyebrow="Performance operations"
      title="This workspace could not be loaded"
      description={description}
      icon={<AlertTriangle aria-hidden="true" />}
      action={
        onRetry ? (
          <WorkspaceAction onClick={onRetry}>Try again</WorkspaceAction>
        ) : null
      }
    />
  );
}

export type { WorkspaceActionProps as PerformanceControlButtonProps };
