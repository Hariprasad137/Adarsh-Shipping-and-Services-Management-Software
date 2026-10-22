import { db } from "@/lib/db";
import { timeBlock } from "@/lib/performance";
import {
  getAttachments,
  getLead,
  getNotes,
  getTimelineEvents,
  listActivities,
} from "@/modules/crm/service";
import { listFieldDefinitions, getFieldValues } from "@/modules/core/custom-fields";
import { ENQUIRY_CUSTOMER_FIELDS_OBJECT_TYPE } from "@/modules/crm/customer-fields";
import {
  getActiveServiceScope,
  listServiceScopeChangeRequests,
} from "@/modules/crm/services/service-scope-change.service";
import { getApprovedExchangeRatesToBase } from "@/modules/crm/services/fx-rates.service";
import { getComparisonBaseCurrency } from "@/modules/crm/services/rate-comparison.service";

export async function loadEnquiryDetailPageData(params: {
  orgId: string;
  userId: string;
  leadId: string;
}) {
  const [lead, users, userRoles] = await Promise.all([
    getLead(params.orgId, params.leadId),
    timeBlock("crm:loadEnquiryDetailUsers", () =>
      db.user.findMany({
        where: { orgId: params.orgId, active: true },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
    ),
    timeBlock("crm:loadEnquiryDetailRoles", () =>
      db.userRole.findMany({
        where: { userId: params.userId },
        include: { role: true },
      }),
    ),
  ]);
  if (!lead) {
    return null;
  }

  const isManager = userRoles.some((ur) => {
    const roleName = ur.role.name.toLowerCase();
    return (
      roleName === "admin" ||
      roleName === "manager" ||
      roleName === "crm manager"
    );
  });

  const [notes, attachments, activities, timeline, workTimeLogs, calls, customerFieldDefs, customerFieldValues, scopeChangeRequests, exchangeRates] =
    await Promise.all([
      getNotes(params.orgId, "LEAD", params.leadId),
      getAttachments(params.orgId, "LEAD", params.leadId),
      listActivities(params.orgId, {
        relatedToType: "LEAD",
        relatedToId: params.leadId,
      }),
      getTimelineEvents(params.orgId, "LEAD", params.leadId),
      timeBlock("crm:loadEnquiryDetailWorkTime", () =>
        db.crmWorkTimeLog.findMany({
          where: {
            orgId: params.orgId,
            OR: [
              { leadId: params.leadId },
              lead.convertedAccountId
                ? { accountId: lead.convertedAccountId }
                : undefined,
            ].filter(Boolean) as Array<{ leadId?: string; accountId?: string }>,
          },
          include: { user: { select: { name: true } } },
          orderBy: { loggedAt: "desc" },
        }),
      ),
      timeBlock("crm:loadEnquiryDetailCalls", () =>
        db.crmCallAttempt.findMany({
          where: {
            orgId: params.orgId,
            leadId: params.leadId,
          },
          include: {
            salesperson: { select: { id: true, name: true, email: true } },
            recordings: {
              include: {
                transcript: true,
                reviews: {
                  include: {
                    reviewer: { select: { id: true, name: true } },
                  },
                  orderBy: { createdAt: "desc" },
                },
              },
            },
          },
          orderBy: { callStartedAt: "desc" },
        }),
      ),
      listFieldDefinitions(params.orgId, ENQUIRY_CUSTOMER_FIELDS_OBJECT_TYPE),
      getFieldValues(params.orgId, ENQUIRY_CUSTOMER_FIELDS_OBJECT_TYPE, params.leadId),
      listServiceScopeChangeRequests(params.orgId, params.leadId),
      getApprovedExchangeRatesToBase(params.orgId, getComparisonBaseCurrency()),
    ]);

  return {
    lead,
    users,
    notes,
    attachments,
    activities,
    timeline,
    workTimeLogs,
    calls,
    isManager,
    customerFieldDefs,
    customerFieldValues,
    scopeChangeRequests: JSON.parse(JSON.stringify(scopeChangeRequests)),
    currentServiceScope: getActiveServiceScope(lead.serviceEnquiries),
    exchangeRates,
  };
}
