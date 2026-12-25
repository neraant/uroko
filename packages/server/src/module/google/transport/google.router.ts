import { implement } from "@orpc/server";
import { googleContract } from "@workspace/contract/google/google.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(googleContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const googleRouter = os.router({});
