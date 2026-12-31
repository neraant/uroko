import type { BoardIdInputType } from "@workspace/contract/board/board.schema";
import type { BoardDrawingDtoType } from "@workspace/contract/board/lesson-board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  BoardRepositoryType,
  GroupPortType,
  LessonBoardRepositoryType,
  LessonPortType,
  OpenedLessonType,
  StudentPortType,
} from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

type ModulesType = { lessons: LessonPortType; students: StudentPortType; groups: GroupPortType };

export class GetBoardDrawingUseCase {
  constructor(
    private readonly boards: Pick<BoardRepositoryType, "findById"> &
      Pick<LessonBoardRepositoryType, "listLessonIds" | "listPermissions">,
    private readonly getModules: () => ModulesType,
  ) {}

  async execute(scope: ScopeType, { id }: BoardIdInputType): Promise<BoardDrawingDtoType> {
    const board = await this.boards.findById(id);
    if (board?.tutorId !== scope.workspace.userId || board.workId !== null) {
      throw BoardErrors.notFound();
    }

    const { lessons, students } = this.getModules();
    const opened = await lessons.openMany(scope, await this.boards.listLessonIds(id));
    const cards = await students.listOfTutor(board.tutorId, await this.listStudentIds(opened));
    const permissions = await this.boards.listPermissions(id);
    return {
      isEnabled: board.isDrawingEnabled,
      students: cards
        .filter(({ access }) => access === "active")
        .map((card) => ({
          id: card.id,
          name: card.name,
          canDraw: permissions.get(card.id) ?? board.isDrawingEnabled,
        }))
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    };
  }

  private async listStudentIds(opened: OpenedLessonType[]): Promise<string[]> {
    const { groups } = this.getModules();
    const groupIds = new Set(opened.flatMap(({ lesson }) => lesson.groupId ?? []));
    const members = new Map(
      await Promise.all(
        [...groupIds].map(async (groupId) => {
          const group = await groups.find(groupId);
          return [groupId, new Set(group?.members.map(({ studentId }) => studentId))] as const;
        }),
      ),
    );
    const studentIds = opened.flatMap(({ lesson: { groupId, participants } }) =>
      participants
        .map(({ studentId }) => studentId)
        .filter((studentId) => groupId === null || members.get(groupId)?.has(studentId)),
    );
    return [...new Set(studentIds)];
  }
}
