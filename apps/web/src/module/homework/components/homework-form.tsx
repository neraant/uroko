"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  type CreateHomeworkInputType,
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
import { useForm, useWatch } from "react-hook-form";
import { AudienceFields } from "@/module/homework/components/audience-fields";
import { LinksField } from "@/module/homework/components/links-field";
import {
  type HomeworkFormType,
  homeworkFormSchema,
  toHomeworkInput,
} from "@/module/homework/schema/homework-form.schema";
import { getErrorField } from "@/module/homework/utils/homework-form.error";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { toLocalTime } from "@/shared/format/zoned-time.format";
import { useIssueText } from "@/shared/i18n/use-issue-text";

type HomeworkFormProps = {
  defaultValues: HomeworkFormType;
  homework?: Pick<HomeworkDtoType, "view" | "works">;
  cancelHref: string;
  onSubmit: (input: CreateHomeworkInputType) => Promise<unknown>;
};

export function HomeworkForm({ defaultValues, homework, cancelHref, onSubmit }: HomeworkFormProps) {
  const t = useTranslations("homework.form");
  const timeZone = useTimeZone() ?? "UTC";
  const now = useNow();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const form = useForm<HomeworkFormType>({
    resolver: zodResolver(homeworkFormSchema, { error: toIssueText }),
    defaultValues,
  });
  const { control, formState, handleSubmit, setError } = form;
  const dueDate = useWatch({ control, name: "dueDate" });
  const view = homework?.view ?? HomeworkView.Draft;

  const save = (isAssigned: boolean) =>
    handleSubmit((values) =>
      onSubmit(toHomeworkInput(values, isAssigned, timeZone)).catch((error: unknown) =>
        setError(getErrorField(error), { message: toErrorMessage(error) }),
      ),
    );

  return (
    <Card>
      <form method="post" noValidate onSubmit={save(false)}>
        <Column gap="lg">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="title" label={t("title")} autoComplete="off" />
          <TextareaField control={control} name="description" label={t("description")} rows={6} />
          <LinksField form={form} />
          {view !== HomeworkView.Template && (
            <>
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
              <Button disabled={formState.isSubmitting} onClick={save(true)}>
                {t("assign")}
              </Button>
            )}
            <Button
              type="submit"
              variant={view === HomeworkView.Draft ? "outline" : "default"}
              disabled={formState.isSubmitting}
            >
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
