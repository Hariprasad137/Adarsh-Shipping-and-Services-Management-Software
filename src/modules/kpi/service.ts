import { db } from "@/lib/db";
import { writeKpiAudit } from "./audit";
import {
  DEFAULT_BONUS_RULES,
  DEFAULT_DEDUCTIONS,
  DEFAULT_POLICY_CONTENT,
  DEFAULT_SLABS,
} from "./defaults";
import { getActiveKpiPolicy } from "./policy";
import { previousMonth } from "./period";
import type { PointsBasis } from "./types";

// ─── KPI definitions ─────────────────────────────────────────────────────────

export type DefinitionInput = {
  code: string;
  name: string;
  description?: string;
  scope: string;
  departmentId?: string | null;
  roleId?: string | null;
  roleLevel?: string;
  employeeId?: string | null;
  sourceModule: string;
  sourceFunction?: string | null;
  sourceActivity?: string | null;
  measurement: string;
  unit: string;
  direction: string;
  pointsBasis: PointsBasis;
  target?: unknown;
  minPoints?: number | null;
  maxPoints?: number | null;
  frequency?: string;
  isAutomatic: boolean;
  requiresApproval?: boolean;
  weightage?: number;
  effectiveFrom: Date;
  effectiveTo?: Date | null;
  status?: string;
};

export function listDefinitions(
  orgId: string,
  filters?: { departmentId?: string; scope?: string; status?: string; sourceModule?: string },
) {
  return db.kpiDefinition.findMany({
    where: {
      orgId,
      departmentId: filters?.departmentId,
      scope: filters?.scope,
      status: filters?.status,
      sourceModule: filters?.sourceModule,
    },
    orderBy: [{ scope: "asc" }, { code: "asc" }],
    include: { criterionMaps: true, _count: { select: { assignments: true, scores: true } } },
  });
}

export async function createDefinition(
  orgId: string,
  actorId: string,
  input: DefinitionInput,
) {
  const created = await db.kpiDefinition.create({
    data: {
      orgId,
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      description: input.description ?? null,
      scope: input.scope,
      departmentId: input.departmentId ?? null,
      roleId: input.roleId ?? null,
      roleLevel: input.roleLevel ?? "ALL",
      employeeId: input.employeeId ?? null,
      sourceModule: input.sourceModule,
      sourceFunction: input.sourceFunction ?? null,
      sourceActivity: input.sourceActivity ?? null,
      measurement: input.measurement,
      unit: input.unit,
      direction: input.direction,
      pointsBasis: input.pointsBasis as never,
      target: (input.target ?? null) as never,
      minPoints: input.minPoints ?? null,
      maxPoints: input.maxPoints ?? null,
      frequency: input.frequency ?? "MONTHLY",
      isAutomatic: input.isAutomatic,
      requiresApproval: input.requiresApproval ?? false,
      weightage: input.weightage ?? 1,
      effectiveFrom: input.effectiveFrom,
      effectiveTo: input.effectiveTo ?? null,
      status: input.status ?? "ACTIVE",
      createdById: actorId,
    },
  });
  await writeKpiAudit({
    orgId,
    actorId,
    action: "definition.create",
    entityType: "KpiDefinition",
    entityId: created.id,
    after: { code: created.code, name: created.name, scope: created.scope },
  });
  return created;
}

export async function updateDefinition(
  orgId: string,
  actorId: string,
  id: string,
  patch: Partial<DefinitionInput>,
) {
  const before = await db.kpiDefinition.findFirst({ where: { id, orgId } });
  if (!before) throw new Error("KPI definition not found");
  const updated = await db.kpiDefinition.update({
    where: { id },
    data: {
      name: patch.name?.trim(),
      description: patch.description,
      scope: patch.scope,
      departmentId: patch.departmentId,
      roleId: patch.roleId,
      roleLevel: patch.roleLevel,
      sourceModule: patch.sourceModule,
      sourceFunction: patch.sourceFunction,
      sourceActivity: patch.sourceActivity,
      measurement: patch.measurement,
      unit: patch.unit,
      direction: patch.direction,
      pointsBasis: patch.pointsBasis as never,
      target: patch.target as never,
      minPoints: patch.minPoints,
      maxPoints: patch.maxPoints,
      isAutomatic: patch.isAutomatic,
      requiresApproval: patch.requiresApproval,
      weightage: patch.weightage,
      effectiveFrom: patch.effectiveFrom,
      effectiveTo: patch.effectiveTo,
      status: patch.status,
    },
  });
  await writeKpiAudit({
    orgId,
    actorId,
    action: "definition.update",
    entityType: "KpiDefinition",
    entityId: id,
    before: { pointsBasis: before.pointsBasis, weightage: before.weightage, status: before.status },
    after: { pointsBasis: updated.pointsBasis, weightage: updated.weightage, status: updated.status },
  });
  return updated;
}

