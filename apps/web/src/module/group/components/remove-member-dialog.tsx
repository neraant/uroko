"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { GroupMemberDtoType } from "@workspace/contract/group/group.schema";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/design-system/components/ui/alert-dialog";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type RemoveMemberDialogProps = {
  groupId: string;
  member: GroupMemberDtoType;
  isOpen: boolean;
  onClose: () => void;
};

export function RemoveMemberDialog({ groupId, member, isOpen, onClose }: RemoveMemberDialogProps) {
  const t = useTranslations("group");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation(
    orpc.group.removeMember.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.group.key() });
        onClose();
      },
    }),
  );

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("removeMember.title", { name: member.name })}</AlertDialogTitle>
          <AlertDialogDescription>{t("removeMember.description")}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormError>{error && toErrorMessage(error)}</FormError>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{t("form.cancel")}</AlertDialogClose>
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={() => mutate({ id: groupId, studentId: member.studentId })}
          >
            {t("removeMember.submit")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
