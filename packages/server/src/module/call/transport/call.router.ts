import { implement } from "@orpc/server";
import { callContract } from "@workspace/contract/call/call.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(callContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const callRouter = os.router({});
