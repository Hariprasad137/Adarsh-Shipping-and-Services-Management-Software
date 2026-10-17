import { z } from "zod";
import { getModuleSettings, upsertModuleSettings } from "@/lib/module-settings";

export const CRM_ENQUIRY_NUMBERING_MODULE = "crm.enquiryNumbering";

export const CRM_ENQUIRY_RESET_POLICIES = ["NEVER", "DAILY", "MONTHLY", "YEARLY"] as const;
export type CrmEnquiryResetPolicy = (typeof CRM_ENQUIRY_RESET_POLICIES)[number];

export const crmEnquiryNumberingSchema = z.object({
  prefix: z
    .string()
    .trim()
    .min(1, "Prefix is required")
    .max(12, "Prefix must be 12 characters or fewer")
    .default("ASS"),
  numberPadding: z.number().int().min(2).max(8).default(4),
  resetPolicy: z.enum(CRM_ENQUIRY_RESET_POLICIES).default("NEVER"),
});

export type CrmEnquiryNumberingSettings = z.infer<typeof crmEnquiryNumberingSchema>;

export function defaultCrmEnquiryNumberingSettings(): CrmEnquiryNumberingSettings {
  return { prefix: "ASS", numberPadding: 4, resetPolicy: "NEVER" };
}

export async function getCrmEnquiryNumberingSettings(orgId: string) {
  return getModuleSettings(
    orgId,
    CRM_ENQUIRY_NUMBERING_MODULE,
    crmEnquiryNumberingSchema,
    defaultCrmEnquiryNumberingSettings,
  );
}

export async function updateCrmEnquiryNumberingSettings(
  orgId: string,
  config: CrmEnquiryNumberingSettings,
) {
  return upsertModuleSettings(
    orgId,
    CRM_ENQUIRY_NUMBERING_MODULE,
    crmEnquiryNumberingSchema,
    config,
  );
}

/**
 * The real calendar date always appears in the ref string for traceability.
 * This only decides which bucket the shared serial counter is keyed by —
 * "NEVER" (default) means one counter for the org's entire history, so the
 * serial keeps climbing 0001, 0002, 0003... regardless of date instead of
 * resetting every day.
 */
export function resolveSequenceBucketDate(
  resetPolicy: CrmEnquiryResetPolicy,
  realDate: Date,
) {
  switch (resetPolicy) {
    case "DAILY":
      return new Date(
        Date.UTC(realDate.getUTCFullYear(), realDate.getUTCMonth(), realDate.getUTCDate()),
      );
    case "MONTHLY":
      return new Date(Date.UTC(realDate.getUTCFullYear(), realDate.getUTCMonth(), 1));
    case "YEARLY":
      return new Date(Date.UTC(realDate.getUTCFullYear(), 0, 1));
    case "NEVER":
    default:
      // Fixed sentinel bucket shared by every enquiry ever created for this
      // org, so CrmEnquirySequence holds exactly one ever-growing row.
      return new Date(Date.UTC(1970, 0, 1));
  }
}
