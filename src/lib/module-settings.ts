import type { z } from "zod";
import { db } from "@/lib/db";

/**
 * Generic per-org settings storage keyed by a module string — backs the
 * growing set of Zoho-parity "Configuration" sub-pages (attendance's Office
 * In/Remote In, Regularization, On Duty, Location Tracking, and more to
 * come) without a dedicated Prisma model and migration per screen. Each
 * caller owns its own zod schema and default value; this just persists the
 * validated JSON blob.
 */
export async function getModuleSettings<T>(
  orgId: string,
  module: string,
  schema: z.ZodType<T>,
  defaults: () => T,
): Promise<T> {
  const row = await db.orgModuleSettings.findUnique({ where: { orgId_module: { orgId, module } } });
  if (!row) return defaults();
  return schema.parse(row.config);
}

export async function upsertModuleSettings<T>(
  orgId: string,
  module: string,
  schema: z.ZodType<T>,
  config: T,
): Promise<T> {
  const parsed = schema.parse(config);
  await db.orgModuleSettings.upsert({
    where: { orgId_module: { orgId, module } },
    create: { orgId, module, config: parsed as object },
    update: { config: parsed as object },
  });
  return parsed;
}
