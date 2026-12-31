"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { isDefinedError } from "@orpc/client";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import { RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import { timeZoneSchema } from "@workspace/contract/shared/time-zone.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { Temporal } from "temporal-polyfill";
import { useRouter } from "next/navigation";
import { useTimeZone, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { LessonFields } from "@/module/lesson/components/lesson-fields";
import { SeriesFields } from "@/module/lesson/components/series-fields";
import { type CreateLessonFormType, createLessonFormSchema } from "@/module/lesson/schema/create-lesson-form.schema";
import { toMeetUrl } from "@/module/lesson/schema/meet-url.schema";
import { useDefaultPrice } from "@/module/lesson/utils/use-default-price";
import { parseAudienceKey } from "@/shared/audience/audience.key";
import { useAudienceOptions } from "@/shared/audience/use-audience-options";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { toLocalTime, toMoment } from "@/shared/format/zoned-time.format";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type CreateLessonFormProps = {
  audience?: string;
  start?: string;
};

export function CreateLessonForm({ audience, start }: CreateLessonFormProps) {
  use(browser());
  const t = useTranslations("lesson.create");
  const router = useRouter();
  const queryClient = useQueryClient();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const intlTimeZone = useTimeZone();
  const options = useAudienceOptions();
  const { data: defaults } = useSuspenseQuery(orpc.lesson.defaults.queryOptions());
  const { data: profile } = useSuspenseQuery(orpc.profile.get.queryOptions());
  const browserTimeZone = timeZoneSchema.safeParse(Intl.DateTimeFormat().resolvedOptions().timeZone).data;
  const timeZone = profile.timeZone ?? browserTimeZone ?? intlTimeZone ?? "UTC";
  const getDefaultPrice = useDefaultPrice();
  const preselected = options.find(({ value }) => value === audience) ?? null;
  const clicked = start ? new Date(start) : null;
  const localStart = clicked && !Number.isNaN(clicked.getTime()) ? toLocalTime(clicked, timeZone) : null;
  const startDate = localStart?.date ?? toLocalTime(new Date(), timeZone).date;

  const form = useForm<CreateLessonFormType, unknown, z.output<typeof createLessonFormSchema>>({
    resolver: zodResolver(createLessonFormSchema, { error: toIssueText }),
    defaultValues: {
      audience: preselected?.value ?? null,
      date: startDate,
      time: localStart?.time ?? null,
      durationMinutes: defaults.durationMinutes,
      price: getDefaultPrice(preselected),
      format: LessonFormat.Uroko,
      meetUrl: "",
      repeat: false,
      isoWeekdays: [Temporal.PlainDate.from(startDate).dayOfWeek],
      intervalWeeks: "1",
      endKind: RepeatEnd.Never,
      endDate: null,
      endCount: 8,
    },
  });
  const { handleSubmit, setError, formState, control } = form;
  const repeat = useWatch({ control, name: "repeat" });

  const goToLesson = ({ id }: { id: string }) => {
    router.push(`${routes.lessons}/${id}`);
    return queryClient.invalidateQueries({ queryKey: orpc.lesson.key() });
  };

  const createLesson = useMutation(
    orpc.lesson.create.mutationOptions({
      onSuccess: goToLesson,
      onError: (error) => {
        const isFormatError = isDefinedError(error) && error.data.code === LessonErrorCode.GroupTooLarge;
        setError(isFormatError ? "format" : "root", { message: toErrorMessage(error) });
      },
    }),
  );
  const createSeries = useMutation(
    orpc.lesson.createSeries.mutationOptions({
      onSuccess: goToLesson,
      onError: (error) => {
        const isFormatError = isDefinedError(error) && error.data.code === LessonErrorCode.GroupTooLarge;
        setError(isFormatError ? "format" : "root", { message: toErrorMessage(error) });
      },
    }),
  );
  const isPending = createLesson.isPending || createSeries.isPending;

  return (
    <Card padding="lg" className="max-w-2xl">
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit((values) => {
          const audienceIds = parseAudienceKey(values.audience);
          if (!values.repeat) {
            createLesson.mutate({
              ...audienceIds,
              durationMinutes: values.durationMinutes,
              price: values.price,
              format: values.format,
              meetUrl: toMeetUrl(values),
              startsAt: toMoment({ date: values.date, time: values.time }, timeZone),
            });
            return;
          }
          const chosen =
            audienceIds.studentId === null
              ? { groupId: audienceIds.groupId ?? "" }
              : { studentId: audienceIds.studentId };
          createSeries.mutate({
            audience: chosen,
            isoWeekdays: values.isoWeekdays,
            intervalWeeks: values.intervalWeeks === "2" ? 2 : 1,
            startDate: values.date,
            startTime: values.time,
            timeZone,
            end:
              values.endKind === RepeatEnd.Date
                ? { kind: RepeatEnd.Date, date: values.endDate ?? values.date }
                : values.endKind === RepeatEnd.Count
                  ? { kind: RepeatEnd.Count, count: Number(values.endCount) }
                  : { kind: RepeatEnd.Never },
            durationMinutes: values.durationMinutes,
            format: values.format,
            meetUrl: toMeetUrl(values),
            price: values.price,
            topic: null,
          });
        })}
      >
        <Column gap="xl">
          <FormError>{formState.errors.root?.message}</FormError>
          <LessonFields form={form} />
          <SeriesFields form={form} />
          <SubmitButton loading={isPending} className="self-start">
            {repeat ? t("seriesSubmit") : t("submit")}
          </SubmitButton>
        </Column>
      </form>
    </Card>
  );
}

function CreateLessonFormSkeleton() {
  return (
    <Card padding="lg" gap="xl" className="max-w-2xl" aria-hidden>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-28 w-48" />
      <Skeleton className="h-10 w-32" />
    </Card>
  );
}

CreateLessonForm.Skeleton = CreateLessonFormSkeleton;
