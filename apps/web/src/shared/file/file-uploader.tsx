"use client";

import { SUPPORTED_EXTENSIONS } from "@workspace/contract/file/file.type";
import { Column } from "@workspace/design-system/components/layout/column";
import { FileDropzone } from "@workspace/design-system/components/ui/file-dropzone";
import { useTranslations } from "next-intl";
import { FileUploadItem } from "@/shared/file/file-upload-item";
import { PhotoButton } from "@/shared/file/photo-button";
import type { useFileUploads } from "@/shared/file/use-file-uploads";

type FileUploaderProps = Pick<ReturnType<typeof useFileUploads>, "uploads" | "add" | "retry" | "remove">;

export function FileUploader({ uploads, add, retry, remove }: FileUploaderProps) {
  const t = useTranslations("file.upload");

  return (
    <Column gap="md">
      <FileDropzone
        title={t("title")}
        hint={t("hint")}
        multiple
        accept={SUPPORTED_EXTENSIONS.join(",")}
        onFilesSelect={add}
      />
      <PhotoButton onPhotoTake={add} />
      {uploads.length > 0 && (
        <Column as="ul" gap="sm" aria-label={t("list")}>
          {uploads.map((upload) => (
            <FileUploadItem
              key={upload.key}
              upload={upload}
              onRetry={() => retry(upload)}
              onRemove={() => remove(upload.key)}
            />
          ))}
        </Column>
      )}
    </Column>
  );
}
