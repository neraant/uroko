import type { TransactionType } from "@workspace/database/client";
import { invitationRouter } from "#src/module/invitation/transport/invitation.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createInvitationModule() {
  return {
    api: {},
    router: invitationRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
