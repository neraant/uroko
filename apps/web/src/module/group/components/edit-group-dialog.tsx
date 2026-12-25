"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { GroupDtoType } from "@workspace/contract/group/group.schema";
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
import { PencilIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { GroupFields } from "@/module/group/components/group-fields";
import { type GroupFormType, groupFormSchema } from "@/module/group/schema/group-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type EditGroupProps = {
  group: GroupDtoType;
};

export function EditGroupDialog({ group }: EditGroupProps) {
  const t = useTranslations("group.edit");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <PencilIcon />
        {t("open")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>
        <EditGroupForm group={group} onSaved={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function EditGroupForm({ group, onSaved }: EditGroupProps & { onSaved: () => void }) {
  const t = useTranslations("group");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const form = useForm<GroupFormType>({
    resolver: zodResolver(groupFormSchema, { error: toIssueText }),
    defaultValues: {
      name: group.name,
      subject: group.subject ?? "",
      lessonPrice: group.lessonPrice,
      currency: group.currency,
    },
  });
  const { mutate, isPending } = useMutation(
    orpc.group.update.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.group.key() });
        onSaved();
      },
      onError: (error) => form.setError("root", { message: toErrorMessage(error) }),
    }),
  );

  return (
    <FormProvider {...form}>
      <form
        method="post"
        noValidate
        onSubmit={form.handleSubmit(({ subject, ...fields }) =>
          mutate({ id: group.id, subject: subject || null, ...fields }),
        )}
      >
        <Column gap="lg">
          <FormError>{form.formState.errors.root?.message}</FormError>
          <GroupFields />
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t("form.cancel")}</DialogClose>
            <SubmitButton loading={isPending}>{t("edit.submit")}</SubmitButton>
          </DialogFooter>
        </Column>
      </form>
    </FormProvider>
  );
}
