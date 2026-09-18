import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock, BriefcaseBusiness, ReceiptIndianRupee } from "lucide-react";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { PayrollModuleNav } from "@/modules/payroll/components/payroll-module-nav";
import { PayrollSectionTabs } from "@/modules/payroll/components/payroll-section-tabs";

export default async function PayrollLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  await requirePermission(session.user.id, "hrms.salary.read");

  return (
    <div className="space-y-6">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
            <ReceiptIndianRupee size={22} aria-hidden="true" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
              Standalone payroll module
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
              Payroll
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
              Run payroll with HRMS and Accounting inputs.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            href="/hrms/employees"
          >
            HRMS employees
          </Link>
          <Link
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            href="/attendance/ot"
          >
            <CalendarClock className="size-4" aria-hidden="true" />
            Attendance and OT
          </Link>
          <Link
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            href="/accounting/journal-entries"
          >
            <BriefcaseBusiness className="size-4" aria-hidden="true" />
            Accounting handoff
          </Link>
        </div>
      </section>
      <PayrollModuleNav />
      <PayrollSectionTabs />
      {children}
    </div>
  );
}
