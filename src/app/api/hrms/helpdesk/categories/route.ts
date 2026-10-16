import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, apiError } from "@/lib/rbac";
import {
  listHelpdeskCategories,
  createHelpdeskCategory,
  HelpdeskCategoryInputSchema,
} from "@/modules/hrms/helpdesk-category-settings";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  if (!session!.user.orgId) return err("No active organisation", 403);
  return ok(await listHelpdeskCategories(session!.user.orgId));
}

export async function POST(req: NextRequest) {
  try {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    const orgId = session!.user.orgId;
    if (!orgId) return err("No active organisation", 403);
    await requirePermission(session!.user.id, "hrms.helpdesk.manage");

    const parsed = HelpdeskCategoryInputSchema.safeParse(await req.json());
    if (!parsed.success) return err("Invalid input");

    return ok(await createHelpdeskCategory(orgId, parsed.data), 201);
  } catch (error) {
    return apiError(error);
  }
}
