/** Client-safe constants — no server-only imports (db, rbac). See service.ts for the logic that uses these. */

export const ALPHA_TEST_CATEGORIES = [
  "Bug",
  "FunctionalError",
  "WorkflowGap",
  "VisualUIBug",
  "UXProblem",
  "PerformanceIssue",
  "PermissionIssue",
  "MissingFeature",
  "Enhancement",
  "FeatureRequest",
  "ProcessImprovement",
  "SecurityConcern",
  "Other",
] as const;

export const ALPHA_TEST_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export const ALPHA_TEST_SEVERITIES = ["MINOR", "MAJOR", "CRITICAL", "BLOCKER"] as const;
export const ALPHA_TEST_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "READY_FOR_VERIFICATION",
  "VERIFIED",
  "CLOSED",
  "REOPENED",
] as const;

/**
 * Deterministic safe-fix classification (spec §14, ALPHA_TESTING_PHASE2_ARCHITECTURE.md §6):
 * safe bug fixes may be auto-implemented, business-process/architecture changes
 * always need human approval. This is a fixed rule, not an LLM judgment call —
 * category and severity alone decide it, so it must be exact and auditable.
 */
export function isAutoFixEligible(
  category: (typeof ALPHA_TEST_CATEGORIES)[number],
  severity: (typeof ALPHA_TEST_SEVERITIES)[number],
): boolean {
  const eligibleCategories: readonly (typeof ALPHA_TEST_CATEGORIES)[number][] = [
    "Bug",
    "FunctionalError",
    "WorkflowGap",
  ];
  return eligibleCategories.includes(category) && severity !== "CRITICAL" && severity !== "BLOCKER";
}
