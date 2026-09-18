import { db } from "@/lib/db";
import {
  DEFAULT_ANNUAL_TARGET,
  DEFAULT_APPRAISAL_WEIGHT_HUMAN,
  DEFAULT_APPRAISAL_WEIGHT_SYSTEM,
  DEFAULT_BONUS_RULES,
  DEFAULT_DEDUCTIONS,
  DEFAULT_MONTHLY_TARGET,
  DEFAULT_POLICY_CONTENT,
  DEFAULT_SLABS,
} from "./defaults";
import type { PolicySection } from "./defaults";
import type {
  BonusRule,
  DeductionConfig,
  PerformanceSlab,
} from "./types";

export type PolicyContent = { sections: PolicySection[] };

function normaliseContent(raw: unknown): PolicyContent {
  if (raw && typeof raw === "object" && Array.isArray((raw as PolicyContent).sections)) {
    return raw as PolicyContent;
  }
  // Legacy flat { key: value } content — present it as sections.
  if (raw && typeof raw === "object") {
    const sections = Object.entries(raw as Record<string, unknown>)
      .filter(([, v]) => typeof v === "string")
      .map(([k, v]) => ({
        title: k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()),
        body: String(v),
      }));
    if (sections.length) return { sections };
  }
  return DEFAULT_POLICY_CONTENT;
}

export type ActiveKpiPolicy = {
  id: string | null;
  version: number;
  effectiveFrom: string | null;
  publishedAt: string | null;
  monthlyTargetPoints: number;
  annualTargetPoints: number;
  appraisalWeightSystem: number;
  appraisalWeightHuman: number;
  slabs: PerformanceSlab[];
  bonusRules: BonusRule[];
  deductions: DeductionConfig;
  content: PolicyContent;
  isFallback: boolean;
};

const FALLBACK: Omit<ActiveKpiPolicy, "id" | "isFallback"> = {
  version: 0,
  effectiveFrom: null,
  publishedAt: null,
  monthlyTargetPoints: DEFAULT_MONTHLY_TARGET,
  annualTargetPoints: DEFAULT_ANNUAL_TARGET,
  appraisalWeightSystem: DEFAULT_APPRAISAL_WEIGHT_SYSTEM,
  appraisalWeightHuman: DEFAULT_APPRAISAL_WEIGHT_HUMAN,
  slabs: DEFAULT_SLABS,
  bonusRules: DEFAULT_BONUS_RULES,
  deductions: DEFAULT_DEDUCTIONS,
  content: DEFAULT_POLICY_CONTENT,
};

/**
 * The org's currently-published KPI policy, or a built-in fallback when none has
 * been published yet. The engine always has something safe to score against.
 */
export async function getActiveKpiPolicy(orgId: string): Promise<ActiveKpiPolicy> {
  const row = await db.kpiPolicyVersion.findFirst({
    where: { orgId, status: "PUBLISHED" },
    orderBy: { version: "desc" },
  });
  if (!row) return { id: null, isFallback: true, ...FALLBACK };

  return {
    id: row.id,
    isFallback: false,
    version: row.version,
    effectiveFrom: row.effectiveFrom.toISOString(),
    publishedAt: row.publishedAt?.toISOString() ?? null,
    monthlyTargetPoints: row.monthlyTargetPoints,
    annualTargetPoints: row.annualTargetPoints,
    appraisalWeightSystem: row.appraisalWeightSystem,
    appraisalWeightHuman: row.appraisalWeightHuman,
    slabs: (row.slabs as PerformanceSlab[]) ?? DEFAULT_SLABS,
    bonusRules: (row.bonusRules as BonusRule[]) ?? DEFAULT_BONUS_RULES,
    deductions: (row.deductionRules as unknown as DeductionConfig) ?? DEFAULT_DEDUCTIONS,
    content: normaliseContent(row.content),
  };
}

export function isLeaveTypeExempt(
  policy: ActiveKpiPolicy,
  leaveType: { name?: string | null; code?: string | null },
): boolean {
  const needles = policy.deductions.exemptLeaveTypes.map((s) => s.toLowerCase());
  const hay = [leaveType.name, leaveType.code]
    .filter(Boolean)
    .map((s) => String(s).toLowerCase());
  return hay.some((h) => needles.includes(h));
}
