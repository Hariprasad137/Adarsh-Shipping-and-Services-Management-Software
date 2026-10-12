"use client";

import { useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { FileUploadField } from "@/components/forms/file-upload/file-upload-field";
import {
  WorkspaceAction,
  WorkspaceAlert,
  WorkspaceCheckbox,
  WorkspaceField,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceSelect,
  WorkspaceTextarea,
} from "@/components/layout/workspace";
import type { FfWorkflowStage } from "@/generated/prisma/client";
import type {
  getFfHandoffReferenceData,
  getFfWorkflowInstance,
} from "@/modules/freight-forwarding/workflow-service";
import {
  completeFfStageAction,
  createChaJobFromFfBookingAction,
  getFfHandoffReferenceDataAction,
  scheduleFfDepartureReminderAction,
  setFfManifestationExpectedDateAction,
  uploadFfStageAttachmentAction,
  upsertFfDraftConfirmationAction,
} from "@/modules/freight-forwarding/workflow-actions";
import { FF_STAGE_LABELS } from "./ff-workflow-stage-tracker";
import { FF_UPLOAD_REQUIRED_STAGES } from "@/modules/freight-forwarding/workflow-constants";

type FfWorkflowInstanceData = NonNullable<Awaited<ReturnType<typeof getFfWorkflowInstance>>>;
type FfStageRunData = FfWorkflowInstanceData["stageRuns"][number];
type FfHandoffReferenceData = Awaited<ReturnType<typeof getFfHandoffReferenceData>>;

const UPLOAD_STAGES: FfWorkflowStage[] = [
  "BOOKING_SO_CONFIRMATION",
  "CARGO_LOADING_PHOTOS",
  "INVOICE_PACKING_LIST_TO_CB",
  "ONBOARD_HBL_MBL_COLLECTION",
  "TELEX_BL_COLLECTION",
];

function AttachmentUploader({
  stageRunId,
  transactionId,
  disabled,
}: {
  stageRunId: string;
  transactionId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [isUploading, setIsUploading] = useState(false);

  async function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadFfStageAttachmentAction(stageRunId, transactionId, formData);
      if (result.ok) {
        toast.success(`Uploaded ${file.name}.`);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  }

  return (
    <FileUploadField
      id={`ff-stage-upload-${stageRunId}`}
      accept="image/png,image/jpeg,image/jpg,application/pdf"
      disabled={disabled || isUploading}
      uploading={isUploading}
      showSelectedPreview={false}
      triggerText="Drag and drop a file, or browse"
      helperText="Supports PNG, JPG, PDF"
      onInputChange={handleInputChange}
    />
  );
}

function AttachmentList({ stageRun }: { stageRun: FfStageRunData }) {
  if (stageRun.attachments.length === 0) return null;
  return (
    <ul className="ff-workflow-attachment-list">
      {stageRun.attachments.map((attachment) => (
        <li key={attachment.id}>
          <a href={attachment.fileKey} target="_blank" rel="noreferrer">
            {attachment.fileName}
          </a>
        </li>
      ))}
    </ul>
  );
}

function toDatetimeLocalValue(value: Date | string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toDateValue(value: Date | string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function FfWorkflowStagePanel({
  instance,
  transactionId,
}: {
  instance: FfWorkflowInstanceData;
  transactionId: string;
}) {
  const router = useRouter();
  const currentStage = instance.currentStage;
  const stageRun = instance.stageRuns.find((run) => run.stage === currentStage);

  const [isPending, startTransition] = useTransition();
  const [remarks, setRemarks] = useState("");
  const [nudgeAt, setNudgeAt] = useState(() => toDatetimeLocalValue(stageRun?.nudgeAt));
  const [expectedArrivalDate, setExpectedArrivalDate] = useState(() =>
    toDateValue(stageRun?.expectedArrivalDate),
  );
  const [correctionNotes, setCorrectionNotes] = useState<Record<string, string>>({});
  const [handoffReference, setHandoffReference] = useState<FfHandoffReferenceData | null>(null);
  const [handoffForm, setHandoffForm] = useState({
    branchId: "",
    jobTypeId: "",
    shipmentTypeId: "",
    assignedManagerId: "",
  });

  if (instance.status !== "ACTIVE" || !stageRun) return null;

  const stageRunId = stageRun.id;

  function refresh() {
    router.refresh();
  }

  function handleComplete(dataJson?: Record<string, unknown>) {
    startTransition(async () => {
      const result = await completeFfStageAction({
        instanceId: instance.id,
        stage: currentStage,
        transactionId,
        remarks: remarks || undefined,
        dataJson,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`${FF_STAGE_LABELS[currentStage]} completed.`);
      setRemarks("");
      refresh();
    });
  }

  function handleDraftConfirmation(kind: "HBL_CLIENT" | "MBL_INHOUSE", isConfirmed: boolean) {
    startTransition(async () => {
      const result = await upsertFfDraftConfirmationAction({
        stageRunId,
        kind,
        isConfirmed,
        correctionNote: correctionNotes[kind],
        transactionId,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (result.data.bothConfirmed) {
        toast.success("Both confirmations received — stage completed.");
      }
      refresh();
    });
  }

  function handleScheduleReminder() {
    if (!nudgeAt) {
      toast.error("Choose a reminder date/time first.");
      return;
    }
    startTransition(async () => {
      const result = await scheduleFfDepartureReminderAction({
        stageRunId,
        nudgeAt,
        transactionId,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Reminder scheduled.");
      refresh();
    });
  }

  function handleSetExpectedArrival() {
    if (!expectedArrivalDate) {
      toast.error("Choose an expected arrival date first.");
      return;
    }
    startTransition(async () => {
      const result = await setFfManifestationExpectedDateAction({
        stageRunId,
        expectedArrivalDate,
        transactionId,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Expected arrival date saved.");
      refresh();
    });
  }

  async function loadHandoffReference() {
    const result = await getFfHandoffReferenceDataAction();
    if (result.ok) setHandoffReference(result.data);
    else toast.error(result.error);
  }

  function handleHandoff() {
    if (!handoffForm.branchId || !handoffForm.jobTypeId || !handoffForm.assignedManagerId) {
      toast.error("Branch, clearance type, and manager are required to hand off to CHA.");
      return;
    }
    startTransition(async () => {
      const result = await createChaJobFromFfBookingAction({
        instanceId: instance.id,
        branchId: handoffForm.branchId,
        jobTypeId: handoffForm.jobTypeId,
        shipmentTypeId: handoffForm.shipmentTypeId || undefined,
        assignedManagerId: handoffForm.assignedManagerId,
        transactionId,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("CHA job created — handed off for customs clearance.");
      handleComplete();
    });
  }

  const showUpload = UPLOAD_STAGES.includes(currentStage) && currentStage !== "TELEX_BL_COLLECTION";

  return (
    <WorkspacePanel>
      <WorkspacePanelHeader
        eyebrow={`Stage ${instance.stageRuns.findIndex((r) => r.stage === currentStage) + 1} of 10`}
        title={FF_STAGE_LABELS[currentStage]}
      />

      {currentStage === "BOOKING_SO_CONFIRMATION" ? (
        <WorkspaceAlert variant="info">
          Vessel/voyage/BL/line/ETD captured automatically from the booking. Upload the SO document to proceed.
        </WorkspaceAlert>
      ) : null}

      {currentStage === "HBL_MBL_DRAFT_CONFIRMATION" ? (
        <div className="ff-workflow-dual-confirmation">
          {(["HBL_CLIENT", "MBL_INHOUSE"] as const).map((kind) => {
            const confirmation = stageRun.draftConfirmations.find((c) => c.kind === kind);
            return (
              <WorkspaceField
                key={kind}
                label={kind === "HBL_CLIENT" ? "HBL confirmation (sent to client)" : "MBL confirmation (in-house)"}
              >
                <WorkspaceCheckbox
                  checked={Boolean(confirmation?.isConfirmed)}
                  disabled={isPending}
                  label="Confirmed"
                  onChange={(event) => handleDraftConfirmation(kind, event.currentTarget.checked)}
                />
                <WorkspaceTextarea
                  placeholder="Correction note (optional)"
                  disabled={isPending}
                  defaultValue={confirmation?.correctionNote ?? ""}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setCorrectionNotes((current) => ({ ...current, [kind]: value }));
                  }}
                />
              </WorkspaceField>
            );
          })}
        </div>
      ) : null}

      {currentStage === "DEPARTURE_CONFIRMATION" ? (
        <WorkspaceField label="Remind handler at" htmlFor="ff-nudge-at">
          <input
            id="ff-nudge-at"
            type="datetime-local"
            className="mnx-field-control"
            value={nudgeAt}
            onChange={(event) => setNudgeAt(event.currentTarget.value)}
          />
          <WorkspaceAction type="button" variant="secondary" disabled={isPending} onClick={handleScheduleReminder}>
            Schedule reminder
          </WorkspaceAction>
        </WorkspaceField>
      ) : null}

      {currentStage === "MANIFESTATION_COMPLETION" ? (
        <WorkspaceField label="Expected vessel arrival" htmlFor="ff-expected-arrival">
          <input
            id="ff-expected-arrival"
            type="date"
            className="mnx-field-control"
            value={expectedArrivalDate}
            onChange={(event) => setExpectedArrivalDate(event.currentTarget.value)}
          />
          <WorkspaceAction type="button" variant="secondary" disabled={isPending} onClick={handleSetExpectedArrival}>
            Save expected arrival
          </WorkspaceAction>
        </WorkspaceField>
      ) : null}

      {currentStage === "TELEX_BL_COLLECTION" ? (
        <div className="ff-workflow-handoff">
          <AttachmentUploader stageRunId={stageRun.id} transactionId={transactionId} disabled={isPending} />
          <AttachmentList stageRun={stageRun} />
          {!handoffReference ? (
            <WorkspaceAction type="button" variant="secondary" onClick={loadHandoffReference}>
              Load CHA handoff options
            </WorkspaceAction>
          ) : (
            <div className="ff-workflow-handoff-form">
              <WorkspaceField label="Branch" htmlFor="ff-handoff-branch" required>
                <WorkspaceSelect
                  id="ff-handoff-branch"
                  value={handoffForm.branchId}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setHandoffForm((current) => ({ ...current, branchId: value }));
                  }}
                >
                  <option value="">Select branch</option>
                  {handoffReference.branches.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </WorkspaceSelect>
              </WorkspaceField>
              <WorkspaceField label="Clearance (job) type" htmlFor="ff-handoff-jobtype" required>
                <WorkspaceSelect
                  id="ff-handoff-jobtype"
                  value={handoffForm.jobTypeId}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setHandoffForm((current) => ({ ...current, jobTypeId: value }));
                  }}
                >
                  <option value="">Select clearance type</option>
                  {handoffReference.jobTypes.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </WorkspaceSelect>
              </WorkspaceField>
              <WorkspaceField label="Shipment type" htmlFor="ff-handoff-shipmenttype">
                <WorkspaceSelect
                  id="ff-handoff-shipmenttype"
                  value={handoffForm.shipmentTypeId}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setHandoffForm((current) => ({ ...current, shipmentTypeId: value }));
                  }}
                >
                  <option value="">Select shipment type</option>
                  {handoffReference.shipmentTypes.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </WorkspaceSelect>
              </WorkspaceField>
              <WorkspaceField label="Assigned manager" htmlFor="ff-handoff-manager" required>
                <WorkspaceSelect
                  id="ff-handoff-manager"
                  value={handoffForm.assignedManagerId}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setHandoffForm((current) => ({ ...current, assignedManagerId: value }));
                  }}
                >
                  <option value="">Select manager</option>
                  {handoffReference.managers.map((manager: { id: string; name: string | null; email: string }) => (
                    <option key={manager.id} value={manager.id}>
                      {manager.name || manager.email}
                    </option>
                  ))}
                </WorkspaceSelect>
              </WorkspaceField>
              {stageRun.attachments.length === 0 ? (
                <WorkspaceAlert variant="warning">
                  Upload the telex BL document above before completing this stage.
                </WorkspaceAlert>
              ) : null}
              <WorkspaceAction
                type="button"
                disabled={isPending || stageRun.attachments.length === 0}
                onClick={handleHandoff}
              >
                Create CHA job &amp; complete stage
              </WorkspaceAction>
            </div>
          )}
        </div>
      ) : null}

      {showUpload ? (
        <>
          <AttachmentUploader stageRunId={stageRun.id} transactionId={transactionId} disabled={isPending} />
          <AttachmentList stageRun={stageRun} />
        </>
      ) : null}

      {currentStage !== "HBL_MBL_DRAFT_CONFIRMATION" && currentStage !== "TELEX_BL_COLLECTION" ? (
        <>
          <WorkspaceField label={currentStage === "CUSTOMER_SATISFACTION" ? "Closing remarks" : "Remarks (optional)"}>
            <WorkspaceTextarea
              value={remarks}
              disabled={isPending}
              onChange={(event) => setRemarks(event.currentTarget.value)}
            />
          </WorkspaceField>
          {FF_UPLOAD_REQUIRED_STAGES.includes(currentStage) && stageRun.attachments.length === 0 ? (
            <WorkspaceAlert variant="warning">
              Upload at least one document above before marking this stage complete.
            </WorkspaceAlert>
          ) : null}
          <WorkspaceAction
            type="button"
            disabled={
              isPending ||
              (FF_UPLOAD_REQUIRED_STAGES.includes(currentStage) && stageRun.attachments.length === 0)
            }
            onClick={() => handleComplete()}
          >
            {currentStage === "CUSTOMER_SATISFACTION" ? "Close workflow" : "Mark stage complete"}
          </WorkspaceAction>
        </>
      ) : null}
    </WorkspacePanel>
  );
}
