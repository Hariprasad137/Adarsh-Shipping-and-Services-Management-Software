import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPayrollSchedule, getUpcomingPayrolls } from "@/modules/payroll/schedule-actions";
import { PayScheduleClient } from "@/modules/payroll/components/pay-schedule-client";
import { formatPayrollDate } from "@/modules/payroll/service";

function Panel({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 ${className}`}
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
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

const DEFAULT_WORKING_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT"];

// Phase 9: reference settings_pay-schedules
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00102).
export default async function PayrollPayScheduleSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { schedule, locked } = await getPayrollSchedule(session.user.orgId);
  const payDayOfMonth = schedule?.payDayOfMonth ?? 1;
  const workingDays = schedule?.workingDays?.length ? schedule.workingDays : DEFAULT_WORKING_DAYS;
  const firstPayPeriod = schedule?.firstPayPeriod?.toISOString() ?? new Date().toISOString();
  const upcoming = await getUpcomingPayrolls(payDayOfMonth);

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/settings"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Settings
      </Link>

      <Panel>
        <SectionHeading
          index="01"
          title="Pay Schedule"
          description="This organisation's payroll runs on this schedule."
        />
        {locked ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3 text-sm text-slate-700 dark:text-slate-300">
            Note: Pay Schedule cannot be edited once you process the first pay run.
          </div>
        ) : null}
        <PayScheduleClient
          locked={locked}
          workingDays={workingDays}
          payDayOfMonth={payDayOfMonth}
          firstPayPeriod={firstPayPeriod}
        />
      </Panel>

      <Panel>
        <SectionHeading index="02" title="Upcoming Payrolls" />
        <ul className="space-y-2">
          {upcoming.map((item) => (
            <li
              key={item.periodLabel}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4"
            >
              <div className="font-semibold text-slate-900 dark:text-slate-100">{item.periodLabel}</div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Pay Date: {formatPayrollDate(item.payDate.toISOString())} · Deadline to run payroll: {formatPayrollDate(item.payDate.toISOString())}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
