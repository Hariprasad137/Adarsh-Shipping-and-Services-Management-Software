/**
 * Idempotent, additive-only grant script for the new Alpha Testing module
 * permission keys. Does NOT touch any other permission, role, or user data.
 * Safe to run against the shared dev database — upserts Permission rows and
 * RolePermission links only for the "alpha_testing.*" keys.
 *
 * Run: npx tsx scripts/grant-alpha-testing-permissions.ts
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

const NEW_PERMISSIONS = [
  { key: "alpha_testing.thread.create", label: "File Alpha Testing threads (bugs, gaps, suggestions)", group: "AlphaTesting" },
  { key: "alpha_testing.thread.manage", label: "Assign, close, reopen and edit any Alpha Testing thread", group: "AlphaTesting" },
  { key: "alpha_testing.simulation.control", label: "Start, pause, resume and stop virtual-workforce simulations", group: "AlphaTesting" },
  { key: "alpha_testing.developer_agent.act", label: "Act as / operate the Developer Agent pipeline", group: "AlphaTesting" },
];

const ROLE_GRANTS: Record<string, string[]> = {
  Admin: NEW_PERMISSIONS.map((p) => p.key),
  Management: NEW_PERMISSIONS.map((p) => p.key),
  Director: NEW_PERMISSIONS.map((p) => p.key),
  HR: ["alpha_testing.thread.create", "alpha_testing.thread.manage"],
  Manager: ["alpha_testing.thread.create"],
  TL: ["alpha_testing.thread.create"],
  Employee: ["alpha_testing.thread.create"],
  Legal: ["alpha_testing.thread.create"],
  Auditor: ["alpha_testing.thread.create"],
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
