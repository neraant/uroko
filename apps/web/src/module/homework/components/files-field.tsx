"use client";

import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { HOMEWORK_FILES_MAX } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { FieldError, FieldLegend, FieldSet } from "@workspace/design-system/components/ui/field";
import { useTranslations } from "next-intl";
import { FileUploader } from "@/shared/file/file-uploader";
import type { useFileUploads } from "@/shared/file/use-file-uploads";
import { FileLink } from "@/shared/file/viewer/file-link";

type FilesFieldProps = {
  attached: FileDtoType[];
  uploads: ReturnType<typeof useFileUploads>;
  error?: string;
  onDetach: (fileId: string) => void;
  onErrorChange: (message: string | undefined) => void;
};

export function FilesField({ attached, uploads, error, onDetach, onErrorChange }: FilesFieldProps) {
  const t = useTranslations("homework.form");
  const remaining = HOMEWORK_FILES_MAX - attached.length - uploads.uploads.length;

  function add(files: File[]) {
    onErrorChange(files.length > remaining ? t("filesMax", { max: HOMEWORK_FILES_MAX }) : undefined);
    uploads.add(files.slice(0, Math.max(0, remaining)));
  }

  return (
    <FieldSet>
      <FieldLegend variant="label">{t("files")}</FieldLegend>
      {attached.length > 0 && (
        <Column as="ul" gap="sm">
          {attached.map((file) => (
            <li key={file.id} className="flex items-center gap-2">
              <FileLink file={file} className="min-w-0 flex-1 truncate text-left underline">
                {file.name}
              </FileLink>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={t("removeFile", { name: file.name })}
                onClick={() => onDetach(file.id)}
              >
                {t("removeFile", { name: file.name })}
              </Button>
            </li>
          ))}
        </Column>
      )}
      <FileUploader uploads={uploads.uploads} add={add} retry={uploads.retry} remove={uploads.remove} />
      <FieldError>{error}</FieldError>
    </FieldSet>
  );
}
