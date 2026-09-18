"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import {
  computeEomCandidates,
  decideEomAward,
  publishEomAward,
} from "@/modules/kpi/eom";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

async function ctx() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await requirePermission(session.user.id, KPI_PERMISSIONS.eomApprove);
  const orgId = session.user.orgId;
  if (!orgId) throw new Error("Organisation not resolved");
  return { userId: session.user.id, orgId };
}

export async function computeEomAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const periodId = String(fd.get("periodId") ?? "");
    if (!periodId) return { ok: false, error: "Select a period" };
    const res = await computeEomCandidates(orgId, periodId, userId);
    revalidatePath("/ams/kpi/eom");
    return { ok: true, message: `${res.candidates} candidate(s) across ${res.categories} categories.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function decideEomAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const id = String(fd.get("id") ?? "");
    const decision = String(fd.get("decision") ?? "");
    if (!id || !["APPROVED", "REJECTED"].includes(decision)) return { ok: false, error: "Invalid input" };
    await decideEomAward(orgId, userId, id, decision as "APPROVED" | "REJECTED");
    revalidatePath("/ams/kpi/eom");
    return { ok: true, message: `Award ${decision.toLowerCase()}.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function publishEomAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const id = String(fd.get("id") ?? "");
    if (!id) return { ok: false, error: "Missing award" };
    await publishEomAward(orgId, userId, id);
    revalidatePath("/ams/kpi/eom");
    return { ok: true, message: "Published to Announcements." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
