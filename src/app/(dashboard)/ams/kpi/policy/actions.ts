"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import {
  createPolicyDraft,
  publishPolicy,
  updatePolicyDraft,
} from "@/modules/kpi/service";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

async function ctx() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await requirePermission(session.user.id, KPI_PERMISSIONS.policyManage);
  const orgId = session.user.orgId;
  if (!orgId) throw new Error("Organisation not resolved");
  return { userId: session.user.id, orgId };
}

function parseJson(label: string, raw: FormDataEntryValue | null): unknown {
  if (raw === null || String(raw).trim() === "") return undefined;
  try {
    return JSON.parse(String(raw));
  } catch {
    throw new Error(`${label} is not valid JSON`);
  }
}

export async function createPolicyDraftAction(): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const draft = await createPolicyDraft(orgId, userId);
    revalidatePath("/ams/kpi/policy");
    return { ok: true, message: `Draft v${draft.version} created.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function savePolicyDraftAction(fd: FormData): Promise<Result> {
  try {
    const { orgId } = await ctx();
    const id = String(fd.get("id") ?? "");
    if (!id) return { ok: false, error: "Missing draft id" };
    const parsed = z
      .object({
        monthlyTargetPoints: z.coerce.number().int().min(1000).max(1000000),
        annualTargetPoints: z.coerce.number().int().min(1000).max(12000000),
        appraisalWeightSystem: z.coerce.number().int().min(0).max(100),
        appraisalWeightHuman: z.coerce.number().int().min(0).max(100),
      })
      .safeParse({
        monthlyTargetPoints: fd.get("monthlyTargetPoints"),
        annualTargetPoints: fd.get("annualTargetPoints"),
        appraisalWeightSystem: fd.get("appraisalWeightSystem"),
        appraisalWeightHuman: fd.get("appraisalWeightHuman"),
      });
    if (!parsed.success) return { ok: false, error: "Invalid numeric fields" };
    if (parsed.data.appraisalWeightSystem + parsed.data.appraisalWeightHuman !== 100) {
      return { ok: false, error: "System + human appraisal weights must sum to 100" };
    }
    await updatePolicyDraft(orgId, id, {
      ...parsed.data,
      slabs: parseJson("Slabs", fd.get("slabs")),
      bonusRules: parseJson("Bonus rules", fd.get("bonusRules")),
      deductionRules: parseJson("Deduction rules", fd.get("deductionRules")),
      content: parseJson("Policy content", fd.get("content")),
      notes: String(fd.get("notes") ?? "") || undefined,
    });
    revalidatePath("/ams/kpi/policy");
    return { ok: true, message: "Draft saved." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function publishPolicyAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const id = String(fd.get("id") ?? "");
    if (!id) return { ok: false, error: "Missing id" };
    const row = await publishPolicy(orgId, userId, id);
    revalidatePath("/ams/kpi/policy");
    revalidatePath("/ams/kpi");
    return { ok: true, message: `Policy v${row.version} published.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
