import { randomUUID } from "node:crypto";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type { createAuthModule } from "#src/module/auth/auth.api";
import type { GroupApiType } from "#src/module/group/group.api";
import { CancelLessonUseCase } from "#src/module/lesson/application/cancel-lesson.use-case";
import { ChangeLessonUseCase } from "#src/module/lesson/application/change-lesson.use-case";
import { completeEndedLessons, CompleteLessonsUseCase } from "#src/module/lesson/application/complete-lessons.use-case";
import { CorrectStatusUseCase } from "#src/module/lesson/application/correct-status.use-case";
import { CreateBusySlotUseCase } from "#src/module/lesson/application/create-busy-slot.use-case";
import { CreateLessonUseCase } from "#src/module/lesson/application/create-lesson.use-case";
import { CreateSeriesUseCase } from "#src/module/lesson/application/create-series.use-case";
import { DeleteBusySlotUseCase } from "#src/module/lesson/application/delete-busy-slot.use-case";
import { ExtendSeriesUseCase } from "#src/module/lesson/application/extend-series.use-case";
import { FindOverlapsUseCase } from "#src/module/lesson/application/find-overlaps.use-case";
import { GetLessonDefaultsUseCase } from "#src/module/lesson/application/get-lesson-defaults.use-case";
import { GetLessonUseCase } from "#src/module/lesson/application/get-lesson.use-case";
import { GetNextLessonUseCase } from "#src/module/lesson/application/get-next-lesson.use-case";
import { GetMaterialsUseCase } from "#src/module/lesson/application/get-materials.use-case";
import { LessonAccessQuery } from "#src/module/lesson/application/lesson-access.query";
import { LessonTitleQuery } from "#src/module/lesson/application/lesson-title.query";
import { ListLessonsUseCase } from "#src/module/lesson/application/list-lessons.use-case";
import { MarkAttendanceUseCase } from "#src/module/lesson/application/mark-attendance.use-case";
import { MoveLessonUseCase } from "#src/module/lesson/application/move-lesson.use-case";
import type { LessonPeoplePortType, LessonTransactionType } from "#src/module/lesson/application/port/lesson.port";
import type { CompleteIfEndedType } from "#src/module/lesson/application/port/lesson-outcome.port";
import type { SeriesContextType, SeriesTransactionType } from "#src/module/lesson/application/port/lesson-series.port";
import { ReadCalendarUseCase } from "#src/module/lesson/application/read-calendar.use-case";
import { ReleaseStudentUseCase } from "#src/module/lesson/application/release-student.use-case";
import { SaveMaterialsUseCase } from "#src/module/lesson/application/save-materials.use-case";
import { SaveSummaryUseCase } from "#src/module/lesson/application/save-summary.use-case";
import { SetDiscountUseCase } from "#src/module/lesson/application/set-discount.use-case";
import { SetMeetLinkUseCase } from "#src/module/lesson/application/set-meet-link.use-case";
import { SyncGroupMembersUseCase } from "#src/module/lesson/application/sync-group-members.use-case";
import { UpdateBusySlotUseCase } from "#src/module/lesson/application/update-busy-slot.use-case";
import { BusySlotDrizzleRepository } from "#src/module/lesson/infrastructure/busy-slot.drizzle.repository";
import { CalendarDrizzleRepository } from "#src/module/lesson/infrastructure/calendar.drizzle.repository";
import { LessonAccessDrizzleRepository } from "#src/module/lesson/infrastructure/lesson-access.drizzle.repository";
import { createLessonDiscountTransaction } from "#src/module/lesson/infrastructure/lesson-discount.drizzle.repository";
import {
  createLessonMaterialsTransaction,
  LessonMaterialsDrizzleRepository,
} from "#src/module/lesson/infrastructure/lesson-materials.drizzle.repository";
import {
  createLessonOutcomeContext,
  createLessonOutcomeTransaction,
  LessonOutcomeDrizzleRepository,
} from "#src/module/lesson/infrastructure/lesson-outcome.drizzle.repository";
import {
  createSeriesTransaction,
  LessonSeriesDrizzleRepository,
} from "#src/module/lesson/infrastructure/lesson-series.drizzle.repository";
import { canOpenMaterials } from "#src/module/lesson/domain/lesson-access";
import { LessonDrizzleRepository } from "#src/module/lesson/infrastructure/lesson.drizzle.repository";
import { createLessonRouter } from "#src/module/lesson/transport/lesson.router";
import type { NotificationApiType } from "#src/module/notification/notification.api";
import type { ProfileApiType } from "#src/module/profile/profile.api";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppEventNameType, AppEventType } from "#src/shared/event/app.event";
import { FileTarget, type FilePortType } from "#src/shared/file/file.port";
import type { LoggerType } from "#src/shared/log/app.logger";
import { countLessonsOfStudents, countLessonsOfTutor } from "#src/module/lesson/infrastructure/lesson-loss.query";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

