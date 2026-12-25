import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { groupContract } from "@workspace/contract/group/group.contract";
import type { ListGroupOptionsUseCase } from "#src/module/group/application/list-group-options.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(groupContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware)
  .use(requireWorkspaceRole(UserRole.Tutor));

type GroupRouterDepsType = { listGroupOptions: ListGroupOptionsUseCase };

export function createGroupRouter({ listGroupOptions }: GroupRouterDepsType) {
  return os.router({
    options: os.options.handler(({ context }) => listGroupOptions.execute(context.scope)),
  });
}
