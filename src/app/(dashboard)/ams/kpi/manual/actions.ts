"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { can, requirePermission } from "@/lib/rbac";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { decideManualEntry, submitManualEntry } from "@/modules/kpi/service";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

export async function submitManualEntryAction(fd: FormData): Promise<Result> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    await requirePermission(session.user.id, KPI_PERMISSIONS.manualEvaluate);
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Organisation not resolved" };

    const parsed = z
      .object({
        periodId: z.string().min(1),
        employeeId: z.string().min(1),
        kpiDefinitionId: z.string().optional(),
        kind: z.enum(["MANUAL_KPI_SCORE", "OVERRIDE", "ADJUSTMENT"]),
        proposedValue: z.coerce.number(),
        reason: z.string().min(8),
        submitterRole: z.enum(["MANAGER", "TL", "HR"]),
      })
      .safeParse({
        periodId: fd.get("periodId"),
        employeeId: fd.get("employeeId"),
        kpiDefinitionId: fd.get("kpiDefinitionId") || undefined,
        kind: fd.get("kind"),
        proposedValue: fd.get("proposedValue"),
        reason: fd.get("reason"),
        submitterRole: fd.get("submitterRole"),
      });
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

    // Overrides of automatic scores are a higher bar than plain manual scoring.
    if (parsed.data.kind === "OVERRIDE") {
      await requirePermission(session.user.id, KPI_PERMISSIONS.override);
    }

    await submitManualEntry(orgId, session.user.id, {
      ...parsed.data,
      kpiDefinitionId: parsed.data.kpiDefinitionId ?? null,
    });
    revalidatePath("/ams/kpi/manual");
    return {
      ok: true,
      message:
        parsed.data.submitterRole === "HR"
          ? "Recorded and auto-approved (HR). Re-run the period to apply."
          : "Submitted for HR review.",
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function decideManualEntryAction(fd: FormData): Promise<Result> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Organisation not resolved" };
    const allowed =
      (await can(session.user.id, KPI_PERMISSIONS.override)) ||
      (await can(session.user.id, KPI_PERMISSIONS.viewAll));
    if (!allowed) return { ok: false, error: "Not permitted" };

    const id = String(fd.get("id") ?? "");
    const decision = String(fd.get("decision") ?? "");
    if (!id || !["APPROVED", "REJECTED"].includes(decision)) return { ok: false, error: "Invalid input" };
    await decideManualEntry(orgId, session.user.id, id, decision as "APPROVED" | "REJECTED");
    revalidatePath("/ams/kpi/manual");
    return { ok: true, message: `Entry ${decision.toLowerCase()}. Re-run the period to apply.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
