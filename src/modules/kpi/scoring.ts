/**
 * Pure KPI scoring functions. No IO — every input is passed in, so these are
 * fully unit-testable and deterministic (spec §14/§15 worked examples covered
 * by `scoring.test.ts`).
 */

import type {
  BonusRule,
  DeductionConfig,
  PerformanceSlab,
  PointsBasis,
  ScoreOutcome,
} from "./types";

function clampMinMax(
  value: number,
  min: number | null | undefined,
  max: number | null | undefined,
): number {
  let v = value;
  if (typeof min === "number") v = Math.max(v, min);
  if (typeof max === "number") v = Math.min(v, max);
  return v;
}

/**
 * Turn one raw metric value into an earned-points figure using the KPI's
 * `pointsBasis`. Bonuses/deductions from period-level policy are applied
 * separately by {@link applyBonusRules} / {@link applyDeductionRules}.
 */
export function scoreKpi(input: {
  rawValue: number;
  pointsBasis: PointsBasis;
  minPoints?: number | null;
  maxPoints?: number | null;
}): ScoreOutcome {
  const { rawValue, pointsBasis, minPoints, maxPoints } = input;
  const pb = pointsBasis;
  const floorZero = pb.floorZero !== false;
  const breakdown: ScoreOutcome["breakdown"] = [];

  let allocation = pb.allocationPoints ?? 0;
  let earned = 0;
  let bonus = 0;

  switch (pb.mode) {
    case "ALLOCATION_MINUS_DEDUCTION": {
      const per = pb.deductionPerUnit ?? 0;
      const deducted = per * rawValue;
      earned = allocation - deducted;
      breakdown.push({ label: "Allocation", points: allocation });
      if (deducted)
        breakdown.push({
          label: `Deduction (${rawValue} × ${per})`,
          points: -deducted,
        });
      break;
    }
    case "POINTS_PER_UNIT": {
      const per = pb.pointsPerUnit ?? 0;
      earned = per * rawValue;
      if (typeof pb.cap === "number") earned = Math.min(earned, pb.cap);
      allocation = typeof pb.cap === "number" ? pb.cap : earned;
      breakdown.push({
        label: `${rawValue} × ${per}${pb.cap ? ` (cap ${pb.cap})` : ""}`,
        points: earned,
      });
      break;
    }
    case "TARGET_RATIO": {
      const target = pb.target || 1;
      const ratio = target === 0 ? 0 : rawValue / target;
      const capped = typeof pb.cap === "number" ? Math.min(ratio, pb.cap) : ratio;
      earned = allocation * capped;
      breakdown.push({
        label: `Allocation ${allocation} × ${(capped * 100).toFixed(1)}% of target`,
        points: earned,
      });
      break;
    }
    case "BOOLEAN_BONUS": {
      earned = allocation;
      breakdown.push({ label: "Allocation", points: allocation });
      if (rawValue >= 1 && typeof pb.bonusPct === "number") {
        bonus = allocation * pb.bonusPct;
        breakdown.push({
          label: `Commitment bonus (${(pb.bonusPct * 100).toFixed(0)}%)`,
          points: bonus,
        });
      }
      break;
    }
    case "THRESHOLD_BANDS": {
      // multiplier resolved by caller-supplied thresholds is out of scope here;
      // treat rawValue as the already-resolved multiplier against allocation.
      earned = allocation * rawValue;
      breakdown.push({
        label: `Allocation ${allocation} × ${rawValue}`,
        points: earned,
      });
      break;
    }
  }

  if (floorZero && earned < 0) {
    breakdown.push({ label: "Floored at 0", points: -earned });
    earned = 0;
  }
  earned = clampMinMax(earned, minPoints, maxPoints);

  const net = earned + bonus;
  return {
    rawValue,
    allocationPoints: allocation,
    earnedPoints: earned,
    bonusPoints: bonus,
    deductionPoints: Math.max(0, allocation - earned),
    netPoints: net,
    breakdown,
  };
}

/**
 * Period-level positive-commitment bonuses (spec §15). `facts` is a map of
 * kpiCode → the raw metric value collected for that KPI this period.
 */
