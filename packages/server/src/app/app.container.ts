import { createDatabase, type DatabaseType, type TransactionType } from "@workspace/database/client";
import { type AppRouterType, createOrpcHandlers } from "#src/app/orpc.handler";
import { createAdminModule } from "#src/module/admin/admin.api";
import { createAnalyticsModule } from "#src/module/analytics/analytics.api";
import { type AuthConfigType, createAuthModule } from "#src/module/auth/auth.api";
import { createBillingModule } from "#src/module/billing/billing.api";
import { createBoardModule } from "#src/module/board/board.api";
import { createCallModule } from "#src/module/call/call.api";
import { createChatModule } from "#src/module/chat/chat.api";
import { createDashboardModule } from "#src/module/dashboard/dashboard.api";
import { createExampleModule } from "#src/module/example/example.api"; // TEMPLATE-EXAMPLE
import { createFileModule } from "#src/module/file/file.api";
import { createGoogleModule } from "#src/module/google/google.api";
import { createGroupModule } from "#src/module/group/group.api";
import { createHomeworkModule } from "#src/module/homework/homework.api";
import { createInvitationModule } from "#src/module/invitation/invitation.api";
import { createLessonModule } from "#src/module/lesson/lesson.api";
import { createNotificationModule } from "#src/module/notification/notification.api";
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import { createProfileModule } from "#src/module/profile/profile.api";
import { createRecordingModule } from "#src/module/recording/recording.api";
import { createStudentModule } from "#src/module/student/student.api";
import { readEnv } from "#src/shared/env";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";
import { createLogger, type LoggerType } from "#src/shared/log/app.logger";
import { createOpenScope } from "#src/shared/orpc/scope";
import { createRealtimeHandler } from "#src/shared/realtime/realtime.handler";
import { createServices, type ServicesType } from "#src/shared/service/service.factory";

type AppConfigType = {
  db: DatabaseType;
  logger: LoggerType;
  services: ServicesType;
  auth: AuthConfigType;
  apiDocs: boolean;
};

type ModulesType = {
  auth: ReturnType<typeof createAuthModule>;
  profile: ReturnType<typeof createProfileModule>;
  student: ReturnType<typeof createStudentModule>;
  group: ReturnType<typeof createGroupModule>;
  invitation: ReturnType<typeof createInvitationModule>;
  lesson: ReturnType<typeof createLessonModule>;
  file: ReturnType<typeof createFileModule>;
  chat: ReturnType<typeof createChatModule>;
  board: ReturnType<typeof createBoardModule>;
  call: ReturnType<typeof createCallModule>;
  recording: ReturnType<typeof createRecordingModule>;
  google: ReturnType<typeof createGoogleModule>;
  homework: ReturnType<typeof createHomeworkModule>;
  billing: ReturnType<typeof createBillingModule>;
  dashboard: ReturnType<typeof createDashboardModule>;
  notification: ReturnType<typeof createNotificationModule>;
  admin: ReturnType<typeof createAdminModule>;
  analytics: ReturnType<typeof createAnalyticsModule>;
};

export function createApp({ db, logger, services, auth: authConfig, apiDocs }: AppConfigType) {
  const outbox = createOutboxModule({ db, logger, job: services.job });
  const bus = createTransactionalEventBus<TransactionType>();

  const deps = {
    db,
    logger,
    services,
    config: authConfig,
    outbox: outbox.api,
    publish: bus.publish,
    modules: () => modules,
  };
  const create = <TModule>(createModule: (moduleDeps: typeof deps) => TModule): TModule => createModule(deps);

  const modules: ModulesType = {
    auth: create(createAuthModule),
    profile: create(createProfileModule),
    student: create(createStudentModule),
    group: create(createGroupModule),
    invitation: create(createInvitationModule),
    lesson: create(createLessonModule),
    file: create(createFileModule),
    chat: create(createChatModule),
    board: create(createBoardModule),
    call: create(createCallModule),
    recording: create(createRecordingModule),
    google: create(createGoogleModule),
    homework: create(createHomeworkModule),
    billing: create(createBillingModule),
    dashboard: create(createDashboardModule),
    notification: create(createNotificationModule),
    admin: create(createAdminModule),
    analytics: create(createAnalyticsModule),
  };
  const { auth, admin } = modules;
  const example = createExampleModule(db, services.realtime); // TEMPLATE-EXAMPLE

  outbox.register(Object.values(modules));
  for (const { events } of Object.values(modules)) {
    bus.subscribe(events);
  }

  const router = {
    auth: modules.auth.router,
    profile: modules.profile.router,
    student: modules.student.router,
    group: modules.group.router,
    invitation: modules.invitation.router,
    lesson: modules.lesson.router,
    file: modules.file.router,
    chat: modules.chat.router,
    board: modules.board.router,
    call: modules.call.router,
    recording: modules.recording.router,
    google: modules.google.router,
    homework: modules.homework.router,
    billing: modules.billing.router,
    dashboard: modules.dashboard.router,
    notification: modules.notification.router,
    admin: modules.admin.router,
    analytics: modules.analytics.router,
    example: example.router, // TEMPLATE-EXAMPLE
  } satisfies AppRouterType;

  const openScope = createOpenScope({
    getActor: (headers) => auth.api.getActor(headers),
    findWorkspace: (userId) => auth.api.findWorkspace(userId),
    logAdminCall: (scope, call) => admin.api.logCall(scope, call),
  });

  const handlers = createOrpcHandlers({
    router,
    logger,
    trustedOrigins: authConfig.trustedOrigins,
    openScope,
    apiDocs,
  });

  const handleRealtime = createRealtimeHandler({
    realtime: services.realtime,
    openScope,
    logger,
    modules: Object.values(modules),
  });

  return {
    auth: auth.api,
    services,
    jobs: outbox.jobs,
    modules,
    openScope,
    handleRealtime,
    ...handlers,
  };
}

declare global {
  var __database: DatabaseType | undefined;
}

let app: ReturnType<typeof createApp> | undefined;

function createAppFromEnv() {
  const env = readEnv();
  const logger = createLogger();
  const services = createServices(env, logger);
  globalThis.__database ??= createDatabase(env.DATABASE_URL, (err) => logger.warn({ err }, "idle connection lost")).db;

  const newApp = createApp({
    db: globalThis.__database,
    logger,
    services,
    auth: {
      secret: env.BETTER_AUTH_SECRET,
      baseUrl: env.BETTER_AUTH_URL,
      trustedOrigins: env.trustedOrigins,
      rateLimit: env.AUTH_RATE_LIMIT,
    },
    apiDocs: env.NODE_ENV !== "production",
  });
  services.job.start(newApp.jobs);
  services.video.startEvents((event) => newApp.modules.call.api.handleVideoEvent(event));
  return newApp;
}

export function getApp() {
  return (app ??= createAppFromEnv());
}
