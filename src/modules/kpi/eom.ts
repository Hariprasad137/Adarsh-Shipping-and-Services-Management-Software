/**
 * Phase 6 — Employee of the Month (spec §19). Auto-computes candidates from a
 * scored period, HR approves, then publishes to the Announcements module. Award
 * history is retained.
 */

import type { PrismaClient } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { writeKpiAudit } from "./audit";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type EomDefaultCategory = {
  code: string;
  label: string;
  description: string;
  metric: "OVERALL_POINTS" | "KPI_SUBSET" | "PRODUCTIVITY";
  kpiCodes: string[];
  minEligiblePct: number;
  order: number;
};

export const DEFAULT_EOM_CATEGORIES: EomDefaultCategory[] = [
  {
    code: "OVERALL",
    label: "Overall Performer of the Month",
    description: "Highest overall monthly KPI score.",
    metric: "OVERALL_POINTS",
    kpiCodes: [],
    minEligiblePct: 95,
    order: 1,
  },
  {
    code: "PRODUCTIVITY",
    label: "Productivity Champion",
    description: "Strongest output across task, lead and job-handling KPIs.",
    metric: "KPI_SUBSET",
    kpiCodes: ["TASK_COMPLETION", "SALES_LEADS", "OPS_JOBS_HANDLED", "DOC_PROCESSED", "ADM_TASKS"],
    minEligiblePct: 88,
    order: 2,
  },
  {
    code: "CUSTOMER",
    label: "Customer Service Champion",
    description: "Best customer-facing performance — cases, follow-ups, response.",
    metric: "KPI_SUBSET",
    kpiCodes: ["CS_CASES_RESOLVED", "CS_FOLLOWUPS", "SALES_FOLLOWUPS", "SALES_CONVERSION"],
    minEligiblePct: 88,
    order: 3,
  },
  {
    code: "OPERATIONS",
    label: "Operational Excellence Award",
    description: "Cleanest operational delivery — closures, filings, timeliness.",
    metric: "KPI_SUBSET",
    kpiCodes: ["OPS_JOB_CLOSURE", "DOC_FILING", "OPS_JOBS_HANDLED", "TASK_TIMELINESS"],
    minEligiblePct: 88,
    order: 4,
  },
];

export async function seedEomCategories(
  db2: Pick<PrismaClient, "employeeOfMonthCategory">,
  orgId: string,
): Promise<number> {
  let n = 0;
  for (const c of DEFAULT_EOM_CATEGORIES) {
    await db2.employeeOfMonthCategory.upsert({
      where: { orgId_code: { orgId, code: c.code } },
      update: { label: c.label, description: c.description, metric: c.metric, kpiCodes: c.kpiCodes, minEligiblePct: c.minEligiblePct, order: c.order },
      create: { orgId, code: c.code, label: c.label, description: c.description, metric: c.metric, kpiCodes: c.kpiCodes, minEligiblePct: c.minEligiblePct, order: c.order },
    });
    n += 1;
  }
  return n;
}

