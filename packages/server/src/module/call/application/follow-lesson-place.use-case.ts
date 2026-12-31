import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import type { CallLifecycle } from "#src/module/call/application/call-lifecycle";
import type { CallSessionRepositoryType, LessonPortType } from "#src/module/call/application/port/call.port";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

type FollowLessonPlaceDepsType = {
  lessons: Pick<LessonPortType, "find">;
  sessions: Pick<CallSessionRepositoryType, "findActiveOrLastEnded">;
  lifecycle: Pick<CallLifecycle, "end">;
  realtime: Pick<RealtimePortType, "publish">;
};

export class FollowLessonPlaceUseCase {
  constructor(private readonly deps: FollowLessonPlaceDepsType) {}

  async execute(lessonId: string): Promise<void> {
    const { lessons, sessions, lifecycle, realtime } = this.deps;
    const lesson = await lessons.find(lessonId);
    if (!lesson) {
      return;
    }
    if (lesson.format !== LessonFormat.Uroko) {
      const session = await sessions.findActiveOrLastEnded(lessonId);
      if (session && !session.endedAt) {
        await lifecycle.end(session);
      }
    }
    await realtime.publish(`lesson:${lessonId}`, { type: "call.placeChanged" });
  }
}
