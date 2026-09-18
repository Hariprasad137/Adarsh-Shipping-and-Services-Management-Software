import { describe, expect, it } from "vitest";
import {
  applyBonusRules,
  applyDeductionRules,
  consistencyScore,
  percentAchieved,
  resolveSlab,
  scoreKpi,
  trendOf,
} from "../scoring";
import type { PerformanceSlab } from "../types";

const SPEC_SLABS: PerformanceSlab[] = [
  { label: "Exceptional / Outperformer", minPoints: 23000 },
  { label: "Excellent", minPoints: 22000, maxPoints: 22999 },
  { label: "Meets / Exceeds Standard", minPoints: 20000, maxPoints: 21999 },
  { label: "Below Standard", minPoints: 18000, maxPoints: 19999 },
  { label: "Needs Significant Improvement", minPoints: 15000, maxPoints: 17999 },
  { label: "Serious Performance Concern", minPoints: 0, maxPoints: 14999 },
];

describe("scoreKpi", () => {
  it("spec §14 — allocation minus deductions (missing work reports)", () => {
    // 2 missing work-report days at 500 pts each
    const out = scoreKpi({
      rawValue: 2,
      pointsBasis: {
        mode: "ALLOCATION_MINUS_DEDUCTION",
        allocationPoints: 3000,
        deductionPerUnit: 500,
      },
    });
    expect(out.earnedPoints).toBe(2000);
    expect(out.deductionPoints).toBe(1000);
  });

  it("spec §15 — perfect attendance commitment bonus (10%)", () => {
    const out = scoreKpi({
      rawValue: 1,
      pointsBasis: {
        mode: "BOOLEAN_BONUS",
        allocationPoints: 5000,
        bonusPct: 0.1,
      },
    });
    expect(out.earnedPoints).toBe(5000);
    expect(out.bonusPoints).toBe(500);
    expect(out.netPoints).toBe(5500);
  });

  it("floors a negative earned value at zero", () => {
    const out = scoreKpi({
      rawValue: 20,
      pointsBasis: {
        mode: "ALLOCATION_MINUS_DEDUCTION",
        allocationPoints: 3000,
        deductionPerUnit: 500,
      },
    });
    expect(out.earnedPoints).toBe(0);
  });

  it("points-per-unit with cap", () => {
    const out = scoreKpi({
      rawValue: 30,
      pointsBasis: { mode: "POINTS_PER_UNIT", pointsPerUnit: 200, cap: 4000 },
    });
    expect(out.earnedPoints).toBe(4000);
  });

  it("target-ratio pays proportionally, capped", () => {
    const out = scoreKpi({
      rawValue: 0.9,
      pointsBasis: {
        mode: "TARGET_RATIO",
        allocationPoints: 3000,
        target: 1,
        cap: 1,
      },
    });
    expect(out.earnedPoints).toBeCloseTo(2700);
  });
});

describe("applyDeductionRules", () => {
  it("spec §14 — combined missing-report + leave deductions total 1,400", () => {
    const { total } = applyDeductionRules({
      config: {
        exemptLeaveTypes: [],
        rules: [
          { code: "MISSING_WORK_REPORT", label: "Missing work report", perUnitPoints: 500 },
          { code: "LEAVE_DAY", label: "Leave day", perUnitPoints: 100 },
        ],
      },
      countsByRuleCode: { MISSING_WORK_REPORT: 2, LEAVE_DAY: 4 },
    });
    expect(total).toBe(1400);
  });
});

describe("applyBonusRules", () => {
  it("pays 10% of the attendance allocation on perfect adherence", () => {
    const { total } = applyBonusRules({
      rules: [
        {
          code: "PERFECT_ATTENDANCE",
          label: "Perfect attendance",
          kpiCode: "ATT_COMMIT",
          type: "PERFECT_ATTENDANCE_PCT",
          params: { threshold: 1, pct: 0.1 },
        },
      ],
      allocationByKpiCode: { ATT_COMMIT: 5000 },
      metricByKpiCode: { ATT_COMMIT: 1 },
    });
    expect(total).toBe(500);
  });
});

describe("resolveSlab", () => {
  it.each([
    [23500, "Exceptional / Outperformer"],
    [22500, "Excellent"],
    [20500, "Meets / Exceeds Standard"],
    [18600, "Below Standard"],
    [16000, "Needs Significant Improvement"],
    [12000, "Serious Performance Concern"],
  ])("%i → %s", (points, label) => {
    expect(resolveSlab(points, SPEC_SLABS)?.label).toBe(label);
  });
});

describe("annual pool helpers", () => {
  it("percentAchieved", () => {
    expect(percentAchieved(240000, 240000)).toBe(100);
    expect(percentAchieved(216000, 240000)).toBe(90);
  });
  it("consistencyScore rewards stable months", () => {
    const stable = consistencyScore([20000, 20100, 19900, 20050])!;
    const swingy = consistencyScore([10000, 30000, 12000, 28000])!;
    expect(stable).toBeGreaterThan(swingy);
  });
  it("trendOf detects direction", () => {
    expect(trendOf([15000, 17000, 20000, 23000])).toBe("IMPROVING");
    expect(trendOf([23000, 20000, 17000, 15000])).toBe("DECLINING");
    expect(trendOf([20000, 20100, 19950])).toBe("STABLE");
  });
});
