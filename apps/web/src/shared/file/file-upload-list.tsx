import { Column } from "@workspace/design-system/components/layout/column";
import { useTranslations } from "next-intl";
import { FileUploadItem } from "@/shared/file/file-upload-item";
import type { useFileUploads } from "@/shared/file/use-file-uploads";

type FileUploadListProps = Pick<ReturnType<typeof useFileUploads>, "uploads" | "retry" | "remove"> & {
  className?: string;
};

export function FileUploadList({ uploads, retry, remove, className }: FileUploadListProps) {
  const t = useTranslations("file.upload");

  if (uploads.length === 0) {
    return null;
  }
  return (
    <Column as="ul" gap="sm" aria-label={t("list")} className={className}>
      {uploads.map((upload) => (
        <FileUploadItem
          key={upload.key}
          upload={upload}
          onRetry={() => retry(upload)}
          onRemove={() => remove(upload.key)}
        />
      ))}
    </Column>
  );
}
