import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { homeworkContract } from "@workspace/contract/homework/homework.contract";
import type { CreateHomeworkUseCase } from "#src/module/homework/application/create-homework.use-case";
import type { DeleteHomeworkUseCase } from "#src/module/homework/application/delete-homework.use-case";
import type { GetHomeworkUseCase } from "#src/module/homework/application/get-homework.use-case";
import type { GetMyHomeworkUseCase } from "#src/module/homework/application/get-my-homework.use-case";
import type { ListMyHomeworkUseCase } from "#src/module/homework/application/list-my-homework.use-case";
import type { ListHomeworkUseCase } from "#src/module/homework/application/list-homework.use-case";
import type { SaveToLibraryUseCase } from "#src/module/homework/application/save-to-library.use-case";
import type { UpdateHomeworkUseCase } from "#src/module/homework/application/update-homework.use-case";
import type { MarkSubmittedUseCase } from "#src/module/homework/application/mark-submitted.use-case";
import type { SaveDraftUseCase } from "#src/module/homework/application/save-draft.use-case";
import type { SubmitHomeworkUseCase } from "#src/module/homework/application/submit-homework.use-case";
import type { UndoMarkUseCase } from "#src/module/homework/application/undo-mark.use-case";
import type { WithdrawHomeworkUseCase } from "#src/module/homework/application/withdraw-homework.use-case";
import type { GetWorkUseCase } from "#src/module/homework/application/get-work.use-case";
import type { ListToReviewUseCase } from "#src/module/homework/application/list-to-review.use-case";
import type { ListUnfinishedUseCase } from "#src/module/homework/application/list-unfinished.use-case";
import type { SaveReviewUseCase } from "#src/module/homework/application/save-review.use-case";
import type { StartReviewUseCase } from "#src/module/homework/application/start-review.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(homeworkContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);
const tutorOnly = os.use(requireWorkspaceRole(UserRole.Tutor));
const studentOnly = os.use(requireWorkspaceRole(UserRole.Student));

type HomeworkRouterDepsType = {
  createHomework: CreateHomeworkUseCase;
  listHomework: ListHomeworkUseCase;
  getHomework: GetHomeworkUseCase;
  updateHomework: UpdateHomeworkUseCase;
  saveToLibrary: SaveToLibraryUseCase;
  deleteHomework: DeleteHomeworkUseCase;
  listMyHomework: ListMyHomeworkUseCase;
  listUnfinished: ListUnfinishedUseCase;
  getMyHomework: GetMyHomeworkUseCase;
  markSubmitted: MarkSubmittedUseCase;
  saveDraft: SaveDraftUseCase;
  submitHomework: SubmitHomeworkUseCase;
  undoMark: UndoMarkUseCase;
  withdrawHomework: WithdrawHomeworkUseCase;
  listToReview: ListToReviewUseCase;
  getWork: GetWorkUseCase;
  startReview: StartReviewUseCase;
  saveReview: SaveReviewUseCase;
};

export function createHomeworkRouter(useCases: HomeworkRouterDepsType) {
  return os.router({
    create: tutorOnly.create.handler(({ input, context }) => useCases.createHomework.execute(context.scope, input)),
    list: tutorOnly.list.handler(({ input, context }) => useCases.listHomework.execute(context.scope, input)),
    get: tutorOnly.get.handler(({ input, context }) => useCases.getHomework.execute(context.scope, input)),
    update: tutorOnly.update.handler(({ input, context }) => useCases.updateHomework.execute(context.scope, input)),
    saveToLibrary: tutorOnly.saveToLibrary.handler(({ input, context }) =>
      useCases.saveToLibrary.execute(context.scope, input),
    ),
    delete: tutorOnly.delete.handler(({ input, context }) => useCases.deleteHomework.execute(context.scope, input)),
    listMine: studentOnly.listMine.handler(({ input, context }) =>
      useCases.listMyHomework.execute(context.scope, input),
    ),
    listUnfinished: studentOnly.listUnfinished.handler(({ input, context }) =>
      useCases.listUnfinished.execute(context.scope, input),
    ),
    getMine: studentOnly.getMine.handler(({ input, context }) => useCases.getMyHomework.execute(context.scope, input)),
    saveDraft: studentOnly.saveDraft.handler(({ input, context }) => useCases.saveDraft.execute(context.scope, input)),
    submit: studentOnly.submit.handler(({ input, context }) => useCases.submitHomework.execute(context.scope, input)),
    withdraw: studentOnly.withdraw.handler(({ input, context }) =>
      useCases.withdrawHomework.execute(context.scope, input),
    ),
    markSubmitted: tutorOnly.markSubmitted.handler(({ input, context }) =>
      useCases.markSubmitted.execute(context.scope, input),
    ),
    undoMark: tutorOnly.undoMark.handler(({ input, context }) => useCases.undoMark.execute(context.scope, input)),
    listToReview: tutorOnly.listToReview.handler(({ input, context }) =>
      useCases.listToReview.execute(context.scope, input),
    ),
    getWork: tutorOnly.getWork.handler(({ input, context }) => useCases.getWork.execute(context.scope, input)),
    startReview: tutorOnly.startReview.handler(({ input, context }) =>
      useCases.startReview.execute(context.scope, input),
    ),
    saveReview: tutorOnly.saveReview.handler(({ input, context }) => useCases.saveReview.execute(context.scope, input)),
  });
}
