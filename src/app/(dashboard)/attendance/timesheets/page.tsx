import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Clock } from "lucide-react";

export default async function TimesheetsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 flex flex-col items-center text-center gap-3">
      <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary)">
        <Clock className="size-5.5" aria-hidden="true" />
      </div>
      <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
        Planned capability
      </span>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Timesheets coming soon</h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
        Weekly timesheet submission and approval will be available here.
      </p>
    </div>
  );
}
