import Link from "next/link";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/rbac";
import { isRecruitEnabled } from "@/lib/recruit-flag";
import { getJobSeekerDashboardCounts } from "@/modules/recruit/jobseeker-service";
import { notFound } from "next/navigation";
import {
  Search,
  Task,
  UserAvatar,
  Notification,
  ArrowRight,
} from "@carbon/icons-react";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function CareerDashboardPage() {
  if (!isRecruitEnabled()) notFound();
  const session = await getSession();
  if (!session) redirect("/login");
  await requirePermission(session.user.id, "recruit.jobseeker.use");

  const counts = await getJobSeekerDashboardCounts(session.user.id);

  const totalApps = Object.values(counts.applicationsByStatus).reduce(
    (a, b) => a + b,
    0,
  );

  const stats = [
    {
      label: "New Matching Jobs",
      value: counts.newMatchingJobs,
      icon: Search,
      href: "/hrms/recruit/career/jobs",
      iconBg: "bg-sky-50 dark:bg-sky-950/30",
      iconColor: "text-sky-600 dark:text-sky-400",
    },
    {
      label: "Applications Sent",
      value: totalApps,
      icon: Task,
      href: "/hrms/recruit/career/applications",
      iconBg: "bg-(--frappe-primary-soft)",
      iconColor: "text-(--frappe-primary)",
    },
    {
      label: "Saved Jobs",
      value: counts.savedJobs,
      icon: Notification,
      href: "/hrms/recruit/career/jobs",
      iconBg: "bg-amber-50 dark:bg-amber-950/30",
      iconColor: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Tailored Resumes (7d)",
      value: counts.recentTailoredResumes,
      icon: UserAvatar,
      href: "/hrms/recruit/career/resumes",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/30",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
  ];

  const sections = [
    {
      label: "Job Search",
      href: "/hrms/recruit/career/jobs",
      desc: "Browse matched and discovered job listings.",
    },
    {
      label: "My Applications",
      href: "/hrms/recruit/career/applications",
      desc: "Track all jobs you have applied for.",
    },
    {
      label: "My Resumes",
      href: "/hrms/recruit/career/resumes",
      desc: "Manage base and tailored resume versions.",
    },
    {
      label: "Career Profile",
      href: "/hrms/recruit/career/profile",
      desc: "Update preferences, skills, and job search settings.",
    },
    {
      label: "Career Assistant",
      href: "/hrms/recruit/career/assistant",
      desc: "AI-powered career advice, completely private.",
    },
    {
      label: "Interview Prep",
      href: "/hrms/recruit/career/interview-prep",
      desc: "Practice answers and prepare for upcoming interviews.",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Career Workspace
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Your private career hub — completely isolated from your employer view.
        </p>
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

      <div className="flex items-start gap-3 rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) p-4">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-(--frappe-primary) text-[10px] font-bold text-white">
          ⚑
        </span>
        <p className="text-sm text-(--frappe-primary-strong)">
          Everything in this workspace is{" "}
          <span className="font-bold">completely private</span>
          . Your employer cannot see your job searches, saved jobs,
          applications, resumes, or career conversations.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className={`group flex flex-col gap-2 p-4 transition hover:border-(--frappe-primary) hover:shadow-xs ${cardClass}`}
          >
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{s.label}</p>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{s.desc}</p>
            <ArrowRight
              size={14}
              className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-(--frappe-primary)"
            />
          </Link>
        ))}
      </section>
    </div>
  );
}
