import { NextRequest } from "next/server";
import { err, getSessionOrUnauth, ok } from "@/lib/api-helpers";
import { apiError } from "@/lib/rbac";
import {
  createThread,
  listThreads,
  ALPHA_TEST_CATEGORIES,
  ALPHA_TEST_STATUSES,
  type ThreadFilter,
} from "@/modules/alpha-testing/service";

export async function GET(req: NextRequest) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  try {
    const params = new URL(req.url).searchParams;
    const status = params.get("status");
    const category = params.get("category");
    const filter: ThreadFilter = {
      status: ALPHA_TEST_STATUSES.includes(status as (typeof ALPHA_TEST_STATUSES)[number])
        ? (status as ThreadFilter["status"])
        : undefined,
      category: ALPHA_TEST_CATEGORIES.includes(category as (typeof ALPHA_TEST_CATEGORIES)[number])
        ? (category as ThreadFilter["category"])
        : undefined,
      module: params.get("module") ?? undefined,
      assignedDeveloperUserId: params.get("assignedDeveloperUserId") ?? undefined,
      reporterUserId: params.get("reporterUserId") ?? undefined,
    };
    const threads = await listThreads(session!.user.orgId, filter);
    return ok(threads);
  } catch (caught) {
    return apiError(caught);
  }
}

export async function POST(req: NextRequest) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No organisation on session.", 400);

  try {
    const body = await req.json();
    const thread = await createThread({ id: session!.user.id, orgId: session!.user.orgId }, body);
    return ok(thread, 201);
  } catch (caught) {
    return apiError(caught);
  }
}
