import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import {
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { listEomAwards } from "@/modules/kpi/eom";
import { EomClient } from "./eom-client";

export const metadata = { title: "Employee of the Month | AMS | Adarsh Shipping" };

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default async function KpiEomPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  await requirePermission(session.user.id, KPI_PERMISSIONS.eomApprove);
  const orgId = session.user.orgId!;

  const [periods, awards, categories] = await Promise.all([
    db.kpiPeriod.findMany({
      where: { orgId },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      select: { id: true, year: true, month: true, status: true },
    }),
    listEomAwards(orgId),
    db.employeeOfMonthCategory.findMany({ where: { orgId, active: true }, orderBy: { order: "asc" } }),
  ]);

  const empIds = [...new Set(awards.map((a) => a.employeeId))];
  const users = empIds.length
    ? await db.user.findMany({ where: { id: { in: empIds } }, select: { id: true, name: true } })
    : [];
  const nameOf = new Map(users.map((u) => [u.id, u.name]));
  const periodLabel = new Map(periods.map((p) => [p.id, `${MONTHS[p.month - 1]} ${p.year}`]));

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title="Employee of the Month"
        description="Candidates are computed from objective KPI data (employees with a confirmed integrity flag are excluded). HR approves, then publishes to Announcements. Award history is retained."
      />
      <div className="px-5 pb-6">
        <EomClient
          periods={periods.map((p) => ({ id: p.id, label: `${MONTHS[p.month - 1]} ${p.year}`, status: p.status }))}
          categories={categories.map((c) => ({ code: c.code, label: c.label, description: c.description, metric: c.metric }))}
          awards={awards.map((a) => ({
            id: a.id,
            category: a.category.label,
            period: periodLabel.get(a.periodId) ?? "—",
            employee: nameOf.get(a.employeeId) ?? a.employeeId,
            score: Math.round(a.score),
            citation: a.citation,
            status: a.status,
          }))}
        />
      </div>
    </PerformanceSection>
  );
}
