import { redirect } from "next/navigation";
import Link from "next/link";
import { Award } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getNow } from "@/lib/clock";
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
} from "@/modules/performance/components/performance-workspace";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { getOrgKpiDashboard } from "@/modules/kpi/service";

export const metadata = { title: "KPI Performance | AMS | Adarsh Shipping" };

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default async function KpiDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ y?: string; m?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center gap-1">
        <Award size={22} className="text-rose-500 mb-1" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Configuration error
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Organisation configuration is missing.
        </p>
      </div>
    );
  }
  if (!(await can(session.user.id, KPI_PERMISSIONS.viewAll))) {
    redirect("/ams/my-performance");
  }

  const now = await getNow();
  const sp = await searchParams;
  const year = Number(sp.y) || now.getUTCFullYear();
  const month = Number(sp.m) || now.getUTCMonth() + 1;

  const data = await getOrgKpiDashboard(orgId, year, month);

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title={`Organisation dashboard — ${MONTHS[month - 1]} ${year}`}
        description="System-generated KPI performance across every department. 90%+ of inputs are collected automatically from Monolith Engine activity."
        actions={
          <nav className="flex flex-wrap gap-3 text-sm">
            <Link href="/ams/kpi/definitions" className="underline">KPI definitions</Link>
            <Link href="/ams/kpi/catalogue" className="underline">Catalogue</Link>
            <Link href="/ams/kpi/periods" className="underline">Periods</Link>
            <Link href="/ams/kpi/scores" className="underline">Employee scores</Link>
            <Link href="/ams/kpi/appraisal" className="underline">Appraisal fusion</Link>
            <Link href="/ams/kpi/policy" className="underline">Policy</Link>
            <Link href="/ams/kpi/manual" className="underline">Manual review</Link>
            <Link href="/ams/kpi/eom" className="underline">Employee of the Month</Link>
            <Link href="/ams/kpi/integrity" className="underline">Integrity</Link>
            <Link href="/ams/kpi/demo" className="underline">Demo</Link>
            <a href={`/api/kpi/reports?type=org&y=${year}&m=${month}`} className="underline">Download PDF</a>
          </nav>
        }
      />

      <div className="px-5 pb-6 space-y-8">
        {!data.period || !data.totals ? (
          <p className="text-sm text-muted-foreground">
            No KPI period has been calculated for {MONTHS[month - 1]} {year}. Open{" "}
            <Link href="/ams/kpi/periods" className="underline">Periods</Link> to run it,
            or use <Link href="/ams/kpi/demo" className="underline">Demo controls</Link> to
            generate a worked example.
          </p>
        ) : (
          <>
            <PerformanceSummaryGrid>
              <PerformanceSummary label="Employees scored" value={data.totals.employees} />
              <PerformanceSummary
                label="Average points"
                value={data.totals.avgPoints.toLocaleString("en-IN")}
                detail={`Target ${data.totals.target.toLocaleString("en-IN")}`}
              />
              <PerformanceSummary
                label="At / above target"
                value={`${data.totals.aboveTargetPct}%`}
                detail={`${data.totals.aboveTarget} of ${data.totals.employees}`}
              />
              <PerformanceSummary
                label="Policy"
                value={data.policy.isFallback ? "Default" : `v${data.policy.version}`}
                detail={data.period.status}
              />
            </PerformanceSummaryGrid>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Performance distribution</h3>
              <PerformanceTable>
                <PerformanceTableHeader>
                  <PerformanceTableRow>
                    <PerformanceTableHead>Band</PerformanceTableHead>
                    <PerformanceTableHead>Employees</PerformanceTableHead>
                  </PerformanceTableRow>
                </PerformanceTableHeader>
                <PerformanceTableBody>
                  {data.distribution.map((d) => (
                    <PerformanceTableRow key={d.label}>
                      <PerformanceTableCell>{d.label}</PerformanceTableCell>
                      <PerformanceTableCell>{d.count}</PerformanceTableCell>
                    </PerformanceTableRow>
                  ))}
                </PerformanceTableBody>
              </PerformanceTable>
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold">By department</h3>
              <PerformanceTable>
                <PerformanceTableHeader>
                  <PerformanceTableRow>
                    <PerformanceTableHead>Department</PerformanceTableHead>
                    <PerformanceTableHead>Employees</PerformanceTableHead>
                    <PerformanceTableHead>Avg points</PerformanceTableHead>
                    <PerformanceTableHead>% at target</PerformanceTableHead>
                  </PerformanceTableRow>
                </PerformanceTableHeader>
                <PerformanceTableBody>
                  {data.byDepartment.map((d) => (
                    <PerformanceTableRow key={d.department}>
                      <PerformanceTableCell>{d.department}</PerformanceTableCell>
                      <PerformanceTableCell>{d.employees}</PerformanceTableCell>
                      <PerformanceTableCell>{d.avgPoints.toLocaleString("en-IN")}</PerformanceTableCell>
                      <PerformanceTableCell>{d.aboveTargetPct}%</PerformanceTableCell>
                    </PerformanceTableRow>
                  ))}
                </PerformanceTableBody>
              </PerformanceTable>
            </section>

            <div className="grid gap-6 md:grid-cols-2">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Top performers</h3>
                <PerformanceTable>
                  <PerformanceTableBody>
                    {data.top.map((r) => (
                      <PerformanceTableRow key={r.employeeId}>
                        <PerformanceTableCell>
                          <Link href={`/ams/kpi/scores/${r.employeeId}?y=${year}&m=${month}`} className="underline">
                            {r.name}
                          </Link>
                          <span className="block text-xs text-muted-foreground">{r.department}</span>
                        </PerformanceTableCell>
                        <PerformanceTableCell>{r.totalPoints.toLocaleString("en-IN")}</PerformanceTableCell>
                        <PerformanceTableCell>{r.slabLabel ?? "—"}</PerformanceTableCell>
                      </PerformanceTableRow>
                    ))}
                  </PerformanceTableBody>
                </PerformanceTable>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Needs attention</h3>
                <PerformanceTable>
                  <PerformanceTableBody>
                    {data.bottom.map((r) => (
                      <PerformanceTableRow key={r.employeeId}>
                        <PerformanceTableCell>
                          <Link href={`/ams/kpi/scores/${r.employeeId}?y=${year}&m=${month}`} className="underline">
                            {r.name}
                          </Link>
                          <span className="block text-xs text-muted-foreground">{r.department}</span>
                        </PerformanceTableCell>
                        <PerformanceTableCell>{r.totalPoints.toLocaleString("en-IN")}</PerformanceTableCell>
                        <PerformanceTableCell>{r.slabLabel ?? "—"}</PerformanceTableCell>
                      </PerformanceTableRow>
                    ))}
                  </PerformanceTableBody>
                </PerformanceTable>
              </section>
            </div>
          </>
        )}
      </div>
    </PerformanceSection>
  );
}
