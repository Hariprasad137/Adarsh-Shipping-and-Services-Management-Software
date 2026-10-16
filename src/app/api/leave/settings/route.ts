import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, apiError } from "@/lib/rbac";
import {
  getLeaveModuleSettings,
  upsertLeaveModuleSettings,
  LeaveModuleSettingsSchema,
} from "@/modules/leave/leave-settings";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No active organisation", 403);

  const settings = await getLeaveModuleSettings(session!.user.orgId);
  return ok(settings);
}

export async function PATCH(req: NextRequest) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);
    await requirePermission(session!.user.id, "attendance.leave.manage");

    const parsed = LeaveModuleSettingsSchema.safeParse(await req.json());
    if (!parsed.success) return err("Invalid input");

    const updated = await upsertLeaveModuleSettings(orgId, parsed.data);
    return ok(updated);
  } catch (error) {
    return apiError(error);
  }
}
