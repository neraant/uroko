import { implement } from "@orpc/server";
import { notificationContract } from "@workspace/contract/notification/notification.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(notificationContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const notificationRouter = os.router({});
