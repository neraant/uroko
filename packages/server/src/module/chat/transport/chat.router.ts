import { implement } from "@orpc/server";
import { chatContract } from "@workspace/contract/chat/chat.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(chatContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const chatRouter = os.router({});
