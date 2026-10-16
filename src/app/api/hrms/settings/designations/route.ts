import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission } from "@/lib/rbac";
import { db } from "@/lib/db";
import {
  createDesignation,
  designationInputSchema,
  listDesignations,
} from "@/modules/hrms/designations";

export async function GET() {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  await requirePermission(session!.user.id, "hrms.settings.manage");

  const orgId = session!.user.orgId!;
  const [designations, roles] = await Promise.all([
    listDesignations(orgId),
    db.role.findMany({ where: { orgId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return ok({ designations, roles });
}

export async function POST(request: NextRequest) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  await requirePermission(session!.user.id, "hrms.settings.manage");

  const parsed = designationInputSchema.safeParse(await request.json());
  if (!parsed.success) {
    return err(parsed.error.issues[0]?.message ?? "Invalid designation", 400);
  }

  try {
    return ok(await createDesignation(session!.user.orgId!, parsed.data), 201);
  } catch (caught: any) {
    if (caught?.code === "P2002") {
      return err("A designation with this name already exists.", 409);
    }
    return err(caught?.message || "Unable to create designation", 400);
  }
}
