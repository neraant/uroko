import { implement } from "@orpc/server";
import { analyticsContract } from "@workspace/contract/analytics/analytics.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(analyticsContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const analyticsRouter = os.router({});
