import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import type { Prisma } from "@/generated/prisma/client";
import {
  ALPHA_TEST_CATEGORIES,
  ALPHA_TEST_PRIORITIES,
  ALPHA_TEST_SEVERITIES,
  ALPHA_TEST_STATUSES,
} from "./constants";

export {
  ALPHA_TEST_CATEGORIES,
  ALPHA_TEST_PRIORITIES,
  ALPHA_TEST_SEVERITIES,
  ALPHA_TEST_STATUSES,
};

/** Fields that must never reach an AlphaTestThread/Evidence row (spec §10/§25). */
const SECRET_KEY_PATTERN = /password|token|secret|api[_-]?key|authorization|cookie/i;

export function redactSecrets<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((v) => redactSecrets(v)) as T;
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SECRET_KEY_PATTERN.test(key) ? "[redacted]" : redactSecrets(val);
    }
    return out as T;
  }
  return value;
}

const createThreadSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(1).max(10_000),
  category: z.enum(ALPHA_TEST_CATEGORIES),
  priority: z.enum(ALPHA_TEST_PRIORITIES).default("MEDIUM"),
  severity: z.enum(ALPHA_TEST_SEVERITIES).default("MINOR"),
  module: z.string().max(100).optional(),
  page: z.string().max(300).optional(),
  department: z.string().max(100).optional(),
  role: z.string().max(100).optional(),
  reporterIsAgent: z.boolean().default(false),
  relatedWorkflow: z.string().max(200).optional(),
  relatedRecordType: z.string().max(100).optional(),
  relatedRecordId: z.string().max(100).optional(),
  reproSteps: z.string().max(5000).optional(),
  expectedBehavior: z.string().max(2000).optional(),
  actualBehavior: z.string().max(2000).optional(),
  browserInfo: z.record(z.string(), z.unknown()).optional(),
});

export type CreateThreadInput = z.infer<typeof createThreadSchema>;

export async function createThread(actor: { id: string; orgId: string }, raw: unknown) {
  await requirePermission(actor.id, "alpha_testing.thread.create");
  const input = createThreadSchema.parse(raw);

  return db.alphaTestThread.create({
    data: {
      orgId: actor.orgId,
      title: input.title,
      description: input.description,
      category: input.category,
      priority: input.priority,
      severity: input.severity,
      module: input.module,
      page: input.page,
      department: input.department,
      role: input.role,
      reporterUserId: actor.id,
      reporterIsAgent: input.reporterIsAgent,
      relatedWorkflow: input.relatedWorkflow,
      relatedRecordType: input.relatedRecordType,
      relatedRecordId: input.relatedRecordId,
      reproSteps: input.reproSteps,
      expectedBehavior: input.expectedBehavior,
      actualBehavior: input.actualBehavior,
      browserInfo: input.browserInfo
        ? (redactSecrets(input.browserInfo) as Prisma.InputJsonValue)
        : undefined,
    },
  });
}

export type ThreadFilter = {
  status?: (typeof ALPHA_TEST_STATUSES)[number];
  category?: (typeof ALPHA_TEST_CATEGORIES)[number];
  module?: string;
  assignedDeveloperUserId?: string;
  reporterUserId?: string;
};

export async function listThreads(orgId: string, filter: ThreadFilter = {}) {
  return db.alphaTestThread.findMany({
    where: {
      orgId,
      status: filter.status,
      category: filter.category,
      module: filter.module,
      assignedDeveloperUserId: filter.assignedDeveloperUserId,
      reporterUserId: filter.reporterUserId,
    },
    orderBy: { createdAt: "desc" },
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      _count: { select: { comments: true, attachments: true, evidence: true } },
    },
  });
}

export async function getThread(orgId: string, threadId: string) {
  return db.alphaTestThread.findFirst({
    where: { id: threadId, orgId },
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { id: true, name: true, email: true } } },
      },
      attachments: { orderBy: { createdAt: "asc" } },
      evidence: { orderBy: { createdAt: "asc" } },
    },
  });
}

