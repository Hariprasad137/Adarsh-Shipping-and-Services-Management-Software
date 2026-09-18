import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getNow } from "@/lib/clock";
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
import { MonthlyBreakdown } from "@/modules/kpi/components/monthly-breakdown";
import { getEmployeeAnnual, getEmployeeMonthly } from "@/modules/kpi/service";

export const metadata = { title: "My Performance | AMS | Adarsh Shipping" };

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default async function MyPerformancePage({
  searchParams,
}: {
  searchParams: Promise<{ y?: string; m?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const orgId = session.user.orgId!;
  const me = session.user.id;

  const now = await getNow();
  const sp = await searchParams;
  const year = Number(sp.y) || now.getUTCFullYear();
  const month = Number(sp.m) || now.getUTCMonth() + 1;

  const [monthly, annual] = await Promise.all([
    getEmployeeMonthly(orgId, me, year, month),
    getEmployeeAnnual(orgId, me, year),
  ]);

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="My performance"
        title={`My KPI performance — ${year}`}
        description="Your monthly KPI score and annual pool, built from your recorded activity in the Monolith Engine."
        actions={
          <nav className="flex gap-3 text-sm">
            <a href={`/api/kpi/reports?type=annual&y=${year}`} className="underline">Annual PDF</a>
            <a href={`/api/kpi/reports?type=employee&y=${year}&m=${month}`} className="underline">Monthly PDF</a>
            <Link href="/ams/kpi/policy" className="underline">KPI policy</Link>
          </nav>
        }
      />
      <div className="px-5 pb-6 space-y-10">
        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Annual pool</h3>
          {annual.pool ? (
            <PerformanceSummaryGrid>
              <PerformanceSummary
                label="Points this year"
                value={Math.round(annual.pool.totalPoints).toLocaleString("en-IN")}
                detail={`Target ${annual.pool.annualTarget.toLocaleString("en-IN")} · ${annual.pool.percentAchieved}%`}
              />
              <PerformanceSummary
                label="Average / month"
                value={Math.round(annual.pool.avgMonthly).toLocaleString("en-IN")}
                detail={`${annual.pool.monthsScored} months scored`}
              />
              <PerformanceSummary
                label="Months at / above target"
                value={`${annual.pool.monthsAbove} / ${annual.pool.monthsScored}`}
              />
              <PerformanceSummary
                label="Trend"
                value={annual.pool.trend ?? "—"}
                detail={annual.pool.consistencyScore != null ? `consistency ${annual.pool.consistencyScore}` : undefined}
              />
            </PerformanceSummaryGrid>
          ) : (
            <p className="text-sm text-muted-foreground">No annual data yet for {year}.</p>
          )}

          {annual.months.length > 0 && (
            <PerformanceTable>
              <PerformanceTableHeader>
                <PerformanceTableRow>
                  <PerformanceTableHead>Month</PerformanceTableHead>
                  <PerformanceTableHead>Points</PerformanceTableHead>
                  <PerformanceTableHead>Target</PerformanceTableHead>
                  <PerformanceTableHead>Band</PerformanceTableHead>
                  <PerformanceTableHead>Status</PerformanceTableHead>
                </PerformanceTableRow>
              </PerformanceTableHeader>
              <PerformanceTableBody>
                {annual.months.map((m) => (
                  <PerformanceTableRow key={m.period.month}>
                    <PerformanceTableCell>
                      <Link href={`/ams/my-performance?y=${year}&m=${m.period.month}`} className="underline">
                        {MONTHS[m.period.month - 1]}
                      </Link>
                    </PerformanceTableCell>
                    <PerformanceTableCell>{Math.round(m.totalPoints).toLocaleString("en-IN")}</PerformanceTableCell>
                    <PerformanceTableCell>{m.targetPoints.toLocaleString("en-IN")}</PerformanceTableCell>
                    <PerformanceTableCell>{m.slabLabel ?? "—"}</PerformanceTableCell>
                    <PerformanceTableCell>{m.status}</PerformanceTableCell>
                  </PerformanceTableRow>
                ))}
              </PerformanceTableBody>
            </PerformanceTable>
          )}
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold">{MONTHS[month - 1]} {year} breakdown</h3>
          <MonthlyBreakdown
            monthLabel={`${MONTHS[month - 1]} ${year}`}
            result={monthly.result}
            scores={monthly.scores}
            prev={monthly.prev}
            policyVersion={monthly.policy.isFallback ? "default" : `v${monthly.policy.version}`}
          />
        </section>
      </div>
    </PerformanceSection>
  );
}
