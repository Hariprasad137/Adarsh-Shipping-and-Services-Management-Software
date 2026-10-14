"use client";

import { FileUploadField } from "@/components/forms/file-upload/file-upload-field";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { ExternalLink, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import * as actions from "@/modules/cha/actions";

/* Stitch local helpers — match job-workspace-client.tsx's drop-in pattern. */
const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const inputClass =
  "h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-(--frappe-primary) focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft)";
const tableClass =
  "w-full text-sm border-collapse [&_th]:text-left [&_th]:text-[11px] [&_th]:uppercase [&_th]:tracking-wider [&_th]:font-semibold [&_th]:text-slate-500 [&_th]:dark:text-slate-400 [&_th]:px-3 [&_th]:py-2 [&_td]:px-3 [&_td]:py-2.5 [&_tr]:border-b [&_tr]:border-slate-100 [&_tr]:dark:border-slate-800 [&_tbody_tr:last-child]:border-b-0";

type DoExtension = {
  id: string;
  previousValidity: string | null;
  extensionDate: string;
  fileKey: string | null;
  fileName: string | null;
  createdAt: string;
};

type DoValidityPanelProps = {
  jobId: string;
  canUpdateJob: boolean;
  additionalData: {
    deliveryOrderValidity: string | null;
    deliveryOrderExtensionDate: string | null;
    doDocumentFileKey: string | null;
    doDocumentFileName: string | null;
    doDocumentUploadedAt: string | null;
  };
  extensions: DoExtension[];
};

export function DoValidityPanel({ jobId, canUpdateJob, additionalData, extensions }: DoValidityPanelProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [extensionDate, setExtensionDate] = useState(additionalData.deliveryOrderExtensionDate?.slice(0, 10) ?? "");

  const originalValidity = additionalData.deliveryOrderValidity
    ? new Date(additionalData.deliveryOrderValidity)
    : null;
  const effectiveValidity = additionalData.deliveryOrderExtensionDate
    ? new Date(additionalData.deliveryOrderExtensionDate)
    : originalValidity;

  const handleUpload = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await actions.uploadDeliveryOrderDocumentAction(jobId, formData);
      if (!response.ok) {
        toast.error(response.error || "Failed to upload Delivery Order document.");
        return;
      }
      toast.success("Delivery Order document uploaded.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      const response = await actions.deleteDeliveryOrderDocumentAction(jobId);
      if (!response.ok) {
        toast.error(response.error || "Failed to delete Delivery Order document.");
        return;
      }
      toast.success("Delivery Order document deleted.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveExtensionDate = async () => {
    setBusy(true);
    try {
      const response = await actions.setDoExtensionDateAction(jobId, extensionDate || null);
      if (!response.ok) {
        toast.error(response.error || "Failed to update Delivery Order extension date.");
        return;
      }
      toast.success(extensionDate ? "Delivery Order extension date updated." : "Delivery Order extension date cleared.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Delivery Order Document &amp; Extension</h3>

      <div className="space-y-4">
        <div>
          <div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">DO Document Upload</span>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Attach the Delivery Order document here. Uploading a new file replaces the current one.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <FileUploadField
            id="do-document-upload"
            accept="application/pdf,image/*"
            disabled={busy || !canUpdateJob}
            helperText="Accepted formats: PDF and images. Uploading here replaces the current Delivery Order file."
            triggerText={
              additionalData.doDocumentFileKey
                ? "Drag and drop or choose file to replace the Delivery Order document"
                : "Drag and drop or choose file to upload the Delivery Order document"
            }
            selectedFile={
              additionalData.doDocumentFileKey
                ? {
                    href: additionalData.doDocumentFileKey,
                    name: additionalData.doDocumentFileName || "Delivery Order document",
                    statusLabel: additionalData.doDocumentUploadedAt
                      ? `Uploaded ${new Date(additionalData.doDocumentUploadedAt).toLocaleDateString("en-IN")}`
                      : "Uploaded",
                  }
                : null
            }
            onClear={additionalData.doDocumentFileKey && canUpdateJob ? () => void handleDelete() : undefined}
            onInputChange={(e) => void handleUpload(e.target.files?.[0] ?? null)}
          />
          {!additionalData.doDocumentFileKey ? (
            <span className="text-xs text-slate-500 dark:text-slate-400">No Delivery Order document uploaded yet.</span>
          ) : null}
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <label className="space-y-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Delivery Order Extension Date</span>
              <input
                type="date"
                id="deliveryOrderExtensionDate"
                value={extensionDate}
                onChange={(e) => setExtensionDate(e.target.value)}
                min={additionalData.deliveryOrderValidity?.slice(0, 10)}
                disabled={busy || !canUpdateJob || !additionalData.deliveryOrderValidity}
                className={inputClass}
              />
            </label>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleSaveExtensionDate()}
              disabled={busy || !canUpdateJob || !additionalData.deliveryOrderValidity}
              className="w-full md:w-auto"
            >
              {busy ? "Saving..." : "Save Extension Date"}
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-2 text-xs text-slate-500 dark:text-slate-400 md:grid-cols-2">
            <p>
              Original validity:{" "}
              <span className="font-medium text-slate-800 dark:text-slate-100">
                {originalValidity ? originalValidity.toLocaleDateString("en-IN") : "—"}
              </span>
            </p>
            <p>
              Effective validity:{" "}
              <span className="font-medium text-slate-800 dark:text-slate-100">
                {effectiveValidity ? effectiveValidity.toLocaleDateString("en-IN") : "—"}
              </span>
            </p>
          </div>
          {!additionalData.deliveryOrderValidity ? (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Set the original Delivery Order validity first before saving an extension date.
            </p>
          ) : null}
        </div>

        {/* Extension history — reflected column */}
        {extensions.length > 0 ? (
          <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
              <History size={12} />
              Extension History
            </span>
            <div className={cardClass + " overflow-hidden"}>
              <div className="overflow-x-auto">
                <table className={tableClass}>
                  <thead>
                    <tr>
                      <th>Applied On</th>
                      <th>Previous Validity</th>
                      <th>Extended To</th>
                      <th>Document</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extensions.map((ext) => (
                      <tr key={ext.id}>
                        <td>{new Date(ext.createdAt).toLocaleDateString("en-IN")}</td>
                        <td>
                          {ext.previousValidity
                            ? new Date(ext.previousValidity).toLocaleDateString("en-IN")
                            : "—"}
                        </td>
                        <td className="font-medium">
                          {new Date(ext.extensionDate).toLocaleDateString("en-IN")}
                        </td>
                        <td>
                          {ext.fileKey ? (
                            <a
                              href={ext.fileKey}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-(--frappe-primary) hover:underline"
                            >
                              <ExternalLink size={12} />
                              {ext.fileName || "View"}
                            </a>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
