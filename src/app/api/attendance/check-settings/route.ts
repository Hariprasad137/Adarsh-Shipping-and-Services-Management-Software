import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, apiError } from "@/lib/rbac";
import {
  getAttendanceCheckSettings,
  upsertAttendanceCheckSettings,
  AttendanceCheckSettingsSchema,
} from "@/modules/attendance/check-settings";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No active organisation", 403);

  const settings = await getAttendanceCheckSettings(session!.user.orgId);
  return ok(settings);
}

export async function PATCH(req: NextRequest) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);
    await requirePermission(session!.user.id, "attendance.punch.manage");

    const parsed = AttendanceCheckSettingsSchema.safeParse(await req.json());
    if (!parsed.success) return err("Invalid input");

    const updated = await upsertAttendanceCheckSettings(orgId, parsed.data);
    return ok(updated);
  } catch (error) {
    return apiError(error);
  }
}
