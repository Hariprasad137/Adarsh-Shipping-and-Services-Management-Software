/**
 * Idempotent fixture for testing the CHA expense workflow with virtual
 * agents. Creates exactly ONE new ChaJob owned+managed entirely by the
 * Customs Broker virtual agents (primaryOwnerId = Employee agent,
 * assignedManagerId = Manager agent), reusing existing real customer/
 * jobType/branch reference data. Does NOT touch any existing job.
 *
 * Real ChaJobs in this dev DB belong to real staff — creating agent-owned
 * expense/approval traffic against a live job would pollute a real
 * operator's queue, so this gives the agents their own sandboxed job instead.
 *
 * Run: npx tsx scripts/seed-alpha-testing-cha-fixture.ts
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

const FIXTURE_JOB_NUMBER = "AGENT-FIXTURE-001";

async function main() {
  const existing = await db.chaJob.findFirst({ where: { jobNumber: FIXTURE_JOB_NUMBER } });
  if (existing) {
    console.log(`Fixture job already exists: ${existing.id}`);
    return;
  }

  const employee = await db.user.findFirst({
    where: { isVirtualAgent: true, agentProfile: { tier: "Employee", department: "Customs Broker" } },
  });
  const manager = await db.user.findFirst({
    where: { isVirtualAgent: true, agentProfile: { tier: "Manager", department: "Customs Broker" } },
  });
  if (!employee || !manager) throw new Error("Customs Broker Employee/Manager agents not found — run seed-alpha-testing-agents.ts first.");

  const customer = await db.crmAccount.findFirstOrThrow({ select: { id: true } });
  const jobType = await db.chaJobType.findFirstOrThrow({ select: { id: true } });
  const branch = await db.branch.findFirstOrThrow({ select: { id: true } });

  const job = await db.chaJob.create({
    data: {
      orgId: employee.orgId!,
      jobNumber: FIXTURE_JOB_NUMBER,
      title: "Agent workforce fixture job — not a real shipment",
      customerId: customer.id,
      jobTypeId: jobType.id,
      branchId: branch.id,
      primaryOwnerId: employee.id,
      assignedManagerId: manager.id,
      remarks: "Created by seed-alpha-testing-cha-fixture.ts for virtual-agent expense workflow testing.",
    },
  });

  console.log(`Created fixture ChaJob ${job.id} (${job.jobNumber})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
