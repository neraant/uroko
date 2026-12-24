"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type CreateExampleInputType, createExampleInputSchema } from "@workspace/contract/example/example.schema";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useForm } from "react-hook-form";
import { exampleTexts } from "@/module/example/const/texts.const";
import { toExampleFormError, toExampleIssueText } from "@/module/example/utils/example-form.error";
import { orpc } from "@/shared/orpc/orpc.client";

export function CreateExampleForm() {
  const queryClient = useQueryClient();
  const { control, handleSubmit, reset, setError, formState } = useForm<CreateExampleInputType>({
    resolver: zodResolver(createExampleInputSchema, { error: toExampleIssueText }),
    defaultValues: { title: "" },
  });
  const { mutate, isPending } = useMutation(
    orpc.example.create.mutationOptions({
      onSuccess: () => {
        reset();
        return queryClient.invalidateQueries({ queryKey: orpc.example.list.key() });
      },
      onError: (error) => setError(...toExampleFormError(error)),
    }),
  );

  return (
    <Card>
      <form method="post" noValidate onSubmit={handleSubmit((values) => mutate(values))}>
        <Column gap="md">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="title" label={exampleTexts.fields.title} autoComplete="off" />
          <SubmitButton loading={isPending} className="self-start">
            {exampleTexts.create.submit}
          </SubmitButton>
        </Column>
      </form>
    </Card>
  );
}
