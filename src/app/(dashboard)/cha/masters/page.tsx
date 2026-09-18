import Link from "next/link";
import { redirect } from "next/navigation";
import { Database, ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getChaCustomsFeatureFlags, isChaCustomsFeatureEnabled } from "@/modules/cha/customs/feature-flags";
import { CUSTOMS_MASTER_PAGE_CONFIGS } from "@/modules/cha/customs/masters/page-config";

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <ShieldAlert size={22} className="text-amber-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

export default async function CustomsMastersIndexPage() {
  const session = await getSession();
  if (!session?.user?.id || !session.user.orgId) redirect("/login");

  const flags = await getChaCustomsFeatureFlags(session.user.orgId);
  if (!isChaCustomsFeatureEnabled(flags, "CHA_CUSTOMS_MASTER_DATA")) {
    return (
      <GuardState
        title="Customs master data is disabled"
        description="The customs master registers remain hidden until the server-side feature flag is enabled."
      />
    );
  }

  if (!(await can(session.user.id, "cha.customs.master.view"))) {
    return (
      <GuardState
        title="Customs master permission required"
        description="Ask an administrator to assign customs master view access before opening these registers."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5">
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Customs Masters</span>
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">Export and Shared Master Registers</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Server-paginated customs master data for tariff, incentive, drawback, and scheme lookups.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Object.values(CUSTOMS_MASTER_PAGE_CONFIGS).map((config) => (
          <div
            key={config.key}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5"
          >
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{config.modelName}</span>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{config.title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-3">{config.description}</p>
            <Link
              href={`/cha/masters/${config.slug}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
            >
              <Database size={14} aria-hidden="true" />
              Open
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
