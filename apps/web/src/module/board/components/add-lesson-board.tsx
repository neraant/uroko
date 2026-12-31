"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BoardKind, type BoardKindType, type BoardListItemType } from "@workspace/contract/board/board.schema";
import { Button } from "@workspace/design-system/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@workspace/design-system/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/design-system/components/ui/dropdown-menu";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { LayoutTemplateIcon, PlusIcon, PresentationIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { BoardNameDialog } from "@/module/board/components/board-name-dialog";
import { BoardPicker } from "@/module/board/components/board-picker";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type AddLessonBoardProps = {
  lessonId: string;
  attachedIds: string[];
};

export function AddLessonBoard({ lessonId, attachedIds }: AddLessonBoardProps) {
  const t = useTranslations("board");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const [isNaming, setIsNaming] = useState(false);
  const [pickedKind, setPickedKind] = useState<BoardKindType>(BoardKind.Board);
  const [isPicking, setIsPicking] = useState(false);

  const finish = {
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orpc.board.listInLesson.key() }),
        queryClient.invalidateQueries({ queryKey: orpc.board.list.key(), refetchType: "none" }),
      ]);
      setIsNaming(false);
      setIsPicking(false);
    },
  };
  const create = useMutation(orpc.board.create.mutationOptions(finish));
  const copy = useMutation(orpc.board.copy.mutationOptions(finish));
  const attach = useMutation(orpc.board.attach.mutationOptions(finish));
  const pickError = attach.error ?? copy.error;

  function startPicking(kind: BoardKindType) {
    attach.reset();
    copy.reset();
    setPickedKind(kind);
    setIsPicking(true);
  }

  function pick({ id, kind, name }: BoardListItemType) {
    if (kind === BoardKind.Template) {
      copy.mutate({ id, name, kind: BoardKind.Board, lessonId });
    } else {
      attach.mutate({ id, lessonId });
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" className="self-start" />}>
          <PlusIcon aria-hidden />
          {t("lesson.add.open")}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onClick={() => setIsNaming(true)}>
            <PlusIcon />
            {t("create.open")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => startPicking(BoardKind.Board)}>
            <PresentationIcon />
            {t("lesson.add.board")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => startPicking(BoardKind.Template)}>
            <LayoutTemplateIcon />
            {t("lesson.add.template")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <BoardNameDialog
        isOpen={isNaming}
        onClose={() => setIsNaming(false)}
        title={t("create.title")}
        description={t("lesson.add.hidden")}
        submitLabel={t("create.submit")}
        onSubmit={(name) => create.mutateAsync({ name, lessonId })}
      />
      <Dialog open={isPicking} onOpenChange={setIsPicking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(`lesson.add.${pickedKind}`)}</DialogTitle>
          </DialogHeader>
          {pickError && <FormError>{toErrorMessage(pickError)}</FormError>}
          <SectionErrorBoundary>
            <Suspense fallback={<BoardPicker.Skeleton />}>
              <BoardPicker
                kind={pickedKind}
                attachedIds={attachedIds}
                isPending={attach.isPending || copy.isPending}
                onPick={pick}
              />
            </Suspense>
          </SectionErrorBoundary>
        </DialogContent>
      </Dialog>
    </>
  );
}
