"use client";

import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { FieldError, FieldLegend, FieldSet } from "@workspace/design-system/components/ui/field";
import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { FileUploader } from "@/shared/file/file-uploader";
import type { useFileUploads } from "@/shared/file/use-file-uploads";
import { FileLink } from "@/shared/file/viewer/file-link";

type FilesFieldProps = {
  attached: FileDtoType[];
  fileIds: string[];
  onFileIdsChange: (fileIds: string[]) => void;
  uploads: ReturnType<typeof useFileUploads>;
  max: number;
  error: string | undefined;
  onErrorChange: (message: string | null) => void;
};

export function FilesField({
  attached,
  fileIds,
  onFileIdsChange,
  uploads,
  max,
  error,
  onErrorChange,
}: FilesFieldProps) {
  const t = useTranslations("file.upload");
  const kept = attached.filter((file) => fileIds.includes(file.id));
  const remaining = max - fileIds.length - uploads.uploads.length;

  function add(files: File[]) {
    onErrorChange(files.length > remaining ? t("max", { max }) : null);
    uploads.add(files.slice(0, Math.max(0, remaining)));
  }

  return (
    <FieldSet>
      <FieldLegend variant="label">{t("list")}</FieldLegend>
      {kept.length > 0 && (
        <Column as="ul" gap="sm" aria-label={t("attached")}>
          {kept.map((file) => (
            <Row key={file.id} as="li" wrap={false} className="rounded-xl border bg-card p-3">
              <FileLink file={file} className="min-w-0 flex-1 truncate text-left text-sm font-semibold underline">
                {file.name}
              </FileLink>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("remove", { name: file.name })}
                onClick={() => onFileIdsChange(fileIds.filter((id) => id !== file.id))}
              >
                <XIcon aria-hidden />
              </Button>
            </Row>
          ))}
        </Column>
      )}
      <FileUploader uploads={uploads.uploads} add={add} retry={uploads.retry} remove={uploads.remove} />
      <FieldError>{error}</FieldError>
    </FieldSet>
  );
}
