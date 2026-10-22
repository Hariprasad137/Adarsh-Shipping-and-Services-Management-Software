"use client";

import { useState, type ChangeEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileUploadField } from "@/components/forms/file-upload/file-upload-field";
import { runOcrAction, type OcrActionResult } from "../ocr/actions";

export function OcrWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<OcrActionResult | null>(null);

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0] ?? null;
    setFile(next);
    setResult(null);
  }

  async function handleRun() {
    if (!file) return;
    setRunning(true);
    setResult(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const outcome = await runOcrAction(formData);
      setResult(outcome);
    } finally {
      setRunning(false);
    }
  }

  async function handleCopy() {
    if (result?.ok) await navigator.clipboard.writeText(result.text);
  }

  return (
    <div className="flex flex-col gap-4">
      <Card variant="plain" pad="md">
        <CardHeader>
          <CardTitle>Upload a document</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <FileUploadField
            id="ocr-file"
            accept="application/pdf,image/png,image/jpeg"
            triggerText="Drag and drop a PDF or image, or click to choose"
            helperText="Scanned PDFs and photos of documents are supported. Max 25MB, 60 pages."
            selectedFile={file ? { file, name: file.name, sizeBytes: file.size } : null}
            onInputChange={handleInputChange}
            onClear={() => {
              setFile(null);
              setResult(null);
            }}
          />
          <div className="flex items-center gap-3">
            <Button type="button" disabled={!file || running} onClick={handleRun}>
              {running ? "Reading document..." : "Run OCR"}
            </Button>
            {result && !result.ok ? <Badge variant="destructive">{result.error}</Badge> : null}
          </div>
        </CardContent>
      </Card>

      {result?.ok ? (
        <Card variant="flat" pad="md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Extracted text</CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="secondary">{result.pageCount} page{result.pageCount === 1 ? "" : "s"}</Badge>
              <Badge variant="secondary">{(result.durationMs / 1000).toFixed(1)}s</Badge>
              <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
                Copy
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap break-words rounded-md bg-muted/40 p-4 text-sm leading-relaxed">
              {result.text || "(No text detected.)"}
            </pre>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
