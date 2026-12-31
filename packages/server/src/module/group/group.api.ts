import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { CreateGroupUseCase } from "#src/module/group/application/create-group.use-case";
import { ListGroupsUseCase } from "#src/module/group/application/list-groups.use-case";
import { GetGroupUseCase } from "#src/module/group/application/get-group.use-case";
import { UpdateGroupUseCase } from "#src/module/group/application/update-group.use-case";
import { AddGroupMemberUseCase } from "#src/module/group/application/add-group-member.use-case";
import { SetMemberPriceUseCase } from "#src/module/group/application/set-member-price.use-case";
import { RemoveGroupMemberUseCase } from "#src/module/group/application/remove-group-member.use-case";
import { GroupDetailsQuery } from "#src/module/group/application/group-details.query";
import { ListGroupOptionsUseCase } from "#src/module/group/application/list-group-options.use-case";
import { GroupDetailsDrizzleRepository } from "#src/module/group/infrastructure/group-details.drizzle.repository";
import {
  createGroupTransaction,
  GroupDrizzleRepository,
  type PublishType,
} from "#src/module/group/infrastructure/group.drizzle.repository";
import { createGroupRouter } from "#src/module/group/transport/group.router";
import type { StudentPortType } from "#src/module/group/application/port/group.port";
import { countGroupsOfTutor } from "#src/module/group/infrastructure/group-loss.query";
import type { AppModuleType } from "#src/shared/module/app.module";

type GroupReadsType = Pick<GroupDetailsQuery, "find" | "findOfTutor" | "isMember" | "listGroupIds" | "listNames">;

export type GroupApiType = GroupReadsType & {
  bindTo: (client: DbClientType) => GroupReadsType;
};

type GroupModuleDepsType = {
  db: DatabaseType;
  publish: PublishType;
  modules: () => { student: { api: StudentPortType & { bindTo: (client: DbClientType) => StudentPortType } } };
};

export function createGroupModule({ db, publish, modules }: GroupModuleDepsType) {
  const createReads = (client: DbClientType) =>
    new GroupDetailsQuery(new GroupDetailsDrizzleRepository(client), () => modules().student.api.bindTo(client));
  const api: GroupApiType = Object.assign(createReads(db), { bindTo: createReads });

  const groups = new GroupDrizzleRepository(db);
  const transaction = createGroupTransaction({ db, publish, bindStudents: (tx) => modules().student.api.bindTo(tx) });

  return {
    api,
    router: createGroupRouter({
      createGroup: new CreateGroupUseCase(transaction),
      listGroups: new ListGroupsUseCase(groups),
      listGroupOptions: new ListGroupOptionsUseCase(new GroupDetailsDrizzleRepository(db)),
      getGroup: new GetGroupUseCase(groups, () => modules().student.api),
      updateGroup: new UpdateGroupUseCase(transaction),
      addGroupMember: new AddGroupMemberUseCase(transaction),
      setMemberPrice: new SetMemberPriceUseCase(transaction),
      removeGroupMember: new RemoveGroupMemberUseCase(transaction),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [
      {
        countLosses: async (userId) => ({ groups: await countGroupsOfTutor(db, userId) }),
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}
