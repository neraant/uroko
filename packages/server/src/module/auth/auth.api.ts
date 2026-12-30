import type { TransactionType } from "@workspace/database/client";
import { BetterAuthAdapter, type BetterAuthAdapterDepsType } from "#src/module/auth/infrastructure/better-auth.adapter";
import { authRouter } from "#src/module/auth/transport/auth.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export type AuthConfigType = BetterAuthAdapterDepsType["config"];

type AuthModuleDepsType = Omit<BetterAuthAdapterDepsType, "getInvitedRole"> & {
  modules: () => { invitation: { api: { getInvitedRole: BetterAuthAdapterDepsType["getInvitedRole"] } } };
};

export function createAuthModule({ modules, ...deps }: AuthModuleDepsType) {
  return {
    api: new BetterAuthAdapter({
      ...deps,
      getInvitedRole: (path) => modules().invitation.api.getInvitedRole(path),
    }),
    router: authRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
