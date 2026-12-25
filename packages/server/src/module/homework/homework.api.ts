import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { CreateHomeworkUseCase } from "#src/module/homework/application/create-homework.use-case";
import { DeleteHomeworkUseCase } from "#src/module/homework/application/delete-homework.use-case";
import { GetHomeworkUseCase } from "#src/module/homework/application/get-homework.use-case";
import { ListHomeworkUseCase } from "#src/module/homework/application/list-homework.use-case";
import { SaveToLibraryUseCase } from "#src/module/homework/application/save-to-library.use-case";
import { UpdateHomeworkUseCase } from "#src/module/homework/application/update-homework.use-case";
import {
  createHomeworkTransaction,
  HomeworkDrizzleRepository,
} from "#src/module/homework/infrastructure/homework.drizzle.repository";
import { createHomeworkRouter } from "#src/module/homework/transport/homework.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createHomeworkModule({ db }: { db: DatabaseType }) {
  const homework = new HomeworkDrizzleRepository(db);
  const transaction = createHomeworkTransaction(db);

  return {
    api: {},
    router: createHomeworkRouter({
      createHomework: new CreateHomeworkUseCase(homework),
      listHomework: new ListHomeworkUseCase(homework),
      getHomework: new GetHomeworkUseCase(homework),
      updateHomework: new UpdateHomeworkUseCase(transaction),
      saveToLibrary: new SaveToLibraryUseCase(transaction),
      deleteHomework: new DeleteHomeworkUseCase(transaction),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
