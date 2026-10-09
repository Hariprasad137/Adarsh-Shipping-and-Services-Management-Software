/**
 * Idempotent, additive-only seed for the Alpha Testing virtual workforce
 * (ALPHA_TESTING_PHASE2_ARCHITECTURE.md §1/§6). Creates five virtual User
 * rows per department below — one per tier (Employee, TL, Manager, Admin,
 * Management) — each a REAL User with a REAL UserRole against the existing
 * seeded roles, plus one AgentProfile row per user.
 *
 * Does NOT touch any existing user, role, or department data. Safe to run
 * against the shared dev database — upserts only rows keyed by the agent
 * emails below (agent+*@adarshshipping.internal, a non-routable fake domain,
 * per spec §25). Re-run any time new departments are added below; existing
 * agents are updated in place, never duplicated.
 *
 * No LLM wiring here — these are inert identities only. Password is a random
 * value that is never surfaced or used (agents don't log in interactively).
 *
 * Run: npx tsx scripts/seed-alpha-testing-agents.ts
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

const AGENT_TIERS = [
  { tier: "Employee", roleName: "Employee" },
  { tier: "TeamLeader", roleName: "TL" },
  { tier: "Manager", roleName: "Manager" },
  { tier: "Admin", roleName: "Admin" },
  { tier: "Management", roleName: "Management" },
] as const;

// Maps the spec's departments (TAST.md §3) onto the actual seeded Department
// rows found in prisma/seed.ts. "Administration" has no Department row — it's
// the org-wide admin core module — so those agents get departmentId=null and
// use the Admin role for every tier (there is no separate admin hierarchy).
const DEPARTMENTS = [
  { slug: "hr", label: "Human Resource", departmentName: "Human Resource" },
  { slug: "accounts", label: "Accounts", departmentName: "Accounts" },
  { slug: "customs-broker", label: "Customs Broker", departmentName: "Custom broker" },
  { slug: "freight-forwarding", label: "Freight Forwarding", departmentName: "Freight forwarding" },
  { slug: "admin", label: "Administration", departmentName: null },
] as const;

async function main() {
  const orgs = await db.organisation.findMany({ select: { id: true, name: true } });
  let created = 0;
  let updated = 0;

  for (const org of orgs) {
    for (const dept of DEPARTMENTS) {
      const department = dept.departmentName
        ? await db.department.findFirst({ where: { orgId: org.id, name: dept.departmentName } })
        : null;
      if (dept.departmentName && !department) {
        console.log(`Skipping org "${org.name}" / ${dept.label}: no "${dept.departmentName}" department.`);
        continue;
      }

      // Collects this department's tier -> userId so the hierarchy pass below
      // can wire real managerId/tlId — without these, real approval-chain
      // resolution (e.g. leave/approval.ts resolveApprover "MANAGER" ->
      // requester.managerId) would resolve to nobody and agents could never
      // actually approve each other's real workflow actions.
      const tierUserIds: Partial<Record<(typeof AGENT_TIERS)[number]["tier"], string>> = {};

      for (const spec of AGENT_TIERS) {
        // Administration has no per-tier hierarchy of its own — every
        // Administration agent operates as Admin, matching the real RBAC
        // model where "Administration" is a permission group, not a role ladder.
        const roleName = dept.slug === "admin" ? "Admin" : spec.roleName;
        const role = await db.role.findFirst({ where: { orgId: org.id, name: roleName } });
        if (!role) {
          console.log(`Skipping ${dept.label}/${spec.tier} for org "${org.name}": role "${roleName}" not seeded.`);
          continue;
        }

        const email = `agent+${dept.slug}-${spec.tier.toLowerCase()}@adarshshipping.internal`;
        const designation = `${dept.label} ${spec.tier} (Virtual Agent)`;

        const passwordHash = await hash(randomBytes(24).toString("hex"), 12);

        const user = await db.user.upsert({
          where: { email },
          update: {
            designation,
            departmentId: department?.id ?? null,
            active: true,
          },
          create: {
            orgId: org.id,
            email,
            passwordHash,
            name: `${dept.label} ${spec.tier} Agent`,
            designation,
            departmentId: department?.id ?? null,
            isVirtualAgent: true,
            active: true,
          },
        });

        await db.userRole.upsert({
          where: { userId_roleId: { userId: user.id, roleId: role.id } },
          update: {},
          create: { userId: user.id, roleId: role.id },
        });

        tierUserIds[spec.tier] = user.id;

        const existingProfile = await db.agentProfile.findUnique({ where: { userId: user.id } });
        if (existingProfile) {
          await db.agentProfile.update({
            where: { userId: user.id },
            data: { tier: spec.tier, department: dept.label },
          });
          updated++;
        } else {
          await db.agentProfile.create({
            data: {
              orgId: org.id,
              userId: user.id,
              tier: spec.tier,
              department: dept.label,
              rolePackKey: `role/${spec.tier.toLowerCase()}`,
              deptPackKey: `department/${dept.slug}`,
              goals: [],
              decisionBoundaries: {},
              escalationRules: {},
            },
          });
          created++;
        }
      }

      // Wire the real reporting hierarchy (both dual lines — managerId and
      // tlId are independent fields on User, per Phase 1 discovery — a
      // MANAGER-routed leave approval reads managerId, not tlId).
      if (tierUserIds.Employee) {
        await db.user.update({
          where: { id: tierUserIds.Employee },
          data: { managerId: tierUserIds.Manager ?? null, tlId: tierUserIds.TeamLeader ?? null },
        });
      }
      if (tierUserIds.TeamLeader) {
        await db.user.update({
          where: { id: tierUserIds.TeamLeader },
          data: { managerId: tierUserIds.Manager ?? null },
        });
      }
      if (tierUserIds.Manager) {
        await db.user.update({
          where: { id: tierUserIds.Manager },
          data: { managerId: tierUserIds.Management ?? null },
        });
      }
    }
  }

  // Developer Agent (spec §11) — a separate identity from the departmental
  // workforce, not tied to any department or role ladder. Its authority comes
  // from its tool allowlist (Phase 6), not RBAC, but it still needs the Admin
  // role to see the Alpha Testing module and hold alpha_testing.developer_agent.act.
  for (const org of orgs) {
    const adminRole = await db.role.findFirst({ where: { orgId: org.id, name: "Admin" } });
    if (!adminRole) {
      console.log(`Skipping Developer Agent for org "${org.name}": role "Admin" not seeded.`);
      continue;
    }

    const email = "agent+developer@adarshshipping.internal";
    const passwordHash = await hash(randomBytes(24).toString("hex"), 12);

    const user = await db.user.upsert({
      where: { email },
      update: { designation: "Developer Agent (Virtual Agent)", active: true },
      create: {
        orgId: org.id,
        email,
        passwordHash,
        name: "Developer Agent",
        designation: "Developer Agent (Virtual Agent)",
        isVirtualAgent: true,
        active: true,
      },
    });

    await db.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: adminRole.id } },
      update: {},
      create: { userId: user.id, roleId: adminRole.id },
    });

    const existingProfile = await db.agentProfile.findUnique({ where: { userId: user.id } });
    if (existingProfile) {
      await db.agentProfile.update({ where: { userId: user.id }, data: { tier: "DeveloperAgent" } });
      updated++;
    } else {
      await db.agentProfile.create({
        data: {
          orgId: org.id,
          userId: user.id,
          tier: "DeveloperAgent",
          department: null,
          rolePackKey: "role/developer-agent",
          deptPackKey: null,
          goals: [],
          decisionBoundaries: {},
          escalationRules: {},
        },
      });
      created++;
    }
  }

  console.log(`Agent profiles: ${created} created, ${updated} updated.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
