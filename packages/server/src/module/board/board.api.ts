import { ChannelKind } from "@workspace/contract/shared/realtime.schema";
import { type DatabaseType, type DbClientType, runAfterCommit, type TransactionType } from "@workspace/database/client";
import { AddBoardImageUseCase } from "#src/module/board/application/add-board-image.use-case";
import { AttachBoardUseCase } from "#src/module/board/application/attach-board.use-case";
import { BoardAccess } from "#src/module/board/application/board.access";
import { BoardAnnouncer } from "#src/module/board/application/board.announcer";
import { BoardCompactor } from "#src/module/board/application/board.compactor";
import { CopyBoardUseCase } from "#src/module/board/application/copy-board.use-case";
import { CreateBoardUseCase } from "#src/module/board/application/create-board.use-case";
import { DeleteBoardUseCase } from "#src/module/board/application/delete-board.use-case";
import { DetachBoardUseCase } from "#src/module/board/application/detach-board.use-case";
import { GetBoardDrawingUseCase } from "#src/module/board/application/get-board-drawing.use-case";
import { GetBoardUseCase } from "#src/module/board/application/get-board.use-case";
import { LessonBoardAccess } from "#src/module/board/application/lesson-board.access";
import { ListBoardsUseCase } from "#src/module/board/application/list-boards.use-case";
import { ListLessonBoardsUseCase } from "#src/module/board/application/list-lesson-boards.use-case";
import type { GroupPortType, StudentPortType } from "#src/module/board/application/port/board.port";
import { ReadBoardUseCase } from "#src/module/board/application/read-board.use-case";
import { RenameBoardUseCase } from "#src/module/board/application/rename-board.use-case";
import { SaveBoardChangeUseCase } from "#src/module/board/application/save-board-change.use-case";
import { SetBoardDrawingUseCase } from "#src/module/board/application/set-board-drawing.use-case";
import { UpdateLessonBoardUseCase } from "#src/module/board/application/update-lesson-board.use-case";
import {
  BoardDrizzleRepository,
  createBoardChangeTransaction,
  createBoardCopyTransaction,
  createBoardImageTransaction,
  createBoardTransaction,
} from "#src/module/board/infrastructure/board.drizzle.repository";
import { countBoardsOfTutor, countBoardsOpenToStudents } from "#src/module/board/infrastructure/board-loss.query";
import { createBoardRouter } from "#src/module/board/transport/board.router";
import type { LessonApiType } from "#src/module/lesson/lesson.api";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppEventType } from "#src/shared/event/app.event";
import type { FilePortType } from "#src/shared/file/file.port";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { ServicesType } from "#src/shared/service/service.factory";

type BoardModuleDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  services: Pick<ServicesType, "realtime">;
  modules: () => {
    lesson: { api: LessonApiType };
    student: { api: StudentPortType & Pick<StudentApiType, "listOfUser"> };
    group: { api: GroupPortType };
    file: { api: { bindTo: (tx: TransactionType) => FilePortType } };
  };
};

export function createBoardModule({ db, logger, services, modules }: BoardModuleDepsType) {
  const boards = new BoardDrizzleRepository(db);
  const accessOn = (client: DbClientType) =>
    new BoardAccess(new BoardDrizzleRepository(client), () => modules().lesson.api.bindTo(client));
  const access = accessOn(db);
  const compactor = new BoardCompactor(createBoardTransaction(db));
  const lessons = () => modules().lesson.api;
  const students = () => modules().student.api;
  const lessonAccess = new LessonBoardAccess(lessons);
  const announcer = new BoardAnnouncer(access, students, services.realtime);
  const changeTransaction = createBoardChangeTransaction(db);
  const forgetRights = (_event: AppEventType, tx: TransactionType) =>
    runAfterCommit(tx, "board.forgetRights", () => {
      access.forgetRights();
      return Promise.resolve();
    });

  const publishStatusChange = async ({ lessonId }: { lessonId: string }, tx: TransactionType) => {
    const boardIds = await new BoardDrizzleRepository(tx).listBoardIds(lessonId);
    if (boardIds.length > 0) {
      await runAfterCommit(tx, `board.lessonStatus:${lessonId}`, async () => {
        await announcer.announceDrawing(boardIds);
        await announcer.announceLessonBoards([lessonId]);
      });
    }
  };

  return {
    api: {},
    router: createBoardRouter({
      listBoards: new ListBoardsUseCase(boards),
      createBoard: new CreateBoardUseCase(changeTransaction, lessonAccess, announcer),
      getBoard: new GetBoardUseCase(access),
      renameBoard: new RenameBoardUseCase(boards),
      copyBoard: new CopyBoardUseCase(
        createBoardCopyTransaction(db, (tx) => modules().file.api.bindTo(tx)),
        lessonAccess,
        announcer,
      ),
      deleteBoard: new DeleteBoardUseCase(boards, lessons, announcer),
      readBoard: new ReadBoardUseCase(boards, access),
      saveBoardChange: new SaveBoardChangeUseCase(boards, access, compactor, services.realtime, logger),
      addBoardImage: new AddBoardImageUseCase(
        access,
        createBoardImageTransaction(db, (tx) => modules().file.api.bindTo(tx)),
      ),
      listLessonBoards: new ListLessonBoardsUseCase(lessonAccess, boards),
      attachBoard: new AttachBoardUseCase(lessonAccess, boards, announcer),
      updateLessonBoard: new UpdateLessonBoardUseCase(lessonAccess, boards, announcer),
      detachBoard: new DetachBoardUseCase(lessonAccess, boards, announcer),
      getBoardDrawing: new GetBoardDrawingUseCase(boards, () => ({
        lessons: lessons(),
        students: students(),
        groups: modules().group.api,
      })),
      setBoardDrawing: new SetBoardDrawingUseCase(changeTransaction, students, announcer),
    }),
    events: {
      "student.disconnected": forgetRights,
      "student.archived": forgetRights,
      "student.restored": forgetRights,
      "group.memberRemoved": forgetRights,
      "lesson.changed": forgetRights,
      "lesson.cancelled": publishStatusChange,
      "lesson.completed": publishStatusChange,
      "lesson.corrected": publishStatusChange,
    },
    outbox: {},
    sweep: [],
    fileAccess: { board: (scope, id, tx) => accessOn(tx).canView(scope, id) },
    channels: { [ChannelKind.Board]: (scope, id) => access.canView(scope, id) },
    deletion: [
      {
        countLosses: async (userId) => {
          const cards = await modules().student.api.listOfUser(userId);
          const studentIds = cards.map(({ id }) => id);
          return {
            boards: (await countBoardsOfTutor(db, userId)) + (await countBoardsOpenToStudents(db, studentIds)),
          };
        },
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}
