"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  AlertTriangle,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  ClipboardCheck,
  Clock3,
  FileText,
  Fingerprint,
  FolderKanban,
  Gauge,
  HandCoins,
  HelpCircle,
  IdCard,
  LoaderCircle,
  MapPinned,
  Network,
  Plane,
  ReceiptIndianRupee,
  Settings2,
  ShieldCheck,
  UserRoundPlus,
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
import { cn } from "@/lib/utils";
import {
  WorkspaceAction,
  WorkspaceBadge,
  WorkspaceEmptyTableRow,
  WorkspaceField,
  WorkspaceInput,
  WorkspacePage,
  WorkspaceSelect,
  WorkspaceState,
  WorkspaceTextarea,
} from "@/components/layout/workspace";

type PeopleRouteMeta = {
  eyebrow: string;
  title: string;
  description: string;
  icon?: LucideIcon;
};

const exactRouteMeta: Record<string, PeopleRouteMeta> = {
  "/hrms": {
    eyebrow: "People operations",
    title: "HRMS",
    description: "Employees, hiring, payroll, and people services.",
  },
  "/hrms/approvals": {
    eyebrow: "Workflow",
    title: "Approvals",
    description: "Review employee and people-service requests.",
    icon: ClipboardCheck,
  },
  "/hrms/employees": {
    eyebrow: "People directory",
    title: "Employees",
    description: "Find employee records and reporting lines.",
    icon: IdCard,
  },
  "/hrms/employees/new": {
    eyebrow: "People directory",
    title: "Onboard employee",
    description: "Create a new employee record.",
    icon: UserRoundPlus,
  },
  "/hrms/files": {
    eyebrow: "Documents",
    title: "HR document drive",
    description: "Access employee and company files.",
    icon: FolderKanban,
  },
  "/hrms/helpdesk": {
    eyebrow: "People services",
    title: "HR and IT service desk",
    description: "Track HR and IT support requests.",
    icon: HelpCircle,
  },
  "/hrms/incentives": {
    eyebrow: "Compensation operations",
    title: "Incentive approvals",
    description: "Review incentive claims and payout status.",
    icon: BadgeCheck,
  },
  "/hrms/letters": {
    eyebrow: "Documents",
    title: "Employee letters",
    description: "Create and issue employee letters.",
    icon: FileText,
  },
  "/hrms/onboarding": {
    eyebrow: "Employee lifecycle",
    title: "Onboarding",
    description: "Track new-joiner onboarding tasks.",
    icon: UserRoundPlus,
  },
  "/hrms/on-duty-admin": {
    eyebrow: "Attendance workflow",
    title: "On-duty control room",
    description: "Manage field-duty requests, live trips, and claims.",
    icon: MapPinned,
  },
  "/hrms/org-structure": {
    eyebrow: "Organisation",
    title: "Organisation structure",
    description: "Manage branches, departments, and hierarchy.",
    icon: Network,
  },
  "/hrms/ownership": {
    eyebrow: "Organisation",
    title: "Ownership and reporting",
    description: "Manage owners, managers, and reporting lines.",
    icon: Building2,
  },
  "/hrms/payroll": {
    eyebrow: "Compensation",
    title: "Payroll operations",
    description: "Review payroll inputs and runs.",
    icon: ReceiptIndianRupee,
  },
  "/hrms/reimbursement": {
    eyebrow: "Employee finance",
    title: "Reimbursements",
    description: "Review employee expense claims.",
    icon: HandCoins,
  },
  "/hrms/salary-revisions": {
    eyebrow: "Compensation",
    title: "Salary revisions",
    description: "Track compensation changes.",
    icon: ReceiptIndianRupee,
  },
  "/hrms/salary-structure": {
    eyebrow: "Compensation",
    title: "Salary structure",
    description: "Manage earnings, deductions, and statutory values.",
    icon: ReceiptIndianRupee,
  },
  "/hrms/settings": {
    eyebrow: "Configuration",
    title: "HRMS settings",
    description: "Manage HRMS settings and availability.",
    icon: Settings2,
  },
  "/hrms/tasks": {
    eyebrow: "People services",
    title: "Task checklists",
    description: "Track recurring and employee HR tasks.",
    icon: ClipboardCheck,
  },
  "/hrms/tracking": {
    eyebrow: "Workforce location",
    title: "GPS tracking",
    description: "Review workforce location activity.",
    icon: MapPinned,
  },
  "/hrms/travel": {
    eyebrow: "Employee services",
    title: "Travel and expenses",
    description: "Manage travel requests and expenses.",
    icon: Plane,
  },
  "/hrms/users": {
    eyebrow: "Access control",
    title: "Employee user control",
    description: "Manage employee sign-in access.",
    icon: ShieldCheck,
  },
  "/hrms/work-reports": {
    eyebrow: "Workforce reporting",
    title: "Work reports",
    description: "Review daily work submissions.",
    icon: FileText,
  },
  "/hrms/recruit": {
    eyebrow: "Talent acquisition",
    title: "Recruitment",
    description: "Manage hiring and internal career flows.",
    icon: BriefcaseBusiness,
  },
  "/hrms/recruit/audit": {
    eyebrow: "Talent acquisition",
    title: "Recruitment audit",
    description: "Review recruitment activity and audits.",
    icon: ShieldCheck,
  },
  "/hrms/recruit/employer": {
    eyebrow: "Employer workspace",
    title: "Hiring dashboard",
    description: "Track jobs, applications, and progress.",
    icon: Gauge,
  },
  "/hrms/recruit/employer/applications": {
    eyebrow: "Employer workspace",
    title: "Applications",
    description: "Review applications and decisions.",
    icon: ClipboardCheck,
  },
  "/hrms/recruit/employer/candidates": {
    eyebrow: "Employer workspace",
    title: "Candidates",
    description: "Maintain the candidate pipeline and private hiring records.",
    icon: Users,
  },
  "/hrms/recruit/employer/candidates/new": {
    eyebrow: "Employer workspace",
    title: "Add candidate",
    description: "Create a candidate record for a controlled hiring workflow.",
    icon: UserRoundPlus,
  },
  "/hrms/recruit/employer/jobs": {
    eyebrow: "Employer workspace",
    title: "Job openings",
    description: "Manage openings and hiring owners.",
    icon: BriefcaseBusiness,
  },
  "/hrms/recruit/employer/jobs/new": {
    eyebrow: "Employer workspace",
    title: "Create job opening",
    description: "Create a new job opening.",
    icon: BriefcaseBusiness,
  },
  "/hrms/recruit/career": {
    eyebrow: "Private career workspace",
    title: "Career dashboard",
    description: "Explore internal roles and applications.",
    icon: BriefcaseBusiness,
  },
  "/hrms/recruit/career/applications": {
    eyebrow: "Private career workspace",
    title: "My applications",
    description: "Track your application progress.",
    icon: ClipboardCheck,
  },
  "/hrms/recruit/career/assistant": {
    eyebrow: "Private career workspace",
    title: "Career assistant",
    description: "Prepare for internal opportunities.",
    icon: BadgeCheck,
  },
  "/hrms/recruit/career/jobs": {
    eyebrow: "Private career workspace",
    title: "Available jobs",
    description: "Browse internal openings.",
    icon: BriefcaseBusiness,
  },
  "/hrms/recruit/career/profile": {
    eyebrow: "Private career workspace",
    title: "Career profile",
    description: "Manage skills and career preferences.",
    icon: IdCard,
  },
  "/hrms/recruit/career/resumes": {
    eyebrow: "Private career workspace",
    title: "Resumes",
    description: "Manage resume versions.",
    icon: FileText,
  },
  "/hrms/recruit/settings": {
    eyebrow: "Talent acquisition",
    title: "Recruitment settings",
    description: "Manage hiring and privacy settings.",
    icon: Settings2,
  },
  "/attendance": {
    eyebrow: "Workforce time",
    title: "Attendance",
    description: "Time, leave, overtime, and shifts.",
    icon: CalendarClock,
  },
  "/attendance/biometric-sync": {
    eyebrow: "Attendance integration",
    title: "Biometric sync",
    description: "Sync device records and resolve imports.",
    icon: Fingerprint,
  },
  "/attendance/leaves": {
    eyebrow: "Leave workflow",
    title: "Leave management",
    description: "Review leave balances and requests.",
    icon: CalendarClock,
  },
  "/attendance/ot": {
    eyebrow: "Attendance operations",
    title: "Overtime and shifts",
    description: "Manage overtime, calendars, and shifts.",
    icon: Clock3,
  },
  "/attendance/punch": {
    eyebrow: "Attendance operations",
    title: "Punch clock",
    description: "Record attendance punches.",
    icon: Clock3,
  },
  "/attendance/reports": {
    eyebrow: "Attendance reporting",
    title: "Monthly attendance report",
    description: "Review monthly attendance totals.",
    icon: FileText,
  },
  "/attendance/settings": {
    eyebrow: "Attendance configuration",
    title: "Attendance settings",
    description: "Manage attendance settings and policies.",
    icon: Settings2,
  },
  "/attendance/timesheets": {
    eyebrow: "Workforce time",
    title: "Timesheets",
    description: "Submit and review timesheets.",
    icon: CalendarClock,
  },
};

