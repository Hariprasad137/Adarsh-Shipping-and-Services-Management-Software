"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function EmployeeTabNav({ employeeId }: { employeeId: string }) {
  const pathname = usePathname();
  const base = `/payroll/employees/${employeeId}`;
  const tabs = [
    { href: base, label: "Overview" },
    { href: `${base}/salary-details`, label: "Salary Details" },
    { href: `${base}/investments`, label: "Investments" },
    { href: `${base}/payslips-and-forms`, label: "Payslips & Forms" },
    { href: `${base}/loans`, label: "Loans" },
  ];

  return (
    <nav aria-label="Employee payroll tabs" className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-800 px-1">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "border-(--frappe-primary) text-(--frappe-primary-strong)"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
