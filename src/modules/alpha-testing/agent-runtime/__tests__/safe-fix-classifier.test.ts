import { describe, expect, it } from "vitest";
import { isAutoFixEligible } from "../../constants";

describe("isAutoFixEligible", () => {
  it("allows Bug/FunctionalError/WorkflowGap at non-critical severity", () => {
    expect(isAutoFixEligible("Bug", "MINOR")).toBe(true);
    expect(isAutoFixEligible("FunctionalError", "MAJOR")).toBe(true);
    expect(isAutoFixEligible("WorkflowGap", "MINOR")).toBe(true);
  });

  it("blocks CRITICAL and BLOCKER severity regardless of category", () => {
    expect(isAutoFixEligible("Bug", "CRITICAL")).toBe(false);
    expect(isAutoFixEligible("Bug", "BLOCKER")).toBe(false);
  });

  it("always blocks business-process/architecture categories, even at MINOR severity", () => {
    for (const category of [
      "Enhancement",
      "FeatureRequest",
      "ProcessImprovement",
      "SecurityConcern",
      "VisualUIBug",
      "UXProblem",
      "PerformanceIssue",
      "PermissionIssue",
      "MissingFeature",
      "Other",
    ] as const) {
      expect(isAutoFixEligible(category, "MINOR")).toBe(false);
    }
  });
});