function normalizePathname(pathname: string | null) {
  if (!pathname) return "/";
  const normalized = pathname.replace(/\/+$/, "");
  return normalized || "/";
}

export function getPeopleRouteMeta(pathname: string | null): PeopleRouteMeta {
  const path = normalizePathname(pathname);
  const exact = exactRouteMeta[path];
  if (exact) return exact;

  if (/^\/hrms\/employees\/[^/]+$/.test(path)) {
    return {
      eyebrow: "People directory",
      title: "Employee profile",
      description: "Review employment and reporting details.",
      icon: IdCard,
    };
  }

  if (/^\/hrms\/letters\/view\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Controlled document",
      title: "Employee letter",
      description: "Review the issued document and its audit details.",
      icon: FileText,
    };
  }

  return path.startsWith("/attendance")
    ? exactRouteMeta["/attendance"]
    : exactRouteMeta["/hrms"];
}

export function PeopleWorkspaceFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const meta = getPeopleRouteMeta(pathname);
  const Icon = meta.icon;
  const normalizedPath = normalizePathname(pathname);
  const hideFrameHeader =
    normalizedPath === "/hrms/letters" ||
    normalizedPath === "/hrms" ||
    normalizedPath === "/hrms/employees";
  const workspaceRoute =
    normalizedPath === "/hrms/work-reports" ? "work-reports" : undefined;

  return (
    <WorkspacePage
      className="w-full max-w-400 mx-auto"
      data-people-route={workspaceRoute}
      data-people-workspace="true"
    >
      {hideFrameHeader ? null : (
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
      )}
      <div className="grid min-w-0 gap-6">{children}</div>
    </WorkspacePage>
  );
}

