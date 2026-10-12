"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import type { FfWorkflowStage } from "@/generated/prisma/client";
import {
  cancelFfWorkflow,
  completeFfStage,
  createChaJobFromFfBooking,
  getFfHandoffReferenceData,
  getFfWorkflowInstance,
  removeFfStageAttachment,
  scheduleFfDepartureReminder,
  setFfManifestationExpectedDate,
  uploadFfStageAttachment,
  upsertFfDraftConfirmation,
} from "@/modules/freight-forwarding/workflow-service";

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

// Same RBAC decision as the rest of this module today: editing a booking
// (and now, its workflow) requires only an authenticated session — there is
// no dedicated FF permission string in rbac today (saveFreightBookingTransactionAction
// gates the same way). Revisit if per-stage roles are ever needed.
async function requireSessionContext() {
  const session = await getSession();
  if (!session?.user?.id || !session.user.orgId) {
    throw new Error("Authentication required.");
  }
  return { actorId: session.user.id, orgId: session.user.orgId };
}

function revalidateFfWorkflow(transactionId: string) {
  revalidatePath(`/freight-forwarding/mbl/${transactionId}`);
  revalidatePath(`/freight-forwarding/hbl/${transactionId}`);
}

export async function getFfWorkflowInstanceAction(
  bookingInvoiceId: string,
): Promise<ActionResult<Awaited<ReturnType<typeof getFfWorkflowInstance>>>> {
  try {
    const { orgId } = await requireSessionContext();
    const instance = await getFfWorkflowInstance(orgId, bookingInvoiceId);
    return { ok: true, data: instance };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to load workflow." };
  }
}

export async function completeFfStageAction(input: {
  instanceId: string;
  stage: FfWorkflowStage;
  transactionId: string;
  remarks?: string;
  dataJson?: Record<string, unknown>;
}): Promise<ActionResult<null>> {
  try {
    const { actorId, orgId } = await requireSessionContext();
    await completeFfStage(actorId, orgId, {
      instanceId: input.instanceId,
      stage: input.stage,
      remarks: input.remarks,
      dataJson: input.dataJson,
    });
    revalidateFfWorkflow(input.transactionId);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to complete stage." };
  }
}

export async function upsertFfDraftConfirmationAction(input: {
  stageRunId: string;
  kind: "HBL_CLIENT" | "MBL_INHOUSE";
  isConfirmed: boolean;
  correctionNote?: string;
  transactionId: string;
}): Promise<ActionResult<{ bothConfirmed: boolean }>> {
  try {
    const { actorId, orgId } = await requireSessionContext();
    const result = await upsertFfDraftConfirmation(actorId, orgId, input);
    revalidateFfWorkflow(input.transactionId);
    return { ok: true, data: result };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to save confirmation." };
  }
}

export async function uploadFfStageAttachmentAction(
  stageRunId: string,
  transactionId: string,
  formData: FormData,
): Promise<ActionResult<null>> {
  try {
    const { actorId, orgId } = await requireSessionContext();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, error: "Please select a valid file to upload." };
    }
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    await uploadFfStageAttachment(actorId, orgId, {
      stageRunId,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      fileBuffer,
    });
    revalidateFfWorkflow(transactionId);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to upload document." };
  }
}

export async function removeFfStageAttachmentAction(
  attachmentId: string,
  transactionId: string,
): Promise<ActionResult<null>> {
  try {
    const { actorId, orgId } = await requireSessionContext();
    await removeFfStageAttachment(actorId, orgId, attachmentId);
    revalidateFfWorkflow(transactionId);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to remove document." };
  }
}

export async function scheduleFfDepartureReminderAction(input: {
  stageRunId: string;
  nudgeAt: string;
  transactionId: string;
}): Promise<ActionResult<null>> {
  try {
    const { actorId, orgId } = await requireSessionContext();
    await scheduleFfDepartureReminder(actorId, orgId, { stageRunId: input.stageRunId, nudgeAt: input.nudgeAt });
    revalidateFfWorkflow(input.transactionId);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to schedule reminder." };
  }
}

export async function setFfManifestationExpectedDateAction(input: {
  stageRunId: string;
  expectedArrivalDate: string;
  transactionId: string;
}): Promise<ActionResult<null>> {
  try {
    const { actorId, orgId } = await requireSessionContext();
    await setFfManifestationExpectedDate(actorId, orgId, {
      stageRunId: input.stageRunId,
      expectedArrivalDate: input.expectedArrivalDate,
    });
    revalidateFfWorkflow(input.transactionId);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to set expected arrival date." };
  }
}

export async function getFfHandoffReferenceDataAction(): Promise<
  ActionResult<Awaited<ReturnType<typeof getFfHandoffReferenceData>>>
> {
  try {
    const { orgId } = await requireSessionContext();
    const data = await getFfHandoffReferenceData(orgId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to load reference data." };
  }
}

export async function createChaJobFromFfBookingAction(input: {
  instanceId: string;
  branchId: string;
  jobTypeId: string;
  shipmentTypeId?: string;
  assignedManagerId: string;
  transactionId: string;
}): Promise<ActionResult<{ jobId: string }>> {
  try {
    const { actorId, orgId } = await requireSessionContext();
    const job = await createChaJobFromFfBooking(actorId, orgId, input.instanceId, {
      branchId: input.branchId,
      jobTypeId: input.jobTypeId,
      shipmentTypeId: input.shipmentTypeId,
      assignedManagerId: input.assignedManagerId,
    });
    if (!job) throw new Error("CHA job creation failed.");
    revalidateFfWorkflow(input.transactionId);
    return { ok: true, data: { jobId: job.id } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to hand off to CHA." };
  }
}

export async function cancelFfWorkflowAction(
  instanceId: string,
  transactionId: string,
): Promise<ActionResult<null>> {
  try {
    const { actorId, orgId } = await requireSessionContext();
    await cancelFfWorkflow(actorId, orgId, instanceId);
    revalidateFfWorkflow(transactionId);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to cancel workflow." };
  }
}
