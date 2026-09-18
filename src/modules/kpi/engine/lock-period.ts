import { db } from "@/lib/db";
import { writeKpiAudit } from "../audit";

/**
 * Lock a monthly period (spec §21). Each monthly result gets an immutable
 * `snapshot` of its scores; the period and its facts become read-only. Only a
 * controlled reopen (with a reason + `kpi.period.manage`) can change them again.
 */
export async function lockPeriod(opts: {
  orgId: string;
  periodId: string;
  actorId: string;
  actorRole?: string | null;
  source?: "app" | "api" | "system" | "cron";
}): Promise<{ locked: number }> {
  const period = await db.kpiPeriod.findFirst({
    where: { id: opts.periodId, orgId: opts.orgId },
  });
  if (!period) throw new Error("KPI period not found");
  if (period.status === "LOCKED") return { locked: 0 };

  const now = new Date();

  // 1. Flip the period to LOCKED FIRST. `runPeriod` refuses to touch a LOCKED
  //    period, so nothing can delete the monthly results while we snapshot them.
  await db.kpiPeriod.update({
    where: { id: period.id },
    data: { status: "LOCKED", lockedAt: now, lockedById: opts.actorId },
  });

  // 2. Snapshot each monthly result. One query for all scores, grouped in memory.
  const [results, scores] = await Promise.all([
    db.kpiMonthlyResult.findMany({
      where: { periodId: period.id },
      select: { id: true, employeeId: true },
    }),
    db.kpiScore.findMany({
      where: { periodId: period.id },
      include: { kpiDefinition: { select: { code: true, name: true } } },
    }),
  ]);
  const scoresByEmployee = new Map<string, typeof scores>();
  for (const s of scores) {
    const arr = scoresByEmployee.get(s.employeeId) ?? [];
    arr.push(s);
    scoresByEmployee.set(s.employeeId, arr);
  }

  let locked = 0;
  for (const r of results) {
    const empScores = scoresByEmployee.get(r.employeeId) ?? [];
    try {
      await db.kpiMonthlyResult.update({
        where: { id: r.id },
        data: {
          status: "LOCKED",
          lockedAt: now,
          snapshot: {
            lockedAt: now.toISOString(),
            scores: empScores.map((s) => ({
              kpiCode: s.kpiDefinition.code,
              kpiName: s.kpiDefinition.name,
              rawValue: s.rawValue,
              netPoints: s.netPoints,
              bonusPoints: s.bonusPoints,
              deductionPoints: s.deductionPoints,
              isManual: s.isManual,
              breakdown: s.calcBreakdown,
            })),
          } as never,
        },
      });
      locked += 1;
    } catch (error) {
      // A monthly result removed by a race — benign, nothing to snapshot.
      const code = (error as { code?: string }).code;
      if (code !== "P2025") throw error;
    }
  }

  // 3. Safety net: mark any result the loop missed as LOCKED (without a snapshot
  //    rather than leaving it editable).
  await db.kpiMonthlyResult.updateMany({
    where: { periodId: period.id, status: { not: "LOCKED" } },
    data: { status: "LOCKED", lockedAt: now },
  });

  await writeKpiAudit({
    orgId: opts.orgId,
    actorId: opts.actorId,
    actorRole: opts.actorRole ?? null,
    action: "period.lock",
    entityType: "KpiPeriod",
    entityId: period.id,
    periodId: period.id,
    source: opts.source ?? "app",
    after: { locked, year: period.year, month: period.month },
  });

  return { locked };
}

export async function reopenPeriod(opts: {
  orgId: string;
  periodId: string;
  actorId: string;
  actorRole?: string | null;
  reason: string;
}): Promise<void> {
  const period = await db.kpiPeriod.findFirst({
    where: { id: opts.periodId, orgId: opts.orgId },
  });
  if (!period) throw new Error("KPI period not found");
  if (period.status !== "LOCKED") throw new Error("Only a LOCKED period can be reopened");
  if (!opts.reason?.trim()) throw new Error("A reason is required to reopen a locked period");

  await db.kpiPeriod.update({
    where: { id: period.id },
    data: {
      status: "REOPENED",
      reopenReason: opts.reason,
      reopenedById: opts.actorId,
      lockedAt: null,
      lockedById: null,
    },
  });
  await db.kpiMonthlyResult.updateMany({
    where: { periodId: period.id },
    data: { status: "DRAFT", lockedAt: null },
  });

  await writeKpiAudit({
    orgId: opts.orgId,
    actorId: opts.actorId,
    actorRole: opts.actorRole ?? null,
    action: "period.reopen",
    entityType: "KpiPeriod",
    entityId: period.id,
    periodId: period.id,
    reason: opts.reason,
    before: { status: "LOCKED" },
    after: { status: "REOPENED" },
  });
}
