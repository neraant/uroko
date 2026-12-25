"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { useForm } from "react-hook-form";
import { type NotesFormType, notesFormSchema } from "@/module/student/schema/notes-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type StudentNotesProps = {
  id: string;
};

export function StudentNotes({ id }: StudentNotesProps) {
  use(browser());
  const t = useTranslations("student.notes");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const { data: student } = useSuspenseQuery(orpc.student.get.queryOptions({ input: { id } }));
  const { control, handleSubmit, reset, setError, formState } = useForm<NotesFormType>({
    resolver: zodResolver(notesFormSchema, { error: toIssueText }),
    values: { notes: student.notes ?? "" },
    resetOptions: { keepDirtyValues: true },
  });
  const { mutate, isPending } = useMutation(
    orpc.student.update.mutationOptions({
      onSuccess: (saved) => {
        queryClient.setQueryData(orpc.student.get.queryKey({ input: { id } }), saved);
        reset({ notes: saved.notes ?? "" });
        toast.add({ type: "success", title: t("saved") });
      },
      onError: (error) => setError("root", { message: toErrorMessage(error) }),
    }),
  );

  return (
    <form method="post" noValidate onSubmit={handleSubmit(({ notes }) => mutate({ id, notes: notes || null }))}>
      <Column gap="lg">
        <Banner title={t("private")} />
        <FormError>{formState.errors.root?.message}</FormError>
        <TextareaField
          control={control}
          name="notes"
          label={t("label")}
          placeholder={t("placeholder")}
          rows={10}
          readOnly={isPending}
        />
        <SubmitButton loading={isPending} disabled={!formState.isDirty} className="self-start">
          {t("submit")}
        </SubmitButton>
      </Column>
    </form>
  );
}

function StudentNotesSkeleton() {
  return (
    <Column gap="lg" aria-hidden>
      <Skeleton className="h-11 w-full rounded-xl" />
      <Skeleton className="h-60 w-full rounded-lg" />
    </Column>
  );
}

StudentNotes.Skeleton = StudentNotesSkeleton;
