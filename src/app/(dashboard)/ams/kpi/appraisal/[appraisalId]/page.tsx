import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import {
  PerformanceSection,
  PerformanceSectionHeader,
  PerformanceSummary,
  PerformanceSummaryGrid,
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { computeFusedAppraisalScore } from "@/modules/kpi/appraisal-fusion";
import { RecomputeButton } from "./recompute-button";

export default async function KpiAppraisalDetailPage({
  params,
}: {
  params: Promise<{ appraisalId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const orgId = session.user.orgId!;
  const allowed =
    (await can(session.user.id, KPI_PERMISSIONS.viewAll)) ||
    (await can(session.user.id, "ams.appraisal.view_all"));
  if (!allowed) redirect("/ams/kpi");

  const { appraisalId } = await params;
  const appraisal = await db.appraisal.findFirst({
    where: { id: appraisalId, cycle: { orgId } },
    select: {
      id: true,
      dueDate: true,
      stage: true,
      employee: { select: { name: true, department: { select: { name: true } }, designation: true } },
      cycle: { select: { name: true, year: true } },
    },
  });
  if (!appraisal) notFound();

  // Compute fresh on view; also persisted for the list.
  const fused = await computeFusedAppraisalScore(orgId, appraisalId, session.user.id);

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title={`${appraisal.employee.name} — appraisal fusion`}
        description={`${appraisal.cycle.name} (${appraisal.cycle.year}) · due ${appraisal.dueDate.toISOString().slice(0, 10)} · stage ${appraisal.stage}`}
        actions={<Link href="/ams/kpi/appraisal" className="text-sm underline">All appraisals</Link>}
      />
      <div className="px-5 pb-6 space-y-8">
        <PerformanceSummaryGrid>
          <PerformanceSummary
            label={`System KPI (${fused.weightSystem}%)`}
            value={fused.systemScorePct == null ? "—" : `${fused.systemScorePct}%`}
            detail={`${fused.monthsIncluded} months · ${fused.windowStart.toISOString().slice(0, 7)} → ${fused.windowEnd.toISOString().slice(0, 7)}`}
          />
          <PerformanceSummary
            label={`Human evaluation (${fused.weightHuman}%)`}
            value={fused.humanScorePct == null ? "—" : `${fused.humanScorePct}%`}
            detail="Self + reviewer + management"
          />
          <PerformanceSummary
            label="Final appraisal score"
            value={fused.finalScorePct == null ? "—" : `${fused.finalScorePct}%`}
            detail={fused.breakdown.formula}
          />
          <PerformanceSummary label="Recompute" value={<RecomputeButton appraisalId={appraisalId} />} />
        </PerformanceSummaryGrid>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Recommendation</h3>
          <p className="rounded-lg border p-4 text-sm">{fused.recommendation}</p>
          <p className="text-xs text-muted-foreground">
            Evidence-based and advisory only. The final decision (increment, promotion,
            PIP, training, recognition) stays with authorised management.
          </p>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">System KPI side</h3>
            <PerformanceTable>
              <PerformanceTableHeader>
                <PerformanceTableRow>
                  <PerformanceTableHead>Measure</PerformanceTableHead>
                  <PerformanceTableHead>Value</PerformanceTableHead>
                </PerformanceTableRow>
              </PerformanceTableHeader>
              <PerformanceTableBody>
                {fused.breakdown.system.map((r) => (
                  <PerformanceTableRow key={r.label}>
                    <PerformanceTableCell>{r.label}</PerformanceTableCell>
                    <PerformanceTableCell>{r.value}</PerformanceTableCell>
                  </PerformanceTableRow>
                ))}
              </PerformanceTableBody>
            </PerformanceTable>
          </section>
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Human evaluation side</h3>
            <PerformanceTable>
              <PerformanceTableHeader>
                <PerformanceTableRow>
                  <PerformanceTableHead>Component</PerformanceTableHead>
                  <PerformanceTableHead>Normalised</PerformanceTableHead>
                </PerformanceTableRow>
              </PerformanceTableHeader>
              <PerformanceTableBody>
                {fused.breakdown.human.map((r) => (
                  <PerformanceTableRow key={r.label}>
                    <PerformanceTableCell>{r.label}</PerformanceTableCell>
                    <PerformanceTableCell>
                      {r.value == null ? "—" : Math.round(r.value * 10) / 10}
                    </PerformanceTableCell>
                  </PerformanceTableRow>
                ))}
              </PerformanceTableBody>
            </PerformanceTable>
          </section>
        </div>
      </div>
    </PerformanceSection>
  );
}
