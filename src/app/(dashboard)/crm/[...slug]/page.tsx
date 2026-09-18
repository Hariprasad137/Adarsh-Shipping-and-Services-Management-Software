import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { CheckCircle2 } from "lucide-react";
import { getCrmWorkspaceDetails } from "@/modules/crm/components/records/crm-workspace-page";

interface CatchAllPageProps {
  params: Promise<{ slug: string[] }>;
}

export default async function CrmCatchAllPage({ params }: CatchAllPageProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const { slug } = await params;
  const details = getCrmWorkspaceDetails(slug[0] || "workspace");
  const Icon = details.icon;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) text-(--frappe-primary-strong) flex items-center justify-center mb-3">
        <Icon size={22} aria-hidden="true" />
      </div>

      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border mb-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800">
        <CheckCircle2 size={12} />
        Synchronised and live
      </span>

      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{details.summary}</h3>

      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
        Records remain organisation-scoped and permission-aware while this operational register is active.
      </p>
    </div>
  );
}
