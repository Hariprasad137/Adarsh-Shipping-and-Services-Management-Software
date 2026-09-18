"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import {
  CRM_PLANNED_WORKSPACES,
  getCrmRouteMeta,
  normalizePathname,
} from "@/modules/crm/components/workspace/crm-workspace";

export function CrmRouteOverview() {
  const pathname = usePathname();
  const meta = getCrmRouteMeta(pathname);
  const Icon = meta.icon;
  const planned = CRM_PLANNED_WORKSPACES[normalizePathname(pathname)];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) text-(--frappe-primary-strong) flex items-center justify-center mb-3">
        <Icon size={22} aria-hidden="true" />
      </div>

      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border mb-2 ${
          planned
            ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/80 dark:border-amber-800"
            : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800"
        }`}
      >
        {planned ? <Clock size={12} /> : <CheckCircle2 size={12} />}
        {planned ? "Planned — not yet available" : "Synchronised and live"}
      </span>

      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
        {planned ? `${meta.title} is coming soon` : `${meta.title} is active`}
      </h3>

      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
        {planned
          ? `${planned.summary} ${planned.detail}`
          : "Records remain organisation-scoped and permission-aware in the shared customer operations workspace."}
      </p>

      {planned?.useInstead ? (
        <Link
          href={planned.useInstead.href}
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-(--frappe-primary) hover:underline"
        >
          {planned.useInstead.label} →
        </Link>
      ) : null}
    </div>
  );
}
