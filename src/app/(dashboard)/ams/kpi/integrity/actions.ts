"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { decideAnomaly } from "@/modules/kpi/service";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

export async function decideAnomalyAction(fd: FormData): Promise<Result> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    await requirePermission(session.user.id, KPI_PERMISSIONS.integrityView);
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Organisation not resolved" };

    const id = String(fd.get("id") ?? "");
    const decision = String(fd.get("decision") ?? "");
    if (!id || !["CONFIRMED", "DISMISSED", "REVIEWING"].includes(decision)) {
      return { ok: false, error: "Invalid input" };
    }
    await decideAnomaly(orgId, session.user.id, id, decision as "CONFIRMED" | "DISMISSED" | "REVIEWING");
    revalidatePath("/ams/kpi/integrity");
    return { ok: true, message: `Flag marked ${decision.toLowerCase()}.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
