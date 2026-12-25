import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { groupContract } from "@workspace/contract/group/group.contract";
import type { ListGroupOptionsUseCase } from "#src/module/group/application/list-group-options.use-case";
import type { CreateGroupUseCase } from "#src/module/group/application/create-group.use-case";
import type { ListGroupsUseCase } from "#src/module/group/application/list-groups.use-case";
import type { GetGroupUseCase } from "#src/module/group/application/get-group.use-case";
import type { UpdateGroupUseCase } from "#src/module/group/application/update-group.use-case";
import type { AddGroupMemberUseCase } from "#src/module/group/application/add-group-member.use-case";
import type { SetMemberPriceUseCase } from "#src/module/group/application/set-member-price.use-case";
import type { RemoveGroupMemberUseCase } from "#src/module/group/application/remove-group-member.use-case";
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

type GroupRouterDepsType = {
  createGroup: CreateGroupUseCase;
  listGroups: ListGroupsUseCase;
  listGroupOptions: ListGroupOptionsUseCase;
  getGroup: GetGroupUseCase;
  updateGroup: UpdateGroupUseCase;
  addGroupMember: AddGroupMemberUseCase;
  setMemberPrice: SetMemberPriceUseCase;
  removeGroupMember: RemoveGroupMemberUseCase;
};

export function createGroupRouter(useCases: GroupRouterDepsType) {
  return os.router({
    create: os.create.handler(({ input, context }) => useCases.createGroup.execute(context.scope, input)),
    list: os.list.handler(({ input, context }) => useCases.listGroups.execute(context.scope, input)),
    options: os.options.handler(({ context }) => useCases.listGroupOptions.execute(context.scope)),
    get: os.get.handler(({ input, context }) => useCases.getGroup.execute(context.scope, input)),
    update: os.update.handler(({ input, context }) => useCases.updateGroup.execute(context.scope, input)),
    addMember: os.addMember.handler(({ input, context }) => useCases.addGroupMember.execute(context.scope, input)),
    setMemberPrice: os.setMemberPrice.handler(({ input, context }) =>
      useCases.setMemberPrice.execute(context.scope, input),
    ),
    removeMember: os.removeMember.handler(({ input, context }) =>
      useCases.removeGroupMember.execute(context.scope, input),
    ),
  });
}
