import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
  DialogTrigger,
} from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { type MeetLinkFormType, meetLinkFormSchema } from "@/module/call/schema/meet-link-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type MeetLinkDialogProps = { lessonId: string; meetUrl: string | null; action: string };

export function MeetLinkDialog({ action, ...form }: MeetLinkDialogProps) {
  const t = useTranslations("call.meet");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="outline" />}>{action}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <MeetLinkForm {...form} onSaved={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

type MeetLinkFormProps = Omit<MeetLinkDialogProps, "action"> & { onSaved: () => void };

function MeetLinkForm({ lessonId, meetUrl, onSaved }: MeetLinkFormProps) {
  const t = useTranslations("call.meet");
  const queryClient = useQueryClient();
  const toErrorMessage = useErrorMessage();
  const { control, handleSubmit, setError, formState } = useForm<MeetLinkFormType>({
    resolver: zodResolver(meetLinkFormSchema, { error: useIssueText() }),
    defaultValues: { meetUrl: meetUrl ?? "" },
  });
  const { mutate, isPending } = useMutation(
    orpc.lesson.setMeetLink.mutationOptions({
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: orpc.call.key() }),
          queryClient.invalidateQueries({ queryKey: orpc.lesson.key() }),
        ]);
        onSaved();
      },
      onError: (error) => setError("root", { message: toErrorMessage(error) }),
    }),
  );

  return (
    <form method="post" noValidate onSubmit={handleSubmit((values) => mutate({ id: lessonId, ...values }))}>
      <Column gap="lg">
        <FormError>{formState.errors.root?.message}</FormError>
        <TextField
          control={control}
          name="meetUrl"
          label={t("link")}
          type="url"
          inputMode="url"
          placeholder="https://meet.google.com/abc-defg-hij"
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t("cancel")}</DialogClose>
          <SubmitButton loading={isPending}>{t("save")}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
