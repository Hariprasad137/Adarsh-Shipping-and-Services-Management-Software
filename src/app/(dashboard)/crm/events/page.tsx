import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { listActivities } from "@/modules/crm/service";
import {
  ActivityWorkspace,
  type ActivityRow,
} from "@/modules/crm/components/activities/activity-workspace";
import { AlertTriangle } from "lucide-react";

export const metadata = { title: "Events — CRM" };

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

export default async function CrmEventsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context for the current user session." />;
  }
  try {
    await requirePermission(session.user.id, "crm.activity.manage");
  } catch {
    return <GuardState title="Access restricted" description="You do not have permission to manage CRM events." />;
  }

  const raw = await listActivities(orgId, { type: "EVENT" });
  const rows: ActivityRow[] = raw.map((a) => ({
    id: a.id,
    type: a.type,
    title: a.title,
    description: a.description,
    status: a.status,
    priority: a.priority,
    dueAt: a.dueAt ? a.dueAt.toISOString() : null,
    startAt: a.startAt ? a.startAt.toISOString() : null,
    endAt: a.endAt ? a.endAt.toISOString() : null,
    location: a.location,
    relatedToType: a.relatedToType,
    relatedToId: a.relatedToId,
    owner: a.owner ? { id: a.owner.id, name: a.owner.name } : null,
  }));

  return <ActivityWorkspace kind="EVENT" rows={rows} />;
}
