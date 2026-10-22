/**
 * Idempotent, additive-only grant script for the new Biz-Dev Agent Pod module
 * permission keys. Does NOT touch any other permission, role, or user data.
 * Safe to run against the shared dev database — upserts Permission rows and
 * RolePermission links only for the "biz_dev.*" keys.
 *
 * Run: npx tsx scripts/grant-biz-dev-permissions.ts
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

const NEW_PERMISSIONS = [
  { key: "biz_dev.access", label: "View the Biz-Dev Agent Pod dashboard", group: "BizDevAgents" },
  { key: "biz_dev.niche.manage", label: "Trigger niche discovery/research and pick a niche + timeline", group: "BizDevAgents" },
  { key: "biz_dev.campaign.manage", label: "Manage Biz-Dev campaigns, budgets, and strategy pauses", group: "BizDevAgents" },
];

const ROLE_GRANTS: Record<string, string[]> = {
  Admin: NEW_PERMISSIONS.map((p) => p.key),
  Management: NEW_PERMISSIONS.map((p) => p.key),
  Director: NEW_PERMISSIONS.map((p) => p.key),
  HR: ["biz_dev.access"],
  Manager: ["biz_dev.access"],
};

async function main() {
  for (const perm of NEW_PERMISSIONS) {
    await db.permission.upsert({
      where: { key: perm.key },
      update: { label: perm.label, group: perm.group },
      create: perm,
    });
  }
  console.log(`Upserted ${NEW_PERMISSIONS.length} permissions.`);

  const permissions = await db.permission.findMany({ where: { key: { in: NEW_PERMISSIONS.map((p) => p.key) } } });
  const permByKey = new Map(permissions.map((p) => [p.key, p.id]));

  const namedRoles = await db.role.findMany({ where: { name: { in: Object.keys(ROLE_GRANTS) } } });
  const allPermissionRoles = await db.role.findMany({ where: { name: { contains: "All Permissions" } } });
  const roles = [...namedRoles, ...allPermissionRoles.filter((r) => !namedRoles.some((n) => n.id === r.id))];

  let linked = 0;
  for (const role of roles) {
    const keys = ROLE_GRANTS[role.name] ?? NEW_PERMISSIONS.map((p) => p.key);
    for (const key of keys) {
      const permissionId = permByKey.get(key);
      if (!permissionId) continue;
      await db.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { roleId: role.id, permissionId },
      });
      linked++;
    }
  }
  console.log(`Linked ${linked} role-permission grants across ${roles.length} role rows (all orgs).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
