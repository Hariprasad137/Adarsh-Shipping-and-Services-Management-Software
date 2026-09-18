"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { resetKpiDemo, seedKpiDemo } from "@/modules/kpi/demo";
import { runPeriod } from "@/modules/kpi/engine/run-period";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

async function ctx() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await requirePermission(session.user.id, KPI_PERMISSIONS.demoRun);
  const orgId = session.user.orgId;
  if (!orgId) throw new Error("Organisation not resolved");
  return { userId: session.user.id, orgId };
}

export async function seedDemoAction(fd: FormData): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const parsed = z
      .object({ year: z.coerce.number().int().min(2000).max(2100), month: z.coerce.number().int().min(1).max(12) })
      .safeParse({ year: fd.get("year"), month: fd.get("month") });
    if (!parsed.success) return { ok: false, error: "Invalid year/month" };

    const demo = await seedKpiDemo(orgId, { ...parsed.data, actorId: userId });
    const run = await runPeriod({ ...parsed.data, orgId, actorId: userId, source: "app", reason: "demo" });

    revalidatePath("/ams/kpi/demo");
    revalidatePath("/ams/kpi");
    revalidatePath("/ams/kpi/scores");
    return {
      ok: true,
      message: `Seeded ${demo.employees} demo employees and scored ${run.employeesScored} (${run.factsWritten} facts). Open Employee scores to review.`,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to seed demo" };
  }
}

export async function resetDemoAction(): Promise<Result> {
  try {
    const { userId, orgId } = await ctx();
    const res = await resetKpiDemo(orgId, userId);
    revalidatePath("/ams/kpi/demo");
    revalidatePath("/ams/kpi");
    return { ok: true, message: `Removed ${res.removed} demo employees and their data.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to reset demo" };
  }
}
