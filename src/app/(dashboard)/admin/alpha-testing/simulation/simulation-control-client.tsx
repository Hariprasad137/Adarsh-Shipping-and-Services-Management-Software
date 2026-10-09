"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AdminBadge,
  AdminButton,
  AdminEmptyTableRow,
  AdminPanel,
  AdminPanelHeader,
  AdminSelect,
  AdminTable,
} from "@/modules/admin/components/admin-workspace";

type Run = {
  id: string;
  status: string;
  config: Record<string, unknown>;
  simDayIndex: number;
  startedAt: string | null;
  completedAt: string | null;
  createdBy: string;
  actionCount: number;
  createdAt: string;
};

const DAY_PRESETS = [1, 3, 5] as const;

function statusVariant(status: string) {
  if (status === "RUNNING") return "success" as const;
  if (status === "PAUSED") return "warning" as const;
  if (status === "STOPPED") return "danger" as const;
  return "neutral" as const;
}

export function SimulationControlClient({ initialRuns }: { initialRuns: Run[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [dayCount, setDayCount] = useState<(typeof DAY_PRESETS)[number]>(5);
  const [error, setError] = useState<string | null>(null);

  function createRun() {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/alpha-testing/simulation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dayCount }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body?.error?.message ?? "Unable to create simulation run.");
        return;
      }
      router.refresh();
    });
  }

  function transition(runId: string, status: string) {
    startTransition(async () => {
      await fetch(`/api/admin/alpha-testing/simulation/${runId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPanel>
        <AdminPanelHeader
          eyebrow="Controlled diagnostics"
          title="Alpha Testing Simulation"
          description="Configure and control a virtual-workforce simulation run. Runs are real DB records the scheduler reads from."
        />
        <div className="flex items-end gap-3">
          <div>
            <label className="text-xs font-medium text-slate-500">Workdays</label>
            <AdminSelect
              value={String(dayCount)}
              onChange={(e) => setDayCount(Number(e.target.value) as (typeof DAY_PRESETS)[number])}
              className="w-32"
            >
              {DAY_PRESETS.map((d) => (
                <option key={d} value={d}>
                  {d} workday{d > 1 ? "s" : ""}
                </option>
              ))}
            </AdminSelect>
          </div>
          <AdminButton onClick={createRun} disabled={isPending}>
            New run (DRAFT)
          </AdminButton>
        </div>
        {error && <p className="mt-2 text-sm text-(--mn-color-danger)">{error}</p>}
      </AdminPanel>

      <AdminPanel>
        <AdminPanelHeader eyebrow="Runs" title="Simulation history" />
        <AdminTable>
          <thead>
            <tr>
              <th>Run</th>
              <th>Created by</th>
              <th>Day</th>
              <th>Actions</th>
              <th>Status</th>
              <th>Controls</th>
            </tr>
          </thead>
          <tbody>
            {initialRuns.length === 0 ? (
              <AdminEmptyTableRow colSpan={6}>No simulation runs yet.</AdminEmptyTableRow>
            ) : (
              initialRuns.map((run) => (
                <tr key={run.id}>
                  <td>
                    <strong>{String(run.config.dayCount ?? "?")}-day run</strong>
                    <small>{new Date(run.createdAt).toLocaleString("en-IN")}</small>
                  </td>
                  <td>{run.createdBy}</td>
                  <td>{run.simDayIndex}</td>
                  <td>{run.actionCount}</td>
                  <td>
                    <AdminBadge variant={statusVariant(run.status)}>{run.status}</AdminBadge>
                  </td>
                  <td>
                    <div className="flex gap-1.5">
                      {run.status === "DRAFT" && (
                        <AdminButton size="compact" onClick={() => transition(run.id, "RUNNING")} disabled={isPending}>
                          Start
                        </AdminButton>
                      )}
                      {run.status === "RUNNING" && (
                        <AdminButton size="compact" onClick={() => transition(run.id, "PAUSED")} disabled={isPending}>
                          Pause
                        </AdminButton>
                      )}
                      {run.status === "PAUSED" && (
                        <AdminButton size="compact" onClick={() => transition(run.id, "RUNNING")} disabled={isPending}>
                          Resume
                        </AdminButton>
                      )}
                      {(run.status === "DRAFT" || run.status === "RUNNING" || run.status === "PAUSED") && (
                        <AdminButton
                          size="compact"
                          variant="destructive"
                          onClick={() => transition(run.id, "STOPPED")}
                          disabled={isPending}
                        >
                          Stop
                        </AdminButton>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </AdminTable>
      </AdminPanel>
    </div>
  );
}
