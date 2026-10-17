import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getThread, listThreads } from "@/lib/google-gmail-client";
import * as crmService from "../service";
import { getRateWorkflowSnapshot } from "../rate-workflow";
import {
  extractFirstEmailAddress,
  normalizeSubjectForMatch,
} from "./email-match-utils";

export type RateRequestSyncResult = {
  ok: true;
  data: { updatedCount: number; repliedCount: number; bouncedCount: number };
} | {
  ok: false;
  error: string;
};

/**
 * Syncs one lead's outbound rate-request threads against Gmail (opens, bounces,
 * replies) and updates the stored workflow + notifies the owner/manager on new
 * replies. Shared by the manual "Sync agent responses" button and the cron tick
 * that runs this automatically — each request resolves Gmail access via its own
 * `sentById`, so it works for leads whose rate requests were sent by different
 * users, not just the caller's own mailbox.
 */
export async function syncLeadRateRequestResponses(params: {
  leadId: string;
  orgId: string;
  actorUserId?: string;
}): Promise<RateRequestSyncResult> {
  const { leadId, orgId, actorUserId } = params;
  try {
    const lead = await db.crmLead.findFirst({
      where: { id: leadId, orgId },
      select: {
        id: true,
        enquiryRef: true,
        enquiryDetails: true,
        ownerId: true,
        owner: {
          select: {
            id: true,
            managerId: true,
          },
        },
      },
    });
    if (!lead) return { ok: false, error: "Lead not found" };

    const workflow = getRateWorkflowSnapshot(lead.enquiryDetails);
    if (workflow.rateRequests.length === 0) {
      return { ok: true, data: { updatedCount: 0, repliedCount: 0, bouncedCount: 0 } };
    }

    const enquiryRef = lead.enquiryRef?.trim() || null;
    let updatedCount = 0;

    const selfEmailCache = new Map<string, string | null>();
    async function resolveSelfEmail(userId: string) {
      if (selfEmailCache.has(userId)) return selfEmailCache.get(userId) ?? null;
      const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
      const email = extractFirstEmailAddress(user?.email ?? null);
      selfEmailCache.set(userId, email);
      return email;
    }

    const nextRequests = await Promise.all(
      workflow.rateRequests.map(async (request) => {
        const gmailUserId = request.sentById || actorUserId;
        if (!gmailUserId) return request;

        const selfEmail = await resolveSelfEmail(gmailUserId);

        const searchTerms = [
          request.threadId ? null : request.recipientEmail,
          request.threadId ? null : enquiryRef,
          request.threadId ? null : request.subject,
        ]
          .filter(Boolean)
          .join(" ");

        let resolvedThreadId = request.threadId;
        if (!resolvedThreadId && searchTerms) {
          const threadSearch = await listThreads({
            userId: gmailUserId,
            query: searchTerms,
            maxResults: 10,
          });

          const matchingThread = threadSearch.threads.find((thread) => {
            const subjectMatch = normalizeSubjectForMatch(thread.subject).includes(
              normalizeSubjectForMatch(request.subject),
            );
            const enquiryMatch = enquiryRef
              ? normalizeSubjectForMatch(thread.subject).includes(
                  normalizeSubjectForMatch(enquiryRef),
                ) || normalizeSubjectForMatch(thread.snippet).includes(normalizeSubjectForMatch(enquiryRef))
              : false;
            const fromMatch =
              extractFirstEmailAddress(thread.from) ===
              extractFirstEmailAddress(request.recipientEmail);
            return fromMatch || enquiryMatch || subjectMatch;
          });

          resolvedThreadId = matchingThread?.id || null;
        }

        if (!resolvedThreadId) {
          return request;
        }

        const thread = await getThread(gmailUserId, resolvedThreadId);
        const sentAt = new Date(request.sentAt);
        const inboundMessages = thread.messages.filter((message) => {
          const senderEmail = extractFirstEmailAddress(message.from);
          const messageDate = new Date(message.date);
          const afterSend =
            !Number.isNaN(sentAt.getTime()) &&
            !Number.isNaN(messageDate.getTime()) &&
            messageDate.getTime() >= sentAt.getTime();
          return Boolean(senderEmail) && senderEmail !== selfEmail && afterSend;
        });

        const bounceMessage =
          inboundMessages.find((message) => {
            const senderRaw = message.from.toLowerCase();
            const subjectRaw = message.subject.toLowerCase();
            return (
              senderRaw.includes("mailer-daemon") ||
              senderRaw.includes("postmaster") ||
              subjectRaw.includes("undeliver") ||
              subjectRaw.includes("delivery status notification") ||
              subjectRaw.includes("failure")
            );
          }) || null;

        const replyMessage =
          inboundMessages
            .filter((message) => message.id !== request.messageId)
            .sort(
              (left, right) =>
                new Date(right.date).getTime() - new Date(left.date).getTime(),
            )[0] || null;

        const deliveryState = bounceMessage
          ? "BOUNCED"
          : replyMessage
            ? "REPLIED"
            : "DELIVERED";
        const replyStatus = bounceMessage
          ? "BOUNCED"
          : replyMessage
            ? "REPLIED"
            : "PENDING";
        const replyTimestamp = bounceMessage
          ? bounceMessage.date || request.replyTimestamp
          : replyMessage
            ? replyMessage.date || request.replyTimestamp
            : request.replyTimestamp;
        const replyMessageId = bounceMessage
          ? bounceMessage.id
          : replyMessage
            ? replyMessage.id
            : request.replyMessageId;
        const replyFromEmail = bounceMessage
          ? extractFirstEmailAddress(bounceMessage.from)
          : replyMessage
            ? extractFirstEmailAddress(replyMessage.from)
            : request.replyFromEmail;

        const nextRequest = {
          ...request,
          threadId: resolvedThreadId,
          deliveryState,
          bounce: Boolean(bounceMessage),
          replyStatus,
          replyTimestamp,
          replyMessageId,
          replyFromEmail,
          responseThreadSubject: thread.subject || request.responseThreadSubject,
          lastSyncedAt: new Date().toISOString(),
        };

        const changed =
          nextRequest.threadId !== request.threadId ||
          nextRequest.deliveryState !== request.deliveryState ||
          nextRequest.replyStatus !== request.replyStatus ||
          nextRequest.replyMessageId !== request.replyMessageId ||
          nextRequest.replyTimestamp !== request.replyTimestamp ||
          nextRequest.replyFromEmail !== request.replyFromEmail ||
          nextRequest.responseThreadSubject !== request.responseThreadSubject;

        if (changed) {
          updatedCount += 1;
        }

        return nextRequest;
      }),
    );

    const replyRecipients = new Set<string>();
    if (lead.ownerId) replyRecipients.add(lead.ownerId);
    if (lead.owner?.managerId) replyRecipients.add(lead.owner.managerId);

    const requestsNeedingNotification = nextRequests.filter((request, index) => {
      const previous = workflow.rateRequests[index];
      return (
        request.replyStatus === "REPLIED" &&
        request.replyMessageId &&
        request.replyMessageId !== previous.replyMessageId &&
        !request.replyNotifiedAt
      );
    });

    const nowIso = new Date().toISOString();
    const notifiedRequests = new Set(requestsNeedingNotification.map((request) => request.id));
    const finalRequests = nextRequests.map((request) =>
      notifiedRequests.has(request.id)
        ? {
            ...request,
            replyNotifiedAt: nowIso,
          }
        : request,
    );

    for (const request of requestsNeedingNotification) {
      for (const userId of replyRecipients) {
        await db.notification.create({
          data: {
            orgId,
            userId,
            kind: "CRM_AGENT_RATE_REPLY_RECEIVED",
            title: `${request.vendorName} replied to ${lead.enquiryRef || "this enquiry"}`,
            body: `${request.replyFromEmail || request.recipientEmail} replied to the rate request.`,
            link: request.threadId
              ? `/communication/mail?threadId=${encodeURIComponent(request.threadId)}`
              : `/crm/enquiries/${lead.id}`,
            payload: {
              leadId: lead.id,
              enquiryRef: lead.enquiryRef,
              vendorId: request.vendorId,
              vendorName: request.vendorName,
              threadId: request.threadId,
              replyMessageId: request.replyMessageId,
            } as any,
            source: "crm.rate-request-replies",
            priority: "normal",
          },
        });
      }
    }

    const repliedRequestCount = finalRequests.filter(
      (request) => request.replyStatus === "REPLIED",
    ).length;
    const terminalRequestCount = finalRequests.filter(
      (request) => request.replyStatus === "REPLIED" || request.replyStatus === "BOUNCED",
    ).length;

    const nextCommercialStatus =
      repliedRequestCount === 0
        ? "AWAITING_AGENT_RATES"
        : terminalRequestCount >= finalRequests.length
          ? "RATES_RECEIVED"
          : "PARTIALLY_RECEIVED";

    const currentEnquiry = (lead.enquiryDetails as any) || {};
    const currentWorkflow = (currentEnquiry.rateWorkflow as any) || {};

    await db.crmLead.update({
      where: { id: lead.id },
      data: {
        enquiryDetails: {
          ...currentEnquiry,
          rateWorkflow: {
            ...currentWorkflow,
            commercialStatus: nextCommercialStatus,
            chargeContext: workflow.chargeContext,
            costingLocked: true,
            freightCharges: workflow.freightCharges,
            customsCharges: workflow.customsCharges,
            freightRates: workflow.freightRates,
            customsRates: workflow.customsRates,
            freightSubmittedAt: workflow.freightSubmittedAt,
            customsSubmittedAt: workflow.customsSubmittedAt,
            freightSubmittedById: workflow.freightSubmittedById,
            customsSubmittedById: workflow.customsSubmittedById,
            latestQuoteId: workflow.latestQuoteId,
            latestQuoteVersion: workflow.latestQuoteVersion,
            quoteBaseNumber: workflow.quoteBaseNumber,
            lastQuotedFreightSignature: workflow.lastQuotedFreightSignature,
            lastQuotedCustomsSignature: workflow.lastQuotedCustomsSignature,
            rateRequests: finalRequests,
          },
        } as any,
      },
    });

    const timelineActorId = actorUserId || lead.ownerId;
    if (requestsNeedingNotification.length > 0 && timelineActorId) {
      await crmService.addTimelineEvent(orgId, {
        relatedToType: "LEAD",
        relatedToId: lead.id,
        eventType: "RATE_REPLY_RECEIVED",
        description: `${requestsNeedingNotification.length} agent reply${requestsNeedingNotification.length === 1 ? "" : "ies"} detected for the enquiry.`,
        details: {
          replies: requestsNeedingNotification.map((request) => ({
            id: request.id,
            vendorName: request.vendorName,
            replyFromEmail: request.replyFromEmail,
            replyTimestamp: request.replyTimestamp,
            threadId: request.threadId,
          })),
        } as any,
        createdById: timelineActorId,
      });
    }

    revalidatePath(`/crm/leads/${lead.id}`);
    revalidatePath(`/crm/enquiries/${lead.id}`);

    return {
      ok: true,
      data: {
        updatedCount,
        repliedCount: finalRequests.filter((request) => request.replyStatus === "REPLIED").length,
        bouncedCount: finalRequests.filter((request) => request.replyStatus === "BOUNCED").length,
      },
    };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to sync rate request responses" };
  }
}

/**
 * Finds every lead across every org with at least one outbound rate request
 * still waiting on a reply, and syncs each. Used by the cron tick so replies
 * show up without anyone clicking "Sync agent responses".
 */
export async function syncAllDueRateRequestResponses(limit = 30) {
  const dueLeads = await db.$queryRaw<Array<{ id: string; orgId: string }>>`
    SELECT id, "orgId"
    FROM "CrmLead"
    WHERE jsonb_path_exists(
      "enquiryDetails",
      '$.rateWorkflow.rateRequests[*] ? (@.replyStatus == "PENDING" && @.bounce == false)'
    )
    ORDER BY "updatedAt" DESC
    LIMIT ${limit}
  `;

  let leadsChecked = 0;
  let leadsUpdated = 0;
  let leadsFailed = 0;

  for (const lead of dueLeads) {
    leadsChecked += 1;
    try {
      const result = await syncLeadRateRequestResponses({ leadId: lead.id, orgId: lead.orgId });
      if (result.ok && result.data.updatedCount > 0) leadsUpdated += 1;
      if (!result.ok) leadsFailed += 1;
    } catch {
      leadsFailed += 1;
    }
  }

  return { leadsChecked, leadsUpdated, leadsFailed };
}
