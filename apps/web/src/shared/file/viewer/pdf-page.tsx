import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { Button } from "@workspace/design-system/components/ui/button";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import "@/shared/file/viewer/pdf-text.css";

/** Safari on iOS draws nothing on a bigger canvas. */
const MAX_CANVAS_PIXELS = 4096 * 4096;

type PdfPageProps = {
  document: PDFDocumentProxy | undefined;
  pageNumber: number;
  width: number;
  expectedRatio: number;
  onRetry: () => void;
};

export function PdfPage({ document: pdf, pageNumber, width, expectedRatio, onRetry }: PdfPageProps) {
  const t = useTranslations("file.viewer");
  const pageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [isNear, setIsNear] = useState(false);
  const [page, setPage] = useState<PDFPageProxy>();
  const [hasFailed, setHasFailed] = useState(false);

  const size = page?.getViewport({ scale: 1 });
  const scale = size && width / size.width;

  useEffect(() => {
    const element = pageRef.current;
    const observer = new IntersectionObserver((entries) => setIsNear(entries.at(-1)?.isIntersecting ?? false), {
      root: element?.closest("[role=region]"),
      rootMargin: "100% 0%",
    });
    if (element) {
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pdf || !isNear || hasFailed) {
      return;
    }
    let isStale = false;
    let opened: PDFPageProxy | undefined;
    pdf.getPage(pageNumber).then(
      (loaded) => {
        if (!isStale) {
          opened = loaded;
          setPage(loaded);
        }
      },
      () => !isStale && setHasFailed(true),
    );
    return () => {
      isStale = true;
      opened?.cleanup();
    };
  }, [pdf, pageNumber, isNear, hasFailed]);

  useEffect(() => {
    const container = canvasRef.current;
    if (!page || !scale || !isNear || hasFailed || !container) {
      container?.replaceChildren();
      return;
    }
    const { width: cssWidth, height: cssHeight } = page.getViewport({ scale });
    const pixelRatio = Math.min(devicePixelRatio, Math.sqrt(MAX_CANVAS_PIXELS / (cssWidth * cssHeight)));
    const viewport = page.getViewport({ scale: scale * pixelRatio });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.className = "size-full";

    let isStale = false;
    const task = page.render({ canvas, viewport });
    task.promise.then(
      () => !isStale && container.replaceChildren(canvas),
      () => !isStale && setHasFailed(true),
    );
    return () => {
      isStale = true;
      task.cancel();
    };
  }, [page, scale, isNear, hasFailed]);

  useEffect(() => {
    const container = textRef.current;
    if (!page || !isNear || !container) {
      return;
    }
    let isStale = false;
    let cancel = () => {};
    void import("pdfjs-dist/legacy/build/pdf.mjs").then(({ TextLayer }) => {
      if (isStale) {
        return;
      }
      const viewport = page.getViewport({ scale: 1 });
      const layer = new TextLayer({ textContentSource: page.streamTextContent(), container, viewport });
      cancel = () => layer.cancel();
      layer.render().catch(() => {});
    });
    return () => {
      isStale = true;
      cancel();
      container.replaceChildren();
    };
  }, [page, isNear]);

  function retry() {
    pageRef.current?.closest<HTMLElement>("[role=region]")?.focus();
    onRetry();
  }

  return (
    <div
      ref={pageRef}
      role="group"
      aria-label={t("page", { number: pageNumber })}
      style={{ aspectRatio: size ? size.width / size.height : expectedRatio, "--total-scale-factor": scale ?? 1 }}
      className="relative w-full shrink-0 bg-white"
    >
      <div ref={canvasRef} aria-hidden className="size-full" />
      <div ref={textRef} className="pdf-text" />
      {hasFailed && (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-card p-4 text-center">
          <p role="alert">{t("pageFailed")}</p>
          <Button variant="outline" onClick={retry}>
            {t("tryAgain")}
          </Button>
        </div>
      )}
    </div>
  );
}
