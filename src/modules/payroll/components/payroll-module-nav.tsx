"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { PAYROLL_ROUTE_ITEMS } from "@/modules/payroll/constants";

export function PayrollModuleNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Payroll sections"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-2"
    >
      {PAYROLL_ROUTE_ITEMS.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/payroll" && pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-white dark:bg-slate-800 text-(--frappe-primary-strong) shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
