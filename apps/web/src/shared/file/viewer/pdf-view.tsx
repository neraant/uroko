import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { openPdf } from "@/shared/file/viewer/open-pdf";
import { PdfPage } from "@/shared/file/viewer/pdf-page";
import type { ViewProps } from "@/shared/file/viewer/view-props.type";
import { ZoomArea } from "@/shared/file/viewer/zoom-area";

type OpenedPdfType = {
  document: PDFDocumentProxy | undefined;
  pageCount: number;
  firstPageRatio: number;
  attempt: number;
};

const keepEmptyPages = (pdf: OpenedPdfType | undefined) => pdf && { ...pdf, document: undefined };

export function PdfView({ name, url, zoom, onReady, onError }: ViewProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pdf, setPdf] = useState<OpenedPdfType>();
  const [attempt, setAttempt] = useState(0);
  const reportReady = useEffectEvent(onReady);
  const reportError = useEffectEvent(onError);

  useEffect(() => {
    const abort = new AbortController();

    async function open() {
      try {
        const document = await openPdf(url, abort.signal);
        const { width, height } = (await document.getPage(1)).getViewport({ scale: 1 });
        if (!abort.signal.aborted) {
          setPdf({ document, pageCount: document.numPages, firstPageRatio: width / height, attempt });
          reportReady();
        }
      } catch {
        if (!abort.signal.aborted) {
          reportError();
        }
      }
    }

    void open();
    return () => abort.abort();
  }, [url, attempt]);

  useLayoutEffect(() => () => setPdf(keepEmptyPages), []);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    if (contentRef.current) {
      observer.observe(contentRef.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <ZoomArea label={name} zoom={zoom} startsAt="top" contentRef={contentRef} className="flex flex-col gap-3">
      {pdf &&
        width > 0 &&
        Array.from({ length: pdf.pageCount }, (_, index) => (
          <PdfPage
            key={`${pdf.document?.loadingTask.docId}-${index}`}
            document={pdf.document}
            pageNumber={index + 1}
            width={width}
            expectedRatio={pdf.firstPageRatio}
            onRetry={() => setAttempt(pdf.attempt + 1)}
          />
        ))}
    </ZoomArea>
  );
}
