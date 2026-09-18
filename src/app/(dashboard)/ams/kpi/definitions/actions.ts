"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import {
  createDefinition,
  updateDefinition,
  suggestCriteriaForDefinition,
  upsertCriterionMap,
} from "@/modules/kpi/service";
import type { PointsBasis } from "@/modules/kpi/types";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

async function ctx() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await requirePermission(session.user.id, KPI_PERMISSIONS.definitionManage);
  const orgId = session.user.orgId;
  if (!orgId) throw new Error("Organisation not resolved");
  return { userId: session.user.id, orgId };
}

const num = (v: FormDataEntryValue | null) =>
  v === null || v === "" ? undefined : Number(v);

function buildPointsBasis(fd: FormData): PointsBasis {
  const mode = String(fd.get("pbMode")) as PointsBasis["mode"];
  return {
    mode,
    allocationPoints: num(fd.get("pbAllocation")),
    pointsPerUnit: num(fd.get("pbPerUnit")),
    deductionPerUnit: num(fd.get("pbDeduction")),
    target: num(fd.get("pbTarget")),
    cap: num(fd.get("pbCap")),
    bonusPct: num(fd.get("pbBonusPct")),
    floorZero: fd.get("pbFloorZero") !== "false",
  };
}

const schema = z.object({
  code: z.string().min(2).max(40),
  name: z.string().min(2),
  description: z.string().optional(),
  scope: z.enum(["ORG", "DEPARTMENT", "ROLE", "EMPLOYEE"]),
  departmentId: z.string().optional(),
  roleLevel: z.enum(["ALL", "MANAGER", "TL", "EMPLOYEE"]),
  sourceModule: z.string().min(2),
  sourceFunction: z.string().optional(),
  sourceActivity: z.string().optional(),
  measurement: z.enum(["COUNT", "SUM", "RATIO", "DURATION_AVG", "BOOLEAN", "MANUAL"]),
  unit: z.string().min(1),
  direction: z.enum(["POSITIVE", "NEGATIVE"]),
  isAutomatic: z.coerce.boolean(),
  weightage: z.coerce.number().min(0).max(100),
});

export async function createKpiDefinitionAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const parsed = schema.safeParse({
      code: fd.get("code"),
      name: fd.get("name"),
      description: fd.get("description") || undefined,
      scope: fd.get("scope"),
      departmentId: fd.get("departmentId") || undefined,
      roleLevel: fd.get("roleLevel"),
      sourceModule: fd.get("sourceModule"),
      sourceFunction: fd.get("sourceFunction") || undefined,
      sourceActivity: fd.get("sourceActivity") || undefined,
      measurement: fd.get("measurement"),
      unit: fd.get("unit"),
      direction: fd.get("direction"),
      isAutomatic: fd.get("isAutomatic") === "on" || fd.get("isAutomatic") === "true",
      weightage: fd.get("weightage") ?? 1,
    });
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

    const def = await createDefinition(orgId, userId, {
      ...parsed.data,
      departmentId: parsed.data.scope === "DEPARTMENT" ? parsed.data.departmentId ?? null : null,
      pointsBasis: buildPointsBasis(fd),
      effectiveFrom: new Date(),
    });

    // Auto-suggest + attach the best-matching appraisal criterion.
    let mapped = 0;
    const suggestions = await suggestCriteriaForDefinition(orgId, def.id);
    if (suggestions[0]) {
      await upsertCriterionMap(orgId, userId, {
        kpiDefinitionId: def.id,
        appraisalCriterionId: suggestions[0].criterion.id,
        rationale: `Auto-mapped on creation (keyword match on "${suggestions[0].criterion.label}").`,
        status: "SUGGESTED",
      });
      mapped = 1;
    }

    revalidatePath("/ams/kpi/definitions");
    revalidatePath("/ams/kpi/catalogue");
    return {
      ok: true,
      message: `KPI "${def.code}" created.${mapped ? " Suggested an appraisal criterion — review it below." : " No matching appraisal criterion found; map one manually."}`,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create KPI" };
  }
}

export async function setKpiDefinitionStatusAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const id = String(fd.get("id") ?? "");
    const status = String(fd.get("status") ?? "");
    if (!id || !["ACTIVE", "INACTIVE"].includes(status)) return { ok: false, error: "Invalid input" };
    await updateDefinition(orgId, userId, id, { status });
    revalidatePath("/ams/kpi/definitions");
    return { ok: true, message: `KPI ${status === "ACTIVE" ? "activated" : "deactivated"}.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update KPI" };
  }
}
