"use client";

import { useState, useTransition } from "react";
import { Upload, FileSpreadsheet, CheckCircle, AlertTriangle } from "lucide-react";
import { importWorkbookAction } from "./actions";
import { AdminButton, AdminInput } from "@/modules/admin/components/admin-workspace";

export function WorkbookImportForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setMessage(null);
      setError(null);
    } else {
      setFileName(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const res = await importWorkbookAction(formData);
      if (res.ok) {
        setMessage(res.message);
        setFileName(null);
        event.currentTarget.reset();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <form className="mnx-admin-import-form" onSubmit={handleSubmit}>
      <label className="mnx-admin-file-drop">
        {fileName ? (
          <>
            <FileSpreadsheet aria-hidden="true" />
            <strong>
              {fileName}
            </strong>
            <small>Click to change workbook</small>
          </>
        ) : (
          <>
            <Upload aria-hidden="true" />
            <strong>
              Choose workbook file
            </strong>
            <small>
              Upload `.xlsx` with the required Users and Login sheets.
            </small>
          </>
        )}
        <AdminInput
          name="workbook"
          type="file"
          accept=".xlsx"
          onChange={handleFileChange}
          required
          className="sr-only"
        />
      </label>

      {message && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
          <CheckCircle aria-hidden="true" className="size-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-400">
          <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <AdminButton type="submit" disabled={pending || !fileName} variant="primary">
        {pending ? "Importing Workbook Data..." : "Import Workbook"}
      </AdminButton>
    </form>
  );
}
