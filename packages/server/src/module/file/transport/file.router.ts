import { implement } from "@orpc/server";
import { fileContract } from "@workspace/contract/file/file.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(fileContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const fileRouter = os.router({});
