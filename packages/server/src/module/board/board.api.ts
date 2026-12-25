import { ChannelKind } from "@workspace/contract/shared/realtime.schema";
import { type DatabaseType, runAfterCommit, type TransactionType } from "@workspace/database/client";
import { BoardAccess } from "#src/module/board/application/board.access";
import { BoardCompactor } from "#src/module/board/application/board.compactor";
import { CreateBoardUseCase } from "#src/module/board/application/create-board.use-case";
import { GetBoardUseCase } from "#src/module/board/application/get-board.use-case";
import { ReadBoardUseCase } from "#src/module/board/application/read-board.use-case";
import { SaveBoardChangeUseCase } from "#src/module/board/application/save-board-change.use-case";
import {
  BoardDrizzleRepository,
  createBoardTransaction,
} from "#src/module/board/infrastructure/board.drizzle.repository";
import { createBoardRouter } from "#src/module/board/transport/board.router";
import type { LessonApiType } from "#src/module/lesson/lesson.api";
import type { AppEventType } from "#src/shared/event/app.event";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { ServicesType } from "#src/shared/service/service.factory";

type BoardModuleDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  services: Pick<ServicesType, "realtime">;
  modules: () => { lesson: { api: LessonApiType } };
};

export function createBoardModule({ db, logger, services, modules }: BoardModuleDepsType) {
  const boards = new BoardDrizzleRepository(db);
  const access = new BoardAccess(boards, () => modules().lesson.api);
  const compactor = new BoardCompactor(createBoardTransaction(db));
  const forgetRights = (_event: AppEventType, tx: TransactionType) =>
    runAfterCommit(tx, "board.forgetRights", () => {
      access.forgetRights();
      return Promise.resolve();
    });

  return {
    api: {},
    router: createBoardRouter({
      createBoard: new CreateBoardUseCase(boards),
      getBoard: new GetBoardUseCase(access),
      readBoard: new ReadBoardUseCase(boards, access),
      saveBoardChange: new SaveBoardChangeUseCase(boards, access, compactor, services.realtime, logger),
    }),
    events: {
      "student.disconnected": forgetRights,
      "student.archived": forgetRights,
      "group.memberRemoved": forgetRights,
      "lesson.changed": forgetRights,
      "lesson.cancelled": forgetRights,
      "lesson.completed": forgetRights,
      "lesson.corrected": forgetRights,
    },
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: { [ChannelKind.Board]: (scope, id) => access.canView(scope, id) },
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
