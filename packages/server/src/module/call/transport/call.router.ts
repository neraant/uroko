import { implement } from "@orpc/server";
import { callContract } from "@workspace/contract/call/call.contract";
import type { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import type { JoinCallUseCase } from "#src/module/call/application/join-call.use-case";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(callContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

type CallRouterDepsType = { getCall: GetCallUseCase; joinCall: JoinCallUseCase };

export function createCallRouter({ getCall, joinCall }: CallRouterDepsType) {
  return os.router({
    get: os.get.handler(({ input, context }) => getCall.execute(context.scope, input)),
    join: os.join.handler(({ input, context }) => joinCall.execute(context.scope, input)),
  });
}