const updateThreadSchema = z.object({
  status: z.enum(ALPHA_TEST_STATUSES).optional(),
  priority: z.enum(ALPHA_TEST_PRIORITIES).optional(),
  severity: z.enum(ALPHA_TEST_SEVERITIES).optional(),
  assignedDeveloperUserId: z.string().nullable().optional(),
  resolutionDetails: z.string().max(5000).optional(),
  fixReference: z.string().max(500).optional(),
  verificationStatus: z.enum(["PENDING", "PASSED", "FAILED"]).optional(),
});

export async function updateThread(
  actor: { id: string; orgId: string },
  threadId: string,
  raw: unknown,
) {
  await requirePermission(actor.id, "alpha_testing.thread.manage");
  const input = updateThreadSchema.parse(raw);

  const existing = await db.alphaTestThread.findFirst({
    where: { id: threadId, orgId: actor.orgId },
  });
  if (!existing) throw new Error("Thread not found.");

  const updated = await db.alphaTestThread.update({
    where: { id: threadId },
    data: input,
  });

  const isNewAssignment =
    input.assignedDeveloperUserId && input.assignedDeveloperUserId !== existing.assignedDeveloperUserId;
  if (isNewAssignment) {
    // Non-blocking: never let a notification failure break the assignment.
    const { notify } = await import("@/modules/notifications/service");
    notify({
      userId: input.assignedDeveloperUserId!,
      orgId: actor.orgId,
      kind: "ALPHA_TEST_THREAD_ASSIGNED",
      title: `Assigned: ${updated.title}`,
      body: updated.description.slice(0, 200),
      link: `/admin/alpha-testing/${updated.id}`,
      payload: { threadId: updated.id },
    }).catch((err) => console.error("[AlphaTesting] assignment notify failed:", err));
  }

  return updated;
}

const addCommentSchema = z.object({
  body: z.string().min(1).max(5000),
  authorIsAgent: z.boolean().default(false),
});

export async function addComment(
  actor: { id: string; orgId: string },
  threadId: string,
  raw: unknown,
) {
  const existing = await db.alphaTestThread.findFirst({
    where: { id: threadId, orgId: actor.orgId },
  });
  if (!existing) throw new Error("Thread not found.");

  const input = addCommentSchema.parse(raw);
  return db.alphaTestComment.create({
    data: {
      threadId,
      authorUserId: actor.id,
      authorIsAgent: input.authorIsAgent,
      body: input.body,
    },
  });
}

const addEvidenceSchema = z.object({
  url: z.string().max(2000).optional(),
  routePath: z.string().max(500).optional(),
  consoleErrors: z.array(z.unknown()).optional(),
  networkFailures: z.array(z.unknown()).optional(),
  stackTrace: z.string().max(10_000).optional(),
  reproductionSequence: z.array(z.unknown()).optional(),
  agentReasoningSummary: z.string().max(5000).optional(),
});

export async function addEvidence(
  actor: { id: string; orgId: string },
  threadId: string,
  raw: unknown,
) {
  const existing = await db.alphaTestThread.findFirst({
    where: { id: threadId, orgId: actor.orgId },
  });
  if (!existing) throw new Error("Thread not found.");

  const input = addEvidenceSchema.parse(raw);
  return db.alphaTestEvidence.create({
    data: {
      threadId,
      url: input.url,
      routePath: input.routePath,
      consoleErrors: input.consoleErrors
        ? (redactSecrets(input.consoleErrors) as Prisma.InputJsonValue)
        : undefined,
      networkFailures: input.networkFailures
        ? (redactSecrets(input.networkFailures) as Prisma.InputJsonValue)
        : undefined,
      stackTrace: input.stackTrace,
      reproductionSequence: input.reproductionSequence as Prisma.InputJsonValue | undefined,
      agentReasoningSummary: input.agentReasoningSummary,
    },
  });
}

export async function getDashboardCounts(orgId: string) {
  const [byStatus, byCategory, total] = await Promise.all([
    db.alphaTestThread.groupBy({ by: ["status"], where: { orgId }, _count: true }),
    db.alphaTestThread.groupBy({ by: ["category"], where: { orgId }, _count: true }),
    db.alphaTestThread.count({ where: { orgId } }),
  ]);
  return { total, byStatus, byCategory };
}
