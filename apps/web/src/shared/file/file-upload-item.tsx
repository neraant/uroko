import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Progress } from "@workspace/design-system/components/ui/progress";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { RotateCwIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { getFileUrl } from "@/shared/file/file-url";
import type { FileUploadType } from "@/shared/file/use-file-uploads";
import { useFormatFileSize } from "@/shared/file/use-format-file-size";

type FileUploadItemProps = { upload: FileUploadType; onRetry: () => void; onRemove: () => void };

export function FileUploadItem({ upload, onRetry, onRemove }: FileUploadItemProps) {
  const t = useTranslations("file.upload");
  const formatFileSize = useFormatFileSize();
  const { name, size } = upload.file;

  return (
    <Row as="li" wrap={false} className="rounded-xl border bg-card p-3">
      <Column gap="xs" minWidth="0" className="flex-1">
        <Row gap="sm" wrap={false}>
          <Typography as="span" variant="label" truncate>
            {upload.status === "ready" ? (
              <a href={getFileUrl(upload.uploaded.id)} target="_blank" rel="noreferrer" className="underline">
                {name}
              </a>
            ) : (
              name
            )}
          </Typography>
          <Typography as="span" variant="text-sm" color="muted" className="shrink-0">
            {formatFileSize(size)}
          </Typography>
        </Row>
        <UploadState upload={upload} />
      </Column>
      {upload.status === "failed" && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCwIcon aria-hidden />
          {t("retry")}
        </Button>
      )}
      <Button variant="ghost" size="icon-sm" aria-label={t("remove", { name })} onClick={onRemove}>
        <XIcon aria-hidden />
      </Button>
    </Row>
  );
}

function UploadState({ upload }: { upload: FileUploadType }) {
  const t = useTranslations("file.upload");
  const toErrorMessage = useErrorMessage();

  switch (upload.status) {
    case "uploading":
      return <Progress value={upload.progress} aria-label={t("progress", { name: upload.file.name })} />;
    case "ready":
      return (
        <Typography variant="text-sm" color="muted">
          <span role="status">{t("ready")}</span>
        </Typography>
      );
    case "failed":
    case "rejected":
      return (
        <Typography variant="text-sm" color="destructive">
          <span role="alert">{toErrorMessage(upload.error)}</span>
        </Typography>
      );
  }
}
