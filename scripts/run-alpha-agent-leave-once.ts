/**
 * Manual, one-shot test of the leave submit + decide vertical slice.
 * Safe with no ANTHROPIC_API_KEY: both calls log BLOCKED and exit, no spend.
 *
 * Run: npx tsx scripts/run-alpha-agent-leave-once.ts
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  const { runAgentLeaveSubmit } = await import("../src/modules/alpha-testing/agent-runtime/run-leave-submit");
  const { runAgentLeaveDecide } = await import("../src/modules/alpha-testing/agent-runtime/run-leave-decide");
  const { submitLeaveRequest } = await import("../src/modules/leave/request");

  const employee = await db.user.findFirst({
    where: { isVirtualAgent: true, agentProfile: { tier: "Employee", department: "Human Resource" } },
  });
  if (!employee) throw new Error("No HR Employee agent found.");

  const leaveType = await db.leaveType.findFirst({ where: { name: "Sick Leave" } });
  if (!leaveType) throw new Error("Sick Leave type not found.");

  console.log(`Employee: ${employee.name} (${employee.id}), manager: ${employee.managerId}`);
  const submitResult = await runAgentLeaveSubmit(employee.id, leaveType.id);
  console.log("Agent submit result (expected BLOCKED, no key):", submitResult);

  // Bypass the agent's LLM step to create a real LeaveRequest directly, so we
  // can exercise runAgentLeaveDecide's full deterministic path (permission
  // check, self-approval guard, org scoping) end-to-end without a key.
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() + 3);
  const toDate = new Date(fromDate);
  const { request } = await submitLeaveRequest({
    orgId: employee.orgId!,
    userId: employee.id,
    leaveTypeId: leaveType.id,
    fromDate,
    toDate,
    halfDay: false,
    notes: "Manual test request for Phase 5 verification.",
  });
  console.log(`Created real LeaveRequest ${request.id}, status=${request.status}`);

  const manager = await db.user.findUnique({ where: { id: employee.managerId! } });
  console.log(`Manager: ${manager?.name} (${manager?.id})`);
  const decideResult = await runAgentLeaveDecide(manager!.id, request.id);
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
