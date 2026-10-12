"use client";

import type { FfWorkflowStage } from "@/generated/prisma/client";
import { WorkspaceAlert, WorkspaceBadge } from "@/components/layout/workspace";
import { FF_STAGE_LABELS, FF_STAGE_ORDER } from "@/modules/freight-forwarding/workflow-constants";

export function FfWorkflowStatusBanner({
  currentStage,
  status,
}: {
  currentStage: FfWorkflowStage;
  status: string;
}) {
  if (status === "COMPLETED") {
    return (
      <WorkspaceAlert variant="success">
        Workflow complete — customer satisfaction stage closed.
      </WorkspaceAlert>
    );
  }
  if (status === "CANCELLED") {
    return <WorkspaceAlert variant="warning">This workflow was cancelled.</WorkspaceAlert>;
  }

  const index = FF_STAGE_ORDER.indexOf(currentStage);
  const previousLabel = index > 0 ? FF_STAGE_LABELS[FF_STAGE_ORDER[index - 1]] : null;
  const nextLabel = index < FF_STAGE_ORDER.length - 1 ? FF_STAGE_LABELS[FF_STAGE_ORDER[index + 1]] : null;

  return (
    <WorkspaceAlert variant="info" className="ff-workflow-status-banner">
      <div className="ff-workflow-status-banner-row">
        {previousLabel ? <WorkspaceBadge variant="success">Done: {previousLabel}</WorkspaceBadge> : null}
        <WorkspaceBadge variant="accent">Now: {FF_STAGE_LABELS[currentStage]}</WorkspaceBadge>
        {nextLabel ? <WorkspaceBadge variant="neutral">Next: {nextLabel}</WorkspaceBadge> : null}
      </div>
    </WorkspaceAlert>
  );
}
