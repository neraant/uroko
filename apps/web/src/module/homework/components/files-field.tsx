"use client";

import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { HOMEWORK_FILES_MAX } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { FieldError, FieldLegend, FieldSet } from "@workspace/design-system/components/ui/field";
import { useTranslations } from "next-intl";
import { type UseFormReturn, useWatch } from "react-hook-form";
import type { HomeworkFormType } from "@/module/homework/schema/homework-form.schema";
import { FileUploader } from "@/shared/file/file-uploader";
import type { useFileUploads } from "@/shared/file/use-file-uploads";
import { FileLink } from "@/shared/file/viewer/file-link";

type FilesFieldProps = {
  form: UseFormReturn<HomeworkFormType>;
  attached: FileDtoType[];
  uploads: ReturnType<typeof useFileUploads>;
};

export function FilesField({ form, attached, uploads }: FilesFieldProps) {
  const t = useTranslations("homework.form");
  const fileIds = useWatch({ control: form.control, name: "fileIds" });
  const kept = attached.filter((file) => fileIds.includes(file.id));
  const remaining = HOMEWORK_FILES_MAX - fileIds.length - uploads.uploads.length;

  function add(files: File[]) {
    form.clearErrors("fileIds");
    if (files.length > remaining) {
      form.setError("fileIds", { message: t("filesMax", { max: HOMEWORK_FILES_MAX }) });
    }
    uploads.add(files.slice(0, Math.max(0, remaining)));
  }

  return (
    <FieldSet>
      <FieldLegend variant="label">{t("files")}</FieldLegend>
      {kept.length > 0 && (
        <Column as="ul" gap="sm">
          {kept.map((file) => (
            <li key={file.id} className="flex items-center gap-2">
              <FileLink file={file} className="min-w-0 flex-1 truncate underline">
                {file.name}
              </FileLink>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={t("removeFile", { name: file.name })}
                onClick={() =>
                  form.setValue(
                    "fileIds",
                    fileIds.filter((id) => id !== file.id),
                    { shouldDirty: true },
                  )
                }
              >
                {t("removeFile", { name: file.name })}
              </Button>
            </li>
          ))}
        </Column>
      )}
      <FileUploader uploads={uploads.uploads} add={add} retry={uploads.retry} remove={uploads.remove} />
      <FieldError>{form.formState.errors.fileIds?.message}</FieldError>
    </FieldSet>
  );
}
