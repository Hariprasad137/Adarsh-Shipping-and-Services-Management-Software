import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, apiError } from "@/lib/rbac";
import {
  getTravelPolicySettings,
  upsertTravelPolicySettings,
  TravelPolicySettingsSchema,
} from "@/modules/hrms/travel-policy-settings";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No active organisation", 403);
  return ok(await getTravelPolicySettings(session!.user.orgId));
}

export async function PATCH(req: NextRequest) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);
    await requirePermission(session!.user.id, "hrms.travel.approve");

    const parsed = TravelPolicySettingsSchema.safeParse(await req.json());
    if (!parsed.success) return err("Invalid input");

    return ok(await upsertTravelPolicySettings(orgId, parsed.data));
  } catch (error) {
    return apiError(error);
  }
}
