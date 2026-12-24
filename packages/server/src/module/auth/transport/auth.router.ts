import { implement } from "@orpc/server";
import { authContract } from "@workspace/contract/auth/auth.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(authContract).$context<RequestContextType>().use(requestContextMiddleware);

export const authRouter = os.router({
  me: os.me.use(authedMiddleware).handler(({ context }) => context.actor),
});
