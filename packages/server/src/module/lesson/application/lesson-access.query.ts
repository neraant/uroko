import { LessonAccess, type LessonAccessType, type LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  LessonAccessRepositoryType,
  LessonModulesPortType,
  NextLessonType,
  UpcomingCountType,
  StartingLessonType,
  StartRangeType,
} from "#src/module/lesson/application/port/lesson-access.port";
import type { LessonSummaryType } from "#src/module/lesson/application/port/lesson.port";
import type { LessonDetailsType, OpenedLessonType } from "#src/module/lesson/domain/lesson-access";

type MembershipType = { id: string; isArchived: boolean; groupIds: string[] };

export class LessonAccessQuery {
  constructor(
    private readonly lessons: LessonAccessRepositoryType,
    private readonly getModules: () => LessonModulesPortType,
  ) {}

  /** For IDs from our own rows and events. Open an ID from a request with `open`. */
  async find(id: string): Promise<LessonDetailsType | null> {
    const [lesson] = await this.lessons.list([id]);
    return lesson ?? null;
  }

  /** `null` if there is no such lesson or it is closed for the workspace. */
  async open(scope: Pick<ScopeType, "workspace">, id: string): Promise<OpenedLessonType | null> {
    const [opened] = await this.openMany(scope, [id]);
    return opened ?? null;
  }

  /** Lessons that do not exist or are closed for the workspace are left out. */
  async openMany({ workspace }: Pick<ScopeType, "workspace">, ids: string[]): Promise<OpenedLessonType[]> {
    const lessons = await this.lessons.list(ids);
    const opened: OpenedLessonType[] = [];
    let memberships: MembershipType[] | undefined;
    for (const lesson of lessons) {
      if (lesson.tutorId === workspace.userId) {
        opened.push({ lesson, access: LessonAccess.Full, studentId: null });
        continue;
      }
      memberships ??= await this.listMemberships(workspace.userId);
      const participantIds = new Set(lesson.participants.map(({ studentId }) => studentId));
      const student = memberships.find(({ id }) => participantIds.has(id));
      if (student) {
        opened.push({ lesson, access: getStudentAccess(lesson, student), studentId: student.id });
      }
    }
    return opened;
  }

  async listStarting(range: StartRangeType): Promise<StartingLessonType[]> {
    return this.lessons.listStarting(range);
  }

  async findNextStart(range: StartRangeType): Promise<Date | null> {
    return this.lessons.findNextStart(range);
  }

  async listNotEndedIds(tutorId: string): Promise<string[]> {
    return this.lessons.listNotEndedIds(tutorId, new Date());
  }

  async listStatuses(tutorId: string): Promise<LessonStatusType[]> {
    return this.lessons.listStatuses(tutorId);
  }

  async listNext(studentIds: string[]): Promise<Map<string, NextLessonType>> {
    const rows = await this.lessons.listNext(studentIds, new Date());
    return new Map(rows.map(({ studentId, ...lesson }) => [studentId, lesson]));
  }

  async countUpcoming(studentId: string): Promise<UpcomingCountType> {
    return this.lessons.countUpcoming(studentId, new Date());
  }

  async findNextAsStudent({ workspace }: Pick<ScopeType, "workspace">): Promise<LessonSummaryType | null> {
    const active = (await this.listMemberships(workspace.userId)).filter(({ isArchived }) => !isArchived);
    return this.lessons.findNextScheduled({
      studentIds: active.map(({ id }) => id),
      groupIds: active.flatMap(({ groupIds }) => groupIds),
      now: new Date(),
    });
  }

  private async listMemberships(userId: string): Promise<MembershipType[]> {
    const { students, groups } = this.getModules();
    const relations = await students.listOfUser(userId);
    return Promise.all(
      relations.map(async ({ id, isArchived }) => ({ id, isArchived, groupIds: await groups.listGroupIds(id) })),
    );
  }
}

function getStudentAccess({ groupId }: LessonDetailsType, student: MembershipType): LessonAccessType {
  if (groupId !== null && !student.groupIds.includes(groupId)) {
    return LessonAccess.History;
  }
  return student.isArchived ? LessonAccess.ReadOnly : LessonAccess.Full;
}
