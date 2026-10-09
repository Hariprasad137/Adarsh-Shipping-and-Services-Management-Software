import { err, getSessionOrUnauth, ok } from "@/lib/api-helpers";
import { apiError } from "@/lib/rbac";
import { getDashboardCounts } from "@/modules/alpha-testing/service";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  try {
    const counts = await getDashboardCounts(session!.user.orgId);
    return ok(counts);
  } catch (caught) {
    return apiError(caught);
  }
}
