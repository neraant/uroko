"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { isDefinedError } from "@orpc/client";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useRouter } from "next/navigation";
import { useTimeZone, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { LessonFields } from "@/module/lesson/components/lesson-fields";
import { type CreateLessonFormType, createLessonFormSchema } from "@/module/lesson/schema/create-lesson-form.schema";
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
  const timeZone = useTimeZone() ?? "UTC";
  const options = useAudienceOptions();
  const { data: defaults } = useSuspenseQuery(orpc.lesson.defaults.queryOptions());
  const getDefaultPrice = useDefaultPrice();
  const preselected = options.find(({ value }) => value === audience) ?? null;
  const clicked = start ? new Date(start) : null;
  const localStart = clicked && !Number.isNaN(clicked.getTime()) ? toLocalTime(clicked, timeZone) : null;

  const form = useForm<CreateLessonFormType, unknown, z.output<typeof createLessonFormSchema>>({
    resolver: zodResolver(createLessonFormSchema, { error: toIssueText }),
    defaultValues: {
      audience: preselected?.value ?? null,
      date: localStart?.date ?? toLocalTime(new Date(), timeZone).date,
      time: localStart?.time ?? null,
      durationMinutes: defaults.durationMinutes,
      price: getDefaultPrice(preselected),
      format: LessonFormat.Uroko,
    },
  });
  const { handleSubmit, setError, formState } = form;

  const { mutate, isPending } = useMutation(
    orpc.lesson.create.mutationOptions({
      onSuccess: ({ id }) => {
        router.push(`${routes.lessons}/${id}`);
        return queryClient.invalidateQueries({ queryKey: orpc.lesson.key() });
      },
      onError: (error) => {
        const isFormatError = isDefinedError(error) && error.data.code === LessonErrorCode.GroupTooLarge;
        setError(isFormatError ? "format" : "root", { message: toErrorMessage(error) });
      },
    }),
  );

  return (
    <Card padding="lg" className="max-w-2xl">
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit(({ audience: key, date, time, ...input }) =>
          mutate({ ...input, ...parseAudienceKey(key), startsAt: toMoment({ date, time }, timeZone) }),
        )}
      >
        <Column gap="xl">
          <FormError>{formState.errors.root?.message}</FormError>
          <LessonFields form={form} />
          <SubmitButton loading={isPending} className="self-start">
            {t("submit")}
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
