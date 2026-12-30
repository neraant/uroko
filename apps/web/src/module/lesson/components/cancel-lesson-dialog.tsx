"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import type { LessonDtoType } from "@workspace/contract/lesson/lesson.schema";
import { CheckboxField } from "@workspace/design-system/components/forms/checkbox-field";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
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
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ScopeField } from "@/module/lesson/components/scope-field";
import { type CancelLessonFormType, cancelLessonFormSchema } from "@/module/lesson/schema/lesson-dialog-form.schema";
import { useRefreshLesson } from "@/module/lesson/utils/use-refresh-lesson";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type CancelLessonDialogProps = {
  lesson: LessonDtoType;
};

export function CancelLessonDialog({ lesson }: CancelLessonDialogProps) {
  const t = useTranslations("lesson.cancel");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="outline" />}>{t("open")}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>
        <CancelLessonForm lesson={lesson} onSaved={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function CancelLessonForm({ lesson, onSaved }: CancelLessonDialogProps & { onSaved: () => void }) {
  const t = useTranslations("lesson");
  const toErrorMessage = useErrorMessage();
  const refreshLesson = useRefreshLesson();
  const { control, handleSubmit, setError, formState } = useForm<CancelLessonFormType>({
    resolver: zodResolver(cancelLessonFormSchema, { error: useIssueText() }),
    defaultValues: { scope: ChangeScope.Lesson, reason: "", isCharged: false },
  });
  const isOneLesson = useWatch({ control, name: "scope" }) === ChangeScope.Lesson;
  const { mutate, isPending } = useMutation(
    orpc.lesson.cancel.mutationOptions({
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
      onSubmit={handleSubmit(({ isCharged, ...values }) =>
        mutate({ id: lesson.id, ...values, isCharged: isCharged && isOneLesson }),
      )}
    >
      <Column gap="lg">
        <FormError>{formState.errors.root?.message}</FormError>
        <ScopeField control={control} name="scope" label={t("cancel.scope")} lesson={lesson} />
        <TextareaField
          control={control}
          name="reason"
          label={t("dialog.reason")}
          description={t("dialog.reasonHint")}
        />
        {isOneLesson && (
          <CheckboxField
            control={control}
            name="isCharged"
            label={t("cancel.charge")}
            description={t("cancel.chargeHint")}
          />
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t("dialog.back")}</DialogClose>
          <SubmitButton variant="destructive" loading={isPending}>
            {t("cancel.submit")}
          </SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
