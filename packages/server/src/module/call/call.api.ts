import { callInputSchema } from "@workspace/contract/call/call.schema";
import { ChannelKind } from "@workspace/contract/shared/realtime.schema";
import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import { JoinCallUseCase } from "#src/module/call/application/join-call.use-case";
import type { LessonPortType } from "#src/module/call/application/port/call.port";
import { CallSessionDrizzleRepository } from "#src/module/call/infrastructure/call-session.drizzle.repository";
import { createCallRouter } from "#src/module/call/transport/call.router";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { ServicesType } from "#src/shared/service/service.factory";
import type { VideoEventType } from "#src/shared/service/video/video.port";

type CallModuleDepsType = {
  db: DatabaseType;
  services: Pick<ServicesType, "video" | "realtime">;
  modules: () => { lesson: { api: LessonPortType } };
};

export function createCallModule({ db, services: { video, realtime }, modules }: CallModuleDepsType) {
  const sessions = new CallSessionDrizzleRepository(db);
  const lessons: LessonPortType = { open: (scope, id) => modules().lesson.api.open(scope, id) };
  const getCall = new GetCallUseCase(sessions, lessons);
  const joinCall = new JoinCallUseCase({ getCall, sessions, video, realtime });

  return {
    api: { handleVideoEvent: (_event: VideoEventType) => Promise.resolve() },
    router: createCallRouter({ getCall, joinCall }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {
      [ChannelKind.Lesson]: async (scope, id) =>
        callInputSchema.safeParse({ id }).success && (await lessons.open(scope, id))?.access === "full",
    },
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
