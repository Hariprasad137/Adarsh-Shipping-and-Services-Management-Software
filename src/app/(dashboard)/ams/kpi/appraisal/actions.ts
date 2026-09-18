"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { computeFusedAppraisalScore } from "@/modules/kpi/appraisal-fusion";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

export async function recomputeFusedAction(fd: FormData): Promise<Result> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Organisation not resolved" };
    const allowed =
      (await can(session.user.id, KPI_PERMISSIONS.viewAll)) ||
      (await can(session.user.id, "ams.appraisal.view_all"));
    if (!allowed) return { ok: false, error: "Not permitted" };

    const appraisalId = String(fd.get("appraisalId") ?? "");
    if (!appraisalId) return { ok: false, error: "Missing appraisal" };
    const res = await computeFusedAppraisalScore(orgId, appraisalId, session.user.id);
    revalidatePath(`/ams/kpi/appraisal/${appraisalId}`);
    revalidatePath("/ams/kpi/appraisal");
    return {
      ok: true,
      message:
        res.finalScorePct != null
          ? `Final appraisal score ${res.finalScorePct}% (${res.systemScorePct ?? "—"} system / ${res.humanScorePct ?? "—"} human).`
          : "Computed with partial data — see the breakdown.",
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
