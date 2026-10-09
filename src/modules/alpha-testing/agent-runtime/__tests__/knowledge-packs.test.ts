import { describe, expect, it } from "vitest";
import { getRolePack, getDeptPack } from "../knowledge-packs";

describe("knowledge packs", () => {
  it("returns real content for every seeded rolePackKey", () => {
    for (const tier of ["employee", "teamleader", "manager", "admin", "management", "developer-agent"]) {
      expect(getRolePack(`role/${tier}`).length).toBeGreaterThan(20);
    }
  });

  it("returns real content for every seeded deptPackKey", () => {
    for (const dept of ["hr", "accounts", "customs-broker", "freight-forwarding", "admin"]) {
      expect(getDeptPack(`department/${dept}`).length).toBeGreaterThan(20);
    }
  });

  it("degrades to empty string for unknown or null keys, never throws", () => {
    expect(getRolePack("role/unknown")).toBe("");
    expect(getDeptPack(null)).toBe("");
    expect(getDeptPack("department/unknown")).toBe("");
  });
});
