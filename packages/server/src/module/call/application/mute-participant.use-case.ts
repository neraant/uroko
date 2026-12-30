import type { CallParticipantInputType } from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ModerationAccess } from "#src/module/call/application/moderation.access";
import { withVideo } from "#src/module/call/application/with-video";
import type { VideoPortType } from "#src/shared/service/video/video.port";

export class MuteParticipantUseCase {
  constructor(
    private readonly access: ModerationAccess,
    private readonly video: Pick<VideoPortType, "mute">,
  ) {}

  async execute(scope: ScopeType, input: CallParticipantInputType): Promise<void> {
    const { id: room } = await this.access.openStudent(scope, input);
    await withVideo(this.video.mute({ room, identity: input.userId, source: "microphone" }));
  }
}
