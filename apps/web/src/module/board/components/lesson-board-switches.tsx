import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LessonBoardDtoType } from "@workspace/contract/board/lesson-board.schema";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { BoardSwitch } from "@/module/board/components/board-switch";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type LessonBoardSwitchesProps = {
  lessonId: string;
  board: LessonBoardDtoType;
  isLessonOver: boolean;
};

export function LessonBoardSwitches({ lessonId, board, isLessonOver }: LessonBoardSwitchesProps) {
  const t = useTranslations("board.lesson");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { mutate, isPending, variables } = useMutation(
    orpc.board.updateInLesson.mutationOptions({
      onError: (error) => toast.add({ type: "error", title: toErrorMessage(error) }),
      onSettled: () => queryClient.invalidateQueries({ queryKey: orpc.board.listInLesson.key() }),
    }),
  );
  const { id, isOpenToStudents, isDrawableAfterLesson, isDrawingEnabled } = {
    ...board,
    ...(isPending ? variables : {}),
  };

  return (
    <>
      <BoardSwitch
        label={t("open")}
        isOn={isOpenToStudents}
        isPending={isPending}
        onChange={(isOn) => mutate({ id, lessonId, isOpenToStudents: isOn })}
      />
      {isLessonOver && isOpenToStudents && (
        <BoardSwitch
          label={t("drawAfter")}
          hint={isDrawableAfterLesson && !isDrawingEnabled ? t("drawingIsOff") : undefined}
          isOn={isDrawableAfterLesson}
          isPending={isPending}
          onChange={(isOn) => mutate({ id, lessonId, isDrawableAfterLesson: isOn })}
        />
      )}
    </>
  );
}
