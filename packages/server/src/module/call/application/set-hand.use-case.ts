import { UserRole } from "@workspace/contract/auth/auth.schema";
import {
  type CallAttributesType,
  type CallParticipantInputType,
  CallStatus,
  type SetHandInputType,
} from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import type { ModerationAccess } from "#src/module/call/application/moderation.access";
import { withVideo } from "#src/module/call/application/with-video";
import { CallErrors } from "#src/module/call/domain/call.error";
import type { VideoPortType } from "#src/shared/service/video/video.port";

// LiveKit deletes an attribute with an empty value.
const LOWERED = "";

export class SetHandUseCase {
  constructor(
    private readonly getCall: GetCallUseCase,
    private readonly access: ModerationAccess,
    private readonly video: Pick<VideoPortType, "setAttributes">,
  ) {}

  async setOwn(scope: ScopeType, { id, isRaised }: SetHandInputType): Promise<void> {
    const { status, session, role } = await this.getCall.execute(scope, { id });
    if (role !== UserRole.Student) {
      throw CallErrors.notStudent();
    }
    if (!session || status !== CallStatus.Open) {
      throw CallErrors.notOpen();
    }
    await this.save(session.id, scope.actor.userId, isRaised ? new Date().toISOString() : LOWERED);
  }

  async lower(scope: ScopeType, input: CallParticipantInputType): Promise<void> {
    const { id: room } = await this.access.openStudent(scope, input);
    await this.save(room, input.userId, LOWERED);
  }

  private async save(room: string, identity: string, handRaisedAt: string): Promise<void> {
    const attributes = { handRaisedAt } satisfies Partial<CallAttributesType>;
    await withVideo(this.video.setAttributes({ room, identity, attributes }));
  }
}
