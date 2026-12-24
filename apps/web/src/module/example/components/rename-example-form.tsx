"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  type ExampleDtoType,
  type RenameExampleInputType,
  renameExampleInputSchema,
} from "@workspace/contract/example/example.schema";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { isTitleTaken } from "@/module/example/utils/example-form.error";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type RenameExampleFormProps = {
  example: ExampleDtoType;
  onClose: () => void;
};

export function RenameExampleForm({ example, onClose }: RenameExampleFormProps) {
  const t = useTranslations("example");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const { control, handleSubmit, setError, formState } = useForm<RenameExampleInputType>({
    resolver: zodResolver(renameExampleInputSchema, { error: toIssueText }),
    defaultValues: { id: example.id, title: example.title },
  });
  const { mutate, isPending } = useMutation(
    orpc.example.rename.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.example.list.key() });
        onClose();
      },
      onError: (error) => setError(isTitleTaken(error) ? "title" : "root", { message: toErrorMessage(error) }),
    }),
  );

  return (
    <form method="post" noValidate onSubmit={handleSubmit((values) => mutate(values))}>
      <Column gap="md">
        <FormError>{formState.errors.root?.message}</FormError>
        <TextField control={control} name="title" label={t("fields.newTitle")} autoComplete="off" autoFocus />
        <Row gap="sm">
          <SubmitButton loading={isPending}>{t("rename.submit")}</SubmitButton>
          <Button variant="outline" disabled={isPending} onClick={onClose}>
            {t("rename.cancel")}
          </Button>
        </Row>
      </Column>
    </form>
  );
}
