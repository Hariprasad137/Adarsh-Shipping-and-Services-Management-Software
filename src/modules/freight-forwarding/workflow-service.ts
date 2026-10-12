import "server-only";

import { db } from "@/lib/db";
import { getNow } from "@/lib/clock";
import * as driveClient from "@/lib/google-drive-client";
import { createNotification } from "@/modules/notifications/service";
import {
  createJob as createChaJob,
  getEligibleManagers,
  resolveJobDriveUploadAccessToken,
} from "@/modules/cha/service";
import type { FfWorkflowStage, FfStageRunStatus } from "@/generated/prisma/client";
import { Prisma } from "@/generated/prisma/client";
import { FF_STAGE_ORDER, FF_UPLOAD_REQUIRED_STAGES } from "@/modules/freight-forwarding/workflow-constants";

export { FF_STAGE_ORDER };

const REMINDER_RECADENCE_MS = 24 * 60 * 60 * 1000; // re-nudge once per day

function nextStage(stage: FfWorkflowStage): FfWorkflowStage | null {
  const index = FF_STAGE_ORDER.indexOf(stage);
  if (index === -1 || index === FF_STAGE_ORDER.length - 1) return null;
  return FF_STAGE_ORDER[index + 1];
}

// ─── Start / read ────────────────────────────────────────────────────────

export async function startFfWorkflow(
  actorId: string,
  orgId: string,
  bookingInvoiceId: string,
) {
  const existing = await db.ffWorkflowInstance.findUnique({
    where: { bookingInvoiceId },
    select: { id: true },
  });
  if (existing) return existing; // idempotent — a booking gets one tracker

  const booking = await db.crmInvoice.findUnique({
    where: { id: bookingInvoiceId },
    select: { sourceQuotationSnapshot: true },
  });
  const snapshot =
    booking?.sourceQuotationSnapshot &&
    typeof booking.sourceQuotationSnapshot === "object" &&
    !Array.isArray(booking.sourceQuotationSnapshot)
      ? (booking.sourceQuotationSnapshot as Record<string, unknown>)
      : {};
  const freightForwarding =
    snapshot.freightForwarding &&
    typeof snapshot.freightForwarding === "object" &&
    !Array.isArray(snapshot.freightForwarding)
      ? (snapshot.freightForwarding as Record<string, unknown>)
      : {};
  const formData =
    freightForwarding.formData && typeof freightForwarding.formData === "object"
      ? (freightForwarding.formData as Record<string, unknown>)
      : {};

  const stage1Data = {
    vessel: formData.importVessel ?? null,
    voyage: formData.importVoyage ?? null,
    blNumber: formData.masterBlNumber ?? formData.blNumber ?? null,
    line: formData.linerName ?? null,
    etd: formData.etd ?? null,
  };

  return db.ffWorkflowInstance.create({
    data: {
      orgId,
      bookingInvoiceId,
      createdById: actorId,
      stageRuns: {
        create: {
          stage: "BOOKING_SO_CONFIRMATION",
          status: "IN_PROGRESS",
          dataJson: stage1Data,
        },
      },
    },
    select: { id: true },
  });
}

export async function getFfWorkflowInstance(orgId: string, bookingInvoiceId: string) {
  return db.ffWorkflowInstance.findFirst({
    where: { orgId, bookingInvoiceId },
    include: {
      stageRuns: {
        orderBy: { startedAt: "asc" },
        include: {
          attachments: { orderBy: { uploadedAt: "asc" } },
          draftConfirmations: true,
        },
      },
    },
  });
}

// ─── Advance / complete ──────────────────────────────────────────────────

