import { implement } from "@orpc/server";
import { profileContract } from "@workspace/contract/profile/profile.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(profileContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const profileRouter = os.router({});
