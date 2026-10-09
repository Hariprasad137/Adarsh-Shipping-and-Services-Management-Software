import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { listSimulationRuns } from "@/modules/alpha-testing/simulation-service";
import { SimulationControlClient } from "./simulation-control-client";

export default async function AlphaTestingSimulationPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const allowed = await can(session.user.id, "alpha_testing.simulation.control");
  if (!allowed) redirect("/admin/alpha-testing");

  const runs = await listSimulationRuns(session.user.orgId!);

  return (
    <SimulationControlClient
      initialRuns={runs.map((r) => ({
        id: r.id,
        status: r.status,
        config: r.config as Record<string, unknown>,
        simDayIndex: r.simDayIndex,
        startedAt: r.startedAt?.toISOString() ?? null,
        completedAt: r.completedAt?.toISOString() ?? null,
        createdBy: r.createdBy.name,
        actionCount: r._count.actions,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}
