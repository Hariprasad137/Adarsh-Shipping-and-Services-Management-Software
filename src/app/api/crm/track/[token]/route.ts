import { db } from "@/lib/db";
import { getRateWorkflowSnapshot } from "@/modules/crm/rate-workflow";

// 1x1 transparent GIF — served unconditionally so an unknown/expired token
// never shows a broken image in the agent's mail client.
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
  "base64",
);

const PIXEL_HEADERS = {
  "Content-Type": "image/gif",
  "Content-Length": String(TRANSPARENT_GIF.length),
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

/**
 * Public, unauthenticated by design — this URL is embedded as an <img> in an
 * outbound agent rate-request email, loaded by the agent's own mail client,
 * which has no session with this app. Never require auth here.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  try {
    const tracked = await db.crmRateRequestTrackingToken.findUnique({ where: { token } });
    if (tracked) {
      const lead = await db.crmLead.findFirst({
        where: { id: tracked.leadId, orgId: tracked.orgId },
        select: { id: true, enquiryDetails: true },
      });

      if (lead) {
        const workflow = getRateWorkflowSnapshot(lead.enquiryDetails);
        const nowIso = new Date().toISOString();
        let changed = false;

        const nextRequests = workflow.rateRequests.map((req) => {
          if (req.id !== tracked.requestId) return req;
          changed = true;
          return {
            ...req,
            opened: true,
            firstOpenAt: req.firstOpenAt ?? nowIso,
            lastOpenAt: nowIso,
            deliveryState:
              req.deliveryState === "REPLIED" || req.deliveryState === "BOUNCED"
                ? req.deliveryState
                : ("OPENED" as const),
          };
        });

        if (changed) {
          const currentEnquiry = (lead.enquiryDetails as Record<string, unknown>) || {};
          const currentWorkflow = (currentEnquiry.rateWorkflow as Record<string, unknown>) || {};
          await db.crmLead.update({
            where: { id: lead.id },
            data: {
              enquiryDetails: {
                ...currentEnquiry,
                rateWorkflow: { ...currentWorkflow, rateRequests: nextRequests },
              } as any,
            },
          });
        }
      }
    }
  } catch {
    // Never fail the pixel response for a tracking miss — see header comment.
  }

  return new Response(new Uint8Array(TRANSPARENT_GIF), { status: 200, headers: PIXEL_HEADERS });
}
