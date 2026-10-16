import { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, apiError } from "@/lib/rbac";
import { listModuleItems, createModuleItem, updateModuleItem, deleteModuleItem } from "@/lib/module-list-settings";

const ItemInputSchema = <T>(configSchema: z.ZodType<T>) => ({
  parse: (body: unknown) => {
    const obj = body as { name?: unknown; enabled?: unknown; config?: unknown };
    const name = typeof obj.name === "string" ? obj.name.trim() : "";
    if (!name) throw new Error("Name is required");
    const enabled = typeof obj.enabled === "boolean" ? obj.enabled : true;
    const config = configSchema.parse(obj.config);
    return { name, enabled, config };
  },
});

/** Shared GET/POST handlers for a module's list-settings collection route. */
export function moduleListCollectionHandlers<T>(module: string, configSchema: z.ZodType<T>, permission: string) {
  async function GET() {
    const { session, error } = await getSessionOrUnauth();
    if (error) return error;
    if (!session!.user.orgId) return err("No active organisation", 403);
    return ok(await listModuleItems(session!.user.orgId, module, configSchema));
  }

  async function POST(req: NextRequest) {
    try {
      const { session, error } = await getSessionOrUnauth();
      if (error) return error;
      const orgId = session!.user.orgId;
      if (!orgId) return err("No active organisation", 403);
      await requirePermission(session!.user.id, permission);

      const input = ItemInputSchema(configSchema).parse(await req.json());
      return ok(await createModuleItem(orgId, module, configSchema, input), 201);
    } catch (error) {
      return apiError(error);
    }
  }

  return { GET, POST };
}

/** Shared PATCH/DELETE handlers for a module's list-settings item route. */
export function moduleListItemHandlers<T>(module: string, configSchema: z.ZodType<T>, permission: string) {
  async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {
      const { session, error } = await getSessionOrUnauth();
      if (error) return error;
      const orgId = session!.user.orgId;
      if (!orgId) return err("No active organisation", 403);
      await requirePermission(session!.user.id, permission);

      const { id } = await context.params;
      const input = ItemInputSchema(configSchema).parse(await req.json());
      return ok(await updateModuleItem(orgId, module, id, configSchema, input));
    } catch (error) {
      return apiError(error);
    }
  }

  async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {
      const { session, error } = await getSessionOrUnauth();
      if (error) return error;
      const orgId = session!.user.orgId;
      if (!orgId) return err("No active organisation", 403);
      await requirePermission(session!.user.id, permission);

      const { id } = await context.params;
      await deleteModuleItem(orgId, module, id);
      return NextResponse.json({ ok: true });
    } catch (error) {
      return apiError(error);
    }
  }

  return { PATCH, DELETE };
}
