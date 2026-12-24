import { implement } from "@orpc/server";
import { authContract } from "@workspace/contract/auth/auth.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(authContract).$context<RequestContextType>().use(requestContextMiddleware);
const authed = os.use(authedMiddleware);

export const authRouter = os.router({
  me: authed.me.handler(({ context }) => context.scope),
});
