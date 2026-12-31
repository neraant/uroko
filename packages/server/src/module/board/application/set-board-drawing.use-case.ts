import type {
  SetBoardDrawingInputType,
  SetStudentDrawingInputType,
} from "@workspace/contract/board/lesson-board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAnnouncer } from "#src/module/board/application/board.announcer";
import type { BoardDrawingTransactionType, StudentPortType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

export class SetBoardDrawingUseCase {
  constructor(
    private readonly transaction: BoardDrawingTransactionType,
    private readonly students: () => StudentPortType,
    private readonly announcer: BoardAnnouncer,
  ) {}

  async forEveryone({ workspace }: ScopeType, { id, isEnabled }: SetBoardDrawingInputType): Promise<void> {
    await this.transaction(async ({ boards }) => {
      if (!(await boards.lockOfTutor({ id, tutorId: workspace.userId }))) {
        throw BoardErrors.notFound();
      }
      await boards.saveDrawingForEveryone(id, isEnabled);
    });
    await this.announcer.announceDrawing([id]);
  }

  async forStudent({ workspace }: ScopeType, { id, ...permission }: SetStudentDrawingInputType): Promise<void> {
    const tutorId = workspace.userId;
    const [student] = await this.students().listOfTutor(tutorId, [permission.studentId]);
    if (!student) {
      throw BoardErrors.studentNotFound();
    }
    await this.transaction(async ({ boards }) => {
      if (!(await boards.lockOfTutor({ id, tutorId }))) {
        throw BoardErrors.notFound();
      }
      await boards.savePermission(id, permission);
    });
    await this.announcer.announceDrawing([id]);
  }
}
