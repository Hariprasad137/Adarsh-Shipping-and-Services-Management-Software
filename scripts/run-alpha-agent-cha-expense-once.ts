/**
 * Manual verification of the CHA expense submit + decide vertical slice.
 * Safe with no ANTHROPIC_API_KEY: both calls log BLOCKED and exit, no spend.
 *
 * Run: npx tsx scripts/run-alpha-agent-cha-expense-once.ts
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  const { createExpenseRequest } = await import("../src/modules/cha/service");
  const { runAgentChaExpenseDecide } = await import("../src/modules/alpha-testing/agent-runtime/run-cha-expense-decide");

  const job = await db.chaJob.findFirstOrThrow({ where: { jobNumber: "AGENT-FIXTURE-001" } });
  const employee = await db.user.findFirstOrThrow({
    where: { isVirtualAgent: true, agentProfile: { tier: "Employee", department: "Customs Broker" } },
  });
  const manager = await db.user.findFirstOrThrow({
    where: { isVirtualAgent: true, agentProfile: { tier: "Manager", department: "Customs Broker" } },
  });
  console.log(`Job: ${job.jobNumber} (${job.id}), owner=${job.primaryOwnerId}, manager=${job.assignedManagerId}`);

  const requiredDate = new Date();
  requiredDate.setDate(requiredDate.getDate() + 7);
  const request = await createExpenseRequest(employee.id, employee.orgId!, job.id, {
    isUrgent: false,
    lines: [{ category: "Port charges", purpose: "Manual verification run", amount: 4500, requiredDate }],
  });
  console.log(`Created real ChaExpenseRequest ${request.id}, status=${request.status}`);

  const decideResult = await runAgentChaExpenseDecide(manager.id, request.id);
  console.log("Agent decide result (expected BLOCKED, no key):", decideResult);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
