import { UserRole } from "@workspace/contract/auth/auth.schema";
import type {
  CalendarDtoType,
  CalendarInputType,
  CalendarLessonDtoType,
} from "@workspace/contract/lesson/calendar.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BusySlotRepositoryType } from "#src/module/lesson/application/port/busy-slot.port";
import type {
  CalendarLessonType,
  CalendarModulesPortType,
  CalendarRepositoryType,
} from "#src/module/lesson/application/port/calendar.port";

export class ReadCalendarUseCase {
  constructor(
    private readonly calendar: CalendarRepositoryType,
    private readonly busySlots: Pick<BusySlotRepositoryType, "listInRange">,
    private readonly getModules: () => CalendarModulesPortType,
  ) {}

  async execute({ workspace }: ScopeType, { from, to, ...filter }: CalendarInputType): Promise<CalendarDtoType> {
    const range = { startsAt: from, endsAt: to };
    const { userId } = workspace;

    if (workspace.role === UserRole.Tutor) {
      const lessons = await this.calendar.listLessons({ ...range, ...filter, owner: { tutorId: userId } });
      return {
        lessons: await this.nameForTutor(userId, lessons),
        busySlots: await this.busySlots.listInRange(userId, range),
      };
    }

    const cards = await this.getModules().students.listOfUser(userId);
    const studentIds = cards.map(({ id }) => id);
    const lessons = await this.calendar.listLessons({ ...range, ...filter, owner: { studentIds } });
    return { lessons: await this.nameForStudent(lessons), busySlots: [] };
  }

  private async nameForTutor(tutorId: string, lessons: CalendarLessonType[]): Promise<CalendarLessonDtoType[]> {
    const ids = [...new Set(lessons.flatMap(({ studentId }) => studentId ?? []))];
    const students = await this.getModules().students.listOfTutor(tutorId, ids);
    const names = new Map(students.map(({ id, name }) => [id, name]));
    return this.toDtos(lessons, ({ studentId }) => names.get(studentId ?? ""));
  }

  private async nameForStudent(lessons: CalendarLessonType[]): Promise<CalendarLessonDtoType[]> {
    const ids = [...new Set(lessons.map(({ tutorId }) => tutorId))];
    const { users } = this.getModules();
    const names = new Map(
      await Promise.all(ids.map(async (id) => [id, (await users.findWorkspace(id))?.name] as const)),
    );
    return this.toDtos(
      lessons.map((lesson) => ({ ...lesson, meetUrl: null })),
      ({ tutorId }) => names.get(tutorId),
    );
  }

  private async toDtos(
    lessons: CalendarLessonType[],
    getPersonName: (lesson: CalendarLessonType) => string | undefined,
  ): Promise<CalendarLessonDtoType[]> {
    const groupIds = [...new Set(lessons.flatMap(({ groupId }) => groupId ?? []))];
    const groupNames = await this.getModules().groups.listNames(groupIds);

    return lessons.map((lesson) => {
      const { id, startsAt, endsAt, format, meetUrl, status, topic, groupId } = lesson;
      const name = groupId === null ? getPersonName(lesson) : groupNames.get(groupId);
      return { id, startsAt, endsAt, format, meetUrl, status, topic, name: name ?? "", isGroup: groupId !== null };
    });
  }
}
