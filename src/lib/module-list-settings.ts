import type { z } from "zod";
import { db } from "@/lib/db";

/**
 * Generic per-org CRUD list storage keyed by a module string — backs the
 * Zoho-parity "Configuration" sub-pages that are named-record lists rather
 * than a single settings form (Pay Period, Hourly Permission, Remote Work
 * Policy, Break). Each caller owns its own zod schema for `config`; this
 * just persists validated rows and orders them.
 */
export type ModuleListItem<T> = {
  id: string;
  name: string;
  enabled: boolean;
  config: T;
};

export async function listModuleItems<T>(orgId: string, module: string, schema: z.ZodType<T>): Promise<ModuleListItem<T>[]> {
  const rows = await db.orgModuleListItem.findMany({
    where: { orgId, module },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    enabled: row.enabled,
    config: schema.parse(row.config),
  }));
}

export async function createModuleItem<T>(
  orgId: string,
  module: string,
  schema: z.ZodType<T>,
  input: { name: string; enabled: boolean; config: T },
): Promise<ModuleListItem<T>> {
  const parsed = schema.parse(input.config);
  const count = await db.orgModuleListItem.count({ where: { orgId, module } });
  const row = await db.orgModuleListItem.create({
    data: { orgId, module, name: input.name, enabled: input.enabled, config: parsed as object, sortOrder: count },
  });
  return { id: row.id, name: row.name, enabled: row.enabled, config: parsed };
}

export async function updateModuleItem<T>(
  orgId: string,
  module: string,
  id: string,
  schema: z.ZodType<T>,
  input: { name: string; enabled: boolean; config: T },
): Promise<ModuleListItem<T>> {
  const parsed = schema.parse(input.config);
  const existing = await db.orgModuleListItem.findFirst({ where: { id, orgId, module } });
  if (!existing) throw new Error("Not found");
  const row = await db.orgModuleListItem.update({
    where: { id },
    data: { name: input.name, enabled: input.enabled, config: parsed as object },
  });
  return { id: row.id, name: row.name, enabled: row.enabled, config: parsed };
}

export async function deleteModuleItem(orgId: string, module: string, id: string): Promise<void> {
  const existing = await db.orgModuleListItem.findFirst({ where: { id, orgId, module } });
  if (!existing) throw new Error("Not found");
  await db.orgModuleListItem.delete({ where: { id } });
}
