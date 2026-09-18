import { db } from "@/lib/db";
import type { KpiRoleLevel } from "../types";

export type ResolvedEmployee = {
  id: string;
  name: string;
  email: string;
  departmentId: string | null;
  departmentName: string | null;
  roleIds: string[];
  roleLevel: KpiRoleLevel;
};

/** Load active, non-exited employees for an org with dept + derived role level. */
export async function loadOrgEmployees(orgId: string): Promise<ResolvedEmployee[]> {
  const users = await db.user.findMany({
    where: {
      orgId,
      active: true,
      OR: [{ employmentRecord: { is: { exitDate: null } } }, { employmentRecord: { is: null } }],
    },
    select: {
      id: true,
      name: true,
      email: true,
      departmentId: true,
      department: { select: { name: true } },
      roles: { select: { roleId: true, role: { select: { name: true } } } },
      _count: { select: { reports: true, tlReports: true } },
    },
  });

  return users.map((u) => {
    const roleNames = u.roles.map((r) => r.role?.name?.toLowerCase() ?? "");
    let roleLevel: KpiRoleLevel = "EMPLOYEE";
    if (u._count.reports > 0 || roleNames.some((n) => n.includes("manager"))) {
      roleLevel = "MANAGER";
    } else if (
      u._count.tlReports > 0 ||
      roleNames.some((n) => n.includes("lead") || n.includes("tl") || n.includes("supervisor"))
    ) {
      roleLevel = "TL";
    }
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      departmentId: u.departmentId,
      departmentName: u.department?.name ?? null,
      roleIds: u.roles.map((r) => r.roleId),
      roleLevel,
    };
  });
}

/**
 * Which active KPI definitions apply to one employee: the union of ORG-scope,
 * their DEPARTMENT-scope, their ROLE-scope (respecting roleLevel), and any
 * EMPLOYEE-scope KPI targeted directly at them. Effective-dated against `on`.
 */
export function applicableDefinitions<
  D extends {
    id: string;
    scope: string;
    departmentId: string | null;
    roleId: string | null;
    roleLevel: string;
    employeeId: string | null;
    isAutomatic: boolean;
    effectiveFrom: Date;
    effectiveTo: Date | null;
    status: string;
  },
>(emp: ResolvedEmployee, defs: D[], on: Date): D[] {
  return defs.filter((d) => {
    if (d.status !== "ACTIVE") return false;
    if (d.effectiveFrom > on) return false;
    if (d.effectiveTo && d.effectiveTo < on) return false;
    const levelOk =
      d.roleLevel === "ALL" || d.roleLevel === emp.roleLevel;
    switch (d.scope) {
      case "ORG":
        return levelOk;
      case "DEPARTMENT":
        return !!emp.departmentId && d.departmentId === emp.departmentId && levelOk;
      case "ROLE":
        return d.roleId !== null && emp.roleIds.includes(d.roleId) && levelOk;
      case "EMPLOYEE":
        return d.employeeId === emp.id;
      default:
        return false;
    }
  });
}

export type AssignmentWarning = {
  employeeId: string;
  name: string;
  kpiCount: number;
  autoKpiCount: number;
  issues: string[];
};

/** spec §8 — every employee needs ≥10 KPIs, ≥8 automatic. */
export function validateCoverage(
  emp: ResolvedEmployee,
  applicable: { isAutomatic: boolean }[],
): AssignmentWarning | null {
  const kpiCount = applicable.length;
  const autoKpiCount = applicable.filter((d) => d.isAutomatic).length;
  const issues: string[] = [];
  if (kpiCount < 10) issues.push(`only ${kpiCount} KPIs (min 10)`);
  if (autoKpiCount < 8) issues.push(`only ${autoKpiCount} automatic KPIs (min 8)`);
  if (!issues.length) return null;
  return { employeeId: emp.id, name: emp.name, kpiCount, autoKpiCount, issues };
}
