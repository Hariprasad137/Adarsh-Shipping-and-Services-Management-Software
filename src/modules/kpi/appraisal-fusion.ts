/**
 * Phase 4 — fuse system KPI performance (default 60%) with human appraisal
 * evaluation (default 40%) into a single transparent appraisal figure (spec §6),
 * plus an evidence-based management recommendation (spec §18 / §34).
 *
 * Read-only. Does NOT modify the AMS hike engine — it reads
 * `computeAppraisalScore` for the human side and `KpiMonthlyResult` /
 * `KpiAnnualPool` for the system side.
 */

import { db } from "@/lib/db";
import { computeAppraisalScore } from "@/modules/ams/service";
import { writeKpiAudit } from "./audit";
import { getActiveKpiPolicy } from "./policy";

/** Over-achievement above 100% of target still counts, but is capped here so
 *  the system half cannot run away from the human half. */
const SYSTEM_SCORE_CAP = 110;

export type FusedAppraisalScore = {
  appraisalId: string;
  employeeId: string;
  windowStart: Date;
  windowEnd: Date;
  monthsIncluded: number;
  systemScorePct: number | null;
  humanScorePct: number | null;
  weightSystem: number;
  weightHuman: number;
  finalScorePct: number | null;
  recommendation: string;
  breakdown: {
    system: { label: string; value: number }[];
    human: { label: string; value: number | null }[];
    formula: string;
  };
};

