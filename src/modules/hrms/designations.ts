import { z } from "zod";
import { db } from "@/lib/db";

export const designationInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  isActive: z.boolean().default(true),
  crmDefaultRoleId: z.string().trim().min(1).max(100).nullable().default(null),
});

export type DesignationInput = z.infer<typeof designationInputSchema>;

export async function listDesignations(orgId: string) {
  return db.designation.findMany({
    where: { orgId },
    orderBy: { name: "asc" },
  });
}

export async function createDesignation(orgId: string, data: DesignationInput) {
  return db.designation.create({
    data: { orgId, ...data },
  });
}

export async function updateDesignation(orgId: string, id: string, data: DesignationInput) {
  const existing = await db.designation.findFirst({ where: { id, orgId } });
  if (!existing) throw new Error("Designation not found");
  return db.designation.update({ where: { id }, data });
}

export async function deactivateDesignation(orgId: string, id: string) {
  const existing = await db.designation.findFirst({ where: { id, orgId } });
  if (!existing) throw new Error("Designation not found");
  return db.designation.update({ where: { id }, data: { isActive: false } });
}

/**
 * Grants `designation.crmDefaultRoleId` to the user if they don't already
 * hold it. Additive only — never revokes a role an admin assigned by hand.
 * Called from onboarding and from the bulk "Sync CRM Roles from
 * Designations" settings action.
 */
export async function applyDesignationCrmRole(orgId: string, userId: string, designationName: string) {
  const designation = await db.designation.findFirst({
    where: { orgId, name: designationName, isActive: true, crmDefaultRoleId: { not: null } },
  });
  if (!designation?.crmDefaultRoleId) return null;

  const role = await db.role.findFirst({ where: { id: designation.crmDefaultRoleId, orgId } });
  if (!role) return null;

  await db.userRole.upsert({
    where: { userId_roleId: { userId, roleId: role.id } },
    update: {},
    create: { userId, roleId: role.id },
  });
  return role;
}

/** Bulk version for the "Sync CRM Roles from Designations" button — matches
 * every active user's current `User.designation` text against the
 * Designation master and grants the mapped role where it's set. */
export async function syncCrmRolesFromDesignations(orgId: string) {
  const [designations, users] = await Promise.all([
    db.designation.findMany({ where: { orgId, isActive: true, crmDefaultRoleId: { not: null } } }),
    db.user.findMany({ where: { orgId, active: true }, select: { id: true, designation: true } }),
  ]);

  const roleByDesignation = new Map(
    designations.map((d) => [d.name.trim().toLowerCase(), d.crmDefaultRoleId as string]),
  );

  let granted = 0;
  for (const user of users) {
    const designationName = user.designation?.trim().toLowerCase();
    if (!designationName) continue;
    const roleId = roleByDesignation.get(designationName);
    if (!roleId) continue;

    await db.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId } },
      update: {},
      create: { userId: user.id, roleId },
    });
    granted++;
  }
  return { usersScanned: users.length, rolesGranted: granted };
}
