import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";

const ASSETS = "/api/pdf-assets";
const MAX_PAGES = 2000;

export async function openPdf(url: string, signal: AbortSignal): Promise<PDFDocumentProxy> {
  // The legacy build: the modern one needs browsers from the last few months.
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  signal.throwIfAborted();

  GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const loading = getDocument({
    url,
    cMapUrl: `${ASSETS}/cmaps/`,
    iccUrl: `${ASSETS}/iccs/`,
    standardFontDataUrl: `${ASSETS}/standard_fonts/`,
    wasmUrl: `${ASSETS}/wasm/`,
  });
  signal.addEventListener("abort", () => void loading.destroy());
  const pdf = await loading.promise;
  if (pdf.numPages > MAX_PAGES) {
    await loading.destroy();
    throw new RangeError(`The PDF has ${pdf.numPages} pages`);
  }
  return pdf;
}