function monthKey(d: Date) {
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

export async function computeFusedAppraisalScore(
  orgId: string,
  appraisalId: string,
  actorId?: string | null,
): Promise<FusedAppraisalScore> {
  const appraisal = await db.appraisal.findUniqueOrThrow({
    where: { id: appraisalId },
    select: { id: true, employeeId: true, dueDate: true },
  });

  // 12-month window ending in the appraisal's due month.
  const end = new Date(
    Date.UTC(appraisal.dueDate.getUTCFullYear(), appraisal.dueDate.getUTCMonth() + 1, 0),
  );
  const start = new Date(
    Date.UTC(appraisal.dueDate.getUTCFullYear(), appraisal.dueDate.getUTCMonth() - 11, 1),
  );

  const monthly = await db.kpiMonthlyResult.findMany({
    where: {
      orgId,
      employeeId: appraisal.employeeId,
      period: {
        OR: buildMonthFilter(start, end),
      },
    },
    select: {
      percentAchieved: true,
      totalPoints: true,
      aboveTarget: true,
      period: { select: { year: true, month: true } },
    },
  });

  const policy = await getActiveKpiPolicy(orgId);
  const weightSystem = policy.appraisalWeightSystem;
  const weightHuman = policy.appraisalWeightHuman;

  const monthsIncluded = monthly.length;
  const systemScorePct =
    monthsIncluded > 0
      ? Math.min(
          SYSTEM_SCORE_CAP,
          Math.round(
            (monthly.reduce((s, m) => s + m.percentAchieved, 0) / monthsIncluded) * 10,
          ) / 10,
        )
      : null;

  const human = await computeAppraisalScore(appraisalId).catch(() => null);
  const humanScorePct =
    human?.finalNormalized != null ? Math.round(human.finalNormalized * 10) / 10 : null;

  let finalScorePct: number | null = null;
  if (systemScorePct != null && humanScorePct != null) {
    finalScorePct =
      Math.round(
        (systemScorePct * (weightSystem / 100) + humanScorePct * (weightHuman / 100)) * 10,
      ) / 10;
  } else if (systemScorePct != null) {
    finalScorePct = systemScorePct;
  } else if (humanScorePct != null) {
    finalScorePct = humanScorePct;
  }

  const monthsAbove = monthly.filter((m) => m.aboveTarget).length;
  const monthsBelow = monthsIncluded - monthsAbove;
  const trend = trendFrom(
    monthly
      .slice()
      .sort((a, b) =>
        a.period.year !== b.period.year
          ? a.period.year - b.period.year
          : a.period.month - b.period.month,
      )
      .map((m) => m.totalPoints),
  );

  const recommendation = recommendFromEvidence({
    finalScorePct,
    trend,
    monthsAbove,
    monthsBelow,
    monthsIncluded,
  });

  const breakdown: FusedAppraisalScore["breakdown"] = {
    system: [
      { label: "Months scored", value: monthsIncluded },
      { label: "Months at / above target", value: monthsAbove },
      { label: "Average achievement %", value: systemScorePct ?? 0 },
    ],
    human: [
      { label: "Self-assessment (normalised)", value: human?.selfNormalized ?? null },
      { label: "Reviewer (normalised)", value: human?.reviewerNormalized ?? null },
      { label: "Management (normalised)", value: human?.managementNormalized ?? null },
      { label: "Human final %", value: humanScorePct },
    ],
    formula:
      systemScorePct != null && humanScorePct != null
        ? `${systemScorePct} × ${weightSystem}% + ${humanScorePct} × ${weightHuman}% = ${finalScorePct}`
        : "Insufficient data on one side — showing the available half.",
  };

  await db.kpiAppraisalLink.upsert({
    where: { appraisalId },
    create: {
      orgId,
      appraisalId,
      employeeId: appraisal.employeeId,
      windowStart: start,
      windowEnd: end,
      monthsIncluded,
      systemScorePct: systemScorePct ?? 0,
      humanScorePct: humanScorePct ?? 0,
      weightSystem,
      weightHuman,
      finalScorePct: finalScorePct ?? 0,
      recommendation,
      breakdown: breakdown as never,
    },
    update: {
      monthsIncluded,
      systemScorePct: systemScorePct ?? 0,
      humanScorePct: humanScorePct ?? 0,
      weightSystem,
      weightHuman,
      finalScorePct: finalScorePct ?? 0,
      recommendation,
      breakdown: breakdown as never,
      computedAt: new Date(),
    },
  });

  await writeKpiAudit({
    orgId,
    actorId: actorId ?? null,
    action: "appraisal.fuse",
    entityType: "KpiAppraisalLink",
    entityId: appraisalId,
    employeeId: appraisal.employeeId,
    after: { systemScorePct, humanScorePct, finalScorePct },
  });

  return {
    appraisalId,
    employeeId: appraisal.employeeId,
    windowStart: start,
    windowEnd: end,
    monthsIncluded,
    systemScorePct,
    humanScorePct,
    weightSystem,
    weightHuman,
    finalScorePct,
    recommendation,
    breakdown,
  };
}

/** Build the { year, month } OR-filter for KpiPeriod across an inclusive range. */
function buildMonthFilter(start: Date, end: Date): { year: number; month: number }[] {
  const out: { year: number; month: number }[] = [];
  const cur = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  const stop = monthKey(end);
  while (
    cur.getUTCFullYear() < stop.year ||
    (cur.getUTCFullYear() === stop.year && cur.getUTCMonth() + 1 <= stop.month)
  ) {
    out.push({ year: cur.getUTCFullYear(), month: cur.getUTCMonth() + 1 });
    cur.setUTCMonth(cur.getUTCMonth() + 1);
  }
  return out;
}

function trendFrom(totals: number[]): "IMPROVING" | "DECLINING" | "STABLE" {
  if (totals.length < 3) return "STABLE";
  const half = Math.floor(totals.length / 2);
  const early = totals.slice(0, half).reduce((a, b) => a + b, 0) / half;
  const late =
    totals.slice(half).reduce((a, b) => a + b, 0) / (totals.length - half);
  const delta = late - early;
  const threshold = Math.max(500, early * 0.05);
  if (delta > threshold) return "IMPROVING";
  if (delta < -threshold) return "DECLINING";
  return "STABLE";
}

/**
 * Evidence-based recommendation (spec §34). Never labels a person "useless" and
 * never recommends termination — the decision stays with management.
 */
export function recommendFromEvidence(input: {
  finalScorePct: number | null;
  trend: "IMPROVING" | "DECLINING" | "STABLE";
  monthsAbove: number;
  monthsBelow: number;
  monthsIncluded: number;
}): string {
  const { finalScorePct, trend, monthsAbove, monthsIncluded } = input;
  if (finalScorePct == null || monthsIncluded === 0) {
    return "Not enough measured data yet — collect a full monthly cycle before drawing conclusions.";
  }
  const consistentlyHigh = monthsIncluded >= 6 && monthsAbove / monthsIncluded >= 0.75;

  let base: string;
  if (finalScorePct >= 90 && consistentlyHigh && trend !== "DECLINING") {
    base = "Consistently high performer — suitable for additional responsibility and a potential promotion candidate.";
  } else if (finalScorePct >= 82) {
    base =
      trend === "IMPROVING"
        ? "Meets expectations and improving — potential high performer; consider stretch objectives."
        : "Meets expectations — a reliable, solid contributor.";
  } else if (finalScorePct >= 70) {
    base = "Broadly meets expectations with clear areas for development — targeted coaching recommended.";
  } else if (finalScorePct >= 55) {
    base = "Improvement required — a documented performance improvement plan with monthly checkpoints is recommended.";
  } else {
    base = "Serious performance concern — a structured review with HR and the reporting manager is required.";
  }

  if (trend === "DECLINING" && finalScorePct < 90) base += " Note: performance has been declining over the window.";
  if (finalScorePct < 70) base += " Consider a training needs assessment.";
  return base;
}
