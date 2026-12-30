import { implement } from "@orpc/server";
import { callContract } from "@workspace/contract/call/call.contract";
import type { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import type { JoinCallUseCase } from "#src/module/call/application/join-call.use-case";
import type { LetParticipantBackUseCase } from "#src/module/call/application/let-participant-back.use-case";
import type { ListRemovedParticipantsUseCase } from "#src/module/call/application/list-removed-participants.use-case";
import type { MuteParticipantUseCase } from "#src/module/call/application/mute-participant.use-case";
import type { RemoveParticipantUseCase } from "#src/module/call/application/remove-participant.use-case";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(callContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

type CallRouterDepsType = {
  getCall: GetCallUseCase;
  joinCall: JoinCallUseCase;
  muteParticipant: MuteParticipantUseCase;
  removeParticipant: RemoveParticipantUseCase;
  letParticipantBack: LetParticipantBackUseCase;
  listRemovedParticipants: ListRemovedParticipantsUseCase;
};

export function createCallRouter(useCases: CallRouterDepsType) {
  return os.router({
    get: os.get.handler(({ input, context }) => useCases.getCall.execute(context.scope, input)),
    join: os.join.handler(({ input, context }) => useCases.joinCall.execute(context.scope, input)),
    mute: os.mute.handler(({ input, context }) => useCases.muteParticipant.execute(context.scope, input)),
    remove: os.remove.handler(({ input, context }) => useCases.removeParticipant.execute(context.scope, input)),
    letBack: os.letBack.handler(({ input, context }) => useCases.letParticipantBack.execute(context.scope, input)),
    listRemoved: os.listRemoved.handler(({ input, context }) =>
      useCases.listRemovedParticipants.execute(context.scope, input),
    ),
  });
}
