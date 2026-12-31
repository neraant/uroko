"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { isDefinedError } from "@orpc/client";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import { LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { RadioGroupField } from "@workspace/design-system/components/forms/radio-group-field";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { use, useEffect } from "react";
import { browser } from "react-dom";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { MeetUrlField } from "@/module/lesson/components/meet-url-field";
import { type EditLessonFormType, editLessonFormSchema } from "@/module/lesson/schema/edit-lesson-form.schema";
import { toMeetUrl } from "@/module/lesson/schema/meet-url.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const MINUTE_MS = 60_000;

type EditLessonFormProps = {
  id: string;
};

export function EditLessonForm({ id }: EditLessonFormProps) {
  use(browser());
  const t = useTranslations("lesson");
  const router = useRouter();
  const queryClient = useQueryClient();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const { data: lesson } = useSuspenseQuery(orpc.lesson.get.queryOptions({ input: { id } }));
  const durationMinutes = Math.round((lesson.endsAt.getTime() - lesson.startsAt.getTime()) / MINUTE_MS);
  const isGroup = lesson.participants.length > 1;
  const canEdit = lesson.isTutor && lesson.status === LessonStatus.Scheduled;

  useEffect(() => {
    if (!canEdit) {
      router.replace(`${routes.lessons}/${id}`);
    }
  }, [canEdit, id, router]);

  const form = useForm<EditLessonFormType, unknown, z.output<typeof editLessonFormSchema>>({
    resolver: zodResolver(editLessonFormSchema, { error: toIssueText }),
    defaultValues: {
      durationMinutes,
      price: lesson.price,
      format: lesson.format,
      meetUrl: lesson.meetUrl ?? "",
      topic: lesson.topic ?? "",
      scope: ChangeScope.Lesson,
      reason: "",
    },
  });
  const { handleSubmit, setError, formState, control } = form;
  const isTimeChanged = Number(useWatch({ control, name: "durationMinutes" })) !== durationMinutes;
  const isInMeet = useWatch({ control, name: "format" }) === LessonFormat.Meet;
  const isTopicChanged = Boolean(formState.dirtyFields.topic);

  const { mutate, isPending } = useMutation(
    orpc.lesson.change.mutationOptions({
      onSuccess: () => {
        router.push(`${routes.lessons}/${id}`);
        return queryClient.invalidateQueries({ queryKey: orpc.lesson.key() });
      },
      onError: (error) => {
        const isFormatError = isDefinedError(error) && error.data.code === LessonErrorCode.GroupTooLarge;
        setError(isFormatError ? "format" : "root", { message: toErrorMessage(error) });
      },
    }),
  );

  if (!canEdit) {
    return null;
  }

  return (
    <Card padding="lg" className="max-w-2xl">
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit((values) =>
          mutate({
            id,
            scope: lesson.seriesId === null ? ChangeScope.Lesson : values.scope,
            changes: {
              durationMinutes: values.durationMinutes,
              format: values.format,
              meetUrl: toMeetUrl(values),
              price: { price: values.price, currency: lesson.currency },
              ...(isTopicChanged && { topic: values.topic.trim() || null }),
            },
            rescheduleReason: values.reason,
          }),
        )}
      >
        <Column gap="xl">
          <FormError>{formState.errors.root?.message}</FormError>
          {lesson.seriesId !== null && (
            <RadioGroupField
              control={control}
              name="scope"
              label={t("edit.scope")}
              options={Object.values(ChangeScope).map((value) => ({ value, label: t(`edit.scopes.${value}`) }))}
            />
          )}
          <TextField
            control={control}
            name="durationMinutes"
            label={t("create.duration")}
            type="number"
            inputMode="numeric"
            min={5}
            step={5}
          />
          {isTimeChanged && (
            <TextareaField
              control={control}
              name="reason"
              label={t("dialog.reason")}
              description={t("dialog.reasonHint")}
            />
          )}
          <MoneyField
            control={control}
            name="price"
            label={isGroup ? t("create.pricePerStudent") : t("create.price")}
            currency={lesson.currency}
            description={isGroup ? t("create.personalPrices") : undefined}
          />
          <RadioGroupField
            control={control}
            name="format"
            label={t("create.format")}
            options={Object.values(LessonFormat).map((value) => ({ value, label: t(`create.formats.${value}`) }))}
          />
          {isInMeet && <MeetUrlField control={control} name="meetUrl" />}
          <TextField control={control} name="topic" label={t("create.topic")} />
          <SubmitButton loading={isPending} className="self-start">
            {t("edit.submit")}
          </SubmitButton>
        </Column>
      </form>
    </Card>
  );
}

function EditLessonFormSkeleton() {
  return (
    <Card padding="lg" gap="xl" className="max-w-2xl" aria-hidden>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-10 w-32" />
    </Card>
  );
}

EditLessonForm.Skeleton = EditLessonFormSkeleton;
