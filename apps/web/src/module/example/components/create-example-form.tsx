"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type CreateExampleInputType, createExampleInputSchema } from "@workspace/contract/example/example.schema";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { isTitleTaken } from "@/module/example/utils/example-form.error";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

export function CreateExampleForm() {
  const t = useTranslations("example");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const { control, handleSubmit, reset, setError, formState } = useForm<CreateExampleInputType>({
    resolver: zodResolver(createExampleInputSchema, { error: toIssueText }),
    defaultValues: { title: "" },
  });
  const { mutate, isPending } = useMutation(
    orpc.example.create.mutationOptions({
      onSuccess: () => {
        reset();
        return queryClient.invalidateQueries({ queryKey: orpc.example.list.key() });
      },
      onError: (error) => setError(isTitleTaken(error) ? "title" : "root", { message: toErrorMessage(error) }),
    }),
  );

  return (
    <Card>
      <form method="post" noValidate onSubmit={handleSubmit((values) => mutate(values))}>
        <Column gap="md">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="title" label={t("fields.title")} autoComplete="off" />
          <SubmitButton loading={isPending} className="self-start">
            {t("create.submit")}
          </SubmitButton>
        </Column>
      </form>
    </Card>
  );
}
