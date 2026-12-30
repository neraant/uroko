import { UserRole } from "@workspace/contract/auth/auth.schema";
import type {
  CallRemovalRepositoryType,
  CallSessionRepositoryType,
  CallSessionType,
  LessonPortType,
  UserPortType,
} from "#src/module/call/application/port/call.port";
import type { VideoEventType, VideoPortType } from "#src/shared/service/video/video.port";

type CheckParticipantDepsType = {
  sessions: CallSessionRepositoryType;
  removals: CallRemovalRepositoryType;
  lessons: LessonPortType;
  users: UserPortType;
  video: Pick<VideoPortType, "removeParticipant">;
};

/** Removes a person who has lost access from the room: a token stays valid for minutes after that. */
export class CheckParticipantUseCase {
  constructor(private readonly deps: CheckParticipantDepsType) {}

  async handleVideoEvent(event: VideoEventType): Promise<void> {
    if (event.type !== "participantJoined") {
      return;
    }
    const session = await this.deps.sessions.findActiveById(event.room);
    if (session) {
      await this.check(session, event.identity);
    }
  }

  async checkAllCalls(userId: string): Promise<void> {
    const sessions = await this.deps.sessions.listActivePossiblyJoinedBy(userId);
    await Promise.all(sessions.map((session) => this.check(session, userId)));
  }

  private async check(session: CallSessionType, userId: string): Promise<void> {
    if (!(await this.isAllowed(session, userId))) {
      await this.deps.video.removeParticipant({ room: session.id, identity: userId });
    }
  }

  private async isAllowed({ id, lessonId }: CallSessionType, userId: string): Promise<boolean> {
    const { users, removals, lessons } = this.deps;
    const [user] = await users.findUsers([userId]);
    if (!user || (await users.isBlocked(userId))) {
      return false;
    }
    if (user.role === UserRole.Admin) {
      return true;
    }
    if (await removals.has(id, userId)) {
      return false;
    }
    return (await lessons.open({ workspace: user }, lessonId))?.access === "full";
  }
}
