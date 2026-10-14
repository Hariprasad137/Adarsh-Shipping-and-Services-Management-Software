"use client";

import { Loader2, X } from "lucide-react";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

type LetterPdfPreviewModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  pdfPath: string | null;
  htmlPreview?: string | null;
  loading?: boolean;
};

function buildViewerPath(pdfPath: string) {
  return `/api/hrms/letters/preview-file?path=${encodeURIComponent(pdfPath)}`;
}

function buildHtmlPreviewDocument(title: string, bodyHtml: string) {
  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8" />',
    `<title>${title}</title>`,
    "<style>",
    "html, body { margin: 0; padding: 0; background: #fff; color: #111827; }",
    "body { font-family: 'Times New Roman', Georgia, serif; }",
    ".sheet { max-width: 980px; margin: 0 auto; padding: 36px 40px 64px; line-height: 1.6; font-size: 17px; }",
    "p { margin: 0 0 12px; }",
    "h1, h2, h3 { margin: 20px 0 12px; line-height: 1.3; }",
    "ul, ol { margin: 0 0 14px 24px; }",
    "img { max-width: 100%; height: auto; }",
    "@media (max-width: 900px) { .sheet { padding: 24px 18px 48px; font-size: 15px; } }",
    "</style>",
    "</head>",
    "<body>",
    `<article class="sheet">${bodyHtml}</article>`,
    "</body>",
    "</html>",
  ].join("");
}

export function LetterPdfPreviewModal({
  open,
  onClose,
  title,
  description,
  pdfPath,
  htmlPreview,
  loading = false,
}: LetterPdfPreviewModalProps) {
  const viewerSrc = pdfPath
    ? `${buildViewerPath(pdfPath)}#toolbar=1&navpanes=1&scrollbar=1&view=FitH`
    : null;
  const htmlDocument = htmlPreview
    ? buildHtmlPreviewDocument(title, htmlPreview)
    : null;

  return (
    <WorkspaceDialogLayer
      className="overflow-hidden"
      onClose={onClose}
      open={open}
      size="workspace"
    >
      <div className="flex h-[min(92vh,980px)] flex-col bg-white dark:bg-slate-900">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-5">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Document Preview</p>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-(--frappe-primary-soft) text-(--frappe-primary-strong)">
                {pdfPath ? "PDF viewer" : "Letter preview"}
              </span>
            </div>
            {description ? (
              <p className="max-w-3xl text-sm text-slate-500 dark:text-slate-400">{description}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex items-center justify-center size-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-hidden bg-white">
          {loading ? (
            <div className="flex h-full min-h-[28rem] items-center justify-center px-6">
              <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                <Loader2 className="size-5 animate-spin text-(--frappe-primary)" />
                <span className="text-sm">Loading preview...</span>
              </div>
            </div>
          ) : viewerSrc ? (
            <div className="h-full overflow-hidden">
              <iframe
                src={viewerSrc}
                className="h-full min-h-[76vh] w-full border-0 bg-white"
                title={`${title} PDF preview`}
              />
            </div>
          ) : htmlDocument ? (
            <div className="h-full overflow-hidden">
              <iframe
                srcDoc={htmlDocument}
                className="h-full min-h-[76vh] w-full border-0 bg-white"
                title={`${title} letter preview`}
              />
            </div>
          ) : (
            <div className="flex h-full min-h-[28rem] items-center justify-center px-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No previewable PDF is available for this letter yet.
            </div>
          )}
        </div>
      </div>
    </WorkspaceDialogLayer>
  );
}
