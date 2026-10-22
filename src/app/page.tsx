import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ButtonLink } from "@/components/ui/button";
import { RootModuleControlClient } from "@/modules/core/components/root-module-control-client";
import { RootSignOutButton } from "@/modules/core/components/root-signout-button";
import {
  MODULE_CONTROL_ITEMS,
  MODULE_FEATURE_CONTROL_ITEMS,
} from "@/modules/core/organisation/module-config";
import {
  getEnabledFeatureIds,
  getEnabledModuleIds,
} from "@/modules/core/organisation/module-settings";
import { hasRootModuleControl } from "@/lib/root-access";

function StatPill({
  label,
  tone = "slate",
  href,
}: {
  label: string;
  tone?: "amber" | "indigo" | "emerald" | "slate";
  href?: string;
}) {
  const toneClasses: Record<typeof tone, string> = {
    amber:
      "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    indigo:
      "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
    emerald:
      "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    slate:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  };
  const className = `inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border ${toneClasses[tone]}`;

  if (href) {
    return (
      <Link href={href} className={`${className} hover:opacity-80 transition-opacity`}>
        {label}
      </Link>
    );
  }

  return <div className={className}>{label}</div>;
}

export default async function RootPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await hasRootModuleControl(session.user.id))) redirect("/dashboard");

  const [enabledModuleIds, enabledFeatureIds] = await Promise.all([
    getEnabledModuleIds(session.user.orgId!),
    getEnabledFeatureIds(session.user.orgId!),
  ]);

  const coveragePercent = Math.round(
    (enabledModuleIds.length / MODULE_CONTROL_ITEMS.length) * 100,
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-6 py-8">
        {/* Page header */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary) flex items-center justify-center border border-(--frappe-primary-soft-border)">
                <ShieldCheck size={16} aria-hidden="true" />
              </div>
              <span className="text-[11px] font-bold tracking-wider uppercase text-(--frappe-primary-strong) font-mono">
                Root control
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Organisation module access
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
              Enable or suspend operational workspaces for every signed-in
              user. Changes apply instantly, organisation-wide.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ButtonLink
              href="/dashboard"
              variant="default"
              size="sm"
              className="text-xs! font-semibold! rounded-lg! shadow-sm!"
            >
              Visit site
              <ArrowRight size={14} aria-hidden="true" />
            </ButtonLink>
            <RootSignOutButton />
          </div>
        </section>

        {/* Compact status strip */}
        <section aria-label="Root access summary" className="flex flex-wrap items-center gap-2">
          <StatPill label={`ROOT · ${session.user.email}`} tone="slate" />
          <StatPill
            label={`${enabledModuleIds.length}/${MODULE_CONTROL_ITEMS.length} modules enabled (${coveragePercent}%)`}
            tone="indigo"
          />
          <StatPill label="Recovery access active" tone="emerald" href="/admin" />
        </section>

        <RootModuleControlClient
          initialFeatureItems={MODULE_FEATURE_CONTROL_ITEMS}
          initialEnabledFeatureIds={enabledFeatureIds}
          initialItems={MODULE_CONTROL_ITEMS}
          initialEnabledModuleIds={enabledModuleIds}
        />
      </div>
    </div>
  );
}
