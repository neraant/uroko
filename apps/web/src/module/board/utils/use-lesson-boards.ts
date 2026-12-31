import { useSuspenseQuery } from "@tanstack/react-query";
import {
  getLessonChannel,
  LESSON_BOARDS_CHANGED_EVENT,
  type LessonBoardsDtoType,
} from "@workspace/contract/board/lesson-board.schema";
import { orpc } from "@/shared/orpc/orpc.client";
import { useChannel } from "@/shared/realtime/use-channel";

export function useLessonBoards(lessonId: string, options?: { keepWhenHidden: boolean }): LessonBoardsDtoType {
  const { data, refetch } = useSuspenseQuery(orpc.board.listInLesson.queryOptions({ input: { lessonId } }));
  useChannel(getLessonChannel(lessonId), {
    onEvent: ({ type }) => type === LESSON_BOARDS_CHANGED_EVENT && void refetch(),
    onSync: () => void refetch(),
    ...options,
  });
  return data;
}
