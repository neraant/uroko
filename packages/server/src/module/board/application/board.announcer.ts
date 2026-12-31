import { getBoardChannel } from "@workspace/contract/board/board.schema";
import {
  BOARD_RIGHTS_CHANGED_EVENT,
  getLessonChannel,
  LESSON_BOARDS_CHANGED_EVENT,
} from "@workspace/contract/board/lesson-board.schema";
import type { BoardAccess } from "#src/module/board/application/board.access";
import type { OpenedLessonType, StudentPortType } from "#src/module/board/application/port/board.port";
import { announceAccessChange } from "#src/shared/realtime/channel.access";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

type AudienceType = { tutorId: string; lessons: OpenedLessonType[] };

export class BoardAnnouncer {
  constructor(
    private readonly access: BoardAccess,
    private readonly students: () => StudentPortType,
    private readonly realtime: Pick<RealtimePortType, "publish">,
  ) {}

  async announceDrawing(boardIds: string[]): Promise<void> {
    this.access.forgetRights();
    await Promise.all(
      boardIds.map((id) => this.realtime.publish(getBoardChannel(id), { type: BOARD_RIGHTS_CHANGED_EVENT })),
    );
  }

  async announceLessonBoards(lessonIds: string[]): Promise<void> {
    await Promise.all(
      lessonIds.map((id) => this.realtime.publish(getLessonChannel(id), { type: LESSON_BOARDS_CHANGED_EVENT })),
    );
  }

  async announceAccess(boardId: string, { tutorId, lessons }: AudienceType): Promise<void> {
    await this.announceDrawing([boardId]);
    await this.announceLessonBoards(lessons.map(({ lesson }) => lesson.id));

    const studentIds = new Set(lessons.flatMap(({ lesson }) => lesson.participants.map(({ studentId }) => studentId)));
    const students = await this.students().listOfTutor(tutorId, [...studentIds]);
    const userIds = students.flatMap(({ userId }) => userId ?? []);
    await Promise.all(userIds.map((userId) => announceAccessChange(this.realtime, userId)));
  }
}
