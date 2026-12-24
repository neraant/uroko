import { BetterAuthAdapter, type BetterAuthAdapterDepsType } from "#src/module/auth/infrastructure/better-auth.adapter";
import { authRouter } from "#src/module/auth/transport/auth.router";

export type AuthConfigType = BetterAuthAdapterDepsType["config"];

export function createAuthModule(deps: BetterAuthAdapterDepsType) {
  return { api: new BetterAuthAdapter(deps), router: authRouter };
}
