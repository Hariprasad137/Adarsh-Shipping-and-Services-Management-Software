import { err, getSessionOrUnauth, ok } from "@/lib/api-helpers";
import { apiError } from "@/lib/rbac";
import { getFinalReport } from "@/modules/alpha-testing/report-service";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  try {
    const report = await getFinalReport(session!.user.orgId);
    return ok(report);
  } catch (caught) {
    return apiError(caught);
  }
}