// ─── policy versions ─────────────────────────────────────────────────────────

export function listPolicyVersions(orgId: string) {
  return db.kpiPolicyVersion.findMany({ where: { orgId }, orderBy: { version: "desc" } });
}

export async function createPolicyDraft(orgId: string, actorId: string) {
  const latest = await db.kpiPolicyVersion.findFirst({
    where: { orgId },
    orderBy: { version: "desc" },
  });
  const nextVersion = (latest?.version ?? 0) + 1;
  return db.kpiPolicyVersion.create({
    data: {
      orgId,
      version: nextVersion,
      status: "DRAFT",
      monthlyTargetPoints: latest?.monthlyTargetPoints ?? 20000,
      annualTargetPoints: latest?.annualTargetPoints ?? 240000,
      appraisalWeightSystem: latest?.appraisalWeightSystem ?? 60,
      appraisalWeightHuman: latest?.appraisalWeightHuman ?? 40,
      slabs: (latest?.slabs ?? DEFAULT_SLABS) as never,
      bonusRules: (latest?.bonusRules ?? DEFAULT_BONUS_RULES) as never,
      deductionRules: (latest?.deductionRules ?? DEFAULT_DEDUCTIONS) as never,
      content: (latest?.content ?? DEFAULT_POLICY_CONTENT) as never,
      effectiveFrom: new Date(),
      createdById: actorId,
    },
  });
}

export async function updatePolicyDraft(
  orgId: string,
  id: string,
  patch: {
    monthlyTargetPoints?: number;
    annualTargetPoints?: number;
    appraisalWeightSystem?: number;
    appraisalWeightHuman?: number;
    slabs?: unknown;
    bonusRules?: unknown;
    deductionRules?: unknown;
    content?: unknown;
    effectiveFrom?: Date;
    notes?: string;
  },
) {
  const row = await db.kpiPolicyVersion.findFirst({ where: { id, orgId } });
  if (!row) throw new Error("Policy version not found");
  if (row.status !== "DRAFT") throw new Error("Only DRAFT policy versions can be edited");
  return db.kpiPolicyVersion.update({
    where: { id },
    data: {
      monthlyTargetPoints: patch.monthlyTargetPoints,
      annualTargetPoints: patch.annualTargetPoints,
      appraisalWeightSystem: patch.appraisalWeightSystem,
      appraisalWeightHuman: patch.appraisalWeightHuman,
      slabs: patch.slabs as never,
      bonusRules: patch.bonusRules as never,
      deductionRules: patch.deductionRules as never,
      content: patch.content as never,
      effectiveFrom: patch.effectiveFrom,
      notes: patch.notes,
    },
  });
}

export async function publishPolicy(orgId: string, actorId: string, id: string) {
  const row = await db.kpiPolicyVersion.findFirst({ where: { id, orgId } });
  if (!row) throw new Error("Policy version not found");
  if (row.status === "PUBLISHED") return row;
  const [, published] = await db.$transaction([
    db.kpiPolicyVersion.updateMany({
      where: { orgId, status: "PUBLISHED" },
      data: { status: "ARCHIVED" },
    }),
    db.kpiPolicyVersion.update({
      where: { id },
      data: { status: "PUBLISHED", publishedAt: new Date(), publishedById: actorId },
    }),
  ]);
  await writeKpiAudit({
    orgId,
    actorId,
    action: "policy.publish",
    entityType: "KpiPolicyVersion",
    entityId: id,
    after: { version: published.version },
  });
  return published;
}

// ─── periods & dashboards ────────────────────────────────────────────────────

