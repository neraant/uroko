import type { CallInputType } from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { CallLifecycle } from "#src/module/call/application/call-lifecycle";
import type { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import { CallErrors } from "#src/module/call/domain/call.error";

export class LeaveCallUseCase {
  constructor(
    private readonly getCall: GetCallUseCase,
    private readonly lifecycle: CallLifecycle,
  ) {}

  async execute(scope: ScopeType, input: CallInputType): Promise<void> {
    const { lesson, session } = await this.getCall.execute(scope, input);
    if (scope.actor.userId !== lesson.tutorId) {
      throw CallErrors.notModerator();
    }
    if (session) {
      await this.lifecycle.markTutorLeft(session);
    }
  }
}
