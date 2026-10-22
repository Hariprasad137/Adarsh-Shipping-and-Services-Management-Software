/**
 * Client for a locally-hosted Unlimited-OCR (Baidu) model served behind
 * vLLM's OpenAI-compatible API:
 *
 *   docker run --gpus all -p 8000:8000 vllm/vllm-openai:unlimited-ocr \
 *     --model baidu/Unlimited-OCR
 *
 * All page images of one document are sent in a single chat message so the
 * model reads the whole document in one pass (per Baidu's "unlimited" design),
 * instead of one request per page.
 */

const OCR_BASE_URL = (process.env.OCR_BASE_URL ?? "http://localhost:8000/v1").replace(/\/+$/, "");
const OCR_MODEL = process.env.OCR_MODEL ?? "baidu/Unlimited-OCR";
const DEFAULT_PROMPT = "<image>\nFree OCR.";

export class OcrServerUnreachableError extends Error {
  constructor(cause: unknown) {
    super(
      `Could not reach the OCR server at ${OCR_BASE_URL}. Start it with:\n` +
        `docker run --gpus all -p 8000:8000 vllm/vllm-openai:unlimited-ocr --model ${OCR_MODEL}`,
    );
    this.name = "OcrServerUnreachableError";
    this.cause = cause;
  }
}

export type OcrResult = {
  text: string;
  model: string;
  pageCount: number;
  durationMs: number;
};

function stripLayoutMarkers(text: string) {
  return text.replace(/<\|[a-z_]+\|>/gi, "").trim();
}

export async function runOcr(pageImages: Buffer[], opts?: { prompt?: string }): Promise<OcrResult> {
  if (pageImages.length === 0) throw new Error("No pages to OCR.");

  const content = [
    { type: "text", text: opts?.prompt ?? DEFAULT_PROMPT },
    ...pageImages.map((buf) => ({
      type: "image_url" as const,
      image_url: { url: `data:image/png;base64,${buf.toString("base64")}` },
    })),
  ];

  const start = Date.now();
  let response: Response;
  try {
    response = await fetch(`${OCR_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OCR_MODEL,
        messages: [{ role: "user", content }],
        max_tokens: 8192,
        temperature: 0,
      }),
    });
  } catch (cause) {
    throw new OcrServerUnreachableError(cause);
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`OCR server responded ${response.status}: ${errText.slice(0, 500)}`);
  }

  const data = await response.json();
  const rawText = data.choices?.[0]?.message?.content ?? "";

  return {
    text: stripLayoutMarkers(rawText),
    model: OCR_MODEL,
    pageCount: pageImages.length,
    durationMs: Date.now() - start,
  };
}