export async function completeFfStage(
  actorId: string,
  orgId: string,
  params: {
    instanceId: string;
    stage: FfWorkflowStage;
    remarks?: string;
    dataJson?: Record<string, unknown>;
  },
) {
  const instance = await db.ffWorkflowInstance.findFirst({
    where: { id: params.instanceId, orgId },
  });
  if (!instance) throw new Error("Workflow instance not found.");
  if (instance.status !== "ACTIVE") throw new Error("This workflow is no longer active.");
  if (instance.currentStage !== params.stage) {
    throw new Error(
      `Stage ${params.stage} cannot be completed — the workflow is currently on ${instance.currentStage}.`,
    );
  }
  if (params.stage === "TELEX_BL_COLLECTION" && !instance.chaJobId) {
    throw new Error("This stage requires handing off to CHA first — use the handoff action before completing it.");
  }
  if (FF_UPLOAD_REQUIRED_STAGES.includes(params.stage)) {
    const attachmentCount = await db.ffStageAttachment.count({
      where: { stageRun: { instanceId: params.instanceId, stage: params.stage } },
    });
    if (attachmentCount === 0) {
      throw new Error("Upload at least one document for this stage before marking it complete.");
    }
  }

  const now = await getNow();
  const upcoming = nextStage(params.stage);

  return db.$transaction(async (tx) => {
    await tx.ffStageRun.update({
      where: { instanceId_stage: { instanceId: params.instanceId, stage: params.stage } },
      data: {
        status: "COMPLETED",
        completedAt: now,
        completedById: actorId,
        remarks: params.remarks,
        ...(params.dataJson ? { dataJson: params.dataJson as Prisma.InputJsonValue } : {}),
      },
    });

    if (upcoming) {
      await tx.ffStageRun.upsert({
        where: { instanceId_stage: { instanceId: params.instanceId, stage: upcoming } },
        create: { instanceId: params.instanceId, stage: upcoming, status: "IN_PROGRESS" },
        update: {},
      });
      await tx.ffWorkflowInstance.update({
        where: { id: params.instanceId },
        data: { currentStage: upcoming },
      });
    } else {
      await tx.ffWorkflowInstance.update({
        where: { id: params.instanceId },
        data: { status: "COMPLETED" },
      });
    }

    return tx.ffWorkflowInstance.findUnique({
      where: { id: params.instanceId },
      include: { stageRuns: true },
    });
  });
}

export async function cancelFfWorkflow(actorId: string, orgId: string, instanceId: string) {
  const result = await db.ffWorkflowInstance.updateMany({
    where: { id: instanceId, orgId },
    data: { status: "CANCELLED" },
  });
  if (result.count === 0) throw new Error("Workflow instance not found.");
}

// ─── Stage 2 — dual draft confirmation ──────────────────────────────────

export async function upsertFfDraftConfirmation(
  actorId: string,
  orgId: string,
  params: {
    stageRunId: string;
    kind: "HBL_CLIENT" | "MBL_INHOUSE";
    isConfirmed: boolean;
    correctionNote?: string;
  },
) {
  const owned = await db.ffStageRun.findFirst({
    where: { id: params.stageRunId, instance: { orgId } },
    select: { id: true },
  });
  if (!owned) throw new Error("Workflow stage not found.");

  const now = await getNow();
  await db.ffStageDraftConfirmation.upsert({
    where: { stageRunId_kind: { stageRunId: params.stageRunId, kind: params.kind } },
    create: {
      stageRunId: params.stageRunId,
      kind: params.kind,
      isConfirmed: params.isConfirmed,
      correctionNote: params.correctionNote,
      confirmedById: params.isConfirmed ? actorId : null,
      confirmedAt: params.isConfirmed ? now : null,
    },
    update: {
      isConfirmed: params.isConfirmed,
      correctionNote: params.correctionNote,
      confirmedById: params.isConfirmed ? actorId : null,
      confirmedAt: params.isConfirmed ? now : null,
    },
  });

  const confirmations = await db.ffStageDraftConfirmation.findMany({
    where: { stageRunId: params.stageRunId },
  });
  const bothConfirmed =
    confirmations.find((c) => c.kind === "HBL_CLIENT")?.isConfirmed &&
    confirmations.find((c) => c.kind === "MBL_INHOUSE")?.isConfirmed;

  if (bothConfirmed) {
    const stageRun = await db.ffStageRun.findUnique({ where: { id: params.stageRunId } });
    if (stageRun && stageRun.status !== "COMPLETED") {
      await completeFfStage(actorId, orgId, {
        instanceId: stageRun.instanceId,
        stage: stageRun.stage,
      });
    }
  }

  return { bothConfirmed: Boolean(bothConfirmed) };
}

// ─── Attachments (Drive upload, reusing CHA's token resolver — no duplication) ──

// Lazily find-or-create a single flat Drive folder per booking for FF workflow
// uploads. FF has no job-workspace folder hierarchy like CHA does, so this
// stays a flat per-booking folder rather than rebuilding CHA's category-folder
// machinery — revisit if FF ever needs CHA-style folder structuring.
async function ensureFfWorkflowDriveFolder(bookingInvoiceId: string, accessToken: string) {
  const folderName = `FF Workflow - ${bookingInvoiceId}`;
  const existing = await driveClient.findFolders({ name: folderName, accessToken });
  if (existing[0]) return existing[0].id;
  return driveClient.createFolder({ name: folderName, accessToken });
}