export function applyBonusRules(input: {
  rules: BonusRule[];
  allocationByKpiCode: Record<string, number>;
  metricByKpiCode: Record<string, number>;
}): { total: number; lines: Array<{ code: string; label: string; points: number }> } {
  const lines: Array<{ code: string; label: string; points: number }> = [];
  let total = 0;
  for (const rule of input.rules) {
    const allocation = rule.kpiCode
      ? (input.allocationByKpiCode[rule.kpiCode] ?? 0)
      : 0;
    let points = 0;
    switch (rule.type) {
      case "PERFECT_ATTENDANCE_PCT": {
        const metric = rule.kpiCode
          ? (input.metricByKpiCode[rule.kpiCode] ?? 0)
          : 0;
        // metric expected as fraction 0-1 of perfect adherence
        if (metric >= (rule.params.threshold ?? 1)) {
          points = allocation * (rule.params.pct ?? 0.1);
        }
        break;
      }
      case "PCT_OF_ALLOCATION":
        points = allocation * (rule.params.pct ?? 0);
        break;
      case "FLAT":
        points = rule.params.points ?? 0;
        break;
    }
    if (points) {
      total += points;
      lines.push({ code: rule.code, label: rule.label, points });
    }
  }
  return { total, lines };
}

/**
 * Period-level deductions not already handled inside a KPI's own pointsBasis
 * (spec §14/§16). `countsByRuleCode` supplies the unit counts (e.g. missing
 * work-report days, unapproved-leave days).
 */
export function applyDeductionRules(input: {
  config: DeductionConfig;
  countsByRuleCode: Record<string, number>;
}): { total: number; lines: Array<{ code: string; label: string; points: number }> } {
  const lines: Array<{ code: string; label: string; points: number }> = [];
  let total = 0;
  for (const rule of input.config.rules) {
    const units = input.countsByRuleCode[rule.code] ?? 0;
    if (!units) continue;
    const points = rule.perUnitPoints * units;
    total += points;
    lines.push({
      code: rule.code,
      label: `${rule.label} (${units} × ${rule.perUnitPoints})`,
      points: -points,
    });
  }
  return { total, lines };
}

/** Resolve which performance slab a monthly total falls into (spec §4). */
export function resolveSlab(
  totalPoints: number,
  slabs: PerformanceSlab[],
): PerformanceSlab | null {
  const sorted = [...slabs].sort((a, b) => b.minPoints - a.minPoints);
  for (const slab of sorted) {
    const aboveMin = totalPoints >= slab.minPoints;
    const belowMax =
      typeof slab.maxPoints !== "number" || totalPoints <= slab.maxPoints;
    if (aboveMin && belowMax) return slab;
  }
  return sorted.length ? sorted[sorted.length - 1] : null;
}

/** Percentage achievement against a target, rounded to 1 dp. */
export function percentAchieved(totalPoints: number, target: number): number {
  if (target <= 0) return 0;
  return Math.round((totalPoints / target) * 1000) / 10;
}

/**
 * Consistency score 0-100 from a list of monthly totals: lower coefficient of
 * variation → higher score. Used by the annual pool (spec §5).
 */
export function consistencyScore(monthlyTotals: number[]): number | null {
  if (monthlyTotals.length < 2) return null;
  const mean =
    monthlyTotals.reduce((a, b) => a + b, 0) / monthlyTotals.length;
  if (mean === 0) return 0;
  const variance =
    monthlyTotals.reduce((a, b) => a + (b - mean) ** 2, 0) /
    monthlyTotals.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
}

/** IMPROVING / DECLINING / STABLE from the ordered monthly totals. */
export function trendOf(monthlyTotals: number[]): "IMPROVING" | "DECLINING" | "STABLE" {
  if (monthlyTotals.length < 2) return "STABLE";
  const first = monthlyTotals[0];
  const last = monthlyTotals[monthlyTotals.length - 1];
  const delta = last - first;
  const threshold = Math.max(500, Math.abs(first) * 0.05);
  if (delta > threshold) return "IMPROVING";
  if (delta < -threshold) return "DECLINING";
  return "STABLE";
}
