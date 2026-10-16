import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, apiError } from "@/lib/rbac";
import { getOfficeInSettings, upsertOfficeInSettings, OfficeInSettingsSchema } from "@/modules/attendance/office-in-settings";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No active organisation", 403);
  return ok(await getOfficeInSettings(session!.user.orgId));
}

export async function PATCH(req: NextRequest) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);
    await requirePermission(session!.user.id, "attendance.punch.manage");

    const parsed = OfficeInSettingsSchema.safeParse(await req.json());
    if (!parsed.success) return err("Invalid input");

    return ok(await upsertOfficeInSettings(orgId, parsed.data));
  } catch (error) {
    return apiError(error);
  }
}
