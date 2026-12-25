import { implement } from "@orpc/server";
import { boardContract } from "@workspace/contract/board/board.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(boardContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const boardRouter = os.router({});
