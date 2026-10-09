/**
 * One scheduler tick (spec §7/§19): advances any RUNNING SimulationRun's
 * simulated clock and lists everything currently waiting on an agent across
 * every wired workflow. Prints JSON; does not spawn subagents itself (that's
 * the orchestrating Claude Code session's job — see scheduler.ts's header).
 *
 * Run: npx tsx scripts/scheduler-tick.ts [--org=<orgId>]
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  const { getPendingWork, tickSimulationClock } = await import("../src/modules/alpha-testing/agent-runtime/scheduler");

  const orgArg = process.argv.find((a) => a.startsWith("--org="));
  const orgId = orgArg ? orgArg.split("=")[1] : (await db.organisation.findFirstOrThrow()).id;

  const runningRuns = await db.simulationRun.findMany({ where: { orgId, status: "RUNNING" } });
  const runs = [];
  for (const run of runningRuns) {
    runs.push(await tickSimulationClock(run.id));
  }

  const pending = await getPendingWork(orgId);

  console.log(JSON.stringify({ runs: runs.map((r) => ({ id: r.id, status: r.status, simDayIndex: r.simDayIndex })), pending }, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
