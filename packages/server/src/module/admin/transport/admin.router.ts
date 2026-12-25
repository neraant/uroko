import { implement } from "@orpc/server";
import { adminContract } from "@workspace/contract/admin/admin.contract";
import {
  adminMiddleware,
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(adminContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware)
  .use(adminMiddleware);

export const adminRouter = os.router({});