export async function uploadFfStageAttachment(
  actorId: string,
  orgId: string,
  params: {
    stageRunId: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    fileBuffer: Buffer;
  },
) {
  const stageRun = await db.ffStageRun.findFirst({
    where: { id: params.stageRunId, instance: { orgId } },
    select: {
      instance: { select: { bookingInvoiceId: true, booking: { select: { ownerId: true } } } },
    },
  });
  if (!stageRun) throw new Error("Workflow stage not found.");

  const driveAccessToken = await resolveJobDriveUploadAccessToken(
    stageRun.instance.booking.ownerId,
    actorId,
  );

  let fileKey = `https://drive.google.com/file/d/mock-uploaded-${Math.random().toString(36).slice(2)}/view`;

  if (driveAccessToken) {
    try {
      const folderId = await ensureFfWorkflowDriveFolder(stageRun.instance.bookingInvoiceId, driveAccessToken);
      const uploadResult = await driveClient.uploadFile({
        name: params.fileName,
        mimeType: params.mimeType,
        parentFolderId: folderId,
        fileBuffer: params.fileBuffer,
        accessToken: driveAccessToken,
      });
      fileKey = uploadResult.webViewLink;
    } catch (error) {
      if (process.env.NODE_ENV === "production") {
        throw new Error(`Google Drive upload failed: ${error instanceof Error ? error.message : error}`);
      }
      console.warn("[FF Workflow] Drive upload failed, falling back to mock URL:", error);
    }
  } else if (process.env.NODE_ENV === "production") {
    throw new Error("No connected Google Drive account is available to upload this document.");
  }

  return db.ffStageAttachment.create({
    data: {
      stageRunId: params.stageRunId,
      fileKey,
      fileName: params.fileName,
      fileSize: params.sizeBytes,
      fileType: params.mimeType,
      uploadedById: actorId,
    },
  });
}

export async function removeFfStageAttachment(actorId: string, orgId: string, attachmentId: string) {
  const owned = await db.ffStageAttachment.findFirst({
    where: { id: attachmentId, stageRun: { instance: { orgId } } },
    select: { id: true },
  });
  if (!owned) throw new Error("Attachment not found.");
  return db.ffStageAttachment.delete({ where: { id: attachmentId } });
}

// ─── Stage 5 — departure reminder ───────────────────────────────────────

export async function scheduleFfDepartureReminder(
  actorId: string,
  orgId: string,
  params: { stageRunId: string; nudgeAt: Date | string },
) {
  const result = await db.ffStageRun.updateMany({
    where: { id: params.stageRunId, instance: { orgId } },
    data: { nudgeAt: new Date(params.nudgeAt) },
  });
  if (result.count === 0) throw new Error("Workflow stage not found.");
}

// ─── Stage 8 — manifestation expected arrival ───────────────────────────

export async function setFfManifestationExpectedDate(
  actorId: string,
  orgId: string,
  params: { stageRunId: string; expectedArrivalDate: Date | string },
) {
  const result = await db.ffStageRun.updateMany({
    where: { id: params.stageRunId, instance: { orgId } },
    data: { expectedArrivalDate: new Date(params.expectedArrivalDate) },
  });
  if (result.count === 0) throw new Error("Workflow stage not found.");
}

// ─── Crons ───────────────────────────────────────────────────────────────

async function notifyFfHandler(params: {
  stageRun: { id: string; instanceId: string };
  kind: string;
  title: string;
  body: string;
}) {
  const instance = await db.ffWorkflowInstance.findUnique({
    where: { id: params.stageRun.instanceId },
    select: { orgId: true, booking: { select: { ownerId: true, id: true } } },
  });
  if (!instance) return;

  await createNotification({
    userId: instance.booking.ownerId,
    orgId: instance.orgId,
    kind: params.kind,
    title: params.title,
    body: params.body,
    link: "/freight-forwarding",
    source: "System",
  });
}

export async function runFfDepartureReminderCron() {
  const now = await getNow();
  const dueRuns = await db.ffStageRun.findMany({
    where: {
      stage: "DEPARTURE_CONFIRMATION",
      status: { not: "COMPLETED" },
      nudgeAt: { not: null, lte: now },
    },
    select: { id: true, instanceId: true, lastReminderSentAt: true },
  });

  let notified = 0;
  for (const run of dueRuns) {
    const dueForReminder =
      !run.lastReminderSentAt ||
      now.getTime() - run.lastReminderSentAt.getTime() >= REMINDER_RECADENCE_MS;
    if (!dueForReminder) continue;

    await notifyFfHandler({
      stageRun: run,
      kind: "FF_DEPARTURE_REMINDER",
      title: "Departure confirmation pending",
      body: "Confirm the vessel departure with the agent to continue this booking's workflow.",
    });
    await db.ffStageRun.update({ where: { id: run.id }, data: { lastReminderSentAt: now } });
    notified += 1;
  }

  return { checked: dueRuns.length, notified };
}

