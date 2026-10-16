import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, apiError } from "@/lib/rbac";
import {
  getRegularizationSettings,
  upsertRegularizationSettings,
  RegularizationSettingsSchema,
} from "@/modules/attendance/regularization-settings";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No active organisation", 403);
  return ok(await getRegularizationSettings(session!.user.orgId));
}

export async function PATCH(req: NextRequest) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);
    await requirePermission(session!.user.id, "attendance.punch.manage");

    const parsed = RegularizationSettingsSchema.safeParse(await req.json());
    if (!parsed.success) return err("Invalid input");

    return ok(await upsertRegularizationSettings(orgId, parsed.data));
  } catch (error) {
    return apiError(error);
  }
}