export function PeopleSummaryGrid({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
        className,
      )}
      {...props}
    />
  );
}

export type SemanticHue =
  | "primary"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "violet"
  | "orange"
  | "teal";

const HUE_TONE: Record<SemanticHue, { icon: string; value: string }> = {
  primary: {
    icon: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    value: "text-slate-900 dark:text-slate-100",
  },
  info: {
    icon: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    value: "text-slate-900 dark:text-slate-100",
  },
  success: {
    icon: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    value: "text-slate-900 dark:text-slate-100",
  },
  warning: {
    icon: "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400",
    value: "text-slate-900 dark:text-slate-100",
  },
  danger: {
    icon: "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400",
    value: "text-slate-900 dark:text-slate-100",
  },
  violet: {
    icon: "bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400",
    value: "text-slate-900 dark:text-slate-100",
  },
  orange: {
    icon: "bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400",
    value: "text-slate-900 dark:text-slate-100",
  },
  teal: {
    icon: "bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400",
    value: "text-slate-900 dark:text-slate-100",
  },
};

export function PeopleSummary({
  detail,
  hue,
  icon,
  label,
  value,
}: {
  detail?: ReactNode;
  /** Optional semantic colour. When set, overrides the KPI-strip rotation. */
  hue?: SemanticHue;
  icon?: ReactNode;
  label: ReactNode;
  value: ReactNode;
}) {
  const tone = HUE_TONE[hue ?? "primary"];
  return (
    <article
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs grid min-h-36 content-between gap-3"
      data-hue={hue}
    >
      <div className="flex items-center justify-between gap-3">
        {icon ? (
          <span
            className={cn(
              "w-8 h-8 rounded-lg grid place-items-center shrink-0 [&_svg]:size-4",
              tone.icon,
            )}
          >
            {icon}
          </span>
        ) : null}
        <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase truncate">
          {label}
        </p>
      </div>
      <strong
        className={cn(
          "block text-2xl lg:text-3xl font-extrabold font-mono tracking-tight not-italic",
          tone.value,
        )}
      >
        {value}
      </strong>
      {detail ? (
        <small className="text-xs text-slate-500 dark:text-slate-400">
          {detail}
        </small>
      ) : null}
    </article>
  );
}

export function PeopleSection({
  className,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden min-w-0 p-5 space-y-5",
        className,
      )}
      {...props}
    />
  );
}

