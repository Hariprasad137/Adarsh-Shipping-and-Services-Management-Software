import { MessageSquareText } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPermissionState } from "@/modules/admin/components/admin-workspace";
import { AVAILABLE_MODELS } from "@/modules/mona/gemini-client";
import {
  getMonaAdminSnapshot,
  getMonaGovernanceForOrg,
} from "@/modules/mona/governance";
import { WorkPetAdminClient } from "./work-pet-admin-client";

function WorkPetMetricTile({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span className="text-(--frappe-primary)">{icon}</span>
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </div>
  );
}

export default async function AdminWorkPetPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const allowed = await can(session.user.id, "admin.org.manage");
  if (!allowed || !session.user.orgId) {
    return (
      <AdminPermissionState description="You do not have permission to govern Mona rollout, model controls, or analytics." />
    );
  }

  const [settings, snapshot] = await Promise.all([
    getMonaGovernanceForOrg(session.user.orgId),
    getMonaAdminSnapshot({ orgId: session.user.orgId, windowDays: 14 }),
  ]);

  return (
    <>
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Work Pet governance summary">
        <WorkPetMetricTile
          icon={<MessageSquareText aria-hidden="true" />}
          label="Rollout mode"
          value={settings.rolloutMode}
          detail={`${settings.enabledName} assistant availability`}
        />
        <WorkPetMetricTile
          icon={<MessageSquareText aria-hidden="true" />}
          label="Active users"
          value={snapshot.summary.activeUsers}
          detail="Users with persisted Mona conversation activity"
        />
        <WorkPetMetricTile
          icon={<MessageSquareText aria-hidden="true" />}
          label="Responses"
          value={snapshot.summary.totalResponses}
          detail="Mona responses in the last 14 days"
        />
        <WorkPetMetricTile
          icon={<MessageSquareText aria-hidden="true" />}
          label="Token volume"
          value={snapshot.summary.totalTokens}
          detail="Prompt and response tokens captured in audit events"
        />
      </section>

      <header className="flex items-start gap-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-(--frappe-primary-soft) text-[11px] font-bold text-(--frappe-primary-strong)">
          02
        </span>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Work Pet governance
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage Mona rollout, model behavior, pilot scope, and review usage quality from the same administration workspace.
          </p>
        </div>
      </header>

      <WorkPetAdminClient
        initialSettings={settings}
        models={AVAILABLE_MODELS.map((model) => ({
          id: model.id,
          name: model.name,
          description: model.description,
        }))}
        snapshot={snapshot}
      />
    </>
  );
}
