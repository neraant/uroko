import { implement } from "@orpc/server";
import { billingContract } from "@workspace/contract/billing/billing.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(billingContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const billingRouter = os.router({});
