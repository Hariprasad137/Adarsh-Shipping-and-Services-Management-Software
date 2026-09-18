import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { UserRound } from "lucide-react";

// Phase 36: Employee Portal — self-scoped to session.user.id. No new
// authentication; uses the existing Monolith session. These routes never
// accept an employeeId param — every query below is hard-scoped to "me".
//
// Deliberately NOT nested under /payroll — that route's layout enforces
// hrms.salary.read (an HR/admin-only permission), which would block every
// regular employee from their own self-service portal. This is its own
// top-level segment specifically so it inherits no admin permission gate.
export default async function MyPayrollLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const tabs = [
    { href: "/my-payroll", label: "Home" },
    { href: "/my-payroll/salary-details", label: "Salary Details" },
    { href: "/my-payroll/investments", label: "Investments" },
    { href: "/my-payroll/payslips", label: "Payslips" },
  ];

  return (
    <div className="space-y-6">
      <section className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
          <UserRound size={22} aria-hidden="true" />
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
            Employee Portal
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            My Payroll
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
            Your payroll information, only for you.
          </p>
        </div>
      </section>
      <nav aria-label="My payroll sections" className="flex flex-wrap gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-2">
        {tabs.map((tab) => (
          <Link key={tab.href} href={tab.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100">
            {tab.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
