import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getNow } from "@/lib/clock";
import { requirePermission } from "@/lib/rbac";
import {
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { listPeriods } from "@/modules/kpi/service";
import { PeriodsClient } from "./periods-client";

export const metadata = { title: "KPI Periods | AMS | Adarsh Shipping" };

export default async function KpiPeriodsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  await requirePermission(session.user.id, KPI_PERMISSIONS.periodManage);

  const now = await getNow();
  const periods = await listPeriods(session.user.orgId!);

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title="Monthly periods"
        description="Run scoring to collect KPI inputs and roll up monthly results. Locking makes a month immutable; reopening needs a documented reason and is audited."
      />
      <div className="px-5 pb-6">
        <PeriodsClient
          defaultYear={now.getUTCFullYear()}
          defaultMonth={now.getUTCMonth() + 1}
          periods={periods.map((p) => ({
            id: p.id,
            year: p.year,
            month: p.month,
            status: p.status,
            lastRunAt: p.lastRunAt?.toISOString() ?? null,
            lockedAt: p.lockedAt?.toISOString() ?? null,
            results: p._count.monthlyResults,
          }))}
        />
      </div>
    </PerformanceSection>
  );
}
