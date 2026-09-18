import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getActiveKpiPolicy } from "../policy";
import { consistencyScore, percentAchieved, trendOf } from "../scoring";

/**
 * Rebuild every employee's annual pool for a year from their monthly results
 * (spec §5). Delete + bulk `createMany` — one write pass, ranks folded in.
 */
export async function recomputeAnnualPool(orgId: string, year: number): Promise<void> {
  const policy = await getActiveKpiPolicy(orgId);
  const results = await db.kpiMonthlyResult.findMany({
    where: { orgId, period: { year } },
    select: { employeeId: true, totalPoints: true, period: { select: { month: true } } },
  });

  const byEmployee = new Map<string, Array<{ month: number; points: number }>>();
  for (const r of results) {
    const arr = byEmployee.get(r.employeeId) ?? [];
    arr.push({ month: r.period.month, points: r.totalPoints });
    byEmployee.set(r.employeeId, arr);
  }
  if (byEmployee.size === 0) {
    await db.kpiAnnualPool.deleteMany({ where: { orgId, year } });
    return;
  }

  const annualTarget = policy.annualTargetPoints;
  const perMonthTarget = policy.monthlyTargetPoints;

  const empMeta = await db.user.findMany({
    where: { id: { in: [...byEmployee.keys()] } },
    select: { id: true, departmentId: true },
  });
  const deptOf = new Map(empMeta.map((e) => [e.id, e.departmentId ?? "none"]));

  const rows: (Prisma.KpiAnnualPoolCreateManyInput & { totalPoints: number; _dept: string })[] = [];
  for (const [employeeId, months] of byEmployee) {
    months.sort((a, b) => a.month - b.month);
    const totals = months.map((m) => m.points);
    const total = totals.reduce((a, b) => a + b, 0);
    const monthsScored = months.length;
    const monthsAbove = months.filter((m) => m.points >= perMonthTarget).length;
    const best = months.reduce((a, b) => (b.points > a.points ? b : a));
    const worst = months.reduce((a, b) => (b.points < a.points ? b : a));
    rows.push({
      orgId,
      employeeId,
      year,
      totalPoints: total,
      annualTarget,
      percentAchieved: percentAchieved(total, annualTarget),
      avgMonthly: monthsScored ? total / monthsScored : 0,
      monthsScored,
      monthsAbove,
      monthsBelow: monthsScored - monthsAbove,
      bestMonth: best.month,
      bestMonthPoints: best.points,
      worstMonth: worst.month,
      worstMonthPoints: worst.points,
      consistencyScore: consistencyScore(totals),
      trend: trendOf(totals),
      _dept: deptOf.get(employeeId) ?? "none",
    });
  }

  // Department ranks (in memory).
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const g = groups.get(r._dept) ?? [];
    g.push(r);
    groups.set(r._dept, g);
  }
  for (const g of groups.values()) {
    g.sort((a, b) => b.totalPoints - a.totalPoints);
    g.forEach((r, i) => (r.deptRank = i + 1));
  }

  await db.$transaction([
    db.kpiAnnualPool.deleteMany({ where: { orgId, year } }),
    db.kpiAnnualPool.createMany({
      data: rows.map(({ _dept, ...r }) => {
        void _dept;
        return r;
      }),
    }),
  ]);
}
