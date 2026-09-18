import { describe, expect, it } from "vitest";
import {
  applicableDefinitions,
  validateCoverage,
  type ResolvedEmployee,
} from "../engine/resolve-assignments";

const emp = (over: Partial<ResolvedEmployee> = {}): ResolvedEmployee => ({
  id: "e1",
  name: "Test",
  email: "t@x.io",
  departmentId: "dept-sales",
  departmentName: "Sales",
  roleIds: ["role-sales"],
  roleLevel: "EMPLOYEE",
  ...over,
});

type Def = Parameters<typeof applicableDefinitions>[1][number];
const def = (over: Partial<Def>): Def => ({
  id: Math.random().toString(36),
  scope: "ORG",
  departmentId: null,
  roleId: null,
  roleLevel: "ALL",
  employeeId: null,
  isAutomatic: true,
  effectiveFrom: new Date("2026-01-01"),
  effectiveTo: null,
  status: "ACTIVE",
  ...over,
});

const ON = new Date("2026-08-31");

describe("applicableDefinitions", () => {
  it("includes ORG-scope KPIs for everyone", () => {
    const defs = [def({ scope: "ORG" })];
    expect(applicableDefinitions(emp(), defs, ON)).toHaveLength(1);
  });

  it("includes DEPARTMENT-scope only for the matching department", () => {
    const defs = [
      def({ scope: "DEPARTMENT", departmentId: "dept-sales" }),
      def({ scope: "DEPARTMENT", departmentId: "dept-hr" }),
    ];
    expect(applicableDefinitions(emp(), defs, ON)).toHaveLength(1);
  });

  it("respects roleLevel on ORG-scope overlays", () => {
    const defs = [def({ scope: "ORG", roleLevel: "MANAGER" })];
    expect(applicableDefinitions(emp({ roleLevel: "EMPLOYEE" }), defs, ON)).toHaveLength(0);
    expect(applicableDefinitions(emp({ roleLevel: "MANAGER" }), defs, ON)).toHaveLength(1);
  });

  it("honours effective dates and status", () => {
    const defs = [
      def({ effectiveFrom: new Date("2026-12-01") }), // future
      def({ effectiveTo: new Date("2026-06-30") }), // expired
      def({ status: "INACTIVE" }),
      def({}), // valid
    ];
    expect(applicableDefinitions(emp(), defs, ON)).toHaveLength(1);
  });

  it("includes an EMPLOYEE-scope KPI only for that employee", () => {
    const defs = [def({ scope: "EMPLOYEE", employeeId: "e1" }), def({ scope: "EMPLOYEE", employeeId: "e2" })];
    expect(applicableDefinitions(emp({ id: "e1" }), defs, ON)).toHaveLength(1);
  });
});

describe("validateCoverage (spec §8)", () => {
  it("passes with 10 KPIs, 8 automatic", () => {
    const applicable = [
      ...Array(8).fill({ isAutomatic: true }),
      ...Array(2).fill({ isAutomatic: false }),
    ];
    expect(validateCoverage(emp(), applicable)).toBeNull();
  });

  it("warns below 10 KPIs", () => {
    const w = validateCoverage(emp(), Array(7).fill({ isAutomatic: true }));
    expect(w?.issues.join(" ")).toMatch(/min 10/);
  });

  it("warns below 8 automatic KPIs", () => {
    const applicable = [
      ...Array(5).fill({ isAutomatic: true }),
      ...Array(6).fill({ isAutomatic: false }),
    ];
    const w = validateCoverage(emp(), applicable);
    expect(w?.issues.join(" ")).toMatch(/automatic/);
  });
});