export function PeopleSectionHeader({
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
    <header className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 -mx-5 -mt-5 px-5 pt-5 border-b border-slate-100 dark:border-slate-800">
      <div className="min-w-0">
        {eyebrow ? (
          <span className="block text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
            {eyebrow}
          </span>
        ) : null}
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
          {title}
        </h2>
        {description ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      ) : null}
    </header>
  );
}

export function PeopleActionLink({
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
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl transition-all active:scale-[0.99]",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function PeopleRecordLink({
  children,
  href,
}: {
  children: ReactNode;
  href: string;
}) {
  return (
    <Link
      className="hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors"
      href={href}
    >
      {children}
    </Link>
  );
}

export function PeopleLinkGrid({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3",
        className,
      )}
      {...props}
    />
  );
}

export function PeopleLinkCard({
  description,
  href,
  icon,
  title,
}: {
  description: ReactNode;
  href: string;
  icon?: ReactNode;
  title: ReactNode;
}) {
  return (
    <Link
      className="group flex items-center gap-3 min-h-26 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/60 dark:hover:bg-indigo-500/10 transition-colors"
      href={href}
    >
      <span className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 grid place-items-center shrink-0 [&_svg]:size-4">
        {icon ?? <ArrowRight aria-hidden="true" />}
      </span>
      <span className="min-w-0">
        <strong className="block text-sm font-bold text-slate-900 dark:text-slate-100">
          {title}
        </strong>
        <small className="block mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </small>
      </span>
      <ArrowRight
        className="ml-auto size-4 text-slate-400 dark:text-slate-500 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
        aria-hidden="true"
      />
    </Link>
  );
}

export function PeopleTable({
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
        "-mx-5 -mb-5 mt-2 overflow-hidden rounded-b-2xl border-t border-slate-100 dark:border-slate-800",
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table
          className={cn(
            "w-full text-sm text-slate-700 dark:text-slate-300",
            tableClassName,
          )}
          {...props}
        >
          {children}
        </table>
      </div>
    </div>
  );
}

export function PeopleTableHeader(
  props: HTMLAttributes<HTMLTableSectionElement>,
) {
  return <thead className="bg-slate-50 dark:bg-slate-800/60" {...props} />;
}

export function PeopleTableBody(
  props: HTMLAttributes<HTMLTableSectionElement>,
) {
  return <tbody {...props} />;
}

export function PeopleTableRow({
  className,
  ...props
}: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        "border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors",
        className,
      )}
      {...props}
    />
  );
}

export function PeopleTableHead({
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400",
        className,
      )}
      {...props}
    />
  );
}

export function PeopleTableCell({
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("px-5 py-3 align-middle", className)} {...props} />
  );
}

export function PeopleTableEmpty({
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

export function PeoplePerson({
  name,
  secondary,
}: {
  name: string;
  secondary?: ReactNode;
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold grid place-items-center shrink-0"
      >
        {initials}
      </span>
      <span className="min-w-0">
        <strong className="block text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
          {name}
        </strong>
        {secondary ? (
          <small className="block text-xs text-slate-500 dark:text-slate-400 truncate">
            {secondary}
          </small>
        ) : null}
      </span>
    </span>
  );
}

export function PeopleTableToolbar({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-3 -mx-5 -mt-5 px-5 py-4 mb-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40",
        className,
      )}
      {...props}
    />
  );
}

export function PeopleLoadingState({
  description = "Loading the latest people-operation data.",
}: {
  description?: string;
}) {
  return (
    <WorkspaceState
      variant="loading"
      eyebrow="People operations"
      title="Loading workspace"
      description={description}
      icon={<LoaderCircle className="animate-spin" aria-hidden="true" />}
    />
  );
}

export function PeopleErrorState({
  description,
  onRetry,
}: {
  description: string;
  onRetry?: () => void;
}) {
  return (
    <WorkspaceState
      variant="danger"
      eyebrow="People operations"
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

export function PeopleNotice({
  action,
  description,
  eyebrow,
  icon,
  title,
}: {
  action?: ReactNode;
  description: ReactNode;
  eyebrow: string;
  icon: ReactNode;
  title: ReactNode;
}) {
  return (
    <WorkspaceState
      action={action}
      description={description}
      eyebrow={eyebrow}
      icon={icon}
      title={title}
      variant="empty"
    />
  );
}

export {
  WorkspaceAction as PeopleAction,
  WorkspaceBadge as PeopleStatus,
  WorkspaceField as PeopleField,
  WorkspaceInput as PeopleInput,
  WorkspaceSelect as PeopleSelect,
  WorkspaceTextarea as PeopleTextarea,
};
