import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AccountingAccessDeniedPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center gap-1">
      <ShieldAlert size={22} className="text-red-500 mb-1" aria-hidden="true" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
        Permission required
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
        Your current role does not permit access to that Accounting workspace.
        No financial data was loaded.
      </p>
      <Link
        href="/dashboard"
        className="mt-3 inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
      >
        Return to dashboard
      </Link>
    </div>
  );
}
