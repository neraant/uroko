import { callInputSchema } from "@workspace/contract/call/call.schema";
import { ChannelKind } from "@workspace/contract/shared/realtime.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { z } from "zod";
import { CallJob, CallLifecycle } from "#src/module/call/application/call-lifecycle";
import { CheckParticipantUseCase } from "#src/module/call/application/check-participant.use-case";
import { EndCallUseCase } from "#src/module/call/application/end-call.use-case";
import { FollowLessonPlaceUseCase } from "#src/module/call/application/follow-lesson-place.use-case";
import { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import { HandleVideoEventUseCase } from "#src/module/call/application/handle-video-event.use-case";
import { JoinCallUseCase } from "#src/module/call/application/join-call.use-case";
import { LeaveCallUseCase } from "#src/module/call/application/leave-call.use-case";
import { LetParticipantBackUseCase } from "#src/module/call/application/let-participant-back.use-case";
import { ListRemovedParticipantsUseCase } from "#src/module/call/application/list-removed-participants.use-case";
import { ModerationAccess } from "#src/module/call/application/moderation.access";
import { MuteParticipantUseCase } from "#src/module/call/application/mute-participant.use-case";
import type {
  CallFilePortType,
  CallTransactionType,
  LessonPortType,
  UserPortType,
} from "#src/module/call/application/port/call.port";
import { RemoveParticipantUseCase } from "#src/module/call/application/remove-participant.use-case";
import { SetHandUseCase } from "#src/module/call/application/set-hand.use-case";
import { ShowMaterialUseCase } from "#src/module/call/application/show-material.use-case";
import { CallRemovalDrizzleRepository } from "#src/module/call/infrastructure/call-removal.drizzle.repository";
import { CallSessionDrizzleRepository } from "#src/module/call/infrastructure/call-session.drizzle.repository";
import { createCallRouter } from "#src/module/call/transport/call.router";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import { announceAccessChange } from "#src/shared/realtime/channel.access";
import type { ServicesType } from "#src/shared/service/service.factory";
import type { VideoEventType } from "#src/shared/service/video/video.port";

type CallModuleDepsType = {
  db: DatabaseType;
  services: Pick<ServicesType, "video" | "realtime">;
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  modules: () => {
    auth: { api: UserPortType };
    lesson: { api: LessonPortType };
    student: { api: Pick<StudentApiType, "bindTo"> };
    file: { api: CallFilePortType };
  };
};

const CHECK_PARTICIPANT_JOB = "call.checkParticipant";
const FOLLOW_PLACE_JOB = "call.followPlace";
const lessonDataSchema = z.object({ lessonId: z.uuid() });
const checkParticipantDataSchema = z.object({ userId: z.string() });
const REMOVE_PARTICIPANT_JOB = "call.removeParticipant";
const removeParticipantDataSchema = z.object({ sessionId: z.uuid(), userId: z.string() });
const sessionDataSchema = z.object({ sessionId: z.uuid() });

export function createCallModule({ db, services: { video, realtime }, outbox, modules }: CallModuleDepsType) {
  const sessions = new CallSessionDrizzleRepository(db);
  const removals = new CallRemovalDrizzleRepository(db);
  const lessons: LessonPortType = {
    find: (id) => modules().lesson.api.find(id),
    open: (scope, id) => modules().lesson.api.open(scope, id),
  };
  const users: UserPortType = {
    findUsers: (userIds) => modules().auth.api.findUsers(userIds),
    isBlocked: (userId) => modules().auth.api.isBlocked(userId),
  };
  const files: CallFilePortType = { getFile: (scope, input) => modules().file.api.getFile(scope, input) };
  const getCall = new GetCallUseCase(sessions, removals, lessons);
  const checkParticipant = new CheckParticipantUseCase({ sessions, removals, lessons, users, video });
  const moderation = new ModerationAccess(getCall, lessons, users);
  const transaction: CallTransactionType = (work) =>
    db.transaction((tx) => work({ sessions: new CallSessionDrizzleRepository(tx), outbox: outbox.bindTo(tx) }));
  const lifecycle = new CallLifecycle({ transaction, sessions, video, realtime });
  const videoEvents = new HandleVideoEventUseCase({ sessions, lifecycle, checkParticipant, video });

  const followPlace = new FollowLessonPlaceUseCase({ lessons, sessions, lifecycle, realtime });

  const queueCheck = ({ userId }: { userId: string }, tx: TransactionType): Promise<void> =>
    outbox.bindTo(tx).add({ kind: CHECK_PARTICIPANT_JOB, data: { userId } });
  const queueStudentCheck = async ({ studentId }: { studentId: string }, tx: TransactionType): Promise<void> => {
    const student = await modules().student.api.bindTo(tx).find(studentId);
    if (student?.userId) {
      await queueCheck({ userId: student.userId }, tx);
    }
  };

  return {
    api: { handleVideoEvent: (event: VideoEventType) => videoEvents.execute(event) },
    router: createCallRouter({
      getCall,
      joinCall: new JoinCallUseCase({ getCall, sessions, lifecycle, video }),
      leaveCall: new LeaveCallUseCase(getCall, lifecycle),
      endCall: new EndCallUseCase(moderation, lifecycle),
      setHand: new SetHandUseCase(getCall, moderation, video),
      showMaterial: new ShowMaterialUseCase(moderation, files, realtime),
      muteParticipant: new MuteParticipantUseCase(moderation, video),
      removeParticipant: new RemoveParticipantUseCase({ access: moderation, removals, video, realtime }),
      letParticipantBack: new LetParticipantBackUseCase(moderation, removals, realtime),
      listRemovedParticipants: new ListRemovedParticipantsUseCase(moderation, removals, users),
    }),
    events: {
      "student.disconnected": queueStudentCheck,
      "student.archived": queueStudentCheck,
      "student.restored": queueStudentCheck,
      "group.memberRemoved": queueStudentCheck,
      "user.blocked": queueCheck,
      "lesson.placeChanged": ({ lessonId }, tx) =>
        outbox.bindTo(tx).add({ kind: FOLLOW_PLACE_JOB, data: { lessonId } }),
    },
    outbox: {
      [CHECK_PARTICIPANT_JOB]: {
        run: async ({ data }) => {
          const { userId } = checkParticipantDataSchema.parse(data);
          await announceAccessChange(realtime, userId);
          await checkParticipant.checkAllCalls(userId);
        },
      },
      [FOLLOW_PLACE_JOB]: { run: ({ data }) => followPlace.execute(lessonDataSchema.parse(data).lessonId) },
      [REMOVE_PARTICIPANT_JOB]: {
        run: ({ data }) => {
          const { sessionId, userId } = removeParticipantDataSchema.parse(data);
          return video.removeParticipant({ room: sessionId, identity: userId });
        },
      },
      [CallJob.CheckTutor]: {
        run: async ({ data }) => {
          const { recheckAt } = await lifecycle.syncTutorPresenceById(sessionDataSchema.parse(data).sessionId);
          return recheckAt ? { continueAt: recheckAt } : undefined;
        },
      },
      [CallJob.CloseRoom]: {
        run: ({ data }) => video.closeRoom(sessionDataSchema.parse(data).sessionId),
      },
    },
    sweep: [{ name: "check-calls", run: () => lifecycle.checkAllCalls() }],
    fileAccess: {},
    channels: {
      [ChannelKind.Lesson]: async (scope, id) =>
        callInputSchema.safeParse({ id }).success && (await lessons.open(scope, id))?.access === "full",
    },
    deletion: [
      {
        beforeDelete: async (userId, tx) => {
          const active = await new CallSessionDrizzleRepository(tx).listActivePossiblyJoinedBy(userId);
          for (const { id: sessionId, tutorId } of active) {
            await outbox
              .bindTo(tx)
              .add(
                tutorId === userId
                  ? { kind: CallJob.CloseRoom, data: { sessionId } }
                  : { kind: REMOVE_PARTICIPANT_JOB, data: { sessionId, userId } },
              );
          }
        },
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}