export async function computeEomCandidates(
  orgId: string,
  periodId: string,
  actorId?: string | null,
): Promise<{ categories: number; candidates: number }> {
  const period = await db.kpiPeriod.findFirstOrThrow({ where: { id: periodId, orgId } });
  const categories = await db.employeeOfMonthCategory.findMany({
    where: { orgId, active: true },
    orderBy: { order: "asc" },
  });

  const results = await db.kpiMonthlyResult.findMany({
    where: { periodId },
    select: { employeeId: true, departmentId: true, totalPoints: true, percentAchieved: true },
  });
  if (results.length === 0) return { categories: categories.length, candidates: 0 };

  // Exclude anyone with a CONFIRMED integrity flag for this period.
  const flagged = new Set(
    (
      await db.kpiAnomalyFlag.findMany({
        where: { orgId, periodId, status: "CONFIRMED", employeeId: { not: null } },
        select: { employeeId: true },
      })
    )
      .map((f) => f.employeeId)
      .filter(Boolean) as string[],
  );

  const scores = await db.kpiScore.findMany({
    where: { periodId },
    select: { employeeId: true, netPoints: true, kpiDefinition: { select: { code: true } } },
  });
  const subsetScore = (employeeId: string, codes: string[]) =>
    scores
      .filter((s) => s.employeeId === employeeId && codes.includes(s.kpiDefinition.code))
      .reduce((a, s) => a + s.netPoints, 0);

  const users = await db.user.findMany({
    where: { id: { in: results.map((r) => r.employeeId) } },
    select: { id: true, name: true, department: { select: { name: true } } },
  });
  const nameOf = new Map(users.map((u) => [u.id, u]));

  let candidates = 0;
  for (const cat of categories) {
    let pool = results.filter(
      (r) => !flagged.has(r.employeeId) && r.percentAchieved >= cat.minEligiblePct,
    );
    if (cat.departmentId) pool = pool.filter((r) => r.departmentId === cat.departmentId);
    if (pool.length === 0) {
      await db.employeeOfMonthAward.deleteMany({
        where: { periodId, categoryId: cat.id, status: "CANDIDATE" },
      });
      continue;
    }

    const ranked = pool
      .map((r) => ({
        employeeId: r.employeeId,
        score:
          cat.metric === "OVERALL_POINTS"
            ? r.totalPoints
            : subsetScore(r.employeeId, cat.kpiCodes),
        pct: r.percentAchieved,
      }))
      .sort((a, b) => b.score - a.score);
    const winner = ranked[0];
    if (winner.score <= 0) continue;

    const u = nameOf.get(winner.employeeId);
    const citation = `${u?.name ?? "Employee"} (${u?.department?.name ?? "—"}) — ${cat.label} for ${MONTHS[period.month - 1]} ${period.year}, with a monthly KPI score of ${Math.round(
      results.find((r) => r.employeeId === winner.employeeId)?.totalPoints ?? 0,
    ).toLocaleString()} points (${winner.pct}% of target).`;

    const existing = await db.employeeOfMonthAward.findUnique({
      where: { periodId_categoryId: { periodId, categoryId: cat.id } },
    });
    if (existing && existing.status !== "CANDIDATE") continue; // don't overwrite approved/published

    await db.employeeOfMonthAward.upsert({
      where: { periodId_categoryId: { periodId, categoryId: cat.id } },
      update: { employeeId: winner.employeeId, score: winner.score, citation, status: "CANDIDATE" },
      create: { orgId, periodId, categoryId: cat.id, employeeId: winner.employeeId, score: winner.score, citation, status: "CANDIDATE" },
    });
    candidates += 1;
  }

  await writeKpiAudit({
    orgId,
    actorId: actorId ?? null,
    action: "eom.compute",
    entityType: "KpiPeriod",
    entityId: periodId,
    periodId,
    after: { categories: categories.length, candidates },
  });
  return { categories: categories.length, candidates };
}

export async function decideEomAward(
  orgId: string,
  actorId: string,
  id: string,
  decision: "APPROVED" | "REJECTED",
) {
  const award = await db.employeeOfMonthAward.findFirst({ where: { id, orgId } });
  if (!award) throw new Error("Award not found");
  const updated = await db.employeeOfMonthAward.update({
    where: { id },
    data: { status: decision, approvedById: actorId },
  });
  await writeKpiAudit({
    orgId,
    actorId,
    action: `eom.${decision.toLowerCase()}`,
    entityType: "EmployeeOfMonthAward",
    entityId: id,
    periodId: award.periodId,
    employeeId: award.employeeId,
    before: { status: award.status },
    after: { status: decision },
  });
  return updated;
}

/** Publish an APPROVED award to the Announcements module (spec §19). */
export async function publishEomAward(orgId: string, actorId: string, id: string) {
  const award = await db.employeeOfMonthAward.findFirst({
    where: { id, orgId },
    include: { category: true },
  });
  if (!award) throw new Error("Award not found");
  if (award.status !== "APPROVED") throw new Error("Only an APPROVED award can be published");

  const period = await db.kpiPeriod.findFirstOrThrow({ where: { id: award.periodId } });
  const emp = await db.user.findUnique({
    where: { id: award.employeeId },
    select: { name: true, department: { select: { name: true } } },
  });
  const monthLabel = `${MONTHS[period.month - 1]} ${period.year}`;

  const announcement = await db.announcement.create({
    data: {
      orgId,
      title: `Employee of the Month — ${monthLabel}`,
      body: `Congratulations to ${emp?.name ?? "our colleague"} for achieving the highest performance in ${award.category.label}, with a monthly KPI score of ${Math.round(
        award.score,
      ).toLocaleString()} and outstanding performance in ${emp?.department?.name ?? "their department"}.`,
      audience: emp?.department?.name ? { departmentName: emp.department.name } : undefined,
      publishedAt: new Date(),
      createdById: actorId,
    },
  });

  const updated = await db.employeeOfMonthAward.update({
    where: { id },
    data: { status: "PUBLISHED", announcementId: announcement.id, publishedAt: new Date() },
  });
  await writeKpiAudit({
    orgId,
    actorId,
    action: "eom.publish",
    entityType: "EmployeeOfMonthAward",
    entityId: id,
    periodId: award.periodId,
    employeeId: award.employeeId,
    after: { announcementId: announcement.id },
  });
  return updated;
}

export function listEomAwards(orgId: string) {
  return db.employeeOfMonthAward.findMany({
    where: { orgId },
    orderBy: { createdAt: "desc" },
    include: { category: { select: { label: true } } },
    take: 100,
  });
}
