import type { CallParticipantInputType } from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ModerationAccess } from "#src/module/call/application/moderation.access";
import type { CallRemovalRepositoryType } from "#src/module/call/application/port/call.port";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

export class LetParticipantBackUseCase {
  constructor(
    private readonly access: ModerationAccess,
    private readonly removals: CallRemovalRepositoryType,
    private readonly realtime: Pick<RealtimePortType, "publish">,
  ) {}

  async execute(scope: ScopeType, input: CallParticipantInputType): Promise<void> {
    const session = await this.access.openStudent(scope, input);
    await this.removals.delete(session.id, input.userId);
    await this.realtime.publish(`lesson:${input.id}`, { type: "call.removalsChanged" });
  }
}
