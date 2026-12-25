import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import type { GroupApiType } from "#src/module/group/group.api";
import { CreateBusySlotUseCase } from "#src/module/lesson/application/create-busy-slot.use-case";
import { DeleteBusySlotUseCase } from "#src/module/lesson/application/delete-busy-slot.use-case";
import { FindOverlapsUseCase } from "#src/module/lesson/application/find-overlaps.use-case";
import { LessonAccessQuery } from "#src/module/lesson/application/lesson-access.query";
import type { CalendarModulesPortType } from "#src/module/lesson/application/port/calendar.port";
import { ReadCalendarUseCase } from "#src/module/lesson/application/read-calendar.use-case";
import { SyncGroupMembersUseCase } from "#src/module/lesson/application/sync-group-members.use-case";
import { UpdateBusySlotUseCase } from "#src/module/lesson/application/update-busy-slot.use-case";
import { BusySlotDrizzleRepository } from "#src/module/lesson/infrastructure/busy-slot.drizzle.repository";
import { CalendarDrizzleRepository } from "#src/module/lesson/infrastructure/calendar.drizzle.repository";
import { LessonAccessDrizzleRepository } from "#src/module/lesson/infrastructure/lesson-access.drizzle.repository";
import { LessonDrizzleRepository } from "#src/module/lesson/infrastructure/lesson.drizzle.repository";
import { createLessonRouter } from "#src/module/lesson/transport/lesson.router";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppModuleType } from "#src/shared/module/app.module";

type LessonReadsType = Pick<LessonAccessQuery, "find" | "open" | "listNext">;

export type LessonApiType = LessonReadsType & {
  /** The same reads inside a transaction. */
  bindTo: (client: DbClientType) => LessonReadsType;
};

type LessonModuleDepsType = {
  db: DatabaseType;
  modules: () => {
    auth: { api: CalendarModulesPortType["users"] };
    student: { api: StudentApiType };
    group: { api: GroupApiType };
  };
};

export function createLessonModule({ db, modules }: LessonModuleDepsType) {
  const createReads = (client: DbClientType) =>
    new LessonAccessQuery(new LessonAccessDrizzleRepository(client), () => ({
      students: modules().student.api.bindTo(client),
      groups: modules().group.api.bindTo(client),
    }));
  const api: LessonApiType = Object.assign(createReads(db), { bindTo: createReads });
  const busySlots = new BusySlotDrizzleRepository(db);

  return {
    api,
    router: createLessonRouter({
      findOverlaps: new FindOverlapsUseCase(new LessonDrizzleRepository(db)),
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
      "group.memberRemoved": ({ groupId, studentId }, tx) =>
        new SyncGroupMembersUseCase(new LessonDrizzleRepository(tx)).removeMember(groupId, studentId),
    },
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
