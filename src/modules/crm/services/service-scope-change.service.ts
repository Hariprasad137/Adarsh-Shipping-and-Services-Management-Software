/**
 * Mid-deal Freight / CHA / Both switching. A lead's commercial scope can
 * legitimately change after qualification (e.g. the customer who only wanted
 * freight now also needs customs clearance) — but it's not a self-service
 * edit: it requires a mandatory reason and sign-off from the requester's
 * reporting manager, via the generic approval engine
 * (`@/modules/core/approvals`).
 *
 * Service-enquiry row creation/update itself is NOT reimplemented here — it
 * delegates to the already-idempotent `routeQualifiedEnquiry`, which safely
 * creates or reuses rows for whatever service types the new scope includes.
 * This module only adds: the approval gate, and cancelling the row(s) for a
 * service type the new scope removes (soft — status, never deleted, so any
 * linked quote/job/pricing history stays intact).
 */

import { db } from "@/lib/db";
import { addTimelineEvent } from "../service";
import { routeQualifiedEnquiry } from "./service-enquiry-routing.service";
import {
  getEffectiveApprovalPolicy,
  openApprovalRequest,
  submitApprovalDecision,
  upsertApprovalPolicy,
} from "@/modules/core/approvals";

export const SERVICE_SCOPE_CHANGE_SUBJECT_TYPE = "crm.serviceEnquiry.scopeChange";

export type ServiceScope = "BOTH_FREIGHT_AND_CLEARANCE" | "ONLY_FREIGHT" | "ONLY_CLEARANCE";

const SCOPE_TYPES: Record<ServiceScope, Array<"FREIGHT_FORWARDING" | "CUSTOMS_CLEARANCE">> = {
  BOTH_FREIGHT_AND_CLEARANCE: ["FREIGHT_FORWARDING", "CUSTOMS_CLEARANCE"],
  ONLY_FREIGHT: ["FREIGHT_FORWARDING"],
  ONLY_CLEARANCE: ["CUSTOMS_CLEARANCE"],
};

export class ServiceScopeChangeError extends Error {}

/** Derive the lead's current scope from its non-cancelled service-enquiry rows. */
export function getActiveServiceScope(
  serviceEnquiries: Array<{ serviceType: string; status: string }>,
): ServiceScope | null {
  const active = new Set(
    serviceEnquiries.filter((s) => s.status !== "CANCELLED").map((s) => s.serviceType),
  );
  const hasFreight = active.has("FREIGHT_FORWARDING");
  const hasClearance = active.has("CUSTOMS_CLEARANCE");
  if (hasFreight && hasClearance) return "BOTH_FREIGHT_AND_CLEARANCE";
  if (hasFreight) return "ONLY_FREIGHT";
  if (hasClearance) return "ONLY_CLEARANCE";
  return null;
}

/** First call per org creates the one-level "requester's manager must approve" policy; every later call is a no-op (upsert). */
async function ensureScopeChangePolicy(orgId: string) {
  const existing = await getEffectiveApprovalPolicy(orgId, SERVICE_SCOPE_CHANGE_SUBJECT_TYPE);
  if (existing) return existing;
  return upsertApprovalPolicy({
    orgId,
    subjectType: SERVICE_SCOPE_CHANGE_SUBJECT_TYPE,
    name: "Freight/CHA scope change — reporting manager approval",
    steps: [{ level: 1, approverMode: "REPORTING_MANAGER", requiredApprovals: 1 }],
  });
}

