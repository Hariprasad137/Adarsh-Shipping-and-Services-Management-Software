"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { lockPeriod, reopenPeriod } from "@/modules/kpi/engine/lock-period";
import { runPeriod } from "@/modules/kpi/engine/run-period";

type Result = { ok: true; message: string } | { ok: false; error: string };

async function ctx() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await requirePermission(session.user.id, KPI_PERMISSIONS.periodManage);
  const orgId = session.user.orgId;
  if (!orgId) throw new Error("Organisation not resolved");
  return { userId: session.user.id, orgId };
}

export async function runKpiPeriodAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const parsed = z
      .object({ year: z.coerce.number().int().min(2000).max(2100), month: z.coerce.number().int().min(1).max(12) })
      .safeParse({ year: fd.get("year"), month: fd.get("month") });
    if (!parsed.success) return { ok: false, error: "Invalid year/month" };
    const res = await runPeriod({ ...parsed.data, orgId, actorId: userId, source: "app" });
    revalidatePath("/ams/kpi/periods");
    revalidatePath("/ams/kpi");
    return {
      ok: true,
      message: `Scored ${res.employeesScored} employees, ${res.factsWritten} facts, ${res.warnings.length} coverage warning(s).`,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to run period" };
  }
}

export async function lockKpiPeriodAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const periodId = String(fd.get("periodId") ?? "");
    if (!periodId) return { ok: false, error: "Missing period" };
    const res = await lockPeriod({ orgId, periodId, actorId: userId, source: "app" });
    revalidatePath("/ams/kpi/periods");
    return { ok: true, message: `Locked ${res.locked} monthly result(s).` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to lock period" };
  }
}

export async function reopenKpiPeriodAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const periodId = String(fd.get("periodId") ?? "");
    const reason = String(fd.get("reason") ?? "").trim();
    if (!periodId) return { ok: false, error: "Missing period" };
    if (reason.length < 8) return { ok: false, error: "A reason (min 8 chars) is required to reopen a locked period" };
    await reopenPeriod({ orgId, periodId, actorId: userId, reason });
    revalidatePath("/ams/kpi/periods");
    return { ok: true, message: "Period reopened. Re-run scoring before locking again." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to reopen period" };
  }
}
