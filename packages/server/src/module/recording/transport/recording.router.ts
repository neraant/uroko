import { implement } from "@orpc/server";
import { recordingContract } from "@workspace/contract/recording/recording.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(recordingContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const recordingRouter = os.router({});
