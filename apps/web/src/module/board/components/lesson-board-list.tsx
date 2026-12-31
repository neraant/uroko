import type { LessonBoardsDtoType } from "@workspace/contract/board/lesson-board.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { AddLessonBoard } from "@/module/board/components/add-lesson-board";
import { LessonBoardItem } from "@/module/board/components/lesson-board-item";

type LessonBoardListProps = LessonBoardsDtoType & {
  lessonId: string;
  onOpen?: (id: string) => void;
};

export function LessonBoardList({ lessonId, boards, isTutor, isLessonOver, onOpen }: LessonBoardListProps) {
  const t = useTranslations("board.lesson");

  return (
    <Column>
      {boards.length === 0 && (
        <Typography variant="text-sm" color="muted">
          {isTutor ? t("emptyTutor") : t("empty")}
        </Typography>
      )}
      {boards.length > 0 && (
        <Column as="ul" gap="sm">
          {boards.map((board) => (
            <LessonBoardItem
              key={board.id}
              lessonId={lessonId}
              board={board}
              isTutor={isTutor}
              isLessonOver={isLessonOver}
              onOpen={onOpen}
            />
          ))}
        </Column>
      )}
      {isTutor && <AddLessonBoard lessonId={lessonId} attachedIds={boards.map(({ id }) => id)} />}
    </Column>
  );
}
