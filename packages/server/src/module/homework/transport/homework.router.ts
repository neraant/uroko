import { implement } from "@orpc/server";
import { homeworkContract } from "@workspace/contract/homework/homework.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(homeworkContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const homeworkRouter = os.router({});