export async function runFfManifestationCheckCron() {
  const now = await getNow();
  const oneDayFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const dueRuns = await db.ffStageRun.findMany({
    where: {
      stage: "MANIFESTATION_COMPLETION",
      status: { not: "COMPLETED" },
      expectedArrivalDate: { not: null, lte: oneDayFromNow },
      lastReminderSentAt: null,
    },
    select: { id: true, instanceId: true },
  });

  for (const run of dueRuns) {
    await notifyFfHandler({
      stageRun: run,
      kind: "FF_MANIFESTATION_CHECK",
      title: "Manifestation completion check due",
      body: "Vessel arrival is approaching — confirm manifestation completion for the BOE filing window.",
    });
    await db.ffStageRun.update({ where: { id: run.id }, data: { lastReminderSentAt: now } });
  }

  return { checked: dueRuns.length, notified: dueRuns.length };
}

// ─── Stage 9 — handoff into the existing CHA Filing engine ─────────────

export async function getFfHandoffReferenceData(orgId: string) {
  const [branches, jobTypes, shipmentTypes, managers] = await Promise.all([
    db.branch.findMany({
      where: { orgId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.chaJobType.findMany({
      where: { orgId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.chaShipmentType.findMany({
      where: { orgId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    getEligibleManagers(orgId),
  ]);

  return {
    branches: branches.map((b) => ({ value: b.id, label: b.name })),
    jobTypes: jobTypes.map((t) => ({ value: t.id, label: t.name })),
    shipmentTypes: shipmentTypes.map((t) => ({ value: t.id, label: t.name })),
    managers,
  };
}

export async function createChaJobFromFfBooking(
  actorId: string,
  orgId: string,
  instanceId: string,
  params: {
    branchId: string;
    jobTypeId: string;
    shipmentTypeId?: string;
    assignedManagerId: string;
  },
) {
  const instance = await db.ffWorkflowInstance.findFirst({
    where: { id: instanceId, orgId },
    include: {
      booking: {
        select: {
          id: true,
          invoiceNumber: true,
          ownerId: true,
          accountId: true,
          sourceQuotationSnapshot: true,
        },
      },
    },
  });
  if (!instance) throw new Error("Workflow instance not found.");

  if (instance.chaJobId) {
    // Idempotent — stage 9 may be re-triggered without creating a second job.
    return db.chaJob.findUnique({ where: { id: instance.chaJobId } });
  }

  if (!instance.booking.accountId) {
    throw new Error("The booking must have a customer linked before it can be handed to CHA.");
  }

  const rawSnapshot =
    instance.booking.sourceQuotationSnapshot &&
    typeof instance.booking.sourceQuotationSnapshot === "object" &&
    !Array.isArray(instance.booking.sourceQuotationSnapshot)
      ? (instance.booking.sourceQuotationSnapshot as Record<string, unknown>)
      : {};
  const freightForwarding =
    rawSnapshot.freightForwarding &&
    typeof rawSnapshot.freightForwarding === "object" &&
    !Array.isArray(rawSnapshot.freightForwarding)
      ? (rawSnapshot.freightForwarding as Record<string, unknown>)
      : {};
  const formData =
    freightForwarding.formData && typeof freightForwarding.formData === "object"
      ? (freightForwarding.formData as Record<string, unknown>)
      : {};

  const job = await createChaJob(actorId, orgId, {
    title: `FF Handoff - ${instance.booking.invoiceNumber}`,
    customerId: instance.booking.accountId,
    customerRef: instance.booking.invoiceNumber,
    jobTypeId: params.jobTypeId,
    shipmentTypeId: params.shipmentTypeId,
    branchId: params.branchId,
    priority: "MEDIUM",
    remarks: "Created from freight forwarding booking workflow (Telex BL handoff).",
    primaryOwnerId: instance.booking.ownerId,
    assignedManagerId: params.assignedManagerId,
    assignments: [],
  });

  await db.chaJobAdditionalData.upsert({
    where: { jobId: job.id },
    create: {
      jobId: job.id,
      mblNumber: (formData.masterBlNumber as string | undefined) || null,
      hblNumber: (formData.blNumber as string | undefined) || null,
      createdById: actorId,
    },
    update: {
      mblNumber: (formData.masterBlNumber as string | undefined) || null,
      hblNumber: (formData.blNumber as string | undefined) || null,
      updatedById: actorId,
    },
  });

  // Guarded by chaJobId: null so a concurrent duplicate handoff never
  // overwrites an already-linked job — the loser's own freshly created
  // ChaJob is simply orphaned (accepted v1 risk; this action runs rarely
  // and manually, not under real concurrency).
  const claimed = await db.ffWorkflowInstance.updateMany({
    where: { id: instanceId, orgId, chaJobId: null },
    data: { chaJobId: job.id },
  });
  if (claimed.count === 0) {
    const winner = await db.ffWorkflowInstance.findUnique({ where: { id: instanceId } });
    if (winner?.chaJobId) return db.chaJob.findUnique({ where: { id: winner.chaJobId } });
  }

  return job;
}

export type { FfStageRunStatus };
