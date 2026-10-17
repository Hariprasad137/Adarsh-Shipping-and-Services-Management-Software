import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { CrmMastersWorkspace } from "@/modules/crm/components/masters/crm-masters-workspace";
import { MASTER_KEYS, type MasterKey } from "@/modules/crm/masters/definitions";
import { getMasterCounts, listMasterRecords } from "@/modules/crm/masters/service";
import { listAccountingItems } from "@/modules/accounting/item-master";

interface SearchParams {
  tab?: string;
}

export default async function CrmMastersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-slate-500 dark:text-slate-400">Missing organisation context.</p>
      </div>
    );
  }

  try {
    await requirePermission(session.user.id, "crm.settings.manage");
  } catch {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          You do not have permission to manage CRM masters.
        </p>
      </div>
    );
  }

  const awaitedParams = await searchParams;
  const requestedTab = awaitedParams.tab;
  const activeMasterKey: MasterKey = MASTER_KEYS.includes(requestedTab as MasterKey)
    ? (requestedTab as MasterKey)
    : "agent-master";

  const [masterCounts, initialPage, itemMasterItems] = await Promise.all([
    getMasterCounts(orgId),
    listMasterRecords(orgId, activeMasterKey, { page: 1, rowsPerPage: 25 }),
    listAccountingItems(orgId),
  ]);

  return (
    <CrmMastersWorkspace
      activeMasterKey={activeMasterKey}
      masterCounts={masterCounts}
      initialRecords={initialPage.records as Array<Record<string, unknown> & { id: string }>}
      initialTotal={initialPage.total}
      itemMasterCount={itemMasterItems.length}
    />
  );
}

