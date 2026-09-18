import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import {
  PerformanceSection,
  PerformanceSectionHeader,
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components/performance-workspace";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";

export const metadata = { title: "KPI Catalogue | AMS | Adarsh Shipping" };

export default async function KpiCataloguePage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const orgId = session.user.orgId!;
  const allowed =
    (await can(session.user.id, KPI_PERMISSIONS.viewAll)) ||
    (await can(session.user.id, KPI_PERMISSIONS.definitionManage));
  if (!allowed) redirect("/ams/my-performance");

  const [defs, departments] = await Promise.all([
    db.kpiDefinition.findMany({
      where: { orgId, status: "ACTIVE" },
      include: { criterionMaps: true },
      orderBy: { code: "asc" },
    }),
    db.department.findMany({ where: { orgId }, select: { id: true, name: true } }),
  ]);

  const groups: { title: string; defs: typeof defs }[] = [
    { title: "Common — every employee", defs: defs.filter((d) => d.scope === "ORG" && d.roleLevel === "ALL") },
    { title: "Manager overlay", defs: defs.filter((d) => d.roleLevel === "MANAGER") },
    { title: "Team Leader overlay", defs: defs.filter((d) => d.roleLevel === "TL") },
  ];
  for (const dept of departments) {
    const deptDefs = defs.filter((d) => d.scope === "DEPARTMENT" && d.departmentId === dept.id);
    if (deptDefs.length) groups.push({ title: dept.name, defs: deptDefs });
  }

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title="Department & role KPI catalogue"
        description="The KPIs currently in force, grouped by who they apply to. Each maps to one or more appraisal criteria."
      />
      <div className="px-5 pb-6 space-y-8">
        {groups.map((g) => (
          <section key={g.title} className="space-y-3">
            <h3 className="text-sm font-semibold">
              {g.title} <span className="text-muted-foreground">({g.defs.length})</span>
            </h3>
            <PerformanceTable>
              <PerformanceTableHeader>
                <PerformanceTableRow>
                  <PerformanceTableHead>KPI</PerformanceTableHead>
                  <PerformanceTableHead>Source</PerformanceTableHead>
                  <PerformanceTableHead>Type</PerformanceTableHead>
                  <PerformanceTableHead>Auto</PerformanceTableHead>
                  <PerformanceTableHead>Criteria</PerformanceTableHead>
                </PerformanceTableRow>
              </PerformanceTableHeader>
              <PerformanceTableBody>
                {g.defs.map((d) => (
                  <PerformanceTableRow key={d.id}>
                    <PerformanceTableCell>
                      <span className="font-medium">{d.name}</span>
                      <span className="block text-xs text-muted-foreground">{d.code}</span>
                    </PerformanceTableCell>
                    <PerformanceTableCell>
                      {d.sourceModule}
                      {d.sourceActivity ? ` / ${d.sourceActivity}` : ""}
                    </PerformanceTableCell>
                    <PerformanceTableCell>{d.measurement} · {d.direction}</PerformanceTableCell>
                    <PerformanceTableCell>{d.isAutomatic ? "Yes" : "Manual"}</PerformanceTableCell>
                    <PerformanceTableCell>{d.criterionMaps.length}</PerformanceTableCell>
                  </PerformanceTableRow>
                ))}
              </PerformanceTableBody>
            </PerformanceTable>
          </section>
        ))}
        {defs.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No KPI definitions yet. Run <code>npm run kpi:seed</code> or create them under KPI definitions.
          </p>
        )}
      </div>
    </PerformanceSection>
  );
}
