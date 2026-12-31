"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { ArrowLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, use, useState } from "react";
import { browser } from "react-dom";
import { Board } from "@/module/board/components/board";
import { LessonBoardList } from "@/module/board/components/lesson-board-list";
import { LessonBoardSwitches } from "@/module/board/components/lesson-board-switches";
import { LessonBoards } from "@/module/board/components/lesson-boards";
import type { PendingImageType } from "@/module/board/utils/use-pending-image";
import { useLessonBoards } from "@/module/board/utils/use-lesson-boards";

type CallBoardsProps = {
  lessonId: string;
  pendingImage?: PendingImageType;
};

export function CallBoards({ lessonId, pendingImage }: CallBoardsProps) {
  use(browser());
  const t = useTranslations("board.lesson");
  const lessonBoards = useLessonBoards(lessonId, { keepWhenHidden: true });
  const [openedId, setOpenedId] = useState<string>();
  const opened = lessonBoards.boards.find(({ id }) => id === openedId);

  if (!opened) {
    return (
      <>
        {pendingImage && (
          <Banner
            role="status"
            variant="info"
            title={t("chooseForImage")}
            className="mb-4"
            actions={
              <Button variant="outline" size="sm" onClick={pendingImage.onDone}>
                {t("cancelImage")}
              </Button>
            }
          />
        )}
        <LessonBoardList lessonId={lessonId} {...lessonBoards} onOpen={setOpenedId} />
      </>
    );
  }
  return (
    <Column className="-m-4 min-h-0 flex-1 p-2">
      {lessonBoards.isTutor && (
        <LessonBoardSwitches lessonId={lessonId} board={opened} isLessonOver={lessonBoards.isLessonOver} />
      )}
      <Suspense fallback={<Board.Skeleton />}>
        <Board
          key={opened.id}
          id={opened.id}
          pendingImage={pendingImage}
          panelAction={
            <Button
              variant="ghost"
              size="icon-sm"
              autoFocus
              aria-label={t("backToList")}
              onClick={() => setOpenedId(undefined)}
            >
              <ArrowLeftIcon aria-hidden />
            </Button>
          }
        />
      </Suspense>
    </Column>
  );
}

CallBoards.Skeleton = LessonBoards.Skeleton;
