import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { CallInputType, CallParticipantInputType } from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import type { LessonPortType, UserPortType } from "#src/module/call/application/port/call.port";
import { CallErrors } from "#src/module/call/domain/call.error";
import { type CallSessionType, canModerate } from "#src/module/call/domain/call.policy";

export class ModerationAccess {
  constructor(
    private readonly getCall: GetCallUseCase,
    private readonly lessons: LessonPortType,
    private readonly users: UserPortType,
  ) {}

  async openAsModerator(scope: ScopeType, input: CallInputType): ReturnType<GetCallUseCase["execute"]> {
    const call = await this.getCall.execute(scope, input);
    if (!canModerate(call.lesson, scope.actor)) {
      throw CallErrors.notModerator();
    }
    return call;
  }

  async findActiveCallAsModerator(scope: ScopeType, input: CallInputType): Promise<CallSessionType | null> {
    return (await this.openAsModerator(scope, input)).session;
  }

  async openStudent(scope: ScopeType, { id, userId }: CallParticipantInputType): Promise<CallSessionType> {
    const session = await this.findActiveCallAsModerator(scope, { id });
    if (!session) {
      throw CallErrors.notOpen();
    }
    const [user] = await this.users.findUsers([userId]);
    if (user?.role !== UserRole.Student || !(await this.lessons.open({ workspace: user }, id))) {
      throw CallErrors.participantNotFound();
    }
    return session;
  }
}
