import Link from "next/link";
import { getSession } from "@/lib/auth";
import { can, loadCaps } from "@/lib/rbac";
import { getVisibleSectionById } from "@/lib/navigation";
import { getOrg, getRoles } from "@/modules/core/organisation/service";
import { getAppraisalSettings } from "@/modules/ams/settings";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Network,
  ShieldCheck,
  ShieldEllipsis,
  Trash2,
} from "lucide-react";
import { AdminChaTestingAction } from "./admin-cha-testing-action";
import { db } from "@/lib/db";
import { AdminPermissionState } from "@/modules/admin/components/admin-workspace";
import {
  DashboardInsightCard,
  DashboardInsightGrid,
  DashboardMiniBarChart,
  DashboardSegmentList,
} from "@/components/data-display/dashboard-insights";

function Panel({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 ${className ?? ""}`}
      {...props}
    />
  );
}

function SectionHeading({
  index,
  title,
  description,
}: {
  index?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header className="flex items-start gap-3">
      {index ? (
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-(--frappe-primary-soft) text-xs font-bold text-(--frappe-primary-strong)">
          {index}
        </span>
      ) : null}
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
    </header>
  );
}

const metricToneClass: Record<string, string> = {
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  accent: "bg-(--frappe-primary-soft) text-(--frappe-primary)",
  info: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
};

function Metric({
  icon: Icon,
  label,
  value,
  detail,
  tone = "neutral",
}: {
  icon: React.ComponentType<{ "aria-hidden"?: boolean; size?: number }>;
  label: string;
  value: React.ReactNode;
  detail?: string;
  tone?: keyof typeof metricToneClass;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${metricToneClass[tone]}`}>
          <Icon aria-hidden size={15} />
        </span>
      </div>
      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</div>
      {detail ? <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</div> : null}
    </div>
  );
}

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await can(session.user.id, "admin.org.manage"))) {
    return (
      <AdminPermissionState description="You do not have permission to manage organisation administration." />
    );
  }

  const [caps, org, roles, settings, canApproveDeleteChaJobs, currentUser] =
    await Promise.all([
      loadCaps(session.user.id),
      getOrg(session.user.orgId!),
      getRoles(session.user.orgId!),
      getAppraisalSettings(session.user.orgId!),
      can(session.user.id, "cha.job.delete.approve"),
      db.user.findUnique({
        where: { id: session.user.id },
        select: {
          isPlatformAdmin: true,
          roles: { select: { role: { select: { name: true } } } },
        },
      }),
    ]);

  const section = getVisibleSectionById(caps, "admin");
  const isAdminActor =
    currentUser?.isPlatformAdmin === true ||
    currentUser?.roles.some((entry) =>
      ["Admin", "Management", "Director"].includes(entry.role.name),
    ) === true;
  const canDeleteAllJobsForTesting =
    process.env.NODE_ENV !== "production" &&
    canApproveDeleteChaJobs &&
    isAdminActor;
  const adminRoutes = section?.items.filter((item) => item.href !== "/admin") ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
          <ShieldEllipsis aria-hidden size={22} />
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
            Organisation control
          </span>
          <h1 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            Admin
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organisation structure, roles, and administration workspaces.
          </p>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Admin summary">
        <Metric
          icon={Building2}
          label="Branches"
          value={org?.branches.length ?? 0}
          detail="Organisation locations"
          tone="info"
        />
        <Metric
          icon={Network}
          label="Departments"
          value={org?.departments.length ?? 0}
          detail="Operating teams"
          tone="accent"
        />
        <Metric
          icon={ShieldCheck}
          label="Roles"
          value={roles.length}
          detail="Access profiles"
          tone="success"
        />
        <Metric
          icon={CalendarClock}
          label="Reviewer deadline"
          value={`${settings.availabilityDeadlineDays} day${settings.availabilityDeadlineDays === 1 ? "" : "s"}`}
          detail="Availability response window"
          tone="warning"
        />
      </section>

      <SectionHeading
        index="01"
        title="Administration dashboard"
        description="The admin home route now highlights organisation control load before listing the destination workspaces."
      />

      <DashboardInsightGrid>
        <DashboardInsightCard
          eyebrow="Governance footprint"
          title="Organisation coverage"
          detail="A quick view of how much organisational structure and policy surface the admin module is controlling."
          chart={(
            <DashboardMiniBarChart
              items={[
                { label: "Branches", value: org?.branches.length ?? 0, tone: "info" },
                { label: "Departments", value: org?.departments.length ?? 0, tone: "accent" },
                { label: "Roles", value: roles.length, tone: "success" },
                { label: "Admin routes", value: adminRoutes.length, tone: "warning" },
              ]}
            />
          )}
        />
        <DashboardInsightCard
          eyebrow="Policy signals"
          title="Current control posture"
          detail="The admin home page should explain what is governed here, not only show a collection of links."
          chart={(
            <DashboardSegmentList
              items={[
                { label: "Role controls", value: roles.length, tone: "info" },
                { label: "People structure", value: (org?.branches.length ?? 0) + (org?.departments.length ?? 0), tone: "accent" },
                { label: "Reviewer SLA days", value: settings.availabilityDeadlineDays, tone: "warning" },
              ]}
            />
          )}
          footer={<span>Reviewer availability is currently expected within {settings.availabilityDeadlineDays} day{settings.availabilityDeadlineDays === 1 ? "" : "s"}.</span>}
        />
      </DashboardInsightGrid>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {adminRoutes.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors hover:border-(--frappe-primary)/40 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary-strong)">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span>
                <strong className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{item.label}</strong>
                <small className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                  {item.href === "/admin/roles"
                    ? "Manage roles and explicit permissions."
                    : item.href === "/admin/settings"
                      ? "Control appraisal configuration."
                      : item.href === "/admin/work-pet"
                        ? "Govern Mona rollout, model policy, analytics, and feedback."
                      : item.href === "/admin/notifications"
                        ? "Inspect notification delivery and retries."
                        : "Open this controlled administration tool."}
                </small>
              </span>
              <ArrowRight className="ml-auto size-4 shrink-0 text-slate-400" aria-hidden="true" />
            </Link>
          );
        })}
      </div>

      {canDeleteAllJobsForTesting ? (
        <Panel>
          <SectionHeading
            title={
              <span className="flex items-center gap-2">
                Development only
                <Trash2 className="size-4 text-red-500" aria-hidden="true" />
              </span>
            }
            description="Permanently delete all CHA jobs in this organisation for controlled local testing."
          />
          <div>
            <AdminChaTestingAction />
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
