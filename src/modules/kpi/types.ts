/**
 * KPI & Performance Management System — shared types.
 *
 * The engine is deliberately data-driven: KPI behaviour is described by JSON
 * (`pointsBasis`, `slabs`, `bonusRules`, `deductionRules`) rather than code, so
 * new KPIs and policy changes never require a deploy (spec §13).
 */

export type KpiScopeKind = "DEPARTMENT" | "ROLE" | "EMPLOYEE" | "ORG";
export type KpiRoleLevel = "MANAGER" | "TL" | "EMPLOYEE" | "ALL";
export type KpiMeasurement =
  | "COUNT"
  | "SUM"
  | "RATIO"
  | "DURATION_AVG"
  | "BOOLEAN"
  | "MANUAL";
export type KpiDirection = "POSITIVE" | "NEGATIVE";
export type KpiFrequency = "MONTHLY" | "QUARTERLY" | "ANNUAL";
export type KpiPeriodStatus = "OPEN" | "CALCULATING" | "LOCKED" | "REOPENED";

/**
 * How a raw metric value is turned into points. `mode` selects the formula;
 * the remaining fields are the parameters that formula reads.
 */
export type PointsBasis = {
  mode:
    | "ALLOCATION_MINUS_DEDUCTION" // start from allocationPoints, subtract deductionPerUnit * value
    | "POINTS_PER_UNIT" // pointsPerUnit * value, optional cap
    | "TARGET_RATIO" // allocationPoints * min(value / target, cap?)
    | "BOOLEAN_BONUS" // allocationPoints, + bonusPct when value >= 1 (perfect)
    | "THRESHOLD_BANDS"; // pick multiplier from thresholds by band
  allocationPoints?: number;
  pointsPerUnit?: number;
  deductionPerUnit?: number;
  target?: number;
  cap?: number;
  bonusPct?: number;
  floorZero?: boolean; // clamp a negative earned value to 0 (default true)
};

export type KpiThresholdBand = {
  label: string;
  min: number;
  max?: number;
  multiplier: number;
};

export type PerformanceSlab = {
  label: string;
  minPoints: number;
  maxPoints?: number;
  tone?: "positive" | "neutral" | "warning" | "danger";
};

export type BonusRule = {
  code: string;
  label: string;
  /** KPI code this bonus is measured against; omitted → whole-period bonus. */
  kpiCode?: string;
  type: "PERFECT_ATTENDANCE_PCT" | "FLAT" | "PCT_OF_ALLOCATION";
  params: Record<string, number>;
};

export type DeductionConfig = {
  /** LeaveType codes/names that are NOT penalised (spec §15). */
  exemptLeaveTypes: string[];
  rules: Array<{
    code: string;
    label: string;
    kpiCode?: string;
    perUnitPoints: number;
  }>;
};

export type ScoreOutcome = {
  rawValue: number;
  allocationPoints: number;
  earnedPoints: number;
  bonusPoints: number;
  deductionPoints: number;
  netPoints: number;
  breakdown: Array<{ label: string; points: number; note?: string }>;
};

/** Everything a collector needs to produce facts for one org + period. */
export type CollectorContext = {
  orgId: string;
  periodId: string;
  periodStart: Date;
  periodEnd: Date;
  /** grace cut-off — source rows created after this are treated as backdated. */
  backdateCutoff: Date;
  employees: CollectorEmployee[];
  definitions: CollectorDefinition[];
};

export type CollectorEmployee = {
  id: string;
  departmentId: string | null;
  roleIds: string[];
  roleLevel: KpiRoleLevel;
};

export type CollectorDefinition = {
  id: string;
  code: string;
  sourceModule: string;
  sourceActivity: string | null;
  measurement: KpiMeasurement;
  unit: string;
  pointsBasis: PointsBasis;
  target: unknown;
};

export type CollectedFact = {
  employeeId: string;
  kpiDefinitionId: string;
  metricValue: number;
  unit: string;
  sourceModule: string;
  sourceRef: unknown;
  /** stable string identifying the underlying activity, hashed for dedupe. */
  dedupeKey: string;
  meta?: Record<string, unknown>;
  backdated?: boolean;
};

export interface KpiCollector {
  readonly module: string;
  supports(def: CollectorDefinition): boolean;
  collect(ctx: CollectorContext): Promise<CollectedFact[]>;
}
