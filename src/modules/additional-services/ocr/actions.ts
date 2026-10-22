"use server";

import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { rasterizePdfPages, isPdfBuffer } from "./pdf-to-images";
import { runOcr } from "./ocr-client";

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB
const MAX_PAGES = 60; // Unlimited-OCR's 32K context fits "dozens of pages" per Baidu's paper, not unlimited.

export type OcrActionResult =
  | { ok: true; text: string; pageCount: number; durationMs: number; fileName: string }
  | { ok: false; error: string };

export async function runOcrAction(formData: FormData): Promise<OcrActionResult> {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (!session.user.orgId) redirect("/setup");

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "No file selected." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: `File too large (max ${MAX_FILE_BYTES / 1024 / 1024}MB).` };
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let pageImages: Buffer[];
  if (isPdfBuffer(buffer) || file.type === "application/pdf") {
    pageImages = rasterizePdfPages(buffer);
  } else if (file.type.startsWith("image/")) {
    pageImages = [buffer];
  } else {
    return { ok: false, error: "Unsupported file type. Upload a PDF or an image (PNG/JPG)." };
  }

  if (pageImages.length === 0) {
    return { ok: false, error: "Could not read any pages from the file." };
  }
  if (pageImages.length > MAX_PAGES) {
    return { ok: false, error: `Document has ${pageImages.length} pages; this model handles up to ${MAX_PAGES} per pass.` };
  }

  try {
    const result = await runOcr(pageImages);
    return {
      ok: true,
      text: result.text,
      pageCount: result.pageCount,
      durationMs: result.durationMs,
      fileName: file.name,
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "OCR failed." };
  }
}
