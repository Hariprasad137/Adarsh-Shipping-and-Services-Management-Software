"use client";

import { FF_STAGE_LABELS, FF_STAGE_ORDER } from "@/modules/freight-forwarding/workflow-constants";
import type { FfWorkflowStage } from "@/generated/prisma/client";
import { WorkspaceProgress } from "@/components/layout/workspace";

export { FF_STAGE_LABELS };

type StageTrackerRun = { stage: FfWorkflowStage; status: string };

export function FfWorkflowStageTracker({
  currentStage,
  stageRuns,
}: {
  currentStage: FfWorkflowStage;
  stageRuns: StageTrackerRun[];
}) {
  const completedCount = stageRuns.filter((run) => run.status === "COMPLETED").length;
  const progress = Math.round((completedCount / FF_STAGE_ORDER.length) * 100);

  return (
    <div className="ff-workflow-stage-tracker">
      <WorkspaceProgress label="Workflow progress" value={progress} />
      <ol className="ff-workflow-stage-list">
        {FF_STAGE_ORDER.map((stage, index) => {
          const run = stageRuns.find((r) => r.stage === stage);
          const status = run?.status ?? "PENDING";
          const isActive = stage === currentStage;
          return (
            <li
              key={stage}
              className="ff-workflow-stage-item"
              data-status={status.toLowerCase()}
              data-active={isActive ? "true" : "false"}
            >
              <span className="ff-workflow-stage-index" aria-hidden="true">
                {index + 1}
              </span>
              <span className="ff-workflow-stage-label">{FF_STAGE_LABELS[stage]}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
