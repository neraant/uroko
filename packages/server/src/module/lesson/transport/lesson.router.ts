import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { lessonContract } from "@workspace/contract/lesson/lesson.contract";
import type { FindOverlapsUseCase } from "#src/module/lesson/application/find-overlaps.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

type LessonUseCasesType = {
  findOverlaps: FindOverlapsUseCase;
};

const os = implement(lessonContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const createLessonRouter = ({ findOverlaps }: LessonUseCasesType) =>
  os.router({
    findOverlaps: os.findOverlaps
      .use(requireWorkspaceRole(UserRole.Tutor))
      .handler(({ context, input }) => findOverlaps.execute(context.scope, input)),
  });