export async function requestServiceScopeChange(params: {
  orgId: string;
  leadId: string;
  requestedByUserId: string;
  toScope: ServiceScope;
  remarks: string;
}) {
  const remarks = params.remarks.trim();
  if (!remarks) {
    throw new ServiceScopeChangeError("A reason is required to request a service scope change.");
  }

  const [requester, lead] = await Promise.all([
    db.user.findUnique({ where: { id: params.requestedByUserId }, select: { managerId: true, name: true } }),
    db.crmLead.findFirst({
      where: { id: params.leadId, orgId: params.orgId },
      select: {
        id: true,
        enquiryRef: true,
        serviceEnquiries: { select: { serviceType: true, status: true } },
      },
    }),
  ]);
  if (!lead) throw new ServiceScopeChangeError("Lead not found.");
  if (!requester?.managerId) {
    throw new ServiceScopeChangeError(
      "You have no reporting manager configured, so this request would never have an approver. Ask HR to set your manager first.",
    );
  }

  const fromScope = getActiveServiceScope(lead.serviceEnquiries);
  if (fromScope === params.toScope) {
    throw new ServiceScopeChangeError("That is already this lead's current service scope.");
  }

  await ensureScopeChangePolicy(params.orgId);

  const subjectId = crypto.randomUUID();
  const result = await openApprovalRequest({
    orgId: params.orgId,
    subjectType: SERVICE_SCOPE_CHANGE_SUBJECT_TYPE,
    subjectId,
    requestedByUserId: params.requestedByUserId,
    context: {
      leadId: lead.id,
      enquiryRef: lead.enquiryRef,
      fromScope,
      toScope: params.toScope,
      remarks,
    },
  });

  await addTimelineEvent(params.orgId, {
    relatedToType: "LEAD",
    relatedToId: lead.id,
    eventType: "SERVICE_SCOPE_CHANGE_REQUESTED",
    description: `Service scope change requested: ${fromScope ?? "none"} → ${params.toScope}. Pending manager approval.`,
    details: { approvalRequestId: result.id, fromScope, toScope: params.toScope, remarks },
    createdById: params.requestedByUserId,
  });

  await db.notification.create({
    data: {
      orgId: params.orgId,
      userId: requester.managerId,
      kind: "CRM_SERVICE_SCOPE_CHANGE_REQUESTED",
      title: `Scope change needs your approval — ${lead.enquiryRef || "an enquiry"}`,
      body: `${requester.name ?? "A team member"} requested changing this lead's scope to ${params.toScope.replaceAll("_", " ")}.`,
      link: `/crm/enquiries/${lead.id}`,
      payload: { leadId: lead.id, approvalRequestId: result.id } as any,
      source: "crm.service-scope-change",
      priority: "normal",
    },
  });

  return result;
}

/** List this lead's scope-change requests (pending + decided), newest first. */
export async function listServiceScopeChangeRequests(orgId: string, leadId: string) {
  const requests = await db.approvalRequest.findMany({
    where: {
      orgId,
      subjectType: SERVICE_SCOPE_CHANGE_SUBJECT_TYPE,
      context: { path: ["leadId"], equals: leadId },
    },
    orderBy: { createdAt: "desc" },
    include: {
      requester: { select: { id: true, name: true, managerId: true } },
      decisions: { orderBy: { createdAt: "asc" }, include: { actor: { select: { name: true } } } },
    },
  });
  return requests;
}

export async function decideServiceScopeChange(params: {
  approvalRequestId: string;
  actorUserId: string;
  action: "APPROVE" | "REJECT";
  note?: string;
  orgId: string;
}) {
  const updated = await submitApprovalDecision({
    requestId: params.approvalRequestId,
    actorUserId: params.actorUserId,
    action: params.action,
    note: params.note,
  });

  const request = await db.approvalRequest.findUnique({ where: { id: params.approvalRequestId } });
  const context = (request?.context as Record<string, unknown>) || {};
  const leadId = String(context.leadId ?? "");
  if (!leadId) return updated;

  if (updated.status === "APPROVED") {
    const toScope = context.toScope as ServiceScope;
    const lead = await db.crmLead.findFirst({
      where: { id: leadId, orgId: params.orgId },
      select: {
        id: true,
        enquiryDetails: true,
        isPerishable: true,
        isFutureFollowUp: true,
        serviceEnquiries: { select: { id: true, serviceType: true, status: true } },
      },
    });
    if (lead) {
      const currentDetails = (lead.enquiryDetails as Record<string, unknown>) || {};
      await routeQualifiedEnquiry({
        actorUserId: params.actorUserId,
        orgId: params.orgId,
        leadId: lead.id,
        selectedScope: toScope,
        enquirySnapshot: currentDetails,
        origin: "LEAD_CONVERSION",
        isPerishable: lead.isPerishable,
        isFutureFollowUp: lead.isFutureFollowUp,
      });

      const keepTypes = new Set(SCOPE_TYPES[toScope]);
      const toCancel = lead.serviceEnquiries.filter(
        (s) => !keepTypes.has(s.serviceType as "FREIGHT_FORWARDING" | "CUSTOMS_CLEARANCE") && s.status !== "CANCELLED",
      );
      for (const row of toCancel) {
        await db.crmServiceEnquiry.update({ where: { id: row.id }, data: { status: "CANCELLED" } });
      }

      await addTimelineEvent(params.orgId, {
        relatedToType: "LEAD",
        relatedToId: lead.id,
        eventType: "SERVICE_SCOPE_CHANGE_APPROVED",
        description: `Service scope change approved: now ${toScope}.`,
        details: { approvalRequestId: request!.id, cancelled: toCancel.map((r) => r.serviceType) },
        createdById: params.actorUserId,
      });
    }
  } else if (updated.status === "REJECTED") {
    await addTimelineEvent(params.orgId, {
      relatedToType: "LEAD",
      relatedToId: leadId,
      eventType: "SERVICE_SCOPE_CHANGE_REJECTED",
      description: `Service scope change rejected.${params.note ? ` Reason: ${params.note}` : ""}`,
      details: { approvalRequestId: request!.id },
      createdById: params.actorUserId,
    });
  }

  return updated;
}
