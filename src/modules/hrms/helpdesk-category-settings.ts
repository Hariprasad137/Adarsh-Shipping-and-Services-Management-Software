import { z } from "zod";
import { db } from "@/lib/db";

/**
 * Helpdesk ticket categories. `HRCaseCategory` already existed in the
 * schema and is read by createHRCase (src/modules/hrms/service.ts) to
 * validate the category an employee picks when raising a ticket — but
 * nothing ever created one, so a fresh org has no valid categories and
 * employees can't submit tickets at all. This is the missing admin side.
 */
export const HelpdeskCategoryInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});
export type HelpdeskCategoryInput = z.infer<typeof HelpdeskCategoryInputSchema>;

export async function listHelpdeskCategories(orgId: string) {
  return db.hRCaseCategory.findMany({
    where: { orgId },
    orderBy: { name: "asc" },
    include: { _count: { select: { faqs: true } } },
  });
}

export async function createHelpdeskCategory(orgId: string, input: HelpdeskCategoryInput) {
  const parsed = HelpdeskCategoryInputSchema.parse(input);
  return db.hRCaseCategory.create({ data: { orgId, name: parsed.name, description: parsed.description } });
}

export async function updateHelpdeskCategory(orgId: string, id: string, input: HelpdeskCategoryInput) {
  const parsed = HelpdeskCategoryInputSchema.parse(input);
  const existing = await db.hRCaseCategory.findFirst({ where: { id, orgId } });
  if (!existing) throw new Error("Category not found");
  return db.hRCaseCategory.update({ where: { id }, data: { name: parsed.name, description: parsed.description } });
}

export async function deleteHelpdeskCategory(orgId: string, id: string) {
  const existing = await db.hRCaseCategory.findFirst({ where: { id, orgId } });
  if (!existing) throw new Error("Category not found");
  const inUse = await db.hRCase.count({ where: { categoryId: id } });
  if (inUse > 0) throw new Error("Category is used by existing tickets and can't be deleted");
  await db.hRCaseCategory.delete({ where: { id } });
}
