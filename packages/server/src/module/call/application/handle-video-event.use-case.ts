import type { CallLifecycle } from "#src/module/call/application/call-lifecycle";
import type { CheckParticipantUseCase } from "#src/module/call/application/check-participant.use-case";
import type { CallSessionRepositoryType } from "#src/module/call/application/port/call.port";
import type { VideoEventType, VideoPortType } from "#src/shared/service/video/video.port";

type HandleVideoEventDepsType = {
  sessions: Pick<CallSessionRepositoryType, "findById">;
  lifecycle: CallLifecycle;
  checkParticipant: CheckParticipantUseCase;
  video: Pick<VideoPortType, "closeRoom">;
};

export class HandleVideoEventUseCase {
  constructor(private readonly deps: HandleVideoEventDepsType) {}

  async execute(event: VideoEventType): Promise<void> {
    const { sessions, lifecycle, checkParticipant, video } = this.deps;
    const session = await sessions.findById(event.room);
    if (!session) {
      return;
    }
    if (session.endedAt) {
      if (event.type === "participantJoined") {
        await video.closeRoom(session.id);
      }
      return;
    }
    if (event.type === "participantJoined") {
      await checkParticipant.check(session, event.identity);
    }
    if (event.type === "roomFinished" || event.identity === session.tutorId) {
      await lifecycle.syncTutorPresence(session);
    }
  }
}
