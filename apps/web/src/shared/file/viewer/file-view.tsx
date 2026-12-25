"use client";

import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { FileKind, type FileKindType } from "@workspace/contract/file/file.type";
import { ErrorIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Spinner } from "@workspace/design-system/components/ui/spinner";
import { cn } from "@workspace/design-system/lib/utils";
import { DownloadIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useRef, useState } from "react";
import { getFileDownloadUrl, getFileUrl } from "@/shared/file/file-url";
import { AudioView } from "@/shared/file/viewer/audio-view";
import { ImageView } from "@/shared/file/viewer/image-view";
import { PdfView } from "@/shared/file/viewer/pdf-view";

const VIEWS = { [FileKind.Image]: ImageView, [FileKind.Pdf]: PdfView, [FileKind.Audio]: AudioView };
const ZOOM_LEVELS = [1, 1.5, 2, 3, 4];

type FileViewProps = {
  file: Pick<FileDtoType, "id" | "name">;
  kind: Exclude<FileKindType, typeof FileKind.Other>;
  title: ReactNode;
  className?: string;
};

export function FileView(props: FileViewProps) {
  return <OpenedFile key={props.file.id} {...props} />;
}

function OpenedFile({ file, kind, title, className }: FileViewProps) {
  const t = useTranslations("file.viewer");
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [zoomIndex, setZoomIndex] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const View = VIEWS[kind];

  function tryAgain() {
    contentRef.current?.focus();
    setStatus("loading");
  }

  return (
    <Column gap="none" className={cn("min-h-0 flex-1", className)}>
      <Row as="header" gap="sm" wrap={false} className="border-b border-border p-3">
        <div className="min-w-0 flex-1">{title}</div>
        {kind !== FileKind.Audio && (
          <>
            <Button
              variant="ghost"
              size="icon-sm"
              focusableWhenDisabled
              className="data-disabled:opacity-50"
              aria-label={t("zoomOut")}
              disabled={status !== "ready" || zoomIndex === 0}
              onClick={() => setZoomIndex(zoomIndex - 1)}
            >
              <ZoomOutIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              focusableWhenDisabled
              className="data-disabled:opacity-50"
              aria-label={t("zoomIn")}
              disabled={status !== "ready" || zoomIndex === ZOOM_LEVELS.length - 1}
              onClick={() => setZoomIndex(zoomIndex + 1)}
            >
              <ZoomInIcon />
            </Button>
          </>
        )}
        <a
          href={getFileDownloadUrl(file.id)}
          download
          aria-label={t("download")}
          className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
        >
          <DownloadIcon />
        </a>
      </Row>

      <div ref={contentRef} tabIndex={-1} className="relative min-h-0 flex-1 bg-muted outline-none">
        {status === "failed" ? (
          <div className="grid h-full place-items-center overflow-y-auto">
            <EmptyState
              role="alert"
              illustration={<ErrorIllustration />}
              title={t("failed")}
              description={t("failedDescription")}
              actions={
                <>
                  <Button onClick={tryAgain}>{t("tryAgain")}</Button>
                  <a href={getFileDownloadUrl(file.id)} download className={buttonVariants({ variant: "outline" })}>
                    {t("download")}
                  </a>
                </>
              }
            />
          </div>
        ) : (
          <View
            name={file.name}
            url={getFileUrl(file.id)}
            zoom={ZOOM_LEVELS[zoomIndex] ?? 1}
            onReady={() => setStatus("ready")}
            onError={() => setStatus("failed")}
          />
        )}
        {status === "loading" && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <Spinner className="size-8" />
          </div>
        )}
      </div>
    </Column>
  );
}
