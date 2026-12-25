import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { fileContract } from "@workspace/contract/file/file.contract";
import type { GetUsedSpaceUseCase } from "#src/module/file/application/get-used-space.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(fileContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export function createFileRouter({ getUsedSpace }: { getUsedSpace: GetUsedSpaceUseCase }) {
  return os.router({
    usedSpace: os.usedSpace
      .use(requireWorkspaceRole(UserRole.Tutor))
      .handler(({ context }) => getUsedSpace.execute(context.scope)),
  });
}