export function listPeriods(orgId: string) {
  return db.kpiPeriod.findMany({
    where: { orgId },
    orderBy: [{ year: "desc" }, { month: "desc" }],
    include: { _count: { select: { monthlyResults: true } } },
  });
}

export async function getOrgKpiDashboard(orgId: string, year: number, month: number) {
  const policy = await getActiveKpiPolicy(orgId);
  const period = await db.kpiPeriod.findUnique({
    where: { orgId_year_month: { orgId, year, month } },
  });
  if (!period) {
    return { period: null, policy, totals: null, byDepartment: [], distribution: [], top: [], bottom: [] };
  }
  const results = await db.kpiMonthlyResult.findMany({
    where: { periodId: period.id },
    include: { period: { select: { year: true, month: true } } },
  });
  const empIds = results.map((r) => r.employeeId);
  const users = await db.user.findMany({
    where: { id: { in: empIds } },
    select: { id: true, name: true, email: true, department: { select: { name: true } } },
  });
  const nameOf = new Map(users.map((u) => [u.id, u]));

  const count = results.length;
  const avg = count ? results.reduce((a, r) => a + r.totalPoints, 0) / count : 0;
  const aboveTarget = results.filter((r) => r.aboveTarget).length;

  const deptMap = new Map<string, { name: string; total: number; count: number; above: number }>();
  for (const r of results) {
    const key = r.departmentId ?? "none";
    const name = nameOf.get(r.employeeId)?.department?.name ?? "Unassigned";
    const d = deptMap.get(key) ?? { name, total: 0, count: 0, above: 0 };
    d.total += r.totalPoints;
    d.count += 1;
    if (r.aboveTarget) d.above += 1;
    deptMap.set(key, d);
  }
  const byDepartment = [...deptMap.values()].map((d) => ({
    department: d.name,
    avgPoints: Math.round(d.total / Math.max(1, d.count)),
    employees: d.count,
    aboveTargetPct: Math.round((d.above / Math.max(1, d.count)) * 100),
  }));

  const distMap = new Map<string, number>();
  for (const r of results) {
    const label = r.slabLabel ?? "Unscored";
    distMap.set(label, (distMap.get(label) ?? 0) + 1);
  }
  const distribution = policy.slabs.map((s) => ({
    label: s.label,
    tone: s.tone,
    count: distMap.get(s.label) ?? 0,
  }));

  const sorted = [...results].sort((a, b) => b.totalPoints - a.totalPoints);
  const decorate = (r: (typeof results)[number]) => ({
    employeeId: r.employeeId,
    name: nameOf.get(r.employeeId)?.name ?? "—",
    department: nameOf.get(r.employeeId)?.department?.name ?? "—",
    totalPoints: Math.round(r.totalPoints),
    percentAchieved: r.percentAchieved,
    slabLabel: r.slabLabel,
  });

  return {
    period,
    policy,
    totals: {
      employees: count,
      avgPoints: Math.round(avg),
      aboveTarget,
      aboveTargetPct: count ? Math.round((aboveTarget / count) * 100) : 0,
      target: policy.monthlyTargetPoints,
    },
    byDepartment,
    distribution,
    top: sorted.slice(0, 5).map(decorate),
    bottom: sorted.slice(-5).reverse().map(decorate),
  };
}

export async function getEmployeeMonthly(
  orgId: string,
  employeeId: string,
  year: number,
  month: number,
) {
  const period = await db.kpiPeriod.findUnique({
    where: { orgId_year_month: { orgId, year, month } },
  });
  const policy = await getActiveKpiPolicy(orgId);
  if (!period) return { period: null, policy, result: null, scores: [], prev: null };

  const [result, scores, employee] = await Promise.all([
    db.kpiMonthlyResult.findUnique({
      where: { periodId_employeeId: { periodId: period.id, employeeId } },
    }),
    db.kpiScore.findMany({
      where: { periodId: period.id, employeeId },
      include: { kpiDefinition: { select: { code: true, name: true, isAutomatic: true, sourceModule: true } } },
      orderBy: { netPoints: "desc" },
    }),
    db.user.findUnique({
      where: { id: employeeId },
      select: { id: true, name: true, email: true, department: { select: { name: true } }, designation: true },
    }),
  ]);

  const pm = previousMonth(year, month);
  const prevPeriod = await db.kpiPeriod.findUnique({
    where: { orgId_year_month: { orgId, year: pm.year, month: pm.month } },
  });
  const prev = prevPeriod
    ? await db.kpiMonthlyResult.findUnique({
        where: { periodId_employeeId: { periodId: prevPeriod.id, employeeId } },
        select: { totalPoints: true, slabLabel: true },
      })
    : null;

  return { period, policy, employee, result, scores, prev };
}

