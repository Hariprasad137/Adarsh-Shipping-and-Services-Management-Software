import { z } from "zod";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, apiError } from "@/lib/rbac";
import { db } from "@/lib/db";
import { updateDraftPolicyVersion } from "@/modules/leave/policy";
import { LeavePolicyConfigSchema } from "@/modules/leave/policy-config.schema";

const ApplicabilityRuleSchema = z.object({
  mode: z.enum(["INCLUDE", "EXCLUDE"]),
  dimension: z.enum(["BRANCH", "DEPARTMENT", "DIVISION", "DESIGNATION", "EMPLOYMENT_TYPE", "EMPLOYEE"]),
  value: z.string().min(1),
});

const PatchBodySchema = z.object({
  classification: z.enum(["PAID", "UNPAID", "ON_DUTY", "RESTRICTED_HOLIDAY", "PARTIALLY_PAID"]),
  unit: z.enum(["DAY", "HOUR"]).default("DAY"),
  effectiveFrom: z.string().transform((s) => new Date(s)),
  configuration: LeavePolicyConfigSchema,
  applicabilityRules: z.array(ApplicabilityRuleSchema).optional().default([]),
});

/** Edits a DRAFT version's configuration in place — the Edit action on the
 *  policies table. Published versions can't be PATCHed; clone them first
 *  (POST .../clone) to get an editable draft. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    await requirePermission(session!.user.id, "attendance.leave.manage");
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);

    const parsed = PatchBodySchema.safeParse(await req.json());
    if (!parsed.success) return err("Invalid input");

    const { id } = await params;
    const updated = await updateDraftPolicyVersion(
      id,
      orgId,
      {
        classification: parsed.data.classification,
        unit: parsed.data.unit,
        effectiveFrom: parsed.data.effectiveFrom,
        configuration: parsed.data.configuration,
        applicabilityRules: parsed.data.applicabilityRules,
      },
      session!.user.id,
    );
    return ok(updated);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bad request";
    return err(message);
  }
}

/** Full detail view of a single policy version, including its parsed
 *  configuration and applicability rules — used by the "View" action on
 *  the policies table, which previously had no way to see a version's
 *  actual settings after creation without going back through the wizard. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    await requirePermission(session!.user.id, "attendance.leave.manage");
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);

    const { id } = await params;
    // Scope by the owning LeaveType's org — a cross-tenant id must 404.
    const version = await db.leavePolicyVersion.findFirst({
      where: { id, leaveType: { orgId } },
      include: { applicabilityRules: true, leaveType: true },
    });
    if (!version) return err("Policy version not found", 404);

    return ok(version);
  } catch (error) {
    return apiError(error);
  }
}

/** Deletes a DRAFT version outright (published versions are immutable by
 *  design — spec §8 — and must be archived, not deleted, since real leave
 *  requests may already reference them). A draft that was never published
 *  has no requests against it, so a hard delete is safe. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    await requirePermission(session!.user.id, "attendance.leave.manage");
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);

    const { id } = await params;
    const version = await db.leavePolicyVersion.findFirst({
      where: { id, leaveType: { orgId } },
    });
    if (!version) return err("Policy version not found", 404);
    if (version.status !== "DRAFT") {
      return err("Only draft versions can be deleted — published versions must be archived instead.");
    }

    await db.leavePolicyVersion.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
