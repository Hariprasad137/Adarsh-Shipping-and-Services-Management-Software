import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import {
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { listDefinitions } from "@/modules/kpi/service";
import { DefinitionsClient } from "./definitions-client";

export const metadata = { title: "KPI Definitions | AMS | Adarsh Shipping" };

export default async function KpiDefinitionsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  await requirePermission(session.user.id, KPI_PERMISSIONS.definitionManage);
  const orgId = session.user.orgId!;

  const [defs, departments] = await Promise.all([
    listDefinitions(orgId),
    db.department.findMany({ where: { orgId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title="KPI definitions"
        description="Dynamic KPI catalogue. Wire any Monolith Engine activity to points and an appraisal criterion — Module → Function → Activity → KPI → Weightage → Criterion. Nothing here is hard-coded."
      />
      <div className="px-5 pb-6">
        <DefinitionsClient
          departments={departments}
          definitions={defs.map((d) => ({
            id: d.id,
            code: d.code,
            name: d.name,
            scope: d.scope,
            roleLevel: d.roleLevel,
            departmentId: d.departmentId,
            sourceModule: d.sourceModule,
            sourceActivity: d.sourceActivity,
            measurement: d.measurement,
            isAutomatic: d.isAutomatic,
            weightage: d.weightage,
            status: d.status,
            criteriaCount: d.criterionMaps.length,
            assignments: d._count.assignments,
          }))}
        />
      </div>
    </PerformanceSection>
  );
}
