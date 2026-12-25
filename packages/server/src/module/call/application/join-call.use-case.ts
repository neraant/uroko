import { randomUUID } from "node:crypto";
import {
  type CallAttributesType,
  type CallConnectionType,
  type CallInputType,
  CallStatus,
} from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import type { CallSessionRepositoryType, CallSessionType } from "#src/module/call/application/port/call.port";
import { CallErrors } from "#src/module/call/domain/call.error";
import {
  EMPTY_ROOM_TIMEOUT_SECONDS,
  MAX_PARTICIPANTS,
  TOKEN_LIFETIME_SECONDS,
} from "#src/module/call/domain/call.policy";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";
import { type VideoPortType, VideoUnavailableError } from "#src/shared/service/video/video.port";

type JoinCallDepsType = {
  getCall: GetCallUseCase;
  sessions: CallSessionRepositoryType;
  video: VideoPortType;
  realtime: RealtimePortType;
};

export class JoinCallUseCase {
  constructor(private readonly deps: JoinCallDepsType) {}

  async execute(scope: ScopeType, input: CallInputType): Promise<CallConnectionType> {
    const { video } = this.deps;
    const { lesson, role, status, session } = await this.deps.getCall.execute(scope, input);
    if (status !== CallStatus.Open) {
      throw CallErrors.notOpen();
    }

    const { id: room } = await this.openRoom(session ?? { id: randomUUID(), lessonId: lesson.id });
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

  // The room comes first: once the call is saved, a waiting student enters it at once.
  private async openRoom(session: CallSessionType): Promise<CallSessionType> {
    const { video, sessions, realtime } = this.deps;
    try {
      await video.ensureRoom({
        name: session.id,
        maxParticipants: MAX_PARTICIPANTS,
        emptyTimeoutSeconds: EMPTY_ROOM_TIMEOUT_SECONDS,
      });
    } catch (error) {
      throw error instanceof VideoUnavailableError ? CallErrors.videoUnavailable(error) : error;
    }

    if (await sessions.start(session)) {
      await realtime.publish(`lesson:${session.lessonId}`, { type: "call.started" });
      return session;
    }
    const active = await sessions.findActive(session.lessonId);
    if (!active) {
      throw CallErrors.notOpen();
    }
    return active;
  }
}
