import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, apiError } from "@/lib/rbac";
import {
  updateHelpdeskCategory,
  deleteHelpdeskCategory,
  HelpdeskCategoryInputSchema,
} from "@/modules/hrms/helpdesk-category-settings";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);
    await requirePermission(session!.user.id, "hrms.helpdesk.manage");

    const { id } = await context.params;
    const parsed = HelpdeskCategoryInputSchema.safeParse(await req.json());
    if (!parsed.success) return err("Invalid input");

    return ok(await updateHelpdeskCategory(orgId, id, parsed.data));
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);
    await requirePermission(session!.user.id, "hrms.helpdesk.manage");

    const { id } = await context.params;
    await deleteHelpdeskCategory(orgId, id);
    return ok({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
