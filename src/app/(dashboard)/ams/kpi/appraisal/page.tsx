import Link from "next/link";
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
} from "@/modules/performance/components";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";

export const metadata = { title: "Appraisal Fusion | AMS | Adarsh Shipping" };

export default async function KpiAppraisalListPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const orgId = session.user.orgId!;
  const allowed =
    (await can(session.user.id, KPI_PERMISSIONS.viewAll)) ||
    (await can(session.user.id, "ams.appraisal.view_all"));
  if (!allowed) redirect("/ams/kpi");

  const appraisals = await db.appraisal.findMany({
    where: { cycle: { orgId } },
    orderBy: { dueDate: "desc" },
    take: 100,
    select: {
      id: true,
      dueDate: true,
      stage: true,
      employee: { select: { name: true, department: { select: { name: true } } } },
      cycle: { select: { name: true, year: true } },
    },
  });
  const links = await db.kpiAppraisalLink.findMany({
    where: { orgId },
    select: { appraisalId: true, systemScorePct: true, humanScorePct: true, finalScorePct: true, computedAt: true },
  });
  const linkBy = new Map(links.map((l) => [l.appraisalId, l]));

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title="Appraisal fusion (60 / 40)"
        description="Combine system-generated KPI performance with human evaluation into one transparent appraisal score, with an evidence-based recommendation."
      />
      <div className="px-5 pb-6">
        <PerformanceTable>
          <PerformanceTableHeader>
            <PerformanceTableRow>
              <PerformanceTableHead>Employee</PerformanceTableHead>
              <PerformanceTableHead>Cycle</PerformanceTableHead>
              <PerformanceTableHead>Due</PerformanceTableHead>
              <PerformanceTableHead>Stage</PerformanceTableHead>
              <PerformanceTableHead>System</PerformanceTableHead>
              <PerformanceTableHead>Human</PerformanceTableHead>
              <PerformanceTableHead>Final</PerformanceTableHead>
            </PerformanceTableRow>
          </PerformanceTableHeader>
          <PerformanceTableBody>
            {appraisals.map((a) => {
              const l = linkBy.get(a.id);
              return (
                <PerformanceTableRow key={a.id}>
                  <PerformanceTableCell>
                    <Link href={`/ams/kpi/appraisal/${a.id}`} className="underline">
                      {a.employee.name}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {a.employee.department?.name ?? "—"}
                    </span>
                  </PerformanceTableCell>
                  <PerformanceTableCell>{a.cycle.name} ({a.cycle.year})</PerformanceTableCell>
                  <PerformanceTableCell>{a.dueDate.toISOString().slice(0, 10)}</PerformanceTableCell>
                  <PerformanceTableCell>{a.stage}</PerformanceTableCell>
                  <PerformanceTableCell>{l ? `${l.systemScorePct}%` : "—"}</PerformanceTableCell>
                  <PerformanceTableCell>{l ? `${l.humanScorePct}%` : "—"}</PerformanceTableCell>
                  <PerformanceTableCell>
                    {l ? <strong>{l.finalScorePct}%</strong> : "—"}
                  </PerformanceTableCell>
                </PerformanceTableRow>
              );
            })}
            {appraisals.length === 0 && (
              <PerformanceTableRow>
                <PerformanceTableCell colSpan={7}>No appraisals in this organisation.</PerformanceTableCell>
              </PerformanceTableRow>
            )}
          </PerformanceTableBody>
        </PerformanceTable>
      </div>
    </PerformanceSection>
  );
}
