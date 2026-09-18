import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getNow } from "@/lib/clock";
import {
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import { visibleEmployeeIds } from "@/modules/kpi/access";
import { MonthlyBreakdown } from "@/modules/kpi/components/monthly-breakdown";
import { getEmployeeMonthly } from "@/modules/kpi/service";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default async function EmployeeScorePage({
  params,
  searchParams,
}: {
  params: Promise<{ employeeId: string }>;
  searchParams: Promise<{ y?: string; m?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const orgId = session.user.orgId!;
  const { employeeId } = await params;

  const scope = await visibleEmployeeIds(session.user.id, orgId);
  const allowed = scope.all || scope.ids.includes(employeeId) || employeeId === session.user.id;
  if (!allowed) notFound();

  const now = await getNow();
  const sp = await searchParams;
  const year = Number(sp.y) || now.getUTCFullYear();
  const month = Number(sp.m) || now.getUTCMonth() + 1;

  const data = await getEmployeeMonthly(orgId, employeeId, year, month);

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title={`${data.employee?.name ?? "Employee"} — ${MONTHS[month - 1]} ${year}`}
        description={`${data.employee?.department?.name ?? ""} ${data.employee?.designation ? `· ${data.employee.designation}` : ""}`.trim()}
        actions={
          <nav className="flex gap-3 text-sm">
            <a href={`/api/kpi/reports?type=employee&employeeId=${employeeId}&y=${year}&m=${month}`} className="underline">Monthly PDF</a>
            <a href={`/api/kpi/reports?type=annual&employeeId=${employeeId}&y=${year}`} className="underline">Annual PDF</a>
          </nav>
        }
      />
      <div className="px-5 pb-6">
        <MonthlyBreakdown
          monthLabel={`${MONTHS[month - 1]} ${year}`}
          result={data.result}
          scores={data.scores}
          prev={data.prev}
          policyVersion={data.policy.isFallback ? "default" : `v${data.policy.version}`}
        />
      </div>
    </PerformanceSection>
  );
}
