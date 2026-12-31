import type { CallInputType } from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { CallLifecycle } from "#src/module/call/application/call-lifecycle";
import type { ModerationAccess } from "#src/module/call/application/moderation.access";

export class EndCallUseCase {
  constructor(
    private readonly access: ModerationAccess,
    private readonly lifecycle: CallLifecycle,
  ) {}

  async execute(scope: ScopeType, input: CallInputType): Promise<void> {
    const session = await this.access.findActiveCallAsModerator(scope, input);
    if (session) {
      await this.lifecycle.end(session);
    }
  }
}
