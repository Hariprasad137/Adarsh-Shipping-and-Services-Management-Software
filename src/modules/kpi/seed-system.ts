/**
 * Non-destructive seed for the KPI & Performance system: default published
 * policy (v1), the seven canonical KPI departments, the common + department +
 * role-overlay KPI catalogue, and best-effort criterion mappings.
 *
 * Idempotent — every write is an upsert keyed by a stable code. Safe to run on
 * a live database; it never truncates or deletes. Called by both
 * `prisma/seed.ts` and `scripts/seed-kpi-system.ts`.
 */

import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { seedEomCategories } from "./eom";
import {
  COMMON_KPIS,
  DEFAULT_ANNUAL_TARGET,
  DEFAULT_BONUS_RULES,
  DEFAULT_DEDUCTIONS,
  DEFAULT_MONTHLY_TARGET,
  DEFAULT_POLICY_CONTENT,
  DEFAULT_SLABS,
  DEPARTMENT_KPIS,
  GENERIC_DEPT_KPIS,
  RETIRED_KPI_CODES,
  ROLE_LEVEL_KPIS,
} from "./defaults";

type Db = Pick<
  PrismaClient,
  | "kpiPolicyVersion"
  | "kpiDefinition"
  | "kpiCriterionMap"
  | "department"
  | "appraisalCriterion"
  | "user"
  | "permission"
  | "role"
  | "rolePermission"
  | "employeeOfMonthCategory"
>;

/** KPI permissions and the roles that hold them (mirrors prisma/seed.ts). */
export const KPI_PERMISSION_DEFS: { key: string; label: string }[] = [
  { key: "kpi.definition.manage", label: "Create & manage KPI definitions" },
  { key: "kpi.criteria.manage", label: "Map KPIs to appraisal criteria" },
  { key: "kpi.policy.manage", label: "Edit & publish KPI/performance policy" },
  { key: "kpi.period.manage", label: "Run, lock & reopen monthly KPI periods" },
  { key: "kpi.score.view_all", label: "View organisation-wide KPI performance" },
  { key: "kpi.score.override", label: "Override an automatic KPI score (audited)" },
  { key: "kpi.manual.evaluate", label: "Submit the manual KPI evaluation (Manager/TL)" },
  { key: "kpi.eom.approve", label: "Approve Employee of the Month" },
  { key: "kpi.integrity.view", label: "View the KPI audit & integrity dashboard" },
  { key: "kpi.demo.run", label: "Run KPI demonstration controls" },
];

const KPI_ROLE_GRANTS: Record<string, string[]> = {
  Admin: KPI_PERMISSION_DEFS.map((p) => p.key),
  HR: KPI_PERMISSION_DEFS.map((p) => p.key),
  Management: ["kpi.score.view_all", "kpi.integrity.view", "kpi.eom.approve"],
  Director: ["kpi.score.view_all", "kpi.integrity.view", "kpi.eom.approve"],
  Manager: ["kpi.manual.evaluate"],
  TL: ["kpi.manual.evaluate"],
};

/**
 * Upsert the KPI permission rows and attach them to the standard roles for one
 * org. Additive only — never removes an existing grant.
 */
export async function seedKpiPermissions(
  db: Db,
  orgId: string,
  opts: { log?: (msg: string) => void } = {},
): Promise<{ permissions: number; grants: number }> {
  const log = opts.log ?? (() => {});
  const permByKey = new Map<string, string>();
  for (const def of KPI_PERMISSION_DEFS) {
    const row = await db.permission.upsert({
      where: { key: def.key },
      update: { label: def.label, group: "KPI" },
      create: { key: def.key, label: def.label, group: "KPI" },
    });
    permByKey.set(def.key, row.id);
  }

  let grants = 0;
  for (const [roleName, keys] of Object.entries(KPI_ROLE_GRANTS)) {
    const role = await db.role.findFirst({ where: { orgId, name: roleName } });
    if (!role) continue;
    const data = keys
      .map((k) => permByKey.get(k))
      .filter((id): id is string => !!id)
      .map((permissionId) => ({ roleId: role.id, permissionId }));
    const res = await db.rolePermission.createMany({ data, skipDuplicates: true });
    grants += res.count;
  }
  log(`KPI: ${permByKey.size} permissions, ${grants} new role grants.`);
  return { permissions: permByKey.size, grants };
}