export async function getEmployeeAnnual(orgId: string, employeeId: string, year: number) {
  const [pool, months] = await Promise.all([
    db.kpiAnnualPool.findUnique({
      where: { orgId_employeeId_year: { orgId, employeeId, year } },
    }),
    db.kpiMonthlyResult.findMany({
      where: { orgId, employeeId, period: { year } },
      select: {
        totalPoints: true,
        targetPoints: true,
        slabLabel: true,
        status: true,
        period: { select: { month: true } },
      },
      orderBy: { period: { month: "asc" } },
    }),
  ]);
  return { pool, months };
}

// ─── manual entries (≤10% human path + overrides) ────────────────────────────

export async function submitManualEntry(
  orgId: string,
  actorId: string,
  input: {
    periodId: string;
    employeeId: string;
    kpiDefinitionId?: string | null;
    kind: "MANUAL_KPI_SCORE" | "OVERRIDE" | "ADJUSTMENT";
    proposedValue: number;
    reason: string;
    evidenceRefs?: unknown;
    submitterRole: "MANAGER" | "TL" | "HR";
  },
) {
  if (!input.reason?.trim()) throw new Error("A reason is mandatory");
  const period = await db.kpiPeriod.findFirst({ where: { id: input.periodId, orgId } });
  if (!period) throw new Error("KPI period not found");
  if (period.status === "LOCKED") throw new Error("The period is locked");

  let originalValue: number | null = null;
  if (input.kind === "OVERRIDE" && input.kpiDefinitionId) {
    const existing = await db.kpiScore.findUnique({
      where: {
        periodId_employeeId_kpiDefinitionId: {
          periodId: input.periodId,
          employeeId: input.employeeId,
          kpiDefinitionId: input.kpiDefinitionId,
        },
      },
      select: { netPoints: true },
    });
    originalValue = existing?.netPoints ?? null;
  }

  const created = await db.kpiManualEntry.create({
    data: {
      orgId,
      periodId: input.periodId,
      employeeId: input.employeeId,
      kpiDefinitionId: input.kpiDefinitionId ?? null,
      kind: input.kind,
      proposedValue: input.proposedValue,
      originalValue,
      reason: input.reason.trim(),
      evidenceRefs: (input.evidenceRefs ?? null) as never,
      submittedById: actorId,
      submitterRole: input.submitterRole,
      status: input.submitterRole === "HR" ? "APPROVED" : "PENDING",
      reviewedById: input.submitterRole === "HR" ? actorId : null,
      reviewedAt: input.submitterRole === "HR" ? new Date() : null,
    },
  });
  await writeKpiAudit({
    orgId,
    actorId,
    actorRole: input.submitterRole,
    action: `manual.${input.kind.toLowerCase()}`,
    entityType: "KpiManualEntry",
    entityId: created.id,
    periodId: input.periodId,
    employeeId: input.employeeId,
    reason: input.reason,
    before: { originalValue },
    after: { proposedValue: input.proposedValue, status: created.status },
  });
  return created;
}

export async function decideManualEntry(
  orgId: string,
  actorId: string,
  id: string,
  decision: "APPROVED" | "REJECTED",
) {
  const row = await db.kpiManualEntry.findFirst({ where: { id, orgId } });
  if (!row) throw new Error("Manual entry not found");
  const updated = await db.kpiManualEntry.update({
    where: { id },
    data: { status: decision, reviewedById: actorId, reviewedAt: new Date(), hrAudited: true },
  });
  await writeKpiAudit({
    orgId,
    actorId,
    action: `manual.${decision.toLowerCase()}`,
    entityType: "KpiManualEntry",
    entityId: id,
    periodId: row.periodId,
    employeeId: row.employeeId,
    before: { status: row.status },
    after: { status: decision },
  });
  return updated;
}

