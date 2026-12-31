import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LessonBoardDtoType } from "@workspace/contract/board/lesson-board.schema";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { toast } from "@workspace/design-system/components/ui/toast";
import { XIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { LessonBoardSwitches } from "@/module/board/components/lesson-board-switches";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const NAME_STYLE = "min-w-0 flex-1 rounded-sm text-left text-sm font-semibold break-words underline focus-ring";

type LessonBoardItemProps = {
  lessonId: string;
  board: LessonBoardDtoType;
  isTutor: boolean;
  isLessonOver: boolean;
  onOpen?: (id: string) => void;
};

export function LessonBoardItem({ lessonId, board, isTutor, isLessonOver, onOpen }: LessonBoardItemProps) {
  const { id, name } = board;
  const t = useTranslations("board.lesson");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const detach = useMutation(
    orpc.board.detach.mutationOptions({
      onSuccess: () => {
        toast.add({ type: "success", title: t("removed") });
        return Promise.all([
          queryClient.invalidateQueries({ queryKey: orpc.board.listInLesson.key() }),
          queryClient.invalidateQueries({ queryKey: orpc.board.list.key() }),
        ]);
      },
      onError: (error) => toast.add({ type: "error", title: toErrorMessage(error) }),
    }),
  );

  return (
    <Card as="li" gap="md">
      <Row justify="between" wrap={false}>
        {onOpen ? (
          <button type="button" className={NAME_STYLE} onClick={() => onOpen(id)}>
            {name}
          </button>
        ) : (
          <Link href={`${routes.boards}/${id}`} className={NAME_STYLE}>
            {name}
          </Link>
        )}
        {isTutor && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("remove", { name })}
            disabled={detach.isPending}
            onClick={() => detach.mutate({ id, lessonId })}
          >
            <XIcon aria-hidden />
          </Button>
        )}
      </Row>
      {isTutor && <LessonBoardSwitches lessonId={lessonId} board={board} isLessonOver={isLessonOver} />}
    </Card>
  );
}
