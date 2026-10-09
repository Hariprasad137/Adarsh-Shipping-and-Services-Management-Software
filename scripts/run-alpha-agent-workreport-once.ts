/**
 * Manual verification of the work report submit + decide vertical slice.
 * Safe with no ANTHROPIC_API_KEY: both calls log BLOCKED and exit, no spend.
 *
 * Run: npx tsx scripts/run-alpha-agent-workreport-once.ts
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  const { createWorkReport } = await import("../src/modules/hrms/service");
  const { runAgentWorkReportDecide } = await import("../src/modules/alpha-testing/agent-runtime/run-workreport-decide");

  const employee = await db.user.findFirst({
    where: { isVirtualAgent: true, agentProfile: { tier: "Employee", department: "Accounts" } },
  });
  if (!employee) throw new Error("No Accounts Employee agent found.");
  console.log(`Employee: ${employee.name} (${employee.id}), manager: ${employee.managerId}`);

  const report = await createWorkReport(employee.id, employee.orgId!, {
    date: new Date(),
    workedOn: "Office",
    items: [{ jobNoName: "Manual verification", description: "Phase 5 real-module verification run." }],
    customValues: {},
    location: { latitude: 0, longitude: 0, address: "Verification script" },
  });
  console.log(`Created real WorkReport ${report.id}, status=${report.status}`);

  const manager = await db.user.findUnique({ where: { id: employee.managerId! } });
  console.log(`Manager: ${manager?.name} (${manager?.id})`);
  const decideResult = await runAgentWorkReportDecide(manager!.id, report.id);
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
