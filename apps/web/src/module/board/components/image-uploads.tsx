import { Column } from "@workspace/design-system/components/layout/column";
import { useTranslations } from "next-intl";
import type { useImageUploads } from "@/module/board/utils/use-image-uploads";
import { FileUploadItem } from "@/shared/file/file-upload-item";

type ImageUploadsProps = Pick<ReturnType<typeof useImageUploads>, "uploads" | "retry" | "remove">;

export function ImageUploads({ uploads, retry, remove }: ImageUploadsProps) {
  const t = useTranslations("board.image");

  if (uploads.length === 0) {
    return null;
  }
  return (
    <Column
      as="ul"
      gap="sm"
      aria-label={t("uploads")}
      className="absolute inset-x-3 bottom-20 z-10 sm:left-auto sm:w-80"
    >
      {uploads.map((upload) => (
        <FileUploadItem
          key={upload.key}
          upload={upload}
          onRetry={() => retry(upload)}
          onRemove={() => remove(upload)}
        />
      ))}
    </Column>
  );
}
