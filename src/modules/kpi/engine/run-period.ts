import { createHash } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { writeKpiAudit } from "../audit";
import { getActiveKpiPolicy } from "../policy";
import { ensureKpiPeriod, isPeriodMutable, monthBounds } from "../period";
import {
  applyBonusRules,
  percentAchieved,
  resolveSlab,
  scoreKpi,
} from "../scoring";
import type { CollectorDefinition, PointsBasis } from "../types";
import { COLLECTORS } from "./collectors";
import { detectAnomalies } from "./anomaly";
import { recomputeAnnualPool } from "./annual";
import {
  applicableDefinitions,
  loadOrgEmployees,
  validateCoverage,
} from "./resolve-assignments";

const BACKDATE_GRACE_DAYS = 7;
const CHUNK = 1000;

function dedupeHash(key: string): string {
  return createHash("sha256").update(key).digest("hex").slice(0, 32);
}

const j = (v: unknown): Prisma.InputJsonValue | typeof Prisma.JsonNull =>
  v == null ? Prisma.JsonNull : (v as Prisma.InputJsonValue);

async function createManyChunked<T>(
  model: { createMany: (a: { data: T[]; skipDuplicates?: boolean }) => Promise<unknown> },
  rows: T[],
): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK) {
    await model.createMany({ data: rows.slice(i, i + CHUNK), skipDuplicates: true });
  }
}

/** In-place dense ranking (1 = highest total) within groups. */
function rankInPlace<T extends { totalPoints: number }>(
  rows: T[],
  key: (r: T) => string,
  set: (r: T, rank: number) => void,
): void {
  const groups = new Map<string, T[]>();
  for (const r of rows) {
    const g = groups.get(key(r)) ?? [];
    g.push(r);
    groups.set(key(r), g);
  }
  for (const g of groups.values()) {
    g.sort((a, b) => b.totalPoints - a.totalPoints);
    g.forEach((r, i) => set(r, i + 1));
  }
}

type RunOptions = {
  orgId: string;
  year: number;
  month: number;
  actorId?: string | null;
  source?: "app" | "api" | "system" | "cron";
  reason?: string | null;
};

export type RunPeriodResult = {
  periodId: string;
  employeesScored: number;
  factsWritten: number;
  scoresWritten: number;
  unmeasuredKpis: number;
  anomaliesFlagged: number;
  warnings: ReturnType<typeof validateCoverage>[];
};

/**
 * Collect → score → roll up one org + month. Idempotent while the period is
 * mutable; refuses to touch a LOCKED period. Writes are bulk `createMany` after
 * clearing the period's prior computed rows (safe: the period is mutable here).
 */
