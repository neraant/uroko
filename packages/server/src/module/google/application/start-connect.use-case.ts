import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ConnectStateType } from "#src/module/google/application/port/google.port";
import { GoogleErrors } from "#src/module/google/domain/google.error";
import type { GooglePortType } from "#src/shared/service/google/google.port";

export class StartConnectUseCase {
  constructor(private readonly deps: { google: GooglePortType; connectState: ConnectStateType; redirectUri: string }) {}

  execute(scope: ScopeType): { url: string } {
    // An admin would connect their own Google account to someone else's lessons.
    if (!isOwnWorkspace(scope)) {
      throw GoogleErrors.onlyOwner();
    }
    const { google, connectState, redirectUri } = this.deps;
    const state = connectState.create(scope.workspace.userId);
    return { url: google.createAuthorizationUrl({ purpose: "calendar", state, redirectUri }) };
  }
}
