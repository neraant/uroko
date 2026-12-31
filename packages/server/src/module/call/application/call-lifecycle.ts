import type { CallSessionRepositoryType, CallTransactionType } from "#src/module/call/application/port/call.port";
import { type CallSessionType, getClosesAt } from "#src/module/call/domain/call.policy";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";
import type { VideoPortType } from "#src/shared/service/video/video.port";

export const CallJob = { CheckTutor: "call.checkTutor", CloseRoom: "call.closeRoom" } as const;

type CallLifecycleDepsType = {
  transaction: CallTransactionType;
  sessions: CallSessionRepositoryType;
  video: Pick<VideoPortType, "listParticipants">;
  realtime: Pick<RealtimePortType, "publish">;
};

type TutorPresenceType = { recheckAt: Date | null };

export class CallLifecycle {
  constructor(private readonly deps: CallLifecycleDepsType) {}

  async start(session: Pick<CallSessionType, "id" | "lessonId">): Promise<boolean> {
    const startedAt = new Date();
    const isStarted = await this.deps.transaction(async ({ sessions, outbox }) => {
      const isNew = await sessions.start({ ...session, startedAt, tutorAwaySince: startedAt });
      if (isNew) {
        await outbox.add(createTutorCheck(session.id, startedAt));
      }
      return isNew;
    });
    if (isStarted) {
      await this.announce(session, "call.started");
    }
    return isStarted;
  }

  async markTutorLeft(session: CallSessionType): Promise<void> {
    const leftAt = new Date();
    const isMarked = await this.deps.transaction(async ({ sessions, outbox }) => {
      const hasLeft = await sessions.markTutorLeft(session.id, leftAt);
      if (hasLeft) {
        await outbox.add(createTutorCheck(session.id, leftAt));
      }
      return hasLeft;
    });
    if (isMarked) {
      await this.announce(session, "call.tutorLeft");
    }
  }

  async end(session: CallSessionType, condition?: { ifTutorAwaySince: Date }): Promise<void> {
    const isEnded = await this.deps.transaction(async ({ sessions, outbox }) => {
      const hasEnded = await sessions.end(session.id, new Date(), condition);
      if (hasEnded) {
        await outbox.add({ kind: CallJob.CloseRoom, data: { sessionId: session.id } });
      }
      return hasEnded;
    });
    if (isEnded) {
      await this.announce(session, "call.ended");
    }
  }

  async syncTutorPresence(session: CallSessionType): Promise<TutorPresenceType> {
    const { video, sessions } = this.deps;
    const participants = await video.listParticipants(session.id);
    if (participants.some(({ identity }) => identity === session.tutorId)) {
      if (await sessions.markTutorReturned(session.id)) {
        await this.announce(session, "call.tutorReturned");
      }
      return { recheckAt: null };
    }

    const { tutorAwaySince } = session;
    if (!tutorAwaySince) {
      await this.markTutorLeft(session);
      return { recheckAt: null };
    }
    const closesAt = getClosesAt(tutorAwaySince);
    if (closesAt > new Date()) {
      return { recheckAt: closesAt };
    }
    await this.end(session, { ifTutorAwaySince: tutorAwaySince });
    return { recheckAt: null };
  }

  async syncTutorPresenceById(sessionId: string): Promise<TutorPresenceType> {
    const session = await this.deps.sessions.findById(sessionId);
    return session && !session.endedAt ? this.syncTutorPresence(session) : { recheckAt: null };
  }

  async checkAllCalls(): Promise<void> {
    const sessions = await this.deps.sessions.listActive();
    await Promise.all(sessions.map((session) => this.syncTutorPresence(session)));
  }

  private async announce({ lessonId }: Pick<CallSessionType, "lessonId">, type: `call.${string}`): Promise<void> {
    await this.deps.realtime.publish(`lesson:${lessonId}`, { type });
  }
}

const createTutorCheck = (sessionId: string, tutorAwaySince: Date) => ({
  kind: CallJob.CheckTutor,
  data: { sessionId },
  runAt: getClosesAt(tutorAwaySince),
});
