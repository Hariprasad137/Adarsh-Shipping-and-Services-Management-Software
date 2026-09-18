import Link from "next/link";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/rbac";
import { isRecruitEnabled } from "@/lib/recruit-flag";
import { getEmployerDashboardCounts } from "@/modules/recruit/employer-service";
import { notFound } from "next/navigation";
import {
  Analytics,
  UserMultiple,
  Task,
  Calendar,
  ArrowRight,
} from "@carbon/icons-react";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function EmployerDashboardPage() {
  if (!isRecruitEnabled()) notFound();
  const session = await getSession();
  if (!session) redirect("/login");
  await requirePermission(session.user.id, "recruit.view");

  const counts = await getEmployerDashboardCounts(session.user.orgId!);

  const totalApplications = Object.values(counts.applicationsByStage).reduce(
    (a, b) => a + b,
    0,
  );

  const stats = [
    {
      label: "Active Openings",
      value: counts.activeOpenings,
      icon: Analytics,
      href: "/hrms/recruit/employer/jobs",
      iconBg: "bg-(--frappe-primary-soft)",
      iconColor: "text-(--frappe-primary)",
    },
    {
      label: "New Candidates (7d)",
      value: counts.newCandidates,
      icon: UserMultiple,
      href: "/hrms/recruit/employer/candidates",
      iconBg: "bg-amber-50 dark:bg-amber-950/30",
      iconColor: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Applications",
      value: totalApplications,
      icon: Task,
      href: "/hrms/recruit/employer/applications",
      iconBg: "bg-(--frappe-primary-soft)",
      iconColor: "text-(--frappe-primary)",
    },
    {
      label: "Offers Pending Approval",
      value: counts.offersAwaitingApproval,
      icon: Calendar,
      href: "/hrms/recruit/employer/applications",
      iconBg: "bg-amber-50 dark:bg-amber-950/30",
      iconColor: "text-amber-600 dark:text-amber-400",
    },
  ];

  const quickLinks = [
    { label: "Post a Job", href: "/hrms/recruit/employer/jobs/new" },
    { label: "Add Candidate", href: "/hrms/recruit/employer/candidates/new" },
    { label: "Pipeline View", href: "/hrms/recruit/employer/applications" },
    { label: "Open Jobs", href: "/hrms/recruit/employer/jobs" },
    { label: "Candidate Pool", href: "/hrms/recruit/employer/candidates" },
    { label: "Recruit Home", href: "/hrms/recruit" },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Employer Workspace
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Hiring pipeline overview</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className={`group flex flex-col gap-3 p-5 transition hover:-translate-y-0.5 hover:shadow-md ${cardClass}`}
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.iconBg}`}
              >
                <Icon size={20} className={stat.iconColor} />
              </div>
              <div>
                <p className="font-mono text-3xl font-light text-slate-800 dark:text-slate-100">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{stat.label}</p>
              </div>
            </Link>
          );
        })}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">Quick Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`group flex items-center justify-between px-4 py-3 text-sm text-slate-700 dark:text-slate-200 transition hover:border-(--frappe-primary) hover:shadow-xs ${cardClass}`}
            >
              <span>{link.label}</span>
              <ArrowRight
                size={16}
                className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-(--frappe-primary)"
              />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
