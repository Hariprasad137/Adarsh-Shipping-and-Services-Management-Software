import { db } from "@/lib/db";
import { can } from "@/lib/rbac";

export const KPI_PERMISSIONS = {
  definitionManage: "kpi.definition.manage",
  criteriaManage: "kpi.criteria.manage",
  policyManage: "kpi.policy.manage",
  periodManage: "kpi.period.manage",
  viewAll: "kpi.score.view_all",
  override: "kpi.score.override",
  manualEvaluate: "kpi.manual.evaluate",
  eomApprove: "kpi.eom.approve",
  integrityView: "kpi.integrity.view",
  demoRun: "kpi.demo.run",
} as const;

export const KPI_PERMISSION_LIST = Object.values(KPI_PERMISSIONS);

/**
 * Which employees the viewer may see KPI data for:
 * - `kpi.score.view_all` → everyone in the org
 * - otherwise → self + direct reports + TL reports (spec §24)
 */
export async function visibleEmployeeIds(
  userId: string,
  orgId: string,
): Promise<{ all: boolean; ids: string[] }> {
  if (await can(userId, KPI_PERMISSIONS.viewAll)) return { all: true, ids: [] };
  const reports = await db.user.findMany({
    where: { orgId, OR: [{ managerId: userId }, { tlId: userId }] },
    select: { id: true },
  });
  return { all: false, ids: [userId, ...reports.map((r) => r.id)] };
}

export async function canManageDefinitions(userId: string): Promise<boolean> {
  return can(userId, KPI_PERMISSIONS.definitionManage);
}