export function listManualEntries(orgId: string, filters?: { periodId?: string; status?: string }) {
  return db.kpiManualEntry.findMany({
    where: { orgId, periodId: filters?.periodId, status: filters?.status },
    orderBy: { createdAt: "desc" },
  });
}

// ─── criterion mapping (spec §11/§12) ───────────────────────────────────────

export async function suggestCriteriaForDefinition(orgId: string, kpiDefinitionId: string) {
  const def = await db.kpiDefinition.findFirst({ where: { id: kpiDefinitionId, orgId } });
  if (!def) throw new Error("KPI definition not found");
  const criteria = await db.appraisalCriterion.findMany({
    where: { orgId },
    select: { id: true, label: true, code: true, phase: true, group: true },
  });
  const text = `${def.name} ${def.description ?? ""} ${def.sourceFunction ?? ""} ${def.sourceActivity ?? ""}`.toLowerCase();
  const scored = criteria
    .map((c) => {
      const label = c.label.toLowerCase();
      const words = label.split(/\W+/).filter((w) => w.length > 3);
      const hits = words.filter((w) => text.includes(w)).length;
      return { criterion: c, score: hits };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  return scored;
}

export async function upsertCriterionMap(
  orgId: string,
  actorId: string,
  input: { kpiDefinitionId: string; appraisalCriterionId: string; weight?: number; rationale?: string; status?: string },
) {
  const map = await db.kpiCriterionMap.upsert({
    where: {
      kpiDefinitionId_appraisalCriterionId: {
        kpiDefinitionId: input.kpiDefinitionId,
        appraisalCriterionId: input.appraisalCriterionId,
      },
    },
    create: {
      orgId,
      kpiDefinitionId: input.kpiDefinitionId,
      appraisalCriterionId: input.appraisalCriterionId,
      weight: input.weight ?? 1,
      rationale: input.rationale ?? null,
      status: input.status ?? "APPROVED",
      approvedById: actorId,
    },
    update: {
      weight: input.weight,
      rationale: input.rationale,
      status: input.status,
      approvedById: actorId,
    },
  });
  await writeKpiAudit({
    orgId,
    actorId,
    action: "criterion.map",
    entityType: "KpiCriterionMap",
    entityId: map.id,
    after: { kpiDefinitionId: input.kpiDefinitionId, criterionId: input.appraisalCriterionId, status: map.status },
  });
  return map;
}

// ─── integrity dashboard (spec §22) ─────────────────────────────────────────

export function listAnomalies(orgId: string, status?: string) {
  return db.kpiAnomalyFlag.findMany({
    where: { orgId, status: status ?? undefined },
    orderBy: [{ severity: "desc" }, { createdAt: "desc" }],
    take: 200,
  });
}

export async function decideAnomaly(
  orgId: string,
  actorId: string,
  id: string,
  decision: "CONFIRMED" | "DISMISSED" | "REVIEWING",
) {
  const row = await db.kpiAnomalyFlag.findFirst({ where: { id, orgId } });
  if (!row) throw new Error("Anomaly flag not found");
  const updated = await db.kpiAnomalyFlag.update({
    where: { id },
    data: { status: decision, reviewedById: actorId, reviewedAt: new Date() },
  });
  await writeKpiAudit({
    orgId,
    actorId,
    action: `anomaly.${decision.toLowerCase()}`,
    entityType: "KpiAnomalyFlag",
    entityId: id,
    periodId: row.periodId,
    employeeId: row.employeeId,
    before: { status: row.status },
    after: { status: decision },
  });
  return updated;
}

export function listKpiAuditLog(orgId: string, limit = 100) {
  return db.kpiAuditLog.findMany({
    where: { orgId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

// ─── teardown (demo / testing) ──────────────────────────────────────────────

export async function resetKpiScoringData(orgId: string): Promise<void> {
  await db.$transaction([
    db.kpiInputFact.deleteMany({ where: { orgId } }),
    db.kpiScore.deleteMany({ where: { orgId } }),
    db.kpiMonthlyResult.deleteMany({ where: { orgId } }),
    db.kpiAnnualPool.deleteMany({ where: { orgId } }),
    db.kpiManualEntry.deleteMany({ where: { orgId } }),
    db.kpiAnomalyFlag.deleteMany({ where: { orgId } }),
    db.kpiPeriod.deleteMany({ where: { orgId } }),
  ]);
}
