import { NextRequest } from "next/server";
import { err, getSessionOrUnauth, ok } from "@/lib/api-helpers";
import { apiError } from "@/lib/rbac";
import { createSimulationRun, listSimulationRuns } from "@/modules/alpha-testing/simulation-service";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  const runs = await listSimulationRuns(session!.user.orgId);
  return ok(runs);
}

export async function POST(req: NextRequest) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  try {
    const body = await req.json();
    const run = await createSimulationRun({ id: session!.user.id, orgId: session!.user.orgId }, body);
    return ok(run, 201);
  } catch (caught) {
    return apiError(caught);
  }
}
