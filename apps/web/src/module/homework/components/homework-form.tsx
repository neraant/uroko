"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type CreateHomeworkInputType, createHomeworkInputSchema } from "@workspace/contract/homework/homework.schema";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { LinksField } from "@/module/homework/components/links-field";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";

type HomeworkFormProps = {
  defaultValues: CreateHomeworkInputType;
  submitLabel: string;
  cancelHref: string;
  isPending: boolean;
  error: unknown;
  onSubmit: (values: CreateHomeworkInputType) => void;
};

export function HomeworkForm({
  defaultValues,
  submitLabel,
  cancelHref,
  isPending,
  error,
  onSubmit,
}: HomeworkFormProps) {
  const t = useTranslations("homework.form");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const form = useForm<CreateHomeworkInputType>({
    resolver: zodResolver(createHomeworkInputSchema, { error: toIssueText }),
    defaultValues,
  });

  return (
    <Card>
      <form method="post" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <Column gap="lg">
          <FormError>{error ? toErrorMessage(error) : undefined}</FormError>
          <TextField control={form.control} name="title" label={t("title")} autoComplete="off" />
          <TextareaField control={form.control} name="description" label={t("description")} rows={6} />
          <LinksField form={form} />
          <Row gap="sm">
            <SubmitButton loading={isPending}>{submitLabel}</SubmitButton>
            <Link href={cancelHref} className={cn(buttonVariants({ variant: "outline" }))}>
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
      <Skeleton className="h-10 w-32" />
    </Card>
  );
}

HomeworkForm.Skeleton = HomeworkFormSkeleton;
