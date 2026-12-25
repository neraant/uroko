import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardRepositoryType, LessonPortType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

const CACHE_TTL_MS = 5000;

type BoardRightsType = { name: string; canDraw: boolean };
type CacheEntryType = { rights: BoardRightsType; expiresAt: number };

export class BoardAccess {
  private readonly cache = new Map<string, CacheEntryType>();

  constructor(
    private readonly boards: BoardRepositoryType,
    private readonly lessons: () => LessonPortType,
  ) {}

  async canView(scope: ScopeType, id: string): Promise<boolean> {
    return (await this.findRights(scope, id)) !== null;
  }

  async requireView(scope: ScopeType, id: string): Promise<BoardRightsType> {
    const rights = await this.findRights(scope, id);
    if (!rights) {
      throw BoardErrors.notFound();
    }
    return rights;
  }

  /** Drawing sends several changes a second, so the rights are remembered for a few seconds. */
  async requireDraw(scope: ScopeType, id: string): Promise<void> {
    const { canDraw } = await this.requireCachedView(scope, id);
    if (!canDraw) {
      throw BoardErrors.drawingForbidden();
    }
  }

  forgetRights(): void {
    this.cache.clear();
  }

  private async requireCachedView(scope: ScopeType, id: string): Promise<BoardRightsType> {
    const now = Date.now();
    const key = `${scope.workspace.userId}:${id}`;
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > now) {
      return cached.rights;
    }

    const rights = await this.requireView(scope, id);
    for (const [oldKey, { expiresAt }] of this.cache) {
      if (expiresAt <= now) {
        this.cache.delete(oldKey);
      }
    }
    this.cache.set(key, { rights, expiresAt: now + CACHE_TTL_MS });
    return rights;
  }

  private async findRights({ workspace }: ScopeType, id: string): Promise<BoardRightsType | null> {
    const board = await this.boards.findById(id);
    if (!board) {
      return null;
    }
    if (board.tutorId === workspace.userId) {
      return { name: board.name, canDraw: true };
    }
    if (workspace.role !== UserRole.Student || board.workId !== null) {
      return null;
    }

    const openIn = await this.boards.listOpenInLessons(board.id);
    const lessons = await this.lessons().findStudentLessons(
      workspace.userId,
      openIn.map(({ lessonId }) => lessonId),
    );
    const [lesson] = lessons;
    if (!lesson) {
      return null;
    }

    const drawableAfterLesson = new Set(
      openIn.flatMap(({ lessonId, isDrawableAfterLesson }) => (isDrawableAfterLesson ? [lessonId] : [])),
    );
    const isDrawingTime = lessons.some(
      ({ id, status, isStudentActive }) => isStudentActive && (status === "scheduled" || drawableAfterLesson.has(id)),
    );
    const isAllowed = (await this.boards.findCanDraw(board.id, lesson.studentId)) ?? board.isDrawingEnabled;
    return { name: board.name, canDraw: isDrawingTime && isAllowed };
  }
}
