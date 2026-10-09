import { NextRequest } from "next/server";
import { err, getSessionOrUnauth, ok } from "@/lib/api-helpers";
import { apiError } from "@/lib/rbac";
import { transitionSimulationRun, SIMULATION_STATUSES } from "@/modules/alpha-testing/simulation-service";
import { z } from "zod";

const patchSchema = z.object({ status: z.enum(SIMULATION_STATUSES) });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  try {
    const { id } = await params;
    const { status } = patchSchema.parse(await req.json());
    const run = await transitionSimulationRun({ id: session!.user.id, orgId: session!.user.orgId }, id, status);
    return ok(run);
  } catch (caught) {
    return apiError(caught);
  }
}
