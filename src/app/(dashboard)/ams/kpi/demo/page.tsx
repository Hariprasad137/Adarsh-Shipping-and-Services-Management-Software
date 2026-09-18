import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getNow } from "@/lib/clock";
import { requirePermission } from "@/lib/rbac";
import {
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { isDemoSeeded } from "@/modules/kpi/demo";
import { DemoClient } from "./demo-client";

export const metadata = { title: "KPI Demo | AMS | Adarsh Shipping" };

export default async function KpiDemoPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  await requirePermission(session.user.id, KPI_PERMISSIONS.demoRun);

  const now = await getNow();
  const seeded = await isDemoSeeded(session.user.orgId!);

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title="Demonstration controls"
        description="Create an isolated demo department with six persona employees and a synthesised month of attendance, leave, work-report and task activity, then score it. Real employees are never touched."
      />
      <div className="px-5 pb-6">
        <DemoClient
          seeded={seeded}
          defaultYear={now.getUTCFullYear()}
          defaultMonth={now.getUTCMonth() + 1}
        />
      </div>
    </PerformanceSection>
  );
}
