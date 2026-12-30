import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { type SummaryFormType, summaryFormSchema } from "@/module/lesson/schema/summary-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type SummaryFormProps = {
  lessonId: string;
  summary: string | null;
};

export function SummaryForm({ lessonId, summary }: SummaryFormProps) {
  const t = useTranslations("lesson.attendance");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { control, handleSubmit, reset, setError, formState } = useForm<SummaryFormType>({
    resolver: zodResolver(summaryFormSchema, { error: useIssueText() }),
    values: { summary: summary ?? "" },
    resetOptions: { keepDirtyValues: true },
  });
  const { mutate, isPending } = useMutation(
    orpc.lesson.saveSummary.mutationOptions({
      onSuccess: async (_, saved) => {
        reset({ summary: saved.summary ?? "" });
        toast.add({ type: "success", title: t("summarySaved") });
        await queryClient.invalidateQueries({ queryKey: orpc.lesson.get.key({ input: { id: lessonId } }) });
      },
      onError: (error) => setError("root", { message: toErrorMessage(error) }),
    }),
  );

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit((values) => mutate({ id: lessonId, summary: values.summary || null }))}
    >
      <Column gap="md">
        <FormError>{formState.errors.root?.message}</FormError>
        <TextareaField
          control={control}
          name="summary"
          label={t("summary")}
          description={t("summaryHint")}
          rows={4}
          readOnly={isPending}
        />
        <SubmitButton loading={isPending} disabled={!formState.isDirty} className="self-start">
          {t("saveSummary")}
        </SubmitButton>
      </Column>
    </form>
  );
}
