import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType, WorkspaceType } from "@workspace/contract/shared/scope.schema";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "#src/shared/error/app.error";

export type CallType = { procedure: string; access: "read" | "change"; targetId: string | null };

type ScopeSourcesType = {
  getActor: (headers: Headers) => Promise<ActorType | null>;
  findWorkspace: (userId: string) => Promise<WorkspaceType | null>;
  logAdminCall: (scope: ScopeType, call: CallType) => Promise<void>;
};

type ScopeRequestType = {
  headers: Headers;
  workspaceId: string | null;
  /** `null` repeats the check of a call that is already in the log. */
  readCall: (() => Promise<CallType>) | null;
};

export type OpenScopeType = (request: ScopeRequestType) => Promise<ScopeType>;

export function createOpenScope({ getActor, findWorkspace, logAdminCall }: ScopeSourcesType): OpenScopeType {
  async function openWorkspace(actor: ActorType, workspaceId: string | null): Promise<WorkspaceType> {
    if (workspaceId === null) {
      return { userId: actor.userId, name: actor.name, role: actor.role };
    }
    if (actor.role !== UserRole.Admin) {
      throw new ForbiddenError("WORKSPACE_FORBIDDEN", "Only an admin can open a workspace");
    }
    const workspace = await findWorkspace(workspaceId);
    if (!workspace) {
      throw new NotFoundError("WORKSPACE_NOT_FOUND", "Workspace not found");
    }
    return workspace;
  }

  return async ({ headers, workspaceId, readCall }) => {
    const actor = await getActor(headers);
    if (!actor) {
      throw new UnauthorizedError("AUTH_REQUIRED", "Authentication required");
    }

    const scope = { actor, workspace: await openWorkspace(actor, workspaceId) };
    if (readCall && !isOwnWorkspace(scope)) {
      await logAdminCall(scope, await readCall());
    }
    return scope;
  };
}
