import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import type { Prisma } from "@/generated/prisma/client";

export const SIMULATION_STATUSES = ["DRAFT", "RUNNING", "PAUSED", "COMPLETED", "STOPPED"] as const;
export type SimulationStatus = (typeof SIMULATION_STATUSES)[number];

const configSchema = z.object({
  dayCount: z.number().int().min(1).max(30).default(5),
  departments: z.array(z.string()).default([]),
  speedMultiplier: z.number().positive().default(24), // 1 simulated hour per real 2.5 minutes at default
  workingHoursStart: z.number().int().min(0).max(23).default(9),
  workingHoursEnd: z.number().int().min(0).max(23).default(18),
  tokenBudgetPerAgentPerDay: z.number().int().positive().default(200000),
  maxActionsPerAgentPerDay: z.number().int().positive().default(200),
  autoFixMode: z.enum(["off", "safe_bugs_only", "all_approved"]).default("safe_bugs_only"),
});
export type SimulationConfig = z.infer<typeof configSchema>;

/** Definition of Done #14: Admin can configure simulations. No agent runtime
 *  actually drives off this yet (Phase 7) — this creates the DRAFT run record
 *  that a future scheduler will read `config` from. Real control surface, not
 *  a mock — reuses the same permission/audit conventions as everything else here. */
export async function createSimulationRun(actor: { id: string; orgId: string }, raw: unknown) {
  await requirePermission(actor.id, "alpha_testing.simulation.control");
  const config = configSchema.parse(raw);

  return db.simulationRun.create({
    data: {
      orgId: actor.orgId,
      status: "DRAFT",
      config: config as unknown as Prisma.InputJsonValue,
      createdByUserId: actor.id,
    },
  });
}

export async function listSimulationRuns(orgId: string) {
  return db.simulationRun.findMany({
    where: { orgId },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { createdBy: { select: { id: true, name: true } }, _count: { select: { actions: true } } },
  });
}

const VALID_TRANSITIONS: Record<SimulationStatus, SimulationStatus[]> = {
  DRAFT: ["RUNNING", "STOPPED"],
  RUNNING: ["PAUSED", "COMPLETED", "STOPPED"],
  PAUSED: ["RUNNING", "STOPPED"],
  COMPLETED: [],
  STOPPED: [],
};

export async function transitionSimulationRun(
  actor: { id: string; orgId: string },
  runId: string,
  nextStatus: SimulationStatus,
) {
  await requirePermission(actor.id, "alpha_testing.simulation.control");

  const run = await db.simulationRun.findFirst({ where: { id: runId, orgId: actor.orgId } });
  if (!run) throw new Error("Simulation run not found.");

  const allowed = VALID_TRANSITIONS[run.status as SimulationStatus] ?? [];
  if (!allowed.includes(nextStatus)) {
    throw new Error(`Cannot transition simulation from ${run.status} to ${nextStatus}.`);
  }

  return db.simulationRun.update({
    where: { id: runId },
    data: {
      status: nextStatus,
      startedAt: nextStatus === "RUNNING" && !run.startedAt ? new Date() : undefined,
      completedAt: nextStatus === "COMPLETED" || nextStatus === "STOPPED" ? new Date() : undefined,
    },
  });
}
