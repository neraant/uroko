import { implement } from "@orpc/server";
import { groupContract } from "@workspace/contract/group/group.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(groupContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const groupRouter = os.router({});
