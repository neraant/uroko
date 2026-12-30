"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LESSON_FILES_MAX, type LessonMaterialsDtoType } from "@workspace/contract/lesson/lesson-materials.schema";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  type LessonMaterialsFormType,
  lessonMaterialsFormSchema,
} from "@/module/lesson/schema/lesson-materials-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { FilesField } from "@/shared/file/files-field";
import { useFileUploads } from "@/shared/file/use-file-uploads";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type LessonMaterialsFormProps = {
  lessonId: string;
  materials: LessonMaterialsDtoType;
  onClose: () => void;
};

export function LessonMaterialsForm({ lessonId, materials, onClose }: LessonMaterialsFormProps) {
  const t = useTranslations("lesson.materials");
  const tFile = useTranslations("file.upload");
  const queryClient = useQueryClient();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const uploads = useFileUploads();
  const [attached] = useState(materials.files);
  const form = useForm<LessonMaterialsFormType>({
    resolver: zodResolver(lessonMaterialsFormSchema, { error: toIssueText }),
    defaultValues: {
      topic: materials.topic ?? "",
      plan: materials.plan ?? "",
      fileIds: attached.map(({ id }) => id),
    },
  });
  const { control, formState, handleSubmit, setError, clearErrors, setValue, setFocus } = form;
  const fileIds = useWatch({ control, name: "fileIds" });
  const setFilesError = (message: string | null) =>
    message === null ? clearErrors("fileIds") : setError("fileIds", { message });

  useEffect(() => setFocus("topic"), [setFocus]);

  const { mutate, isPending } = useMutation(
    orpc.lesson.saveMaterials.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.lesson.key() });
        onClose();
      },
      onError: (error) => setError("root", { message: toErrorMessage(error) }),
    }),
  );

  const save = handleSubmit((values) => {
    if (uploads.files.length < uploads.uploads.length) {
      setFilesError(tFile("unfinished"));
      return;
    }
    mutate({ ...values, id: lessonId, fileIds: [...values.fileIds, ...uploads.files.map(({ id }) => id)] });
  });

  return (
    <form method="post" noValidate onSubmit={save}>
      <Column gap="lg">
        <FormError>{formState.errors.root?.message}</FormError>
        <TextField control={control} name="topic" label={t("topic")} autoComplete="off" />
        <TextareaField control={control} name="plan" label={t("plan")} description={t("planHint")} rows={8} />
        <FilesField
          attached={attached}
          fileIds={fileIds}
          onFileIdsChange={(ids) => setValue("fileIds", ids, { shouldDirty: true })}
          uploads={uploads}
          max={LESSON_FILES_MAX}
          error={formState.errors.fileIds?.message}
          onErrorChange={setFilesError}
        />
        <Row gap="sm">
          <SubmitButton loading={isPending} disabled={uploads.isUploading}>
            {t("save")}
          </SubmitButton>
          <Button variant="ghost" onClick={onClose} disabled={isPending}>
            {t("cancel")}
          </Button>
        </Row>
      </Column>
    </form>
  );
}
