import type { TransactionType } from "@workspace/database/client";
import { GetFirstStepsUseCase } from "#src/module/dashboard/application/get-first-steps.use-case";
import type { DashboardModulesPortType } from "#src/module/dashboard/application/port/dashboard.port";
import { createDashboardRouter } from "#src/module/dashboard/transport/dashboard.router";
import type { AppModuleType } from "#src/shared/module/app.module";

type DashboardModuleDepsType = {
  modules: () => {
    student: { api: DashboardModulesPortType["students"] };
    lesson: { api: DashboardModulesPortType["lessons"] };
    invitation: { api: DashboardModulesPortType["invitations"] };
  };
};

export function createDashboardModule({ modules }: DashboardModuleDepsType) {
  return {
    api: {},
    router: createDashboardRouter({
      getFirstSteps: new GetFirstStepsUseCase(() => ({
        students: modules().student.api,
        lessons: modules().lesson.api,
        invitations: modules().invitation.api,
      })),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
