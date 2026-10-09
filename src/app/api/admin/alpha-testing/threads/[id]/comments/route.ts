import { NextRequest } from "next/server";
import { err, getSessionOrUnauth, ok } from "@/lib/api-helpers";
import { apiError } from "@/lib/rbac";
import { addComment } from "@/modules/alpha-testing/service";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  try {
    const { id } = await params;
    const body = await req.json();
    const comment = await addComment({ id: session!.user.id, orgId: session!.user.orgId }, id, body);
    return ok(comment, 201);
  } catch (caught) {
    return apiError(caught);
  }
}
