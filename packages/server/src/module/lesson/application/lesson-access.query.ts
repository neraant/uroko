import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  LessonAccessRepositoryType,
  LessonModulesPortType,
  NextLessonType,
} from "#src/module/lesson/application/port/lesson-access.port";
import { LessonAccess, type LessonDetailsType, type OpenedLessonType } from "#src/module/lesson/domain/lesson-access";

export class LessonAccessQuery {
  constructor(
    private readonly lessons: LessonAccessRepositoryType,
    private readonly getModules: () => LessonModulesPortType,
  ) {}

  /** For IDs from our own rows and events. Open an ID from a request with `open`. */
  async find(id: string): Promise<LessonDetailsType | null> {
    return this.lessons.find(id);
  }

  /** `null` if there is no such lesson or it is closed for the workspace. */
  async open({ workspace }: ScopeType, id: string): Promise<OpenedLessonType | null> {
    const lesson = await this.lessons.find(id);
    if (!lesson) {
      return null;
    }
    if (lesson.tutorId === workspace.userId) {
      return { lesson, access: LessonAccess.Full, studentId: null };
    }

    const { students, groups } = this.getModules();
    const participantIds = new Set(lesson.participants.map(({ studentId }) => studentId));
    const student = (await students.listOfUser(workspace.userId)).find((relation) => participantIds.has(relation.id));
    if (!student) {
      return null;
    }
    if (lesson.groupId !== null && !(await groups.isMember(lesson.groupId, student.id))) {
      return { lesson, access: LessonAccess.History, studentId: student.id };
    }
    return { lesson, access: student.isArchived ? LessonAccess.ReadOnly : LessonAccess.Full, studentId: student.id };
  }

  /** Scheduled lessons that have not ended, the nearest first. */
  async listUpcomingIds(tutorId: string): Promise<string[]> {
    return this.lessons.listUpcomingIds(tutorId, new Date());
  }

  /** The nearest scheduled lesson by the student's ID. Students without one are not in the map. */
  async listNext(studentIds: string[]): Promise<Map<string, NextLessonType>> {
    const rows = await this.lessons.listNext(studentIds, new Date());
    return new Map(rows.map(({ studentId, ...lesson }) => [studentId, lesson]));
  }
}