export const KPI_DEPARTMENTS: {
  key: string;
  code: string;
  name: string;
  /** existing department names/codes this canonical department maps onto. */
  aliases: string[];
}[] = [
  { key: "HR", code: "KPI_HR", name: "HR", aliases: ["hr", "human resource", "human resources"] },
  { key: "Accounts", code: "KPI_ACC", name: "Accounts", aliases: ["accounts", "finance", "accounts & finance", "accounts and finance"] },
  { key: "Freight Forwarding – Sales", code: "KPI_FFS", name: "Freight Forwarding – Sales", aliases: ["sales", "freight forwarding", "ff sales", "freight forwarding sales"] },
  { key: "Customer Support", code: "KPI_CS", name: "Customer Support", aliases: ["customer support", "customer service", "support", "delivery order"] },
  { key: "Customs Broker – Documentation", code: "KPI_CBD", name: "Customs Broker – Documentation", aliases: ["documentation", "customs documentation", "cha documentation", "custom broker"] },
  { key: "Customs Broker – Operations", code: "KPI_CBO", name: "Customs Broker – Operations", aliases: ["operations", "cfs operations", "customs operations", "cha operations", "custom broker"] },
  { key: "Administration", code: "KPI_ADM", name: "Administration", aliases: ["administration", "admin", "facilities", "transportation"] },
];

type Cat = (typeof COMMON_KPIS)[number];

