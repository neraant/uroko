"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import type { LessonDtoType } from "@workspace/contract/lesson/lesson.schema";
import { DateField } from "@workspace/design-system/components/forms/date-field";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { TimeField } from "@workspace/design-system/components/forms/time-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTimeZone, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { OverlapWarning } from "@/module/lesson/components/overlap-warning";
import { ScopeField } from "@/module/lesson/components/scope-field";
import { type MoveLessonFormType, moveLessonFormSchema } from "@/module/lesson/schema/lesson-dialog-form.schema";
import { useRefreshLesson } from "@/module/lesson/utils/use-refresh-lesson";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { toLocalTime, toMoment } from "@/shared/format/zoned-time.format";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

const MINUTE_MS = 60_000;

type MoveLessonDialogProps = {
  lesson: LessonDtoType;
};

export function MoveLessonDialog({ lesson }: MoveLessonDialogProps) {
  const t = useTranslations("lesson.move");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="outline" />}>{t("open")}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>
        <MoveLessonForm lesson={lesson} onSaved={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function MoveLessonForm({ lesson, onSaved }: MoveLessonDialogProps & { onSaved: () => void }) {
  const t = useTranslations("lesson");
  const timeZone = useTimeZone() ?? "UTC";
  const toErrorMessage = useErrorMessage();
  const refreshLesson = useRefreshLesson();
  const start = toLocalTime(lesson.startsAt, timeZone);
  const { control, handleSubmit, setError, formState } = useForm<
    MoveLessonFormType,
    unknown,
    z.output<typeof moveLessonFormSchema>
  >({
    resolver: zodResolver(moveLessonFormSchema, { error: useIssueText() }),
    defaultValues: {
      ...start,
      scope: ChangeScope.Lesson,
      reason: "",
      durationMinutes: Math.round((lesson.endsAt.getTime() - lesson.startsAt.getTime()) / MINUTE_MS),
    },
  });
  const [scope, date, time, durationMinutes] = useWatch({
    control,
    name: ["scope", "date", "time", "durationMinutes"],
  });
  const isOneLesson = scope === ChangeScope.Lesson;
  const { mutate, isPending } = useMutation(
    orpc.lesson.move.mutationOptions({
      onSuccess: async () => {
        await refreshLesson();
        onSaved();
      },
      onError: (error) => setError("root", { message: toErrorMessage(error) }),
    }),
  );

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(({ date: newDate, time: newTime, ...values }) =>
        mutate({
          id: lesson.id,
          ...values,
          startsAt: toMoment({ date: isOneLesson ? newDate : start.date, time: newTime }, timeZone),
        }),
      )}
    >
      <Column gap="lg">
        <FormError>{formState.errors.root?.message}</FormError>
        <ScopeField control={control} name="scope" label={t("move.scope")} lesson={lesson} />
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {isOneLesson && <DateField control={control} name="date" label={t("create.date")} />}
          <TimeField control={control} name="time" label={t("create.time")} description={timeZone} />
          <TextField
            control={control}
            name="durationMinutes"
            label={t("create.duration")}
            type="number"
            inputMode="numeric"
            min={5}
            step={5}
          />
        </div>
        {isOneLesson ? (
          <OverlapWarning
            startsAt={date && time ? toMoment({ date, time }, timeZone) : null}
            durationMinutes={durationMinutes}
            movedLessonId={lesson.id}
          />
        ) : (
          <Typography variant="text-sm" color="muted">
            {t("move.seriesHint")}
          </Typography>
        )}
        <TextareaField
          control={control}
          name="reason"
          label={t("dialog.reason")}
          description={t("dialog.reasonHint")}
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t("dialog.back")}</DialogClose>
          <SubmitButton loading={isPending}>{t("move.submit")}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
