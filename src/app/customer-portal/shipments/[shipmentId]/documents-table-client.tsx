"use client";

import { Download } from "lucide-react";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import type { BadgeVariant } from "@/components/ui/badge";
import { getChaDocumentStatusBadgeVariant } from "@/lib/cha-badges";
import type { CustomerPortalShipmentDetailData } from "@/modules/customer-portal/shipments";

type ShipmentDocument = CustomerPortalShipmentDetailData["documents"][number];
const DOCUMENT_TABLE_COL_SPAN = 4;

const BADGE_TONE_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900",
  warning: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
  success: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
  secondary: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent",
  destructive: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900",
};

function Pill({ variant, children }: { variant: BadgeVariant; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${BADGE_TONE_CLASSES[variant]}`}
    >
      {children}
    </span>
  );
}

export function DocumentsTableClient({
  documents,
  error,
}: {
  documents: CustomerPortalShipmentDetailData["documents"];
  error?: string;
}) {
  const hasDownloadableDocuments = documents.some(
    (document) => document.isDownloadable,
  );

  return (
    <OperationalDataTable>
      <OperationalDataTableHeader eyebrow="Requirement tracking" title="Document Status">
        <p>Requirement-level status with the latest active customer submission.</p>
      </OperationalDataTableHeader>
      {error ? (
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Section Status</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              <OperationalTableEmpty colSpan={DOCUMENT_TABLE_COL_SPAN}>
                {error}
              </OperationalTableEmpty>
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      ) : (
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Requirement</OperationalTableHead>
                <OperationalTableHead>Requirement Status</OperationalTableHead>
                <OperationalTableHead>Latest Submission</OperationalTableHead>
                <OperationalTableHead>Reviewer Note</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {documents.length === 0 ? (
                <OperationalTableEmpty colSpan={DOCUMENT_TABLE_COL_SPAN}>
                  No document requirements are available for this shipment yet.
                </OperationalTableEmpty>
              ) : (
                <>
                  {!hasDownloadableDocuments ? (
                    <tr className="hover:bg-transparent">
                      <OperationalTableCell
                        colSpan={DOCUMENT_TABLE_COL_SPAN}
                        className="text-xs text-slate-500 dark:text-slate-400"
                      >
                        No shipment documents have been shared for download in the
                        portal yet.
                      </OperationalTableCell>
                    </tr>
                  ) : null}
                  {documents.map((document) => (
                    <DocumentRow
                      key={document.requirementId}
                      document={document}
                    />
                  ))}
                </>
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      )}
    </OperationalDataTable>
  );
}

function DocumentRow({ document }: { document: ShipmentDocument }) {
  const rowClassName = document.isDownloadable
    ? "cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 focus-within:bg-slate-50 dark:focus-within:bg-slate-800/60"
    : "";

  const handleActivate = () => {
    if (!document.downloadHref) return;
    window.location.assign(document.downloadHref);
  };

  return (
    <tr
      className={rowClassName}
      onClick={document.isDownloadable ? handleActivate : undefined}
      onKeyDown={
        document.isDownloadable
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleActivate();
              }
            }
          : undefined
      }
      role={document.isDownloadable ? "link" : undefined}
      tabIndex={document.isDownloadable ? 0 : undefined}
      aria-label={
        document.isDownloadable && document.latestFileName
          ? `Download ${document.latestFileName}`
          : undefined
      }
    >
      <OperationalTableCell className="font-medium">
        {document.requirementName}
      </OperationalTableCell>
      <OperationalTableCell>
        <Pill
          variant={getChaDocumentStatusBadgeVariant(
            document.requirementStatus.replaceAll(" ", "_"),
          )}
        >
          {document.requirementStatus}
        </Pill>
      </OperationalTableCell>
      <OperationalTableCell className="text-slate-500 dark:text-slate-400">
        {document.latestSubmissionStatus ? (
          <div className="flex min-w-0 items-center gap-2 text-sm text-slate-900 dark:text-slate-100">
            {document.latestFileName ? (
              <>
                <Download className="size-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span className="truncate underline underline-offset-3">
                  {document.latestFileName}
                </span>
                {document.lastUpdatedAt ? (
                  <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    {formatDateTime(document.lastUpdatedAt)}
                  </span>
                ) : null}
              </>
            ) : document.lastUpdatedAt ? (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {formatDateTime(document.lastUpdatedAt)}
              </span>
            ) : null}
          </div>
        ) : (
          "No file shared yet"
        )}
      </OperationalTableCell>
      <OperationalTableCell className="text-slate-500 dark:text-slate-400">
        {document.reviewerComment || "—"}
      </OperationalTableCell>
    </tr>
  );
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
