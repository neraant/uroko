import { UserRole } from "@workspace/contract/auth/auth.schema";
import { boardIdSchema, type BoardKindType } from "@workspace/contract/board/board.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardRepositoryType, LessonPortType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

const CACHE_TTL_MS = 5000;

type BoardRightsType = { kind: BoardKindType; name: string; canDraw: boolean; isTutor: boolean };
type CacheEntryType = { rights: BoardRightsType; expiresAt: number };

export class BoardAccess {
  private readonly cache = new Map<string, CacheEntryType>();
  private generation = 0;

  constructor(
    private readonly boards: BoardRepositoryType,
    private readonly lessons: () => LessonPortType,
  ) {}

  async canView(scope: ScopeType, channelId: string): Promise<boolean> {
    return boardIdSchema.safeParse(channelId).success && (await this.findRights(scope, channelId)) !== null;
  }

  async requireView(scope: ScopeType, id: string): Promise<BoardRightsType> {
    const rights = await this.findRights(scope, id);
    if (!rights) {
      throw BoardErrors.notFound();
    }
    return rights;
  }

  async requireDraw(scope: ScopeType, id: string): Promise<void> {
    const { canDraw } = await this.requireCachedView(scope, id);
    if (!canDraw) {
      throw BoardErrors.drawingForbidden();
    }
  }

  async requireCachedView(scope: ScopeType, id: string): Promise<BoardRightsType> {
    const now = Date.now();
    const key = `${scope.workspace.userId}:${id}`;
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > now) {
      return cached.rights;
    }

    const { generation } = this;
    const rights = await this.requireView(scope, id);
    if (generation !== this.generation) {
      return rights;
    }
    for (const [oldKey, { expiresAt }] of this.cache) {
      if (expiresAt <= now) {
        this.cache.delete(oldKey);
      }
    }
    this.cache.set(key, { rights, expiresAt: now + CACHE_TTL_MS });
    return rights;
  }

  forgetRights(): void {
    this.generation++;
    this.cache.clear();
  }

  private async findRights(scope: ScopeType, id: string): Promise<BoardRightsType | null> {
    const { workspace } = scope;
    const board = await this.boards.findById(id);
    if (!board) {
      return null;
    }
    if (board.tutorId === workspace.userId) {
      return { kind: board.kind, name: board.name, canDraw: true, isTutor: true };
    }
    if (workspace.role !== UserRole.Student || board.workId !== null) {
      return null;
    }

    const attachments = new Map(
      (await this.boards.listOpenInLessons(id)).map((attachment) => [attachment.lessonId, attachment]),
    );
    const lessons = (await this.lessons().openMany(scope, [...attachments.keys()])).filter(
      ({ access }) => access !== "history",
    );
    const studentId = lessons[0]?.studentId;
    if (!studentId) {
      return null;
    }

    const isDrawingTime = lessons.some(
      ({ lesson, access }) =>
        access === "full" &&
        (lesson.status === LessonStatus.Scheduled || attachments.get(lesson.id)?.isDrawableAfterLesson),
    );
    const isAllowed = (await this.boards.findCanDraw(id, studentId)) ?? board.isDrawingEnabled;
    return { kind: board.kind, name: board.name, canDraw: isDrawingTime && isAllowed, isTutor: false };
  }
}
