import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { CreateHomeworkUseCase } from "#src/module/homework/application/create-homework.use-case";
import { DeleteHomeworkUseCase } from "#src/module/homework/application/delete-homework.use-case";
import { GetHomeworkUseCase } from "#src/module/homework/application/get-homework.use-case";
import { GetMyHomeworkUseCase } from "#src/module/homework/application/get-my-homework.use-case";
import { GetWorkUseCase } from "#src/module/homework/application/get-work.use-case";
import { ListToReviewUseCase } from "#src/module/homework/application/list-to-review.use-case";
import { ListUnfinishedUseCase } from "#src/module/homework/application/list-unfinished.use-case";
import { SaveReviewUseCase } from "#src/module/homework/application/save-review.use-case";
import { StartReviewUseCase } from "#src/module/homework/application/start-review.use-case";
import { HomeworkAccessQuery } from "#src/module/homework/application/homework-access.query";
import { ListMyHomeworkUseCase } from "#src/module/homework/application/list-my-homework.use-case";
import { ListHomeworkUseCase } from "#src/module/homework/application/list-homework.use-case";
import { SaveToLibraryUseCase } from "#src/module/homework/application/save-to-library.use-case";
import { UpdateHomeworkUseCase } from "#src/module/homework/application/update-homework.use-case";
import { MarkSubmittedUseCase } from "#src/module/homework/application/mark-submitted.use-case";
import { SaveDraftUseCase } from "#src/module/homework/application/save-draft.use-case";
import { SubmitHomeworkUseCase } from "#src/module/homework/application/submit-homework.use-case";
import { UndoMarkUseCase } from "#src/module/homework/application/undo-mark.use-case";
import { WithdrawHomeworkUseCase } from "#src/module/homework/application/withdraw-homework.use-case";
import type {
  HomeworkDeadlineRepositoryType,
  HomeworkModulesPortType,
  HomeworkTransactionType,
} from "#src/module/homework/application/port/homework.port";
import { HomeworkDrizzleRepository } from "#src/module/homework/infrastructure/homework.drizzle.repository";
import { HomeworkDeadlineDrizzleRepository } from "#src/module/homework/infrastructure/homework-deadline.drizzle.repository";
import { createHomeworkRouter } from "#src/module/homework/transport/homework.router";
import type { GroupApiType } from "#src/module/group/group.api";
import type { LessonApiType } from "#src/module/lesson/lesson.api";
import type { NotificationApiType } from "#src/module/notification/notification.api";
import type { StudentApiType } from "#src/module/student/student.api";
import type { FilePortType } from "#src/shared/file/file.port";
import { countHomeworkOfStudents, countHomeworkOfTutor } from "#src/module/homework/infrastructure/homework-loss.query";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type HomeworkApiType = { deadlines: HomeworkDeadlineRepositoryType };

type HomeworkModuleDepsType = {
  db: DatabaseType;
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  modules: () => {
    auth: { api: HomeworkModulesPortType["tutors"] };
    student: { api: StudentApiType };
    group: { api: GroupApiType };
    lesson: { api: LessonApiType };
    notification: { api: NotificationApiType };
    file: { api: { bindTo: (client: TransactionType) => FilePortType } };
  };
};

export function createHomeworkUseCases({ db, outbox, modules }: HomeworkModuleDepsType) {
  const homework = new HomeworkDrizzleRepository(db);
  const getModules = (): HomeworkModulesPortType => {
    const { auth, student, group, lesson, file } = modules();
    return {
      tutors: auth.api,
      students: student.api,
      groups: group.api,
      lessons: lesson.api,
      files: {
        listFiles: (type, ids) => db.transaction((tx) => file.api.bindTo(tx).listFiles(type, ids)),
      },
    };
  };
  const transaction: HomeworkTransactionType = (work) =>
    db.transaction((tx) => {
      const { student, group, lesson, notification, file } = modules();
      return work({
        homework: new HomeworkDrizzleRepository(tx),
        modules: {
          students: student.api.bindTo(tx),
          groups: group.api.bindTo(tx),
          lessons: lesson.api.bindTo(tx),
        },
        files: file.api.bindTo(tx),
        notify: (newNotification) => notification.api.notify(tx, newNotification),
        outbox: outbox.bindTo(tx),
      });
    });

  return {
    createHomework: new CreateHomeworkUseCase(transaction),
    listHomework: new ListHomeworkUseCase(homework, getModules),
    getHomework: new GetHomeworkUseCase(homework, getModules),
    updateHomework: new UpdateHomeworkUseCase(transaction),
    saveToLibrary: new SaveToLibraryUseCase(transaction),
    deleteHomework: new DeleteHomeworkUseCase(transaction),
    listMyHomework: new ListMyHomeworkUseCase(homework, getModules),
    listUnfinished: new ListUnfinishedUseCase(homework, getModules),
    getMyHomework: new GetMyHomeworkUseCase(homework, getModules),
    saveDraft: new SaveDraftUseCase(transaction),
    submitHomework: new SubmitHomeworkUseCase(transaction, () => modules().auth.api),
    withdrawHomework: new WithdrawHomeworkUseCase(transaction),
    markSubmitted: new MarkSubmittedUseCase(transaction),
    undoMark: new UndoMarkUseCase(transaction),
    listToReview: new ListToReviewUseCase(homework, getModules),
    getWork: new GetWorkUseCase(homework, getModules),
    startReview: new StartReviewUseCase(transaction),
    saveReview: new SaveReviewUseCase(transaction),
  };
}

export function createHomeworkModule(deps: HomeworkModuleDepsType) {
  const { db, modules } = deps;
  const api: HomeworkApiType = { deadlines: new HomeworkDeadlineDrizzleRepository(db) };
  const accessOn = (client: DbClientType) =>
    new HomeworkAccessQuery(new HomeworkDrizzleRepository(client), () => modules().student.api.bindTo(client));

  return {
    api,
    router: createHomeworkRouter(createHomeworkUseCases(deps)),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {
      homework: (scope, id, tx) => accessOn(tx).canOpen(scope, id),
      work: (scope, id, tx) => accessOn(tx).canOpenDraft(scope, id),
      version: (scope, id, tx) => accessOn(tx).canOpenVersion(scope, id),
      review: (scope, id, tx) => accessOn(tx).canOpenReview(scope, id),
    },
    channels: {},
    deletion: [
      {
        countLosses: async (userId) => {
          const cards = await modules().student.api.listOfUser(userId);
          const studentIds = cards.map(({ id }) => id);
          return {
            homework: (await countHomeworkOfTutor(db, userId)) + (await countHomeworkOfStudents(db, studentIds)),
          };
        },
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}
