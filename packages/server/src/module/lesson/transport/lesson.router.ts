import { implement } from "@orpc/server";
import { lessonContract } from "@workspace/contract/lesson/lesson.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(lessonContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const lessonRouter = os.router({});
