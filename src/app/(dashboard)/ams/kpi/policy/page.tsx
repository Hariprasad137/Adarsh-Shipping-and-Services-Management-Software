import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import {
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { getActiveKpiPolicy } from "@/modules/kpi/policy";
import { listPolicyVersions } from "@/modules/kpi/service";
import { PolicyClient } from "./policy-client";

export const metadata = { title: "KPI Policy | AMS | Adarsh Shipping" };

export default async function KpiPolicyPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const orgId = session.user.orgId!;

  const canManage = await can(session.user.id, KPI_PERMISSIONS.policyManage);
  // Every employee can read the active policy and the version history
  // (spec §20); only managers see the draft / publish controls.
  const [active, versions] = await Promise.all([
    getActiveKpiPolicy(orgId),
    listPolicyVersions(orgId),
  ]);

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="AMS policy centre"
        title="KPI & Performance policy"
        description="The active policy every employee is measured against. Previous versions stay available for historical reference."
      />
      <div className="px-5 pb-6">
        <PolicyClient
          canManage={canManage}
          active={{
            version: active.version,
            isFallback: active.isFallback,
            effectiveFrom: active.effectiveFrom,
            publishedAt: active.publishedAt,
            monthlyTargetPoints: active.monthlyTargetPoints,
            annualTargetPoints: active.annualTargetPoints,
            appraisalWeightSystem: active.appraisalWeightSystem,
            appraisalWeightHuman: active.appraisalWeightHuman,
            slabs: active.slabs,
            bonusRules: active.bonusRules,
            deductions: active.deductions,
            content: active.content,
          }}
          versions={versions.map((v) => ({
            id: v.id,
            version: v.version,
            status: v.status,
            monthlyTargetPoints: v.monthlyTargetPoints,
            annualTargetPoints: v.annualTargetPoints,
            appraisalWeightSystem: v.appraisalWeightSystem,
            appraisalWeightHuman: v.appraisalWeightHuman,
            slabs: JSON.stringify(v.slabs, null, 2),
            bonusRules: JSON.stringify(v.bonusRules, null, 2),
            deductionRules: JSON.stringify(v.deductionRules, null, 2),
            content: JSON.stringify(v.content, null, 2),
            publishedAt: v.publishedAt?.toISOString() ?? null,
            notes: v.notes,
          }))}
        />
      </div>
    </PerformanceSection>
  );
}
