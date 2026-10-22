import { sendEmail } from "@/lib/email";
import { isSuppressed, checkSendRateCap } from "./suppression.service";

const BUSINESS_FOOTER_TEXT = (unsubscribeUrl: string) => `
---
Adarsh Shipping & Services — Freight Forwarding & Customs Brokerage
Chennai, India

If you'd rather not hear from us again, unsubscribe here: ${unsubscribeUrl}
`;

const BUSINESS_FOOTER_HTML = (unsubscribeUrl: string) => `
<hr style="margin-top:24px;border:none;border-top:1px solid #ddd" />
<p style="font-size:12px;color:#666;margin-top:12px">
  Adarsh Shipping &amp; Services — Freight Forwarding &amp; Customs Brokerage · Chennai, India<br/>
  If you'd rather not hear from us again, <a href="${unsubscribeUrl}">unsubscribe here</a>.
</p>
`;

export type SendCompliantEmailResult =
  | { sent: true }
  | { sent: false; reason: "SUPPRESSED" | "RATE_CAPPED" };

/**
 * Mandatory compliance layer on top of src/lib/email.ts's sendEmail() — no
 * existing call site in the repo had an unsubscribe link, suppression check,
 * or send-rate cap before this. Every biz-dev outbound email MUST go through
 * this function, never sendEmail() directly.
 */
export async function sendCompliantEmail(params: {
  orgId: string;
  to: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  unsubscribeUrl: string;
  metadata?: Record<string, unknown>;
}): Promise<SendCompliantEmailResult> {
  if (await isSuppressed(params.orgId, params.to)) {
    return { sent: false, reason: "SUPPRESSED" };
  }

  const rateCheck = checkSendRateCap(params.to);
  if (!rateCheck.ok) {
    return { sent: false, reason: "RATE_CAPPED" };
  }

  await sendEmail({
    to: params.to,
    subject: params.subject,
    html: params.bodyHtml + BUSINESS_FOOTER_HTML(params.unsubscribeUrl),
    text: params.bodyText + BUSINESS_FOOTER_TEXT(params.unsubscribeUrl),
    metadata: { ...params.metadata, orgId: params.orgId },
  });

  return { sent: true };
}
