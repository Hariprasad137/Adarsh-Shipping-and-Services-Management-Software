import { getSessionOrUnauth, ok } from "@/lib/api-helpers";
import { requirePermission } from "@/lib/rbac";
import { syncCrmRolesFromDesignations } from "@/modules/hrms/designations";

export async function POST() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  await requirePermission(session!.user.id, "hrms.settings.manage");

  return ok(await syncCrmRolesFromDesignations(session!.user.orgId!));
}
