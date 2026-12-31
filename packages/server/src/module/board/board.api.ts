import { ChannelKind } from "@workspace/contract/shared/realtime.schema";
import { type DatabaseType, type DbClientType, runAfterCommit, type TransactionType } from "@workspace/database/client";
import { AddBoardImageUseCase } from "#src/module/board/application/add-board-image.use-case";
import { BoardAccess } from "#src/module/board/application/board.access";
import { BoardCompactor } from "#src/module/board/application/board.compactor";
import { CopyBoardUseCase } from "#src/module/board/application/copy-board.use-case";
import { CreateBoardUseCase } from "#src/module/board/application/create-board.use-case";
import { DeleteBoardUseCase } from "#src/module/board/application/delete-board.use-case";
import { GetBoardUseCase } from "#src/module/board/application/get-board.use-case";
import { ListBoardsUseCase } from "#src/module/board/application/list-boards.use-case";
import { ReadBoardUseCase } from "#src/module/board/application/read-board.use-case";
import { RenameBoardUseCase } from "#src/module/board/application/rename-board.use-case";
import { SaveBoardChangeUseCase } from "#src/module/board/application/save-board-change.use-case";
import {
  BoardDrizzleRepository,
  createBoardCopyTransaction,
  createBoardImageTransaction,
  createBoardTransaction,
} from "#src/module/board/infrastructure/board.drizzle.repository";
import { createBoardRouter } from "#src/module/board/transport/board.router";
import type { LessonApiType } from "#src/module/lesson/lesson.api";
import type { AppEventType } from "#src/shared/event/app.event";
import type { FilePortType } from "#src/shared/file/file.port";
import type { LoggerType } from "#src/shared/log/app.logger";
import { countBoardsOfTutor } from "#src/module/board/infrastructure/board-loss.query";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { ServicesType } from "#src/shared/service/service.factory";

type BoardModuleDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  services: Pick<ServicesType, "realtime">;
  modules: () => {
    lesson: { api: LessonApiType };
    file: { api: { bindTo: (tx: TransactionType) => FilePortType } };
  };
};

export function createBoardModule({ db, logger, services, modules }: BoardModuleDepsType) {
  const boards = new BoardDrizzleRepository(db);
  const accessOn = (client: DbClientType) =>
    new BoardAccess(new BoardDrizzleRepository(client), () => modules().lesson.api.bindTo(client));
  const access = accessOn(db);
  const compactor = new BoardCompactor(createBoardTransaction(db));
  const forgetRights = (_event: AppEventType, tx: TransactionType) =>
    runAfterCommit(tx, "board.forgetRights", () => {
      access.forgetRights();
      return Promise.resolve();
    });

  return {
    api: {},
    router: createBoardRouter({
      listBoards: new ListBoardsUseCase(boards),
      createBoard: new CreateBoardUseCase(boards),
      getBoard: new GetBoardUseCase(access),
      renameBoard: new RenameBoardUseCase(boards),
      copyBoard: new CopyBoardUseCase(createBoardCopyTransaction(db, (tx) => modules().file.api.bindTo(tx))),
      deleteBoard: new DeleteBoardUseCase(boards, access),
      readBoard: new ReadBoardUseCase(boards, access),
      saveBoardChange: new SaveBoardChangeUseCase(boards, access, compactor, services.realtime, logger),
      addBoardImage: new AddBoardImageUseCase(
        access,
        createBoardImageTransaction(db, (tx) => modules().file.api.bindTo(tx)),
      ),
    }),
    events: {
      "student.disconnected": forgetRights,
      "student.archived": forgetRights,
      "student.restored": forgetRights,
      "group.memberRemoved": forgetRights,
      "lesson.changed": forgetRights,
      "lesson.cancelled": forgetRights,
      "lesson.completed": forgetRights,
      "lesson.corrected": forgetRights,
    },
    outbox: {},
    sweep: [],
    fileAccess: { board: (scope, id, tx) => accessOn(tx).canView(scope, id) },
    channels: { [ChannelKind.Board]: (scope, id) => access.canView(scope, id) },
    deletion: [
      {
        countLosses: async (userId) => ({ boards: await countBoardsOfTutor(db, userId) }),
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}