export async function runPeriod(opts: RunOptions): Promise<RunPeriodResult> {
  const { orgId, year, month } = opts;
  const period = await ensureKpiPeriod(orgId, year, month);
  if (!isPeriodMutable(period.status)) {
    throw new Error(
      `KPI period ${year}-${month} is ${period.status}; unlock it before re-running.`,
    );
  }
  const wasReopened = period.status === "REOPENED";

  await db.kpiPeriod.update({
    where: { id: period.id },
    data: { status: "CALCULATING", lastRunAt: new Date() },
  });

  try {
    const { start: periodStart, end: periodEnd } = monthBounds(year, month);
    const backdateCutoff = new Date(periodEnd);
    backdateCutoff.setUTCDate(backdateCutoff.getUTCDate() + BACKDATE_GRACE_DAYS);

    const policy = await getActiveKpiPolicy(orgId);
    const employees = await loadOrgEmployees(orgId);
    const defs = await db.kpiDefinition.findMany({
      where: { orgId, status: "ACTIVE" },
    });
    const defById = new Map(defs.map((d) => [d.id, d]));

    const collectorDefs: CollectorDefinition[] = defs.map((d) => ({
      id: d.id,
      code: d.code,
      sourceModule: d.sourceModule,
      sourceActivity: d.sourceActivity,
      measurement: d.measurement as CollectorDefinition["measurement"],
      unit: d.unit,
      pointsBasis: d.pointsBasis as unknown as PointsBasis,
      target: d.target,
    }));

    const ctx = {
      orgId,
      periodId: period.id,
      periodStart,
      periodEnd,
      backdateCutoff,
      employees: employees.map((e) => ({
        id: e.id,
        departmentId: e.departmentId,
        roleIds: e.roleIds,
        roleLevel: e.roleLevel,
      })),
      definitions: collectorDefs,
    };

    // 1. Collect raw facts from every source module.
    const facts = (await Promise.all(COLLECTORS.map((c) => c.collect(ctx)))).flat();

    const approvedManual = await db.kpiManualEntry.findMany({
      where: { orgId, periodId: period.id, status: "APPROVED" },
    });

    // 2. Clear this period's prior computed rows (mutable-guarded above), then
    //    rebuild in bulk.
    await db.$transaction([
      db.kpiInputFact.deleteMany({ where: { periodId: period.id } }),
      db.kpiScore.deleteMany({ where: { periodId: period.id } }),
      db.kpiMonthlyResult.deleteMany({ where: { periodId: period.id } }),
    ]);

    const factRows: Prisma.KpiInputFactCreateManyInput[] = facts.map((f) => ({
      orgId,
      periodId: period.id,
      employeeId: f.employeeId,
      kpiDefinitionId: f.kpiDefinitionId,
      metricValue: f.metricValue,
      unit: f.unit,
      sourceModule: f.sourceModule,
      sourceRef: j(f.sourceRef),
      dedupeHash: dedupeHash(
        `${period.id}:${f.kpiDefinitionId}:${f.employeeId}:${f.dedupeKey}`,
      ),
      meta: j(f.meta),
    }));
    await createManyChunked(db.kpiInputFact, factRows);
    const factsWritten = factRows.length;

    const factIndex = new Map<string, number>();
    for (const f of facts) factIndex.set(`${f.employeeId}:${f.kpiDefinitionId}`, f.metricValue);

    const warnings: RunPeriodResult["warnings"] = [];
    let totalUnmeasured = 0;
    const scoreRows: Prisma.KpiScoreCreateManyInput[] = [];
    const resultRows: (Prisma.KpiMonthlyResultCreateManyInput & { totalPoints: number })[] = [];

    for (const emp of employees) {
      const applicable = applicableDefinitions(emp, defs, periodEnd);
      const warning = validateCoverage(emp, applicable);
      if (warning) warnings.push(warning);

      const empManual = approvedManual.filter((m) => m.employeeId === emp.id);
      const allocationByCode: Record<string, number> = {};
      const metricByCode: Record<string, number> = {};
      let total = 0;
      let bonusTotal = 0;
      let deductionTotal = 0;
      let unmeasured = 0;

      // 3a. Score each applicable KPI.
      for (const def of applicable) {
        const factKey = `${emp.id}:${def.id}`;
        const hasSignal = factIndex.has(factKey);
        const override = empManual.find(
          (m) => m.kind === "OVERRIDE" && m.kpiDefinitionId === def.id,
        );
        const pb = def.pointsBasis as unknown as PointsBasis;

        // Automatic KPI with no collector / no fact → UNMEASURED: recorded as 0
        // and excluded from the total (spec §7 anti-inflation).
        if (def.isAutomatic && !hasSignal && !override) {
          scoreRows.push({
            orgId,
            periodId: period.id,
            employeeId: emp.id,
            kpiDefinitionId: def.id,
            rawValue: 0,
            allocationPoints: pb.allocationPoints ?? 0,
            earnedPoints: 0,
            netPoints: 0,
            calcBreakdown: j([{ label: "No data collected for this period", points: 0 }]),
          });
          unmeasured += 1;
          continue;
        }

        const raw = factIndex.get(factKey) ?? 0;
        let outcome = scoreKpi({
          rawValue: raw,
          pointsBasis: pb,
          minPoints: def.minPoints,
          maxPoints: def.maxPoints,
        });
        const isManual = !!override;
        if (override) {
          const net = override.proposedValue;
          outcome = {
            ...outcome,
            earnedPoints: net,
            bonusPoints: 0,
            deductionPoints: Math.max(0, (pb.allocationPoints ?? 0) - net),
            netPoints: net,
            breakdown: [{ label: "Manager/HR override", points: net, note: override.reason }],
          };
        }

        allocationByCode[def.code] = outcome.allocationPoints;
        metricByCode[def.code] = raw;
        total += outcome.netPoints;
        bonusTotal += outcome.bonusPoints;
        deductionTotal += outcome.deductionPoints;

        scoreRows.push({
          orgId,
          periodId: period.id,
          employeeId: emp.id,
          kpiDefinitionId: def.id,
          rawValue: raw,
          allocationPoints: outcome.allocationPoints,
          earnedPoints: outcome.earnedPoints,
          bonusPoints: outcome.bonusPoints,
          deductionPoints: outcome.deductionPoints,
          netPoints: outcome.netPoints,
          calcBreakdown: j(outcome.breakdown),
          isManual,
        });
      }

      // 3b. Standalone manual KPI scores (the ≤10% human path, spec §7/§23).
      const seenKpi = new Set(scoreRows.filter((s) => s.employeeId === emp.id).map((s) => s.kpiDefinitionId));
      for (const m of empManual.filter((x) => x.kind === "MANUAL_KPI_SCORE")) {
        total += m.proposedValue;
        if (m.kpiDefinitionId && defById.has(m.kpiDefinitionId) && !seenKpi.has(m.kpiDefinitionId)) {
          scoreRows.push({
            orgId,
            periodId: period.id,
            employeeId: emp.id,
            kpiDefinitionId: m.kpiDefinitionId,
            rawValue: m.proposedValue,
            earnedPoints: m.proposedValue,
            netPoints: m.proposedValue,
            isManual: true,
            calcBreakdown: j([
              { label: `Manual (${m.submitterRole})`, points: m.proposedValue, note: m.reason },
            ]),
          });
          seenKpi.add(m.kpiDefinitionId);
        }
      }

      // 3c. Period-level commitment bonuses (spec §15).
      const bonus = applyBonusRules({
        rules: policy.bonusRules,
        allocationByKpiCode: allocationByCode,
        metricByKpiCode: metricByCode,
      });
      total += bonus.total;
      bonusTotal += bonus.total;

      // 3d. Adjustments (kind ADJUSTMENT).
      for (const m of empManual.filter((x) => x.kind === "ADJUSTMENT")) total += m.proposedValue;

      const target = policy.monthlyTargetPoints;
      const slab = resolveSlab(total, policy.slabs);
      const autoCount = applicable.filter((d) => d.isAutomatic).length - unmeasured;
      if (unmeasured > 0 && warning) {
        warning.issues.push(`${unmeasured} KPI(s) had no data source (excluded)`);
      } else if (unmeasured > 0) {
        warnings.push({
          employeeId: emp.id,
          name: emp.name,
          kpiCount: applicable.length,
          autoKpiCount: autoCount,
          issues: [`${unmeasured} KPI(s) had no data source (excluded)`],
        });
      }
      totalUnmeasured += unmeasured;

      resultRows.push({
        orgId,
        periodId: period.id,
        employeeId: emp.id,
        departmentId: emp.departmentId,
        roleId: emp.roleIds[0] ?? null,
        roleLevel: emp.roleLevel,
        totalPoints: total,
        targetPoints: target,
        percentAchieved: percentAchieved(total, target),
        slabLabel: slab?.label ?? null,
        bonusTotal,
        deductionTotal,
        aboveTarget: total >= target,
        kpiCount: applicable.length,
        autoKpiCount: autoCount,
        status: "DRAFT",
      });
    }

    // 3e. Second pass — team-rollup KPIs for Managers / TLs, now that every
    //     report has a score (spec §10). Replaces the unmeasured placeholders.
    const rollupDefs = defs.filter(
      (d) =>
        d.sourceModule === "kpi" &&
        ["team-target-ratio", "team-timeliness-ratio"].includes(d.sourceActivity ?? ""),
    );
    if (rollupDefs.length) {
      const orgUsers = await db.user.findMany({
        where: { orgId, active: true },
        select: { id: true, managerId: true, tlId: true },
      });
      const reportsOf = new Map<string, string[]>();
      for (const u of orgUsers) {
        for (const boss of [u.managerId, u.tlId]) {
          if (!boss) continue;
          const arr = reportsOf.get(boss) ?? [];
          arr.push(u.id);
          reportsOf.set(boss, arr);
        }
      }
      const resultByEmp = new Map(resultRows.map((r) => [r.employeeId, r]));
      for (const emp of employees) {
        if (emp.roleLevel !== "MANAGER" && emp.roleLevel !== "TL") continue;
        const myResult = resultByEmp.get(emp.id);
        if (!myResult) continue;
        const reportResults = (reportsOf.get(emp.id) ?? [])
          .map((id) => resultByEmp.get(id))
          .filter((r): r is (typeof resultRows)[number] => !!r);
        if (reportResults.length === 0) continue;

        for (const def of applicableDefinitions(emp, rollupDefs, periodEnd)) {
          const metric =
            def.sourceActivity === "team-timeliness-ratio"
              ? reportResults.filter((r) => r.aboveTarget).length / reportResults.length
              : reportResults.reduce((s, r) => s + (r.percentAchieved ?? 0) / 100, 0) /
                reportResults.length;
          const outcome = scoreKpi({
            rawValue: metric,
            pointsBasis: def.pointsBasis as unknown as PointsBasis,
            minPoints: def.minPoints,
            maxPoints: def.maxPoints,
          });
          const idx = scoreRows.findIndex(
            (s) => s.employeeId === emp.id && s.kpiDefinitionId === def.id,
          );
          const prevNet = idx >= 0 ? (scoreRows[idx].netPoints ?? 0) : 0;
          const row = {
            orgId,
            periodId: period.id,
            employeeId: emp.id,
            kpiDefinitionId: def.id,
            rawValue: Math.round(metric * 1000) / 1000,
            allocationPoints: outcome.allocationPoints,
            earnedPoints: outcome.earnedPoints,
            bonusPoints: outcome.bonusPoints,
            deductionPoints: outcome.deductionPoints,
            netPoints: outcome.netPoints,
            calcBreakdown: j([
              ...outcome.breakdown,
              { label: `${reportResults.length} reporting employees`, points: 0 },
            ]),
            isManual: false,
          };
          if (idx >= 0) {
            scoreRows[idx] = row;
            myResult.autoKpiCount = (myResult.autoKpiCount ?? 0) + 1;
            totalUnmeasured -= 1;
          } else {
            scoreRows.push(row);
          }
          myResult.totalPoints += outcome.netPoints - prevNet;
        }

        myResult.percentAchieved = percentAchieved(myResult.totalPoints, myResult.targetPoints ?? 20000);
        const slabAfter = resolveSlab(myResult.totalPoints, policy.slabs);
        myResult.slabLabel = slabAfter?.label ?? null;
        myResult.aboveTarget = myResult.totalPoints >= (myResult.targetPoints ?? 20000);
      }
    }

    // 4. Ranks (computed in memory, no extra queries).
    rankInPlace(resultRows, (r) => r.departmentId ?? "none", (r, rank) => (r.deptRank = rank));
    rankInPlace(resultRows, (r) => r.roleLevel ?? "none", (r, rank) => (r.roleRank = rank));

    await createManyChunked(db.kpiScore, scoreRows);
    await createManyChunked(db.kpiMonthlyResult, resultRows);
    const employeesScored = resultRows.length;
    const scoresWritten = scoreRows.length;

    // 5. Annual pool for everyone scored this year.
    await recomputeAnnualPool(orgId, year);

    // 6. Anti-manipulation heuristics (spec §22).
    const anomalies = await detectAnomalies({
      orgId,
      periodId: period.id,
      year,
      month,
      periodEnd,
    });

    await db.kpiPeriod.update({
      where: { id: period.id },
      data: { status: wasReopened ? "REOPENED" : "OPEN", lastRunAt: new Date() },
    });

    await writeKpiAudit({
      orgId,
      actorId: opts.actorId ?? null,
      action: "period.run",
      entityType: "KpiPeriod",
      entityId: period.id,
      periodId: period.id,
      source: opts.source ?? "app",
      reason: opts.reason ?? null,
      after: {
        employeesScored,
        factsWritten,
        scoresWritten,
        unmeasuredKpis: totalUnmeasured,
        anomaliesFlagged: anomalies,
        warnings: warnings.length,
      },
    });

    return {
      periodId: period.id,
      employeesScored,
      factsWritten,
      scoresWritten,
      unmeasuredKpis: totalUnmeasured,
      anomaliesFlagged: anomalies,
      warnings,
    };
  } catch (error) {
    await db.kpiPeriod.update({
      where: { id: period.id },
      data: { status: wasReopened ? "REOPENED" : "OPEN" },
    });
    throw error;
  }
}