type LessonReadsType = Pick<
  LessonAccessQuery,
  "find" | "open" | "openMany" | "listNext" | "listNotEndedIds" | "listStatuses" | "countUpcoming"
>;

export type LessonApiType = LessonReadsType &
  Pick<LessonAccessQuery, "listStarting" | "findNextStart"> & {
    bindTo: (client: DbClientType) => LessonReadsType;
    setDiscount: SetDiscountUseCase["execute"];
    bindRelease: (tx: TransactionType) => ReleaseStudentUseCase["execute"];
  };

export type LessonModuleDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  publish: <TName extends AppEventNameType>(tx: TransactionType, event: AppEventType<TName>) => Promise<void>;
  modules: () => {
    auth: { api: Pick<ReturnType<typeof createAuthModule>["api"], "findWorkspace"> };
    student: { api: StudentApiType };
    group: { api: GroupApiType };
    profile: { api: ProfileApiType };
    notification: { api: NotificationApiType };
    file: { api: { bindTo: (client: TransactionType) => FilePortType } };
  };
};

export function createLessonModule({ db, logger, outbox, publish, modules }: LessonModuleDepsType) {
  const createPeople = (client: DbClientType): LessonPeoplePortType => ({
    students: modules().student.api.bindTo(client),
    groups: modules().group.api.bindTo(client),
    users: modules().auth.api,
  });
  const createReads = (client: DbClientType) =>
    new LessonAccessQuery(new LessonAccessDrizzleRepository(client), () => ({
      students: modules().student.api.bindTo(client),
      groups: modules().group.api.bindTo(client),
    }));
  const createGroupSync = (tx: TransactionType) =>
    new SyncGroupMembersUseCase(new LessonDrizzleRepository(tx), modules().group.api.bindTo(tx));
  const reads = createReads(db);
  const setDiscount = new SetDiscountUseCase(createLessonDiscountTransaction(db, publish));
  const api: LessonApiType = Object.assign(reads, {
    bindTo: createReads,
    setDiscount: setDiscount.execute.bind(setDiscount),
    bindRelease: (tx: TransactionType) => {
      const useCase = new ReleaseStudentUseCase({
        context: { ...bindSeriesContext(tx), series: new LessonSeriesDrizzleRepository(tx) },
        groups: modules().group.api.bindTo(tx),
        groupLessons: createGroupSync(tx),
      });
      return useCase.execute.bind(useCase);
    },
  });

  const completeIfEndedIn =
    (tx: TransactionType): CompleteIfEndedType =>
    (ids, actorId) =>
      completeEndedLessons(createLessonOutcomeContext(tx, publish), { ids, now: new Date(), actorId });

  const transaction: LessonTransactionType = (work) =>
    db.transaction((tx) =>
      work({
        lessons: new LessonDrizzleRepository(tx),
        people: createPeople(tx),
        notifyCreated: ({ userId, studentId, lesson }) =>
          modules().notification.api.notify(tx, {
            type: NotificationType.LessonChanged,
            data: { change: "created", lesson: { ...lesson, topic: null }, series: null },
            userId,
            studentId,
            uniqueKey: `lesson-created:${lesson.id}`,
          }),
        publish: (event) => publish(tx, event),
        completeIfEnded: completeIfEndedIn(tx),
        outbox: outbox.bindTo(tx),
      }),
    );

  const bindSeriesContext = (tx: TransactionType): Omit<SeriesContextType, "series"> => ({
    people: createPeople(tx),
    notifyCreated: ({ userId, studentId, lesson, series }) =>
      modules().notification.api.notify(tx, {
        type: NotificationType.LessonChanged,
        data: { change: "created", lesson: { ...lesson, topic: null }, series },
        userId,
        studentId,
        uniqueKey: `lesson-series-created:${lesson.id}`,
      }),
    notifyChanged: ({ userId, studentId, ...data }) =>
      modules().notification.api.notify(tx, {
        type: NotificationType.LessonChanged,
        data,
        userId,
        studentId,
        uniqueKey: `lesson-${data.change}:${randomUUID()}`,
      }),
    publish: (event) => publish(tx, event),
    completeIfEnded: completeIfEndedIn(tx),
    outbox: outbox.bindTo(tx),
  });
  const seriesTransaction: SeriesTransactionType = createSeriesTransaction(db, bindSeriesContext);

  const materialsTransaction = createLessonMaterialsTransaction(db, (tx) => ({
    files: modules().file.api.bindTo(tx),
    publish: (event) => publish(tx, event),
  }));

  const lessons = new LessonDrizzleRepository(db);
  const series = new LessonSeriesDrizzleRepository(db);
  const getPeople = () => createPeople(db);
  const titles = new LessonTitleQuery(getPeople);
  const busySlots = new BusySlotDrizzleRepository(db);
  const outcomes = new LessonOutcomeDrizzleRepository(db);
  const outcomeTransaction = createLessonOutcomeTransaction(db, publish);
  const completeLessons = new CompleteLessonsUseCase(outcomeTransaction, outcomes, logger);
  const extendSeries = new ExtendSeriesUseCase(seriesTransaction, series, logger);

  return {
    api,
    router: createLessonRouter({
      createLesson: new CreateLessonUseCase(transaction),
      createSeries: new CreateSeriesUseCase(seriesTransaction, async (tutorId) => {
        const preferences = await modules().profile.api.findPreferences(tutorId);
        return preferences?.timeZone ?? null;
      }),
      changeLesson: new ChangeLessonUseCase(seriesTransaction),
      listLessons: new ListLessonsUseCase(lessons, titles, getPeople),
      getLesson: new GetLessonUseCase(reads, titles, getPeople),
      getNextLesson: new GetNextLessonUseCase(reads, getPeople),
      getMaterials: new GetMaterialsUseCase(reads, new LessonMaterialsDrizzleRepository(db), {
        listFiles: (type, ids) => db.transaction((tx) => modules().file.api.bindTo(tx).listFiles(type, ids)),
      }),
      saveMaterials: new SaveMaterialsUseCase(materialsTransaction),
      getDefaults: new GetLessonDefaultsUseCase(() => modules().profile.api),
      findOverlaps: new FindOverlapsUseCase(lessons, titles),
      moveLesson: new MoveLessonUseCase(seriesTransaction),
      setMeetLink: new SetMeetLinkUseCase(seriesTransaction),
      cancelLesson: new CancelLessonUseCase(seriesTransaction),
      correctStatus: new CorrectStatusUseCase(outcomeTransaction),
      markAttendance: new MarkAttendanceUseCase(outcomeTransaction),
      saveSummary: new SaveSummaryUseCase(outcomeTransaction),
      readCalendar: new ReadCalendarUseCase(new CalendarDrizzleRepository(db), busySlots, () => ({
        users: modules().auth.api,
        students: modules().student.api,
        groups: modules().group.api,
      })),
      createBusySlot: new CreateBusySlotUseCase(busySlots),
      updateBusySlot: new UpdateBusySlotUseCase(busySlots),
      deleteBusySlot: new DeleteBusySlotUseCase(busySlots),
    }),
    events: {
      "group.memberAdded": ({ groupId, studentId }, tx) => createGroupSync(tx).addMember(groupId, studentId),
      "group.memberRemoved": ({ groupId, studentId }, tx) => createGroupSync(tx).removeMember(groupId, studentId),
      "student.restored": async ({ studentId }, tx) => {
        const groupIds = await modules().group.api.bindTo(tx).listGroupIds(studentId);
        for (const groupId of groupIds.toSorted()) {
          await createGroupSync(tx).addMember(groupId, studentId);
        }
      },
    },
    outbox: {},
    sweep: [
      { name: "extend-series", run: (now) => extendSeries.execute(now) },
      {
        name: "complete-lessons",
        run: (now) => completeLessons.execute(now),
        nextDue: (after, until) => outcomes.findNextEnd(after, until),
      },
    ],
    fileAccess: {
      [FileTarget.Lesson]: async (scope, id, tx) => canOpenMaterials(await createReads(tx).open(scope, id)),
    },
    channels: {},
    deletion: [
      {
        countLosses: async (userId) => {
          const cards = await modules().student.api.listOfUser(userId);
          const studentIds = cards.map(({ id }) => id);
          return { lessons: (await countLessonsOfTutor(db, userId)) + (await countLessonsOfStudents(db, studentIds)) };
        },
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}
