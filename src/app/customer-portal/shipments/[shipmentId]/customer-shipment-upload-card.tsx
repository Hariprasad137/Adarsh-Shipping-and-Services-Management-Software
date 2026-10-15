"use client";

import {
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { FileUploadField } from "@/components/forms/file-upload/file-upload-field";

type UploadState = {
  file: File | null;
  documentName: string;
  description: string;
};

const INITIAL_STATE: UploadState = {
  file: null,
  documentName: "",
  description: "",
};

export function CustomerShipmentUploadCard({
  shipmentId,
}: {
  shipmentId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState<UploadState>(INITIAL_STATE);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setForm((current) => ({ ...current, file }));
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.file) {
      setError("Choose a file to upload.");
      return;
    }
    if (!form.documentName.trim()) {
      setError("Add a document name before uploading.");
      return;
    }

    setError(null);
    setSuccess(null);

    const payload = new FormData();
    payload.set("documentName", form.documentName.trim());
    payload.set("description", form.description.trim());
    payload.set("file", form.file);

    startTransition(async () => {
      try {
        const response = await fetch(
          `/api/customer-portal/shipments/${shipmentId}/documents`,
          {
            method: "POST",
            body: payload,
          },
        );
        const body = (await response.json().catch(() => null)) as {
          error?: string;
          message?: string;
        } | null;

        if (!response.ok) {
          setError(
            body?.error || "The document could not be uploaded right now.",
          );
          return;
        }

        setForm(INITIAL_STATE);
        setSuccess(body?.message || "Document uploaded successfully.");
        router.refresh();
      } catch {
        setError("The document could not be uploaded right now.");
      }
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <UploadCloud size={16} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Share Additional Document
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Upload any extra customer document, clarification, or supporting
              file for this shipment.
            </p>
          </div>
        </div>
        <button
          type="submit"
          form="customer-shipment-upload-form"
          disabled={isPending}
          className="sm:mt-1 py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
        >
          {isPending ? "Uploading..." : "Upload Document"}
        </button>
      </div>
      <div className="pt-4">
        <form
          id="customer-shipment-upload-form"
          className="space-y-4"
          onSubmit={handleSubmit}
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="customer-upload-name"
                className="block text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase"
              >
                Document Name
              </label>
              <input
                id="customer-upload-name"
                value={form.documentName}
                onChange={(event) => {
                  setForm((current) => ({
                    ...current,
                    documentName: event.target.value,
                  }));
                  setError(null);
                  setSuccess(null);
                }}
                placeholder="Example: Supplier Clarification"
                maxLength={120}
                disabled={isPending}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-300 dark:focus:border-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor="customer-upload-description"
                className="block text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase"
              >
                Description
              </label>
              <textarea
                id="customer-upload-description"
                value={form.description}
                onChange={(event) => {
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }));
                  setError(null);
                  setSuccess(null);
                }}
                placeholder="Add context so the CHA team knows what this file is for."
                maxLength={500}
                rows={3}
                disabled={isPending}
                className="min-h-[88px] w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-300 dark:focus:border-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>

          <FileUploadField
            id="customer-upload-file"
            label="File Upload"
            compact={false}
            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.csv,.zip"
            helperText="Supported files include PDF, images, Office documents, CSV, and ZIP up to 25 MB."
            triggerText={
              form.file
                ? "Replace selected file"
                : "Drag and drop or choose a file to upload"
            }
            selectedFile={
              form.file
                ? {
                    file: form.file,
                    name: form.file.name,
                    sizeBytes: form.file.size,
                  }
                : null
            }
            onInputChange={handleFileChange}
            onClear={() => {
              setForm((current) => ({ ...current, file: null }));
              setError(null);
              setSuccess(null);
            }}
            disabled={isPending}
          />

          {error ? (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
              {error}
            </div>
          ) : null}
          {success ? (
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/40 px-4 py-3 text-sm text-indigo-900 dark:text-indigo-300">
              {success}
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}
