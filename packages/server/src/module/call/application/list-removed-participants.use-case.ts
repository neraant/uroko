import type { CallInputType, RemovedParticipantDtoType } from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ModerationAccess } from "#src/module/call/application/moderation.access";
import type { CallRemovalRepositoryType, UserPortType } from "#src/module/call/application/port/call.port";

export class ListRemovedParticipantsUseCase {
  constructor(
    private readonly access: ModerationAccess,
    private readonly removals: CallRemovalRepositoryType,
    private readonly users: UserPortType,
  ) {}

  async execute(scope: ScopeType, input: CallInputType): Promise<RemovedParticipantDtoType[]> {
    const session = await this.access.findActiveCallAsModerator(scope, input);
    const users = session ? await this.users.findUsers(await this.removals.list(session.id)) : [];
    return users.map(({ userId, name }) => ({ userId, name })).sort((a, b) => a.name.localeCompare(b.name));
  }
}
