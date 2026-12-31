"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { BoardListItemType } from "@workspace/contract/board/board.schema";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/design-system/components/ui/alert-dialog";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type DeleteBoardDialogProps = {
  board: BoardListItemType;
  isOpen: boolean;
  onClose: () => void;
};

export function DeleteBoardDialog({ board: { id, kind, name, lessonCount }, isOpen, onClose }: DeleteBoardDialogProps) {
  const t = useTranslations("board");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation(
    orpc.board.delete.mutationOptions({
      onSuccess: () => {
        queryClient.removeQueries({ queryKey: orpc.board.get.key({ input: { id } }) });
        return Promise.all([
          queryClient.invalidateQueries({ queryKey: orpc.board.list.key() }),
          queryClient.invalidateQueries({ queryKey: orpc.board.listInLesson.key() }),
        ]);
      },
    }),
  );

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">{t(`deletion.${kind}.title`, { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t(`deletion.${kind}.description`)}</AlertDialogDescription>
          {lessonCount > 0 && <Banner variant="warning" title={t("deletion.inLessons", { count: lessonCount })} />}
        </AlertDialogHeader>
        {error && <FormError>{toErrorMessage(error)}</FormError>}
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" disabled={isPending} />}>
            {t("form.cancel")}
          </AlertDialogClose>
          <SubmitButton type="button" variant="destructive" loading={isPending} onClick={() => mutate({ id })}>
            {t("deletion.submit")}
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
