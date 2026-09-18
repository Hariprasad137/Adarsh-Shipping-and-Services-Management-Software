import { describe, expect, it } from "vitest";
import { recommendFromEvidence } from "../appraisal-fusion";

describe("recommendFromEvidence (spec §34)", () => {
  it("high + consistent + not declining → promotion candidate", () => {
    const r = recommendFromEvidence({
      finalScorePct: 92,
      trend: "STABLE",
      monthsAbove: 11,
      monthsBelow: 1,
      monthsIncluded: 12,
    });
    expect(r).toMatch(/promotion candidate/i);
  });

  it("solid + improving → potential high performer", () => {
    const r = recommendFromEvidence({
      finalScorePct: 84,
      trend: "IMPROVING",
      monthsAbove: 7,
      monthsBelow: 5,
      monthsIncluded: 12,
    });
    expect(r).toMatch(/potential high performer/i);
  });

  it("mid band → coaching", () => {
    expect(
      recommendFromEvidence({ finalScorePct: 73, trend: "STABLE", monthsAbove: 5, monthsBelow: 7, monthsIncluded: 12 }),
    ).toMatch(/coaching/i);
  });

  it("low → PIP, never 'useless' or termination", () => {
    const r = recommendFromEvidence({
      finalScorePct: 58,
      trend: "STABLE",
      monthsAbove: 2,
      monthsBelow: 10,
      monthsIncluded: 12,
    });
    expect(r).toMatch(/performance improvement plan/i);
    expect(r.toLowerCase()).not.toMatch(/useless|terminat|fire/);
  });

  it("very low → structured review + training, still no termination", () => {
    const r = recommendFromEvidence({
      finalScorePct: 40,
      trend: "DECLINING",
      monthsAbove: 0,
      monthsBelow: 12,
      monthsIncluded: 12,
    });
    expect(r).toMatch(/structured review/i);
    expect(r).toMatch(/training/i);
    expect(r.toLowerCase()).not.toMatch(/useless|terminat|fire/);
  });

  it("no data → refuses to judge", () => {
    expect(
      recommendFromEvidence({ finalScorePct: null, trend: "STABLE", monthsAbove: 0, monthsBelow: 0, monthsIncluded: 0 }),
    ).toMatch(/not enough measured data/i);
  });

  it("declining flag appended below the top band", () => {
    const r = recommendFromEvidence({
      finalScorePct: 75,
      trend: "DECLINING",
      monthsAbove: 6,
      monthsBelow: 6,
      monthsIncluded: 12,
    });
    expect(r).toMatch(/declining/i);
  });
});
