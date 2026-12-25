import { implement } from "@orpc/server";
import { invitationContract } from "@workspace/contract/invitation/invitation.contract";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(invitationContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

export const invitationRouter = os.router({});
