import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { LessonPageType, ListLessonsInputType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType, WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { LessonTitleQuery } from "#src/module/lesson/application/lesson-title.query";
import type {
  LessonPeoplePortType,
  LessonRepositoryType,
  ListLessonsQueryType,
} from "#src/module/lesson/application/port/lesson.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListLessonsUseCase {
  constructor(
    private readonly lessons: Pick<LessonRepositoryType, "list">,
    private readonly titles: LessonTitleQuery,
    private readonly getPeople: () => LessonPeoplePortType,
  ) {}

  async execute(
    { workspace }: ScopeType,
    { period, studentId, cursor, limit }: ListLessonsInputType,
  ): Promise<LessonPageType> {
    const isTutor = workspace.role === UserRole.Tutor;
    const rows = await this.lessons.list({
      ...(isTutor
        ? { tutorId: workspace.userId, studentIds: studentId === undefined ? undefined : [studentId] }
        : await this.getOwnLessons(workspace, studentId)),
      period,
      now: new Date(),
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(
      rows.map((row) => ({ ...row, createdAt: row.startsAt })),
      limit,
    );
    const getTitle = isTutor
      ? await this.titles.forTutor(workspace.userId, items)
      : await this.titles.forStudent(items);

    return {
      items: items.map((lesson) => ({
        id: lesson.id,
        title: getTitle(lesson),
        topic: lesson.topic,
        startsAt: lesson.startsAt,
        endsAt: lesson.endsAt,
        format: lesson.format,
        status: lesson.status,
      })),
      nextCursor,
    };
  }

  private async getOwnLessons(
    { userId }: WorkspaceType,
    studentId?: string,
  ): Promise<Pick<ListLessonsQueryType, "studentIds">> {
    const relations = await this.getPeople().students.listOfUser(userId);
    const ownIds = relations.map(({ id }) => id);
    return { studentIds: ownIds.filter((id) => studentId === undefined || id === studentId) };
  }
}
