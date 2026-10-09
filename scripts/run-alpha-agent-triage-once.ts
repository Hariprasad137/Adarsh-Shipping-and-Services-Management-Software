/**
 * Manual, one-shot invocation of the Phase 4 agent triage vertical slice —
 * not wired to any scheduler. Finds the HR Manager virtual agent and the
 * newest Alpha Testing thread and runs one triage pass.
 *
 * Safe to run with no ANTHROPIC_API_KEY set: logs a BLOCKED AgentAction and
 * exits, no spend, no comment posted.
 *
 * Run: npx tsx scripts/run-alpha-agent-triage-once.ts
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  const { runAgentTriage } = await import("../src/modules/alpha-testing/agent-runtime/run-triage");

  const agent = await db.user.findFirst({
    where: { isVirtualAgent: true, agentProfile: { tier: "Manager" } },
  });
  if (!agent) throw new Error('No "Manager" tier virtual agent found — run seed-alpha-testing-agents.ts first.');

  const thread = await db.alphaTestThread.findFirst({
    where: { orgId: agent.orgId! },
    orderBy: { createdAt: "desc" },
  });
  if (!thread) throw new Error("No Alpha Testing thread found to triage.");

  console.log(`Agent: ${agent.name} (${agent.id})`);
  console.log(`Thread: ${thread.title} (${thread.id})`);

  const result = await runAgentTriage(agent.id, thread.id);
  console.log("Result:", result);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
