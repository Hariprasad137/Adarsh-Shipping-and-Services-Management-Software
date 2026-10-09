import { NextRequest } from "next/server";
import { err, getSessionOrUnauth, ok } from "@/lib/api-helpers";
import { apiError } from "@/lib/rbac";
import { getThread, updateThread } from "@/modules/alpha-testing/service";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  const { id } = await params;
  const thread = await getThread(session!.user.orgId, id);
  if (!thread) return err("Thread not found.", 404);
  return ok(thread);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  try {
    const { id } = await params;
    const body = await req.json();
    const thread = await updateThread({ id: session!.user.id, orgId: session!.user.orgId }, id, body);
    return ok(thread);
  } catch (caught) {
    return apiError(caught);
  }
}
