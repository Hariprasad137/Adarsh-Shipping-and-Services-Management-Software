import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export type AccountingWorkflowCardItem = {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

export function AccountingWorkflowCards({
  items,
}: {
  items: AccountingWorkflowCardItem[];
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <div
            key={item.href}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 flex flex-col justify-between gap-4"
          >
            <header className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary)">
                <Icon aria-hidden="true" size={18} />
              </span>
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            </header>
            <footer>
              <Link
                href={item.href}
                className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <span className="whitespace-nowrap">Open {item.title}</span>
              </Link>
            </footer>
          </div>
        );
      })}
    </div>
  );
}
