import { implement } from "@orpc/server";
import { adminContract } from "@workspace/contract/admin/admin.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(adminContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const adminRouter = os.router({});
