import { implement } from "@orpc/server";
import { studentContract } from "@workspace/contract/student/student.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(studentContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const studentRouter = os.router({});
