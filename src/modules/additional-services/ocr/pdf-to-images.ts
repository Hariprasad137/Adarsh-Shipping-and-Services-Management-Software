import * as mupdf from "mupdf";

/**
 * Rasterizes every page of a PDF into a PNG buffer at the given scale.
 * scale=2 ≈ 144dpi, a good default for OCR accuracy vs. payload size.
 */
export function rasterizePdfPages(pdfBuffer: Buffer, scale = 2): Buffer[] {
  const doc = mupdf.Document.openDocument(pdfBuffer, "application/pdf");
  const pageCount = doc.countPages();
  const matrix = mupdf.Matrix.scale(scale, scale);
  const pages: Buffer[] = [];

  for (let i = 0; i < pageCount; i++) {
    const page = doc.loadPage(i);
    const pixmap = page.toPixmap(matrix, mupdf.ColorSpace.DeviceRGB);
    pages.push(Buffer.from(pixmap.asPNG()));
  }

  return pages;
}

export function isPdfBuffer(buffer: Buffer) {
  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}
