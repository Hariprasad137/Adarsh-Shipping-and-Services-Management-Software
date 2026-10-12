// Client-safe constants for the FF workflow tracker — no server-only imports
// here, so client components (stage tracker, status banner) can import this
// without pulling in the DB/Drive code from workflow-service.ts.
import type { FfWorkflowStage } from "@/generated/prisma/client";

// Only one flow documented today; see schema comment above the FfWorkflow*
// models for why this is a code-defined sequence, not a graph engine.
export const FF_STAGE_ORDER: FfWorkflowStage[] = [
  "BOOKING_SO_CONFIRMATION",
  "HBL_MBL_DRAFT_CONFIRMATION",
  "CARGO_LOADING_PHOTOS",
  "INVOICE_PACKING_LIST_TO_CB",
  "DEPARTURE_CONFIRMATION",
  "ONBOARD_HBL_MBL_COLLECTION",
  "MANIFESTATION_REQUEST_SENT",
  "MANIFESTATION_COMPLETION",
  "TELEX_BL_COLLECTION",
  "CUSTOMER_SATISFACTION",
];

// Stages where the source PDF explicitly says an upload is required
// ("Pictures needs to be uploaded", "Documents upload option is required").
// Enforced both client-side (disable the complete button) and server-side
// (completeFfStage) so it can't be bypassed by calling the action directly.
export const FF_UPLOAD_REQUIRED_STAGES: FfWorkflowStage[] = [
  "BOOKING_SO_CONFIRMATION",
  "CARGO_LOADING_PHOTOS",
  "INVOICE_PACKING_LIST_TO_CB",
  "ONBOARD_HBL_MBL_COLLECTION",
  "TELEX_BL_COLLECTION",
];

export const FF_STAGE_LABELS: Record<FfWorkflowStage, string> = {
  BOOKING_SO_CONFIRMATION: "Booking & SO Confirmation",
  HBL_MBL_DRAFT_CONFIRMATION: "HBL/MBL Draft Confirmation",
  CARGO_LOADING_PHOTOS: "Cargo Loading Photos",
  INVOICE_PACKING_LIST_TO_CB: "Invoice & Packing List to CB",
  DEPARTURE_CONFIRMATION: "Departure Confirmation",
  ONBOARD_HBL_MBL_COLLECTION: "Onboard HBL/MBL Collection",
  MANIFESTATION_REQUEST_SENT: "Manifestation Request Sent",
  MANIFESTATION_COMPLETION: "Manifestation Completion",
  TELEX_BL_COLLECTION: "Telex BL Collection",
  CUSTOMER_SATISFACTION: "Customer Satisfaction",
};
