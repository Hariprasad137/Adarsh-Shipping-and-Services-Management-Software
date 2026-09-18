"use client";

import { LabMetric } from "./lab-ui";
import { buildChecklistSummary } from "../domain/import-job-summary";
import type { ImportJobDraft } from "../domain/import-job.types";

export function ImportJobSummaryCards({ draft }: { draft: ImportJobDraft }) {
  const summary = buildChecklistSummary(draft);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <LabMetric
        label="Shipment"
        value={summary.card1.beType || "BE pending"}
        detail={`${summary.card1.transportMode || "-"} | ${summary.card1.customsHouse || "-"} | ${summary.card1.igm}`}
      />
      <LabMetric
        label="Importer"
        value={summary.card2.importerName || "Importer pending"}
        detail={`${summary.card2.iecBranch} | ${summary.card2.tax}`}
      />
      <LabMetric
        label="Commercials"
        value={`INR ${summary.card3.totalInvoiceInr.toLocaleString("en-IN")}`}
        detail={`Duty INR ${summary.card3.totalDuty.toLocaleString("en-IN")} | Products ${summary.card3.totalProducts}`}
      />
    </div>
  );
}
