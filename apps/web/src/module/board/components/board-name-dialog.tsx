"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type CreateBoardInputType, createBoardInputSchema } from "@workspace/contract/board/board.schema";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";

type BoardNameFormProps = {
  defaultName?: string;
  submitLabel: string;
  onSubmit: (name: string) => Promise<unknown>;
};

type BoardNameDialogProps = BoardNameFormProps & {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
};

export function BoardNameDialog({ isOpen, onClose, title, description, ...form }: BoardNameDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <BoardNameForm {...form} />
      </DialogContent>
    </Dialog>
  );
}

function BoardNameForm({ defaultName = "", submitLabel, onSubmit }: BoardNameFormProps) {
  const t = useTranslations("board.form");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const { control, handleSubmit, setError, formState } = useForm<CreateBoardInputType>({
    resolver: zodResolver(createBoardInputSchema, { error: toIssueText }),
    defaultValues: { name: defaultName },
  });

  async function submit({ name }: CreateBoardInputType) {
    try {
      await onSubmit(name);
    } catch (error) {
      setError("root", { message: toErrorMessage(error) });
    }
  }

  return (
    <form method="post" noValidate onSubmit={handleSubmit(submit)}>
      <Column gap="lg">
        <FormError>{formState.errors.root?.message}</FormError>
        <TextField control={control} name="name" label={t("name")} autoComplete="off" autoFocus />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={formState.isSubmitting} />}>
            {t("cancel")}
          </DialogClose>
          <SubmitButton loading={formState.isSubmitting}>{submitLabel}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
