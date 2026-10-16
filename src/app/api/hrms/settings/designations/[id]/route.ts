import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission } from "@/lib/rbac";
import {
  deactivateDesignation,
  designationInputSchema,
  updateDesignation,
} from "@/modules/hrms/designations";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  await requirePermission(session!.user.id, "hrms.settings.manage");

  const parsed = designationInputSchema.safeParse(await request.json());
  if (!parsed.success) {
    return err(parsed.error.issues[0]?.message ?? "Invalid designation", 400);
  }

  try {
    const { id } = await params;
    return ok(await updateDesignation(session!.user.orgId!, id, parsed.data));
  } catch (caught) {
    return err(caught instanceof Error ? caught.message : "Unable to update designation", 404);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  await requirePermission(session!.user.id, "hrms.settings.manage");

  try {
    const { id } = await params;
    // Soft-deactivate rather than delete — existing employees already
    // carrying this designation text should keep their history readable.
    await deactivateDesignation(session!.user.orgId!, id);
    return ok({ deactivated: true });
  } catch (caught) {
    return err(caught instanceof Error ? caught.message : "Unable to deactivate designation", 404);
  }
}
