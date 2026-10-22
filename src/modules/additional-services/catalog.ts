/**
 * Catalogue of standalone utility services surfaced under /additional-services.
 * Each entry is a self-contained tool, not tied to a specific business module.
 */
export type AdditionalServiceStatus = "available" | "coming-soon";

export type AdditionalServiceEntry = {
  id: string;
  href: string;
  label: string;
  description: string;
  status: AdditionalServiceStatus;
};

export const ADDITIONAL_SERVICES: readonly AdditionalServiceEntry[] = [
  {
    id: "ocr",
    href: "/additional-services/ocr",
    label: "Document OCR",
    description:
      "Extract text, tables, and layout from scanned PDFs and photos using a local Unlimited-OCR model. Reads a whole document in one pass — no page-by-page upload.",
    status: "available",
  },
] as const;
