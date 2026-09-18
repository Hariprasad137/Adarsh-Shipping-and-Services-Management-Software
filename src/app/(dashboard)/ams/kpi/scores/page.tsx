import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getNow } from "@/lib/clock";
import { db } from "@/lib/db";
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
import { visibleEmployeeIds } from "@/modules/kpi/access";

export const metadata = { title: "KPI Scores | AMS | Adarsh Shipping" };

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default async function KpiScoresPage({
  searchParams,
}: {
  searchParams: Promise<{ y?: string; m?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const orgId = session.user.orgId!;
  const scope = await visibleEmployeeIds(session.user.id, orgId);

  const now = await getNow();
  const sp = await searchParams;
  const year = Number(sp.y) || now.getUTCFullYear();
  const month = Number(sp.m) || now.getUTCMonth() + 1;

  const period = await db.kpiPeriod.findUnique({
    where: { orgId_year_month: { orgId, year, month } },
  });

  const results = period
    ? await db.kpiMonthlyResult.findMany({
        where: {
          periodId: period.id,
          ...(scope.all ? {} : { employeeId: { in: scope.ids } }),
        },
        orderBy: { totalPoints: "desc" },
      })
    : [];

  const users = await db.user.findMany({
    where: { id: { in: results.map((r) => r.employeeId) } },
    select: { id: true, name: true, department: { select: { name: true } } },
  });
  const nameOf = new Map(users.map((u) => [u.id, u]));

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title={`Employee scores — ${MONTHS[month - 1]} ${year}`}
        description={
          scope.all
            ? "Every employee's monthly KPI result. Click a name for the full breakdown."
            : "Your reporting employees' monthly KPI results."
        }
      />
      <div className="px-5 pb-6">
        {!period ? (
          <p className="text-sm text-muted-foreground">
            No period calculated for {MONTHS[month - 1]} {year}.
          </p>
        ) : (
          <PerformanceTable>
            <PerformanceTableHeader>
              <PerformanceTableRow>
                <PerformanceTableHead>Employee</PerformanceTableHead>
                <PerformanceTableHead>Department</PerformanceTableHead>
                <PerformanceTableHead>Points</PerformanceTableHead>
                <PerformanceTableHead>% target</PerformanceTableHead>
                <PerformanceTableHead>Band</PerformanceTableHead>
                <PerformanceTableHead>Dept rank</PerformanceTableHead>
                <PerformanceTableHead>Status</PerformanceTableHead>
              </PerformanceTableRow>
            </PerformanceTableHeader>
            <PerformanceTableBody>
              {results.map((r) => (
                <PerformanceTableRow key={r.id}>
                  <PerformanceTableCell>
                    <Link href={`/ams/kpi/scores/${r.employeeId}?y=${year}&m=${month}`} className="underline">
                      {nameOf.get(r.employeeId)?.name ?? "—"}
                    </Link>
                  </PerformanceTableCell>
                  <PerformanceTableCell>{nameOf.get(r.employeeId)?.department?.name ?? "—"}</PerformanceTableCell>
                  <PerformanceTableCell>{Math.round(r.totalPoints).toLocaleString("en-IN")}</PerformanceTableCell>
                  <PerformanceTableCell>{r.percentAchieved}%</PerformanceTableCell>
                  <PerformanceTableCell>{r.slabLabel ?? "—"}</PerformanceTableCell>
                  <PerformanceTableCell>{r.deptRank ?? "—"}</PerformanceTableCell>
                  <PerformanceTableCell>{r.status}</PerformanceTableCell>
                </PerformanceTableRow>
              ))}
              {results.length === 0 && (
                <PerformanceTableRow>
                  <PerformanceTableCell colSpan={7}>No results in scope.</PerformanceTableCell>
                </PerformanceTableRow>
              )}
            </PerformanceTableBody>
          </PerformanceTable>
        )}
      </div>
    </PerformanceSection>
  );
}
