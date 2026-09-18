import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import {
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import { KPI_PERMISSIONS, visibleEmployeeIds } from "@/modules/kpi/access";
import { listManualEntries } from "@/modules/kpi/service";
import { ManualClient } from "./manual-client";

export const metadata = { title: "KPI Manual Review | AMS | Adarsh Shipping" };

export default async function KpiManualPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const orgId = session.user.orgId!;

  const canEvaluate = await can(session.user.id, KPI_PERMISSIONS.manualEvaluate);
  const canDecide =
    (await can(session.user.id, KPI_PERMISSIONS.override)) ||
    (await can(session.user.id, KPI_PERMISSIONS.viewAll));
  if (!canEvaluate && !canDecide) redirect("/ams/kpi");

  const scope = await visibleEmployeeIds(session.user.id, orgId);
  const [periods, entries, employees, definitions] = await Promise.all([
    db.kpiPeriod.findMany({
      where: { orgId, status: { not: "LOCKED" } },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      select: { id: true, year: true, month: true, status: true },
    }),
    listManualEntries(orgId),
    db.user.findMany({
      where: { orgId, active: true, ...(scope.all ? {} : { id: { in: scope.ids } }) },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.kpiDefinition.findMany({
      where: { orgId, status: "ACTIVE" },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const nameOf = new Map(employees.map((e) => [e.id, e.name]));

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title="Manual evaluation & overrides"
        description="The ≤10% human portion. Managers/TLs submit; HR audits. Automatic scores are never edited directly — an override keeps the original value visible and is logged."
      />
      <div className="px-5 pb-6">
        <ManualClient
          canEvaluate={canEvaluate}
          canDecide={canDecide}
          periods={periods.map((p) => ({ ...p }))}
          employees={employees}
          definitions={definitions}
          entries={entries.map((e) => ({
            id: e.id,
            kind: e.kind,
            employeeName: nameOf.get(e.employeeId) ?? e.employeeId,
            proposedValue: e.proposedValue,
            originalValue: e.originalValue,
            reason: e.reason,
            status: e.status,
            submitterRole: e.submitterRole,
            createdAt: e.createdAt.toISOString(),
          }))}
        />
      </div>
    </PerformanceSection>
  );
}