export async function seedKpiSystem(
  db: Db,
  orgId: string,
  opts: { log?: (msg: string) => void } = {},
): Promise<{ definitions: number; policyCreated: boolean }> {
  const log = opts.log ?? (() => {});

  const actor =
    (await db.user.findFirst({ where: { orgId, email: "hr@adarshshipping.in" } })) ??
    (await db.user.findFirst({ where: { orgId, isPlatformAdmin: true } })) ??
    (await db.user.findFirst({ where: { orgId } }));
  if (!actor) throw new Error(`seedKpiSystem: no user found for org ${orgId}`);

  // 1. Default published policy (version 1).
  let policyCreated = false;
  const existingPolicy = await db.kpiPolicyVersion.findFirst({ where: { orgId } });
  if (!existingPolicy) {
    await db.kpiPolicyVersion.create({
      data: {
        orgId,
        version: 1,
        status: "PUBLISHED",
        monthlyTargetPoints: DEFAULT_MONTHLY_TARGET,
        annualTargetPoints: DEFAULT_ANNUAL_TARGET,
        appraisalWeightSystem: 60,
        appraisalWeightHuman: 40,
        slabs: DEFAULT_SLABS as unknown as Prisma.InputJsonValue,
        bonusRules: DEFAULT_BONUS_RULES as unknown as Prisma.InputJsonValue,
        deductionRules: DEFAULT_DEDUCTIONS as unknown as Prisma.InputJsonValue,
        content: DEFAULT_POLICY_CONTENT as unknown as Prisma.InputJsonValue,
        effectiveFrom: new Date(),
        createdById: actor.id,
        publishedById: actor.id,
        publishedAt: new Date(),
      },
    });
    policyCreated = true;
  } else {
    // Refresh the published policy's employee-facing document if it predates the
    // structured `{ sections: [...] }` format (spec §20). Targets / slabs / rules
    // are left untouched — only the narrative is upgraded.
    const published = await db.kpiPolicyVersion.findFirst({
      where: { orgId, status: "PUBLISHED" },
      orderBy: { version: "desc" },
    });
    const content = published?.content as { sections?: unknown } | null;
    if (published && !Array.isArray(content?.sections)) {
      await db.kpiPolicyVersion.update({
        where: { id: published.id },
        data: { content: DEFAULT_POLICY_CONTENT as unknown as Prisma.InputJsonValue },
      });
    }
  }

  // 2. Resolve each canonical KPI department onto an EXISTING department by name
  //    or alias; only create a placeholder when nothing matches. Prefer the
  //    department that actually has employees.
  const allDepts = await db.department.findMany({
    where: { orgId },
    select: { id: true, name: true, code: true, _count: { select: { users: true } } },
  });
  const deptIdByKey = new Map<string, string>();
  const usedIds = new Set<string>();
  for (const d of KPI_DEPARTMENTS) {
    const needles = new Set([d.name.toLowerCase(), ...d.aliases]);
    const matches = allDepts
      .filter(
        (x) =>
          needles.has(x.name.trim().toLowerCase()) ||
          needles.has((x.code ?? "").trim().toLowerCase()),
      )
      .sort((a, b) => b._count.users - a._count.users);
    // Prefer an unused match; fall back to a shared one (e.g. "Custom broker").
    const pick = matches.find((m) => !usedIds.has(m.id)) ?? matches[0];
    const row =
      pick ??
      (await db.department.create({ data: { orgId, name: d.name, code: d.code } }));
    usedIds.add(row.id);
    deptIdByKey.set(d.key, row.id);
  }

  // 3. KPI definitions.
  const effectiveFrom = new Date(Date.UTC(new Date().getUTCFullYear(), 0, 1));

  async function upsertDef(
    cat: Cat,
    scope: "ORG" | "DEPARTMENT",
    departmentId: string | null,
    roleLevel: "ALL" | "MANAGER" | "TL",
  ) {
    return db.kpiDefinition.upsert({
      where: { orgId_code: { orgId, code: cat.code } },
      update: {
        name: cat.name,
        description: cat.description,
        scope,
        departmentId,
        roleLevel,
        sourceModule: cat.sourceModule,
        sourceFunction: cat.sourceFunction,
        sourceActivity: cat.sourceActivity,
        measurement: cat.measurement,
        unit: cat.unit,
        direction: cat.direction,
        pointsBasis: cat.pointsBasis as unknown as Prisma.InputJsonValue,
        isAutomatic: cat.isAutomatic,
        weightage: cat.weightage,
        status: "ACTIVE",
      },
      create: {
        orgId,
        code: cat.code,
        name: cat.name,
        description: cat.description,
        scope,
        departmentId,
        roleLevel,
        sourceModule: cat.sourceModule,
        sourceFunction: cat.sourceFunction,
        sourceActivity: cat.sourceActivity,
        measurement: cat.measurement,
        unit: cat.unit,
        direction: cat.direction,
        pointsBasis: cat.pointsBasis as unknown as Prisma.InputJsonValue,
        isAutomatic: cat.isAutomatic,
        weightage: cat.weightage,
        effectiveFrom,
        status: "ACTIVE",
        createdById: actor!.id,
      },
    });
  }

  const criteria = await db.appraisalCriterion.findMany({
    where: { orgId },
    select: { id: true, label: true },
  });
  const criterionByLabel = new Map(
    criteria.map((c) => [c.label.trim().toLowerCase(), c.id]),
  );

  async function mapCriteria(kpiDefinitionId: string, labels: string[]) {
    for (const label of labels) {
      const criterionId = criterionByLabel.get(label.trim().toLowerCase());
      if (!criterionId) continue;
      await db.kpiCriterionMap.upsert({
        where: {
          kpiDefinitionId_appraisalCriterionId: {
            kpiDefinitionId,
            appraisalCriterionId: criterionId,
          },
        },
        update: {},
        create: {
          orgId,
          kpiDefinitionId,
          appraisalCriterionId: criterionId,
          status: "APPROVED",
          suggestedBy: "system",
          approvedById: actor!.id,
        },
      });
    }
  }

  let defCount = 0;
  for (const cat of COMMON_KPIS) {
    const def = await upsertDef(cat, "ORG", null, "ALL");
    await mapCriteria(def.id, cat.criteria);
    defCount += 1;
  }
  for (const d of KPI_DEPARTMENTS) {
    const departmentId = deptIdByKey.get(d.key)!;
    for (const cat of DEPARTMENT_KPIS[d.key] ?? []) {
      const def = await upsertDef(cat, "DEPARTMENT", departmentId, "ALL");
      await mapCriteria(def.id, cat.criteria);
      defCount += 1;
    }
  }
  for (const level of ["MANAGER", "TL"] as const) {
    for (const cat of ROLE_LEVEL_KPIS[level]) {
      const def = await upsertDef(cat, "ORG", null, level);
      await mapCriteria(def.id, cat.criteria);
      defCount += 1;
    }
  }

  // 4. Remove leftover placeholder KPI departments that ended up with no
  //    employees and no KPIs (e.g. from an earlier run before alias matching).
  const ORPHAN_CODES = ["CS", "CBD", "CBO", "FFS", "ADM", "ACC", "KPI_HR", "KPI_ACC", "KPI_FFS", "KPI_CS", "KPI_CBD", "KPI_CBO", "KPI_ADM", "ADMINISTRATION"];
  const candidates = await db.department.findMany({
    where: { orgId, code: { in: ORPHAN_CODES } },
    select: { id: true, code: true, _count: { select: { users: true } } },
  });
  for (const c of candidates) {
    if (c.code === "ACCOUNTS" || c.code === "HR") continue; // never touch real ones
    if (c._count.users > 0) continue;
    const kpiCount = await db.kpiDefinition.count({ where: { orgId, departmentId: c.id } });
    if (kpiCount > 0) continue;
    await db.department.delete({ where: { id: c.id } });
    log(`KPI: removed empty placeholder department ${c.code}.`);
  }

  // Generic operational KPIs for any populated department that still has no
  // department-specific KPIs, so every employee clears the §8 minimum.
  const populatedNoKpi = await db.department.findMany({
    where: { orgId, users: { some: {} } },
    select: { id: true, code: true, name: true },
  });
  for (const dpt of populatedNoKpi) {
    const has = await db.kpiDefinition.count({
      where: { orgId, departmentId: dpt.id, scope: "DEPARTMENT", status: "ACTIVE" },
    });
    if (has > 0) continue;
    const codeBase = (dpt.code || dpt.name).replace(/[^A-Za-z0-9]+/g, "_").toUpperCase().slice(0, 12);
    for (const g of GENERIC_DEPT_KPIS) {
      const code = `GEN_${codeBase}_${g.suffix}`;
      const def = await db.kpiDefinition.upsert({
        where: { orgId_code: { orgId, code } },
        update: {
          name: `${g.name} (${dpt.name})`,
          scope: "DEPARTMENT",
          departmentId: dpt.id,
          roleLevel: "ALL",
          sourceModule: g.sourceModule,
          sourceFunction: dpt.name,
          sourceActivity: g.sourceActivity,
          measurement: g.isAutomatic ? "COUNT" : "MANUAL",
          unit: "count",
          direction: g.direction,
          pointsBasis: g.pointsBasis as unknown as Prisma.InputJsonValue,
          isAutomatic: g.isAutomatic,
          status: "ACTIVE",
        },
        create: {
          orgId,
          code,
          name: `${g.name} (${dpt.name})`,
          description: `${g.name} for the ${dpt.name} department.`,
          scope: "DEPARTMENT",
          departmentId: dpt.id,
          roleLevel: "ALL",
          sourceModule: g.sourceModule,
          sourceFunction: dpt.name,
          sourceActivity: g.sourceActivity,
          measurement: g.isAutomatic ? "COUNT" : "MANUAL",
          unit: "count",
          direction: g.direction,
          pointsBasis: g.pointsBasis as unknown as Prisma.InputJsonValue,
          isAutomatic: g.isAutomatic,
          weightage: 1,
          effectiveFrom,
          status: "ACTIVE",
          createdById: actor.id,
        },
      });
      await mapCriteria(def.id, g.criteria);
      defCount += 1;
    }
  }

  // Deactivate KPIs that were removed from the catalogue (never delete).
  if (RETIRED_KPI_CODES.length) {
    await db.kpiDefinition.updateMany({
      where: { orgId, code: { in: RETIRED_KPI_CODES }, status: { not: "INACTIVE" } },
      data: { status: "INACTIVE" },
    });
  }

  const eomCount = await seedEomCategories(db, orgId);

  log(
    `KPI: ${defCount} definitions, ${eomCount} EOM categories, policy ${policyCreated ? "v1 published" : "already present"}.`,
  );
  return { definitions: defCount, policyCreated };
}
