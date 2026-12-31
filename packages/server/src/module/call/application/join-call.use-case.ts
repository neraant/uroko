import { randomUUID } from "node:crypto";
import {
  type CallAttributesType,
  type CallConnectionType,
  type CallInputType,
  CallStatus,
} from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { CallLifecycle } from "#src/module/call/application/call-lifecycle";
import type { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import type { CallSessionRepositoryType } from "#src/module/call/application/port/call.port";
import { withVideo } from "#src/module/call/application/with-video";
import { CallErrors } from "#src/module/call/domain/call.error";
import {
  type CallLessonType,
  type CallSessionType,
  EMPTY_ROOM_TIMEOUT_SECONDS,
  MAX_PARTICIPANTS,
  TOKEN_LIFETIME_SECONDS,
} from "#src/module/call/domain/call.policy";
import type { VideoPortType } from "#src/shared/service/video/video.port";

type JoinCallDepsType = {
  getCall: GetCallUseCase;
  sessions: CallSessionRepositoryType;
  lifecycle: CallLifecycle;
  video: VideoPortType;
};

export class JoinCallUseCase {
  constructor(private readonly deps: JoinCallDepsType) {}

  async execute(scope: ScopeType, input: CallInputType): Promise<CallConnectionType> {
    const { video, sessions } = this.deps;
    const { lesson, role, status, session } = await this.deps.getCall.execute(scope, input);
    if (status !== CallStatus.Open) {
      throw CallErrors.notOpen();
    }

    const room = await this.openRoom(lesson, session);
    if (session && scope.actor.userId === lesson.tutorId) {
      await sessions.restartTutorAbsence(room, new Date());
    }
    const attributes: CallAttributesType = { role };
    const token = await video.signToken({
      room,
      identity: scope.actor.userId,
      name: scope.actor.name,
      attributes,
      expiresInSeconds: TOKEN_LIFETIME_SECONDS,
    });
    return { serverUrl: video.serverUrl, token };
  }

  private async openRoom(lesson: CallLessonType, session: CallSessionType | null): Promise<string> {
    const { video, sessions, lifecycle } = this.deps;
    const name = session?.id ?? randomUUID();
    await withVideo(
      video.ensureRoom({
        name,
        maxParticipants: MAX_PARTICIPANTS,
        emptyTimeoutSeconds: EMPTY_ROOM_TIMEOUT_SECONDS,
      }),
    );

    if (!session && (await lifecycle.start({ id: name, lessonId: lesson.id }))) {
      return name;
    }
    const current = await sessions.findActiveOrLastEnded(lesson.id);
    if (!current || current.endedAt) {
      throw CallErrors.notOpen();
    }
    return current.id;
  }
}
