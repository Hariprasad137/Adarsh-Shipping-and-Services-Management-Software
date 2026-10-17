import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/google-gmail-client";
import { getRateWorkflowSnapshot } from "../rate-workflow";
import { syncLeadRateRequestResponses } from "./rate-request-sync.service";

const REMINDER_BODY_TEMPLATE = (recipientName: string, originalSubject: string) =>
  `Dear ${recipientName},\n\nFollowing up on the rate request below — we haven't received your rates yet. If you're still working on it, no action needed; otherwise please share your competitive rates at your earliest convenience.\n\n(Re: ${originalSubject})`;

/**
 * Finds every lead with at least one rate request that has an auto-reminder
 * timer configured, still pending, not yet reminded, and due (sentAt +
 * reminderAfterHours has passed). Re-syncs each lead against Gmail first so
 * a reply that landed moments ago — not yet picked up by the separate reply
 * sync cron — still stops the reminder from going out.
 */
export async function sendDueRateRequestReminders(limit = 30) {
  const candidateLeads = await db.$queryRaw<Array<{ id: string; orgId: string }>>`
    SELECT id, "orgId"
    FROM "CrmLead"
    WHERE jsonb_path_exists(
      "enquiryDetails",
      '$.rateWorkflow.rateRequests[*] ? (@.replyStatus == "PENDING" && @.reminderAfterHours > 0 && @.reminderSentAt == null)'
    )
    ORDER BY "updatedAt" DESC
    LIMIT ${limit}
  `;

  let leadsChecked = 0;
  let remindersSent = 0;
  let remindersFailed = 0;

  for (const leadRef of candidateLeads) {
    leadsChecked += 1;
    try {
      // Catch up on any reply that hasn't synced yet before deciding to remind.
      await syncLeadRateRequestResponses({ leadId: leadRef.id, orgId: leadRef.orgId });

      const lead = await db.crmLead.findFirst({
        where: { id: leadRef.id, orgId: leadRef.orgId },
        select: { id: true, enquiryRef: true, enquiryDetails: true },
      });
      if (!lead) continue;

      const workflow = getRateWorkflowSnapshot(lead.enquiryDetails);
      const now = Date.now();

      const nextRequests = await Promise.all(
        workflow.rateRequests.map(async (request) => {
          if (
            request.replyStatus !== "PENDING" ||
            !request.reminderAfterHours ||
            request.reminderSentAt
          ) {
            return request;
          }

          const dueAt = new Date(request.sentAt).getTime() + request.reminderAfterHours * 3_600_000;
          if (Number.isNaN(dueAt) || now < dueAt) {
            return request;
          }

          try {
            await sendEmail({
              userId: request.sentById,
              to: request.recipientEmail,
              cc: request.ccEmails.length > 0 ? request.ccEmails.join(", ") : undefined,
              subject: `Reminder: ${request.subject}`,
              body: REMINDER_BODY_TEMPLATE(request.recipientName, request.subject).replace(/\n/g, "<br/>"),
              textBody: REMINDER_BODY_TEMPLATE(request.recipientName, request.subject),
              threadId: request.threadId || undefined,
            });
            remindersSent += 1;
            return { ...request, reminderSentAt: new Date().toISOString() };
          } catch {
            remindersFailed += 1;
            return request;
          }
        }),
      );

      const changed = nextRequests.some(
        (request, index) => request.reminderSentAt !== workflow.rateRequests[index].reminderSentAt,
      );
      if (!changed) continue;

      const currentEnquiry = (lead.enquiryDetails as any) || {};
      const currentWorkflow = (currentEnquiry.rateWorkflow as any) || {};
      await db.crmLead.update({
        where: { id: lead.id },
        data: {
          enquiryDetails: {
            ...currentEnquiry,
            rateWorkflow: { ...currentWorkflow, rateRequests: nextRequests },
          } as any,
        },
      });

      revalidatePath(`/crm/leads/${lead.id}`);
      revalidatePath(`/crm/enquiries/${lead.id}`);
    } catch {
      remindersFailed += 1;
    }
  }

  return { leadsChecked, remindersSent, remindersFailed };
}
