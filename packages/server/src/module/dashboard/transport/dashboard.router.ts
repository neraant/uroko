import { implement } from "@orpc/server";
import { dashboardContract } from "@workspace/contract/dashboard/dashboard.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(dashboardContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const dashboardRouter = os.router({});
