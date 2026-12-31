import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { dashboardContract } from "@workspace/contract/dashboard/dashboard.contract";
import type { GetFirstStepsUseCase } from "#src/module/dashboard/application/get-first-steps.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

type DashboardUseCasesType = {
  getFirstSteps: GetFirstStepsUseCase;
};

const os = implement(dashboardContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const createDashboardRouter = ({ getFirstSteps }: DashboardUseCasesType) =>
  os.router({
    firstSteps: os.firstSteps
      .use(requireWorkspaceRole(UserRole.Tutor))
      .handler(({ context }) => getFirstSteps.execute(context.scope)),
  });
