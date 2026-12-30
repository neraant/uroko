"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { FileDtoType } from "@workspace/contract/file/file.schema";
import {
  type CreateHomeworkInputType,
  HOMEWORK_FILES_MAX,
  type HomeworkDtoType,
  HomeworkView,
} from "@workspace/contract/homework/homework.schema";
import { DateField } from "@workspace/design-system/components/forms/date-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { TimeField } from "@workspace/design-system/components/forms/time-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { useNow, useTimeZone, useTranslations } from "next-intl";
import { Suspense } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AudienceFields } from "@/module/homework/components/audience-fields";
import { LessonField } from "@/module/homework/components/lesson-field";
import { LinksField } from "@/module/homework/components/links-field";
import {
  type HomeworkFormType,
  homeworkFormSchema,
  toHomeworkInput,
} from "@/module/homework/schema/homework-form.schema";
import { getErrorField } from "@/module/homework/utils/homework-form.error";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { FilesField } from "@/shared/file/files-field";
import { useFileUploads } from "@/shared/file/use-file-uploads";
import { toLocalTime } from "@/shared/format/zoned-time.format";
import { useIssueText } from "@/shared/i18n/use-issue-text";

type HomeworkFormProps = {
  defaultValues: HomeworkFormType;
  homework?: Pick<HomeworkDtoType, "view" | "works" | "files" | "lesson">;
  cancelHref: string;
  onSubmit: (input: CreateHomeworkInputType) => Promise<unknown>;
};

export function HomeworkForm({ defaultValues, homework, cancelHref, onSubmit }: HomeworkFormProps) {
  const t = useTranslations("homework.form");
  const tFile = useTranslations("file.upload");
  const timeZone = useTimeZone() ?? "UTC";
  const now = useNow();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const uploads = useFileUploads();
  const form = useForm<HomeworkFormType>({
    resolver: zodResolver(homeworkFormSchema, { error: toIssueText }),
    defaultValues,
  });
  const { control, formState, handleSubmit, setError, clearErrors, setValue } = form;
  const attachedIds = useWatch({ control, name: "fileIds" });
  const setFilesError = (message: string | null) =>
    message === null ? clearErrors("fileIds") : setError("fileIds", { message });
  const dueDate = useWatch({ control, name: "dueDate" });
  const view = homework?.view ?? HomeworkView.Draft;
  const attached: FileDtoType[] = homework?.files ?? [];
  const isBusy = formState.isSubmitting || uploads.isUploading;

  const save = (isAssigned: boolean) =>
    handleSubmit((values) => {
      const uploadedIds = uploads.files.map(({ id }) => id);
      const fileIds = [...values.fileIds, ...uploadedIds];
      if (fileIds.length > HOMEWORK_FILES_MAX) {
        setFilesError(tFile("max", { max: HOMEWORK_FILES_MAX }));
        return;
      }
      return onSubmit(toHomeworkInput({ ...values, fileIds }, isAssigned, timeZone)).catch((error: unknown) =>
        setError(getErrorField(error), { message: toErrorMessage(error) }),
      );
    });

  return (
    <Card>
      <form method="post" noValidate onSubmit={save(false)}>
        <Column gap="lg">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="title" label={t("title")} autoComplete="off" />
          <TextareaField control={control} name="description" label={t("description")} rows={6} />
          <FilesField
            attached={attached}
            fileIds={attachedIds}
            onFileIdsChange={(ids) => setValue("fileIds", ids, { shouldDirty: true })}
            uploads={uploads}
            max={HOMEWORK_FILES_MAX}
            error={formState.errors.fileIds?.message}
            onErrorChange={setFilesError}
          />
          <LinksField form={form} />
          {view !== HomeworkView.Template && (
            <>
              <Suspense>
                <LessonField form={form} lessonId={homework?.lesson?.id ?? defaultValues.lessonId} />
              </Suspense>
              <AudienceFields form={form} currentStudents={homework?.works ?? []} />
              <div className="grid gap-4 sm:grid-cols-2">
                <DateField
                  control={control}
                  name="dueDate"
                  label={t("dueDate")}
                  today={toLocalTime(now, timeZone).date}
                  clearable
                />
                <TimeField control={control} name="dueTime" label={t("dueTime")} disabled={!dueDate} />
              </div>
            </>
          )}
          <Row gap="sm">
            {view === HomeworkView.Draft && (
              <Button disabled={isBusy} onClick={save(true)}>
                {t("assign")}
              </Button>
            )}
            <Button type="submit" variant={view === HomeworkView.Draft ? "outline" : "default"} disabled={isBusy}>
              {view === HomeworkView.Draft ? t("saveDraft") : t("save")}
            </Button>
            <Link href={cancelHref} className={cn(buttonVariants({ variant: "ghost" }))}>
              {t("cancel")}
            </Link>
          </Row>
        </Column>
      </form>
    </Card>
  );
}

function HomeworkFormSkeleton() {
  return (
    <Card gap="lg" aria-hidden>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-10 w-32" />
    </Card>
  );
}

HomeworkForm.Skeleton = HomeworkFormSkeleton;
