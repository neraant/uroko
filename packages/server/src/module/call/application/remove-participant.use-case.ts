import type { CallParticipantInputType } from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ModerationAccess } from "#src/module/call/application/moderation.access";
import type { CallRemovalRepositoryType } from "#src/module/call/application/port/call.port";
import { withVideo } from "#src/module/call/application/with-video";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";
import type { VideoPortType } from "#src/shared/service/video/video.port";

type RemoveParticipantDepsType = {
  access: ModerationAccess;
  removals: CallRemovalRepositoryType;
  video: Pick<VideoPortType, "removeParticipant">;
  realtime: Pick<RealtimePortType, "publish">;
};

export class RemoveParticipantUseCase {
  constructor(private readonly deps: RemoveParticipantDepsType) {}

  async execute(scope: ScopeType, input: CallParticipantInputType): Promise<void> {
    const { access, removals, video, realtime } = this.deps;
    const { id: room } = await access.openStudent(scope, input);
    await removals.add(room, input.userId);
    await realtime.publish(`lesson:${input.id}`, { type: "call.removalsChanged" });
    await withVideo(video.removeParticipant({ room, identity: input.userId }));
  }
}
